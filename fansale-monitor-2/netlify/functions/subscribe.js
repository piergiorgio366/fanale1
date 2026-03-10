// netlify/functions/subscribe.js
const fetch = require("node-fetch");
exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };

  if (event.httpMethod === "OPTIONS") return { statusCode: 200, headers, body: "" };
  if (event.httpMethod !== "POST") return { statusCode: 405, headers, body: "Method not allowed" };

  let subscription;
  try { subscription = JSON.parse(event.body); }
  catch { return { statusCode: 400, headers, body: "Invalid JSON" }; }

  if (!subscription?.endpoint) return { statusCode: 400, headers, body: "Missing endpoint" };

  const siteId   = process.env.NETLIFY_SITE_ID;
  const apiToken = process.env.NETLIFY_API_TOKEN;

  if (siteId && apiToken) {
    try {
      let existing = [];
      try { existing = JSON.parse(process.env.PUSH_SUBSCRIPTIONS || "[]"); } catch {}

      if (!existing.some((s) => s.endpoint === subscription.endpoint)) {
        existing.push(subscription);
        await fetch(`https://api.netlify.com/api/v1/sites/${siteId}/env/PUSH_SUBSCRIPTIONS`, {
          method: "PUT",
          headers: { Authorization: `Bearer ${apiToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            key: "PUSH_SUBSCRIPTIONS",
            values: [{ context: "all", value: JSON.stringify(existing) }],
          }),
        });
        console.log(`Subscription salvata. Totale: ${existing.length}`);
      }

      return { statusCode: 200, headers, body: JSON.stringify({ ok: true, total: existing.length }) };
    } catch (err) {
      console.error("Errore salvataggio:", err.message);
    }
  }

  console.log("Subscription ricevuta (NETLIFY_SITE_ID/TOKEN non configurati)");
  return { statusCode: 200, headers, body: JSON.stringify({ ok: true }) };
};
