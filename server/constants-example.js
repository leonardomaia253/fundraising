// Copy these values to your environment instead of creating a constants.js file.
// Never expose Stripe secret keys in the browser or commit them to source control.
// For local development, configure these variables in your shell or a private .env file.
// Required: STRIPE_SECRET_KEY_TEST=sk_test_...
// Live mode requires STRIPE_TEST_MODE=false and STRIPE_SECRET_KEY_LIVE=sk_live_...
// Optional: PORT=3001, AWS_REGION=us-east-1, DONATIONS_TABLE=Donations
// Optional: ALLOWED_ORIGINS=http://localhost:3000, DONATION_CURRENCY=usd
// Optional: MIN_DONATION_CENTS=100, MAX_DONATION_CENTS=1000000

module.exports = {
    note: "See README.md for the server environment variables."
};
