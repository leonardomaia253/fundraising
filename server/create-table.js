require("dotenv").config();
const {DynamoDBClient, CreateTableCommand, DescribeTableCommand} = require("@aws-sdk/client-dynamodb");

const tableName = process.env.DONATIONS_TABLE || "Donations";
const client = new DynamoDBClient({region: process.env.AWS_REGION || "us-east-1"});

function delay(milliseconds) {
    return new Promise(function (resolve) { setTimeout(resolve, milliseconds); });
}

async function createTable() {
    let alreadyExists = false;
    try {
        await client.send(new CreateTableCommand({
            TableName: tableName,
            KeySchema: [
                {AttributeName: "donation_id", KeyType: "HASH"},
                {AttributeName: "created", KeyType: "RANGE"}
            ],
            AttributeDefinitions: [
                {AttributeName: "donation_id", AttributeType: "S"},
                {AttributeName: "created", AttributeType: "S"},
                {AttributeName: "campaign_id", AttributeType: "S"},
                {AttributeName: "created_epoch", AttributeType: "N"}
            ],
            GlobalSecondaryIndexes: [{
                IndexName: "CampaignCreatedIndex",
                KeySchema: [
                    {AttributeName: "campaign_id", KeyType: "HASH"},
                    {AttributeName: "created_epoch", KeyType: "RANGE"}
                ],
                Projection: {ProjectionType: "ALL"}
            }],
            BillingMode: "PAY_PER_REQUEST",
            DeletionProtectionEnabled: true
        }));
    } catch (error) {
        if (error.name !== "ResourceInUseException") throw error;
        alreadyExists = true;
        console.log("Table already exists; waiting for it to become ready: " + tableName);
    }

    if (alreadyExists) {
        const existing = await client.send(new DescribeTableCommand({TableName: tableName}));
        const hasIndex = (existing.Table.GlobalSecondaryIndexes || []).some(function (item) { return item.IndexName === "CampaignCreatedIndex"; });
        if (!hasIndex) throw new Error("Existing table needs migration; run the migrate-table script while the API is stopped.");
    }

    for (let attempt = 0; attempt < 120; attempt++) {
        const result = await client.send(new DescribeTableCommand({TableName: tableName}));
        const table = result.Table;
        const index = (table.GlobalSecondaryIndexes || []).find(function (item) { return item.IndexName === "CampaignCreatedIndex"; });
        if (table.TableStatus === "ACTIVE" && index && index.IndexStatus === "ACTIVE") {
            console.log("Table and donation index are ready: " + tableName);
            return;
        }
        await delay(5000);
    }
    throw new Error("Timed out waiting for the table and donation index to become active.");
}

createTable().catch(function (error) {
    console.error("Unable to prepare DynamoDB table:", error.name || error.message);
    process.exitCode = 1;
});
