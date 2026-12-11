const crypto = require("crypto");

function validateDonation(body, config) {
    if (!body || typeof body !== "object") return { error: "Invalid request body." };

    const amount = body.amount;
    if (!Number.isInteger(amount) || amount < config.minDonationCents || amount > config.maxDonationCents) {
        return { error: "Donation amount is outside the allowed range." };
    }
    if (typeof body.fullname !== "string" || body.fullname.trim().length < 1 || body.fullname.trim().length > 120) {
        return { error: "Enter a name of up to 120 characters." };
    }
    if (typeof body.emailaddress !== "string" || body.emailaddress.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.emailaddress.trim())) {
        return { error: "Enter a valid email address." };
    }
    if (typeof body.personalMessage !== "undefined" && (typeof body.personalMessage !== "string" || body.personalMessage.length > 500)) {
        return { error: "The message must be 500 characters or fewer." };
    }
    if (body.showName !== "public" && body.showName !== "anonymous") {
        return { error: "Choose a valid donor display option." };
    }
    return { value: {
        amount: amount,
        fullname: body.fullname.trim(),
        email: body.emailaddress.trim().toLowerCase(),
        message: (body.personalMessage || "").trim(),
        showName: body.showName
    } };
}

function makeIdempotencyKey(requestId) {
    return crypto.createHash("sha256").update(String(requestId)).digest("hex");
}

function createDonationRecord(paymentIntent, donation, now) {
    return {
        donation_id: paymentIntent.id,
        campaign_id: "default",
        created_epoch: Number(paymentIntent.created) || Math.floor(now / 1000),
        created: new Date((paymentIntent.created || Math.floor(now / 1000)) * 1000).toISOString(),
        payment_intent_id: paymentIntent.id,
        stripe_status: paymentIntent.status,
        donation_amount: donation.amount / 100,
        charge_amount: paymentIntent.amount / 100,
        fullname: donation.fullname,
        email: donation.email,
        message: donation.message,
        showname: donation.showName
    };
}

module.exports = { validateDonation: validateDonation, makeIdempotencyKey: makeIdempotencyKey, createDonationRecord: createDonationRecord };
