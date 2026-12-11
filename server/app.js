const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const {rateLimit} = require("express-rate-limit");
const { QueryCommand, GetCommand, TransactWriteCommand } = require("@aws-sdk/lib-dynamodb");
const donations = require("./donations");

function createApp(config, services) {
    const app = express();
    const stripe = services.stripe;
    const docClient = services.docClient;
    const summaryKey = { donation_id: "CAMPAIGN#default", created: "SUMMARY" };
    const paymentRateLimit = rateLimit({windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false});

    function persistDonation(record) {
        return docClient.send(new TransactWriteCommand({TransactItems: [
            {Put: {TableName: config.tableName, Item: record, ConditionExpression: "attribute_not_exists(donation_id) AND attribute_not_exists(created)"}},
            {Update: {
                TableName: config.tableName,
                Key: summaryKey,
                UpdateExpression: "SET #kind = if_not_exists(#kind, :summary) ADD #total :amount, #count :one",
                ExpressionAttributeNames: {"#kind": "record_type", "#total": "total_amount_cents", "#count": "donations_count"},
                ExpressionAttributeValues: {":summary": "campaign_summary", ":amount": Math.round(record.donation_amount * 100), ":one": 1}
            }}
        ]})).catch(function (error) {
            if (error.name !== "TransactionCanceledException" && error.name !== "ConditionalCheckFailedException") throw error;
            return docClient.send(new GetCommand({TableName: config.tableName, Key: {donation_id: record.donation_id, created: record.created}, ConsistentRead: true})).then(function (result) {
                if (!result.Item) throw error;
            });
        });
    }

    function saveSuccessfulIntent(intent, donation) {
        const record = donations.createDonationRecord(intent, donation, Date.now());
        return persistDonation(record);
    }

    app.disable("x-powered-by");
    app.set("trust proxy", config.trustProxyHops || 0);
    app.use(helmet());
    app.use(rateLimit({windowMs: 15 * 60 * 1000, limit: 300, standardHeaders: true, legacyHeaders: false}));
    app.use(cors({
        origin: function (origin, callback) {
            if (!origin || config.allowedOrigins.indexOf(origin) !== -1) return callback(null, true);
            return callback(new Error("Origin is not allowed"));
        },
        methods: ["GET", "POST"],
        allowedHeaders: ["Content-Type", "Idempotency-Key", "Stripe-Signature"]
    }));

    app.post("/api/stripe/webhook", express.raw({type: "application/json", limit: "64kb"}), function (req, res) {
        if (!config.stripeWebhookSecret) return res.status(503).json({error: "Webhook is not configured."});
        let event;
        try {
            event = stripe.webhooks.constructEvent(req.body, req.get("Stripe-Signature"), config.stripeWebhookSecret);
        } catch (error) {
            return res.status(400).json({error: "Invalid webhook signature."});
        }
        if (event.type !== "payment_intent.succeeded") return res.json({received: true});

        const intent = event.data.object;
        const metadata = intent.metadata || {};
        const validated = donations.validateDonation({
            amount: intent.amount,
            fullname: metadata.donor_name,
            emailaddress: intent.receipt_email,
            personalMessage: metadata.donor_message || "",
            showName: metadata.donor_display
        }, config);
        if (validated.error || intent.currency !== config.currency) return res.status(400).json({error: "Payment metadata is invalid."});

        saveSuccessfulIntent(intent, validated.value).then(function () {
            return res.json({received: true});
        }).catch(function (error) {
            console.error("webhook_persist_failed", {code: error.code, paymentIntentId: intent.id});
            return res.status(500).json({error: "Unable to persist payment."});
        });
    });

    app.use(express.json({limit: "16kb"}));

    app.get("/api/health", function (req, res) {
        return res.json({status: "ok"});
    });

    app.get("/api/donations/list", function (req, res) {
        const requestedLimit = parseInt(req.query.limit, 10) || 50;
        const limit = Math.min(Math.max(requestedLimit, 1), config.maxPageSize);
        const params = {
            TableName: config.tableName,
            IndexName: "CampaignCreatedIndex",
                KeyConditionExpression: "campaign_id = :campaign",
            ExpressionAttributeValues: {":campaign": "default"},
            ScanIndexForward: false,
            Limit: limit
        };
        if (req.query.cursor) {
            try {
                const cursor = JSON.parse(Buffer.from(req.query.cursor, "base64").toString("utf8"));
                if (!cursor || typeof cursor.donation_id !== "string" || typeof cursor.created !== "string" || typeof cursor.created_epoch !== "number" || cursor.campaign_id !== "default") throw new Error("Invalid cursor");
                params.ExclusiveStartKey = cursor;
            } catch (error) {
                return res.status(400).json({error: "Invalid pagination cursor."});
            }
        }

        Promise.all([
            docClient.send(new QueryCommand(params)),
            docClient.send(new GetCommand({TableName: config.tableName, Key: summaryKey, ConsistentRead: true}))
        ]).then(function (results) {
            const page = results[0];
            const summary = results[1].Item || {};
            const items = (page.Items || []).filter(function (item) { return item.stripe_status === "succeeded"; });
            const response = {
                total_amount: (Number(summary.total_amount_cents) || 0) / 100,
                donations_count: Number(summary.donations_count) || 0,
                donations: items.map(function (item) {
                    return {name: item.showname === "public" ? item.fullname : "Anonymous", amount: Number(item.donation_amount) || 0, message: item.message || "", created: item.created};
                })
            };
            if (page.LastEvaluatedKey) response.next_cursor = Buffer.from(JSON.stringify(page.LastEvaluatedKey)).toString("base64");
            return res.json(response);
        }).catch(function (error) {
            console.error("donations_list_failed", {name: error.name, code: error.code});
            return res.status(503).json({error: "Donations are temporarily unavailable."});
        });
    });

    app.post("/api/donations/intent", paymentRateLimit, function (req, res) {
        const validated = donations.validateDonation(req.body, config);
        if (validated.error) return res.status(400).json({error: validated.error});
        const requestKey = req.get("Idempotency-Key");
        if (!requestKey || requestKey.length < 16 || requestKey.length > 128) {
            return res.status(400).json({error: "A valid Idempotency-Key header is required."});
        }

        return stripe.paymentIntents.create({
            amount: validated.value.amount,
            currency: config.currency,
            payment_method_types: ["card"],
            receipt_email: validated.value.email,
            description: "Donation",
            metadata: {donor_name: validated.value.fullname, donor_display: validated.value.showName, donor_message: validated.value.message}
        }, {idempotencyKey: donations.makeIdempotencyKey(requestKey)}).then(function (intent) {
            return res.status(201).json({clientSecret: intent.client_secret, paymentIntentId: intent.id});
        }).catch(function (error) {
            console.error("payment_intent_create_failed", {type: error.type, code: error.code});
            return res.status(502).json({error: "Unable to start the payment. Please try again."});
        });
    });

    app.post("/api/donations/confirm", paymentRateLimit, function (req, res) {
        if (!req.body || typeof req.body.paymentIntentId !== "string" || !/^pi_[A-Za-z0-9]+$/.test(req.body.paymentIntentId)) {
            return res.status(400).json({error: "A valid payment intent is required."});
        }
        const validated = donations.validateDonation({
            amount: req.body.amount,
            fullname: req.body.fullname,
            emailaddress: req.body.emailaddress,
            personalMessage: req.body.personalMessage,
            showName: req.body.showName
        }, config);
        if (validated.error) return res.status(400).json({error: validated.error});

        return stripe.paymentIntents.retrieve(req.body.paymentIntentId).then(function (intent) {
            const metadata = intent.metadata || {};
            if (intent.status !== "succeeded") return res.status(409).json({error: "Payment has not completed."});
            if (intent.amount !== validated.value.amount || intent.currency !== config.currency ||
                metadata.donor_name !== validated.value.fullname || metadata.donor_display !== validated.value.showName || metadata.donor_message !== validated.value.message ||
                (intent.receipt_email || "").toLowerCase() !== validated.value.email) {
                return res.status(400).json({error: "Payment details do not match."});
            }

            return saveSuccessfulIntent(intent, validated.value).then(function () {
                return res.json({status: "succeeded"});
            }).catch(function (error) {
                console.error("donation_persist_failed", {code: error.code, paymentIntentId: intent.id});
                return res.status(503).json({error: "Payment succeeded, but donation reporting is delayed. Contact the campaign organizer with your receipt."});
            });
        }).catch(function (error) {
            console.error("payment_confirmation_failed", {type: error.type, code: error.code});
            return res.status(502).json({error: "Unable to confirm the payment. Please contact the campaign organizer if you were charged."});
        });
    });

    app.use(function (error, req, res, next) {
        if (res.headersSent) return next(error);
        if (error && error.type === "entity.too.large") return res.status(413).json({error: "Request is too large."});
        if (error && error.message === "Origin is not allowed") return res.status(403).json({error: "Origin is not allowed."});
        console.error("request_failed", {name: error && error.name});
        return res.status(400).json({error: "Invalid request."});
    });

    return app;
}

module.exports = createApp;
