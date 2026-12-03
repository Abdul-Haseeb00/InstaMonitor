import { z } from "zod";

const instagramUrlSchema = z
  .string()
  .trim()
  .url()
  .refine((url) => {
    try {
      const parsed = new URL(url);
      return (
        parsed.hostname === "instagram.com" ||
        parsed.hostname === "www.instagram.com"
      );
    } catch (err) {
      return false;
    }
  }, "Must be a valid Instagram URL");
function normalizeInstagramUrl(inputUrl) {
  const parsed = instagramUrlSchema.parse(inputUrl);
  // Remove query params and trailing slash
  const url = new URL(parsed);
  url.search = "";
  url.hash = "";
  let path = url.pathname.replace(/\/+$/, "");
  if (path === "") throw new Error("URL must point to a profile");
  const segments = path.split("/").filter(Boolean);
  const username = segments[0];
  if (!username || username === "p" || username === "explore") {
    throw new Error("Invalid Instagram profile URL");
  }
  const normalizedUrl = `https://www.instagram.com/${username}/`;
  return { normalizedUrl, username };
}

export { normalizeInstagramUrl, instagramUrlSchema };
