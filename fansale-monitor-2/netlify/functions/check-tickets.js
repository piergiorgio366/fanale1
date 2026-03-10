// netlify/functions/check-tickets.js
const fetch = require("node-fetch");
const cheerio = require("cheerio");
const webpush = require("web-push");

const FANSALE_URL = "https://www.fansale.it/tickets/all/olly/785187";
const KEYWORD = "roma";

async function fetchTickets() {
  const res = await fetch(FANSALE_URL, {
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      "Accept-Language": "it-IT,it;q=0.9",
      "Accept": "text/html,application/xhtml+xml,*/*;q=0.8",
    },
  });

  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const $ = cheerio.load(html);

  const tickets = [];

  // Prova selettori specifici di Fansale
  const selectors = [
    ".ticket-list-item",
    "[class*='ticket-item']",
    "[class*='listing-item']",
    "table tbody tr",
    "[class*='offer']",
  ];

  let items = $([]);
  for (const sel of selectors) {
    const found = $(sel);
    if (found.length > 1) { // almeno 2 per escludere header
      items = found;
      console.log(`Selettore funzionante: ${sel} (${found.length} elementi)`);
      break;
    }
  }

  // Fallback: tutti i div/li con "roma" nel testo
  if (items.length === 0) {
    console.log("Nessun selettore specifico trovato, uso fallback generico");
    $("div, li, tr").each((_, el) => {
      const text = $(el).text().toLowerCase();
      if (text.includes(KEYWORD) && text.length > 20 && text.length < 500) {
        items = items.add(el);
      }
    });
  }

  items.each((_, el) => {
    const text = $(el).text().toLowerCase();
    if (!text.includes(KEYWORD)) return;

    const raw = $(el).text().trim();
    const id = Buffer.from(raw.slice(0, 80)).toString("base64").slice(0, 16);

    const link = $(el).find("a[href]").first().attr("href") || "";
    const fullLink = link.startsWith("http") ? link : `https://www.fansale.it${link}`;

    const priceMatch = raw.match(/[\d.,]+\s*€|€\s*[\d.,]+/);
    const price = priceMatch ? priceMatch[0].trim() : "Prezzo N/D";

    tickets.push({
      id,
      price,
      text: raw.slice(0, 160),
      url: fullLink || FANSALE_URL,
    });
  });

  // Deduplica per ID
  const seen = new Set();
  return tickets.filter((t) => {
    if (seen.has(t.id)) return false;
    seen.add(t.id);
    return true;
  });
}

async function sendPush(ticket, subscriptions) {
  const VAPID_PUBLIC  = process.env.VAPID_PUBLIC_KEY;
  const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY;
  const VAPID_EMAIL   = process.env.VAPID_EMAIL || "mailto:admin@example.com";

  if (!VAPID_PUBLIC || !VAPID_PRIVATE || subscriptions.length === 0) return;

  webpush.setVapidDetails(VAPID_EMAIL, VAPID_PUBLIC, VAPID_PRIVATE);

  const payload = JSON.stringify({
    title: "🎟️ Nuovo biglietto Olly Roma!",
    body: `${ticket.price} — clicca per vedere`,
    url: ticket.url,
  });

  await Promise.allSettled(
    subscriptions.map((sub) => webpush.sendNotification(sub, payload))
  );
}

exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
  };

  console.log(`[${new Date().toISOString()}] Check avviato`);

  let tickets = [];
  try {
    tickets = await fetchTickets();
    console.log(`Trovati ${tickets.length} biglietti per Roma`);
  } catch (err) {
    console.error("Errore scraping:", err.message);
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }

  // Leggi subscriptions push
  let subscriptions = [];
  try { subscriptions = JSON.parse(process.env.PUSH_SUBSCRIPTIONS || "[]"); } catch {}

  // Stato biglietti visti (senza DB: confrontiamo solo nel client)
  // Restituiamo tutti i biglietti Roma al client che tiene lo stato locale
  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      ok: true,
      tickets,
      checked: tickets.length,
      timestamp: new Date().toISOString(),
    }),
  };
};
