# 🎟️ Olly Roma Monitor — Guida al Deploy su Netlify

## Come funziona

- Un **frontend web** mostra lo stato e fa polling dalla tua pagina aperta
- Le **Netlify Functions** fanno lo scraping su Fansale server-side
- Le **Web Push Notifications** ti avvisano anche con il browser chiuso (dopo che hai aperto la pagina almeno una volta)
- Il timer è **randomizzato** tra 17 e 23 secondi per non sembrare un bot

---

## 1. Crea le VAPID keys (per le push)

Installa `web-push` globalmente e genera le chiavi:

```bash
npm install -g web-push
web-push generate-vapid-keys
```

Salva i valori: **Public Key** e **Private Key**.

---

## 2. Deploy su Netlify

### Opzione A — Trascina la cartella (più semplice)

1. Vai su [app.netlify.com](https://app.netlify.com)
2. Crea un nuovo sito: **"Add new site" → "Deploy manually"**
3. Trascina l'intera cartella `fansale-monitor` nell'area di upload
4. Netlify fa il deploy automaticamente!

### Opzione B — Via GitHub (per aggiornamenti automatici)

```bash
cd fansale-monitor
git init && git add . && git commit -m "init"
# Crea repo su GitHub e collegalo a Netlify
```

---

## 3. Configura le variabili d'ambiente

Vai su **Netlify → Sito → Site configuration → Environment variables** e aggiungi:

| Variabile | Valore |
|-----------|--------|
| `VAPID_PUBLIC_KEY` | La chiave pubblica generata sopra |
| `VAPID_PRIVATE_KEY` | La chiave privata generata sopra |
| `VAPID_EMAIL` | `mailto:tua@email.com` |
| `NETLIFY_SITE_ID` | ID del tuo sito (visibile in Site settings) |
| `NETLIFY_API_TOKEN` | Crea un token in User settings → Personal access tokens |
| `PUSH_SUBSCRIPTIONS` | Lascia `[]` all'inizio |

---

## 4. Sostituisci la VAPID Public Key nel frontend

Apri `public/index.html` e sostituisci:
```
const VAPID_PUBLIC_KEY = "__VAPID_PUBLIC_KEY__";
```
con la tua chiave pubblica VAPID reale.

---

## 5. Apri il sito e attiva le notifiche

1. Vai all'URL del tuo sito Netlify
2. Clicca **"Attiva notifiche push"**
3. Concedi il permesso quando il browser lo chiede
4. Il monitor si avvia! 🎉

---

## Struttura file

```
fansale-monitor/
├── netlify.toml                    # Config Netlify
├── package.json                    # Dipendenze Node
├── netlify/functions/
│   ├── check-tickets.mjs          # Scraping Fansale
│   ├── subscribe.mjs              # Registra push subscription
│   └── status.mjs                 # Stato monitor
└── public/
    ├── index.html                 # Frontend
    ├── sw.js                      # Service Worker (push)
    └── manifest.json              # PWA manifest
```

---

## Note importanti

- **Il monitor gira solo se hai la pagina aperta** nel browser (polling client-side ogni ~20s randomizzati).  
  Le **push server-side** richiedono Netlify Scheduled Functions (piano a pagamento) — ma la notifica desktop in-browser funziona gratis finché la tab è aperta.
- Per le push anche a tab chiusa in modo gratuito, considera [Upstash QStash](https://upstash.com/docs/qstash) come scheduler alternativo gratuito.
- Il sito rispetta il server Fansale con intervalli randomizzati.
