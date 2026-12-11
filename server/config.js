function required(name) {
    const value = process.env[name];
    if (!value) {
        throw new Error("Missing required environment variable: " + name);
    }
    return value;
}

function optionalNumber(name, fallback) {
    const value = process.env[name];
    if (!value) return fallback;
    const parsed = parseInt(value, 10);
    if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new Error(name + " must be a positive integer");
    }
    return parsed;
}

const testMode = (process.env.STRIPE_TEST_MODE || "true") !== "false";
const stripeKey = testMode ? required("STRIPE_SECRET_KEY_TEST") : required("STRIPE_SECRET_KEY_LIVE");

module.exports = {
    port: optionalNumber("PORT", 3001),
    region: process.env.AWS_REGION || "us-east-1",
    tableName: process.env.DONATIONS_TABLE || "Donations",
    stripeKey: stripeKey,
    currency: "usd",
    allowedOrigins: (process.env.ALLOWED_ORIGINS || "http://localhost:3000").split(",").map(function (origin) { return origin.trim(); }).filter(Boolean),
    minDonationCents: optionalNumber("MIN_DONATION_CENTS", 100),
    maxDonationCents: optionalNumber("MAX_DONATION_CENTS", 1000000),
    maxPageSize: optionalNumber("MAX_DONATION_PAGE_SIZE", 100),
    trustProxyHops: process.env.TRUST_PROXY_HOPS ? optionalNumber("TRUST_PROXY_HOPS", 1) : 0,
    stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || ""
};
