# Hop Prod — Worker contact

Receives POST from `contact.html`, sends transactional email via Brevo.

## Deploy

```bash
# once, install Node 18+ then wrangler
npm install -g wrangler

# log into Cloudflare (opens browser)
wrangler login

# push the Brevo API key as a Cloudflare secret — you'll be prompted to paste it
wrangler secret put BREVO_API_KEY

# deploy
wrangler deploy
```

Wrangler prints the Worker URL at the end of deploy, e.g.
`https://hopprod-contact.YOUR-ACCOUNT.workers.dev`

Copy that URL into `contact.html` form submit handler.

## Test

```bash
curl -X POST https://hopprod-contact.YOUR-ACCOUNT.workers.dev \
  -H "Content-Type: application/json" \
  -H "Origin: http://localhost:3000" \
  -d '{"prenom":"Test","nom":"Curl","email":"test@example.com","type":"mariage","message":"Hello"}'
```

Should return `{"ok":true}` and Vanille receives an email.
