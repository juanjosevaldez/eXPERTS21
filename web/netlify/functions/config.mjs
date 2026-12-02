// GET /api/config - tells the browser whether a password is required and whether the API key is configured.
// Never returns the key or the password.
export default async () =>
  new Response(
    JSON.stringify({
      passwordRequired: Boolean(process.env.APP_PASSWORD),
      apiKeyConfigured: Boolean(process.env.ANTHROPIC_API_KEY),
    }),
    { headers: { "content-type": "application/json", "cache-control": "no-store" } },
  );

export const config = { path: "/api/config" };
