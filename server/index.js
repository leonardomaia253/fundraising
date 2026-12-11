require("dotenv").config();
const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { DynamoDBDocumentClient } = require("@aws-sdk/lib-dynamodb");
const config = require("./config");
const createApp = require("./app");

const dynamoClient = new DynamoDBClient({ region: config.region });
const stripe = require("stripe")(config.stripeKey);
const docClient = DynamoDBDocumentClient.from(dynamoClient, { marshallOptions: { convertEmptyValues: true, removeUndefinedValues: true } });
const app = createApp(config, { stripe: stripe, docClient: docClient });

app.listen(config.port, function () {
    console.log("Fundraiser API listening on port " + config.port);
});
