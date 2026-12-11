/*

Reference settings for the frontend. The application reads public Stripe and API settings from Vite environment variables and campaign content from constants.js.

*/

import heroimage from "./page/karl-fredrickson-192686.jpg";

const AppConstants = {
    STRIPE_PUBLISHABLE_KEY: import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || "",
    PAYMENT_SERVER_URL: (import.meta.env.VITE_PAYMENT_SERVER_URL || "").replace(/\/+$/, ""),
    HERO_TITLE: "Help send these children to college",
    HERO_IMAGE: heroimage,
    HOME_STORY: `Use this text area to tell your story and make your pitch for donations.


    `,
    FOOTER_BENEFICIARY: "Primary beneficiary: Jack Ryan and Family",
    FOOTER_ORGANIZATION: "Children College Education Fund, LLC",
    FOOTER_ORGANIZATION_SUBHEADING: "A 501(c)(3) non-profit"
};

export default AppConstants;
