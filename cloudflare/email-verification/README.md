# Email verification Worker

This Cloudflare Worker sends a confirmation email and checks the link. It does **not** create accounts or keep a user database.

## Services and free tiers

- Cloudflare Workers + Workers KV: free plan has daily request/operation quotas.
- Resend: free plan currently lists 3,000 emails/month and 100 emails/day.

Free-plan limits can change. Resend requires a verified sending domain before sending from your own address.

## 1. Create the KV namespace

In Cloudflare Dashboard, open **Workers & Pages → KV** and create a namespace named `VERIFICATION_TOKENS`.

## 2. Create and configure the Worker

Create a Worker and paste the contents of `worker.js`. Add a KV binding:

- Variable name: `VERIFICATION_TOKENS`
- Namespace: the namespace created above

Set these Worker variables:
- `APP_ORIGIN`: exact website origin, e.g. `http://localhost:8000` for local testing, or your deployed HTTPS site origin.
- `FROM_EMAIL`: sender address on a domain verified in Resend.
- `WORKER_ORIGIN`: deployed Worker origin, e.g. `https://museum-email.<your-subdomain>.workers.dev`.

Add this as a **secret**, not a plain variable:
- `RESEND_API_KEY`: API key from Resend.

Do not put the Resend API key in frontend files or commit it to GitHub.

## 3. Configure the website

Open `js/config.js` and set `API_BASE_URL` to the Worker origin (without a trailing slash).

For local testing, set `APP_ORIGIN` to `http://localhost:8000`. The email link must open the same website origin. When deploying the site, update `APP_ORIGIN` to the deployed website origin.

## 4. Test

1. Start the website using the local HTTP server.
2. Open the account page and choose Registration.
3. Enter an email address you control and submit.
4. Open the email and click the link within 15 minutes.
5. The website should show that the email was confirmed. No account is created.

## Data and security notes

- The Worker stores only a hash of a random confirmation token and the email address, temporarily, in KV for 15 minutes.
- The raw token is sent by email; only its hash is stored.
- The temporary KV record is deleted after successful verification and expires automatically if unused.
- This is not a user database, account system, login, or persistent profile.
- Cloudflare KV is eventually consistent. Since this flow grants no account access, a repeated click can at most show the confirmation result again; do not use this pattern as authorization for protected data.
- Email providers and infrastructure may retain delivery/operational logs under their own policies.
- Add abuse/rate limiting and a verified sending domain before public production use.
