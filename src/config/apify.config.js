import { ApifyClient } from "apify-client";

const apify = new ApifyClient({
  token: process.env.APIFY_API_TOKEN,
});

export default apify;
