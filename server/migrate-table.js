require("dotenv").config();
const {DynamoDBClient, DescribeTableCommand, UpdateTableCommand} = require("@aws-sdk/client-dynamodb");
const {DynamoDBDocumentClient, ScanCommand, UpdateCommand, PutCommand} = require("@aws-sdk/lib-dynamodb");

const tableName = process.env.DONATIONS_TABLE || "Donations";
const region = process.env.AWS_REGION || "us-east-1";
const rawClient = new DynamoDBClient({region: region});
const docClient = DynamoDBDocumentClient.from(rawClient, {marshallOptions: {removeUndefinedValues: true}});
const indexName = "CampaignCreatedIndex";

function delay(milliseconds) {
    return new Promise(function (resolve) { setTimeout(resolve, milliseconds); });
}

async function waitForIndex() {
    for (let attempt = 0; attempt < 360; attempt++) {
        const result = await rawClient.send(new DescribeTableCommand({TableName: tableName}));
        const index = (result.Table.GlobalSecondaryIndexes || []).find(function (item) { return item.IndexName === indexName; });
        if (index && index.IndexStatus === "ACTIVE") return;
        await delay(10000);
    }
    throw new Error("Timed out waiting for " + indexName + " to become active.");
}

async function migrate() {
    const table = await rawClient.send(new DescribeTableCommand({TableName: tableName}));
    const indexes = table.Table.GlobalSecondaryIndexes || [];
    if (!indexes.some(function (item) { return item.IndexName === indexName; })) {
        console.log("Creating " + indexName + "; DynamoDB will backfill the index after campaign_id values are added.");
        await rawClient.send(new UpdateTableCommand({
            TableName: tableName,
            AttributeDefinitions: [
                {AttributeName: "campaign_id", AttributeType: "S"},
                {AttributeName: "created_epoch", AttributeType: "N"}
            ],
            GlobalSecondaryIndexUpdates: [{Create: {
                IndexName: indexName,
                KeySchema: [
                    {AttributeName: "campaign_id", KeyType: "HASH"},
                    {AttributeName: "created_epoch", KeyType: "RANGE"}
                ],
                Projection: {ProjectionType: "ALL"}
            }}]
        }));
    }
    await waitForIndex();

    console.log("Backfilling existing successful donations; keep the API stopped until this finishes.");
    let lastKey;
    let totalCents = 0;
    let count = 0;
    do {
        const page = await docClient.send(new ScanCommand({
            TableName: tableName,
            ExclusiveStartKey: lastKey,
            FilterExpression: "stripe_status = :succeeded",
            ExpressionAttributeValues: {":succeeded": "succeeded"}
        }));
        const items = page.Items || [];
        for (const item of items) {
            const createdEpoch = Math.floor(new Date(item.created).getTime() / 1000);
            if (!Number.isFinite(createdEpoch)) throw new Error("Invalid created timestamp on donation " + item.donation_id + ". Correct the record before retrying.");
            await docClient.send(new UpdateCommand({
                TableName: tableName,
                Key: {donation_id: item.donation_id, created: item.created},
                UpdateExpression: "SET campaign_id = :campaign, created_epoch = :created_epoch",
                ExpressionAttributeValues: {":campaign": "default", ":created_epoch": createdEpoch}
            }));
            totalCents += Math.round((Number(item.donation_amount) || 0) * 100);
            count += 1;
        }
        lastKey = page.LastEvaluatedKey;
        console.log("Migrated " + count + " successful donations.");
    } while (lastKey);

    await docClient.send(new PutCommand({
        TableName: tableName,
        Item: {donation_id: "CAMPAIGN#default", created: "SUMMARY", record_type: "campaign_summary", total_amount_cents: totalCents, donations_count: count}
    }));
    console.log("Migration complete. Total: " + (totalCents / 100).toFixed(2) + " USD from " + count + " donations.");
}

migrate().catch(function (error) {
    console.error("Migration failed:", error.name || error.message);
    process.exitCode = 1;
});
