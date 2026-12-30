# Sign-in and sync: one-time setup

Free plans only. **Do not add a payment card anywhere.** If a page insists on one, stop.
Never put the client secret or PEPPER in a file, a chat or GitHub.

## The easy way
```
bash /Users/prince/projects/sopan-hcs-app/server/setup.sh
```
It does everything below and asks only for Google's Client ID and Client secret. Safe to run again.

# By hand
## 1. Cloudflare (Terminal)
```
cd /Users/prince/projects/sopan-hcs-app/server
npx wrangler login
npx wrangler d1 create sopan-sync
```
The last command prints a `database_id`. Paste it into `wrangler.toml` in place of `PASTE_THE_ID_HERE`. Then:
```
npx wrangler d1 execute sopan-sync --remote --file=schema.sql
npx wrangler deploy
```
It prints an address like `https://sopan-sync.NAME.workers.dev`. Keep it for steps 2 and 4.

## 2. Google (console.cloud.google.com)
1. Make a new project called `Sopan`.
2. Open **Google Auth Platform**. App name `Sopan`, support email `princeevans.apps@gmail.com`, audience **External**.
3. Branding: home page `https://princeevans.dev/sopan-hcs-app/`, privacy page `https://princeevans.dev/sopan-hcs-app/privacy.html`. Leave the logo empty.
4. Clients > Create client > **Web application**. Authorised redirect URI: `https://sopan-sync.NAME.workers.dev/callback` (your address from step 1).
5. Audience > **Publish app**.

## 3. Secrets (Terminal, same folder)
Each command asks for a value. Paste it there.
```
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
openssl rand -base64 32 | npx wrangler secret put PEPPER
```
Set PEPPER once and never change it, or everyone loses the link to their saved copy.

## 4. Switch it on
In `js/config.js`, set `SYNC = { url: 'https://sopan-sync.NAME.workers.dev' }`. Commit and push.

## 5. Test
Try the website, the downloaded Mac app, and the app on your iPad's Home Screen. Sign in on your Mac and your iPad with the same Google account. Add a note on one, close the app, open it on the other.

## Limits
- `MAX_USERS` in `wrangler.toml` is 500, so the free database (500 MB) should not fill up. After that, new people see "Sign-in is full" and can still use the app.
- One saved copy can be about 1 MB after compression. Files and photos are not synced.
- To stop everything: empty `SYNC.url`, push, then `npx wrangler delete`.
