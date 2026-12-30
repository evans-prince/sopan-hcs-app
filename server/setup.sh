#!/usr/bin/env bash
# Sets up Google sign-in for Sopan. Run: bash server/setup.sh   (safe to run again if it stops halfway)
# The Google client secret goes straight to Cloudflare. It is never saved in a file or shown.
set -euo pipefail
cd "$(dirname "$0")"
W="npx --yes wrangler@4"
say() { printf '\n\033[1m%s\033[0m\n' "$1"; }
stop() { printf '\n\033[31mStopped: %s\033[0m\n' "$1"; exit 1; }

say "1 of 5  Cloudflare login (your browser may open)"
WHO=$($W whoami 2>&1 || true); case "$WHO" in *"not authenticated"*|*"Not logged in"*) $W login ;; esac

say "2 of 5  Database"
dbid() { $W d1 list --json 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{const i=s.indexOf("[");const l=i<0?[]:JSON.parse(s.slice(i));const d=l.find(x=>x.name==="sopan-sync");console.log(d?(d.uuid||d.database_id||d.id):"")})'; }
ID=$(dbid); if [ -z "$ID" ]; then $W d1 create sopan-sync </dev/null; ID=$(dbid); fi
[[ "$ID" =~ ^[0-9a-f-]{36}$ ]] || stop "the database ID was not found. Send Claude the text above."
node -e 'const fs=require("fs"),f="wrangler.toml";fs.writeFileSync(f,fs.readFileSync(f,"utf8").replace(/database_id = ".*"/,`database_id = "${process.argv[1]}"`))' "$ID"
$W d1 execute sopan-sync --remote --yes --file=schema.sql

say "3 of 5  Upload the sign-in server"
OUT=$($W deploy 2>&1 </dev/null) || { echo "$OUT"; stop "the upload failed. Send Claude the text above."; }
echo "$OUT"
URL=$(echo "$OUT" | grep -oE 'https://sopan-sync\.[a-z0-9-]+\.workers\.dev' | head -1) || true
[ -n "$URL" ] || stop "the server address was not found. Send Claude the text above."

say "4 of 5  Google"
cat <<T
Open https://console.cloud.google.com/auth/clients and do this:
  a. Make a new project called Sopan. Google asks for app details:
       App name: Sopan      Support and contact email: princeevans.apps@gmail.com      Audience: External
  b. Clients > Create client > Web application. Under "Authorised redirect URIs" add exactly:

       $URL/callback

  c. Click Create. Keep the window with the Client ID and Client secret open.
  d. Audience > Publish app.
If Google asks for a card or billing, skip it. Sign-in does not need it.
T
CID=""; while [[ ! "$CID" =~ ^[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com$ ]]; do printf '\nPaste the Client ID (ends with .apps.googleusercontent.com): '; read -r CID || stop "no Client ID given. Run this again when you have it."; CID="${CID//[[:space:]]/}"; done
printf '%s' "$CID" | $W secret put GOOGLE_CLIENT_ID
SEC=""; while [ ${#SEC} -lt 20 ]; do printf '\nPaste the Client secret (it stays hidden while you paste), then press Enter: '; read -rs SEC || stop "no secret given."; SEC="${SEC//[[:space:]]/}"; echo; done
printf '%s' "$SEC" | $W secret put GOOGLE_CLIENT_SECRET; unset SEC
# PEPPER scrambles account numbers. It must never change, or people lose the link to their saved copy.
LIST=$($W secret list 2>&1 </dev/null) || { echo "$LIST"; stop "could not read the list of stored keys. Run this again."; }
if [[ "$LIST" != *PEPPER* ]]; then openssl rand -base64 32 | tr -d '\n' | $W secret put PEPPER; fi

say "5 of 5  Check and switch on"
CH=$(printf 'A%.0s' {1..43}); OK=""
for i in 1 2 3 4 5 6; do if curl -s -o /dev/null -w '%{redirect_url}' "$URL/login?challenge=$CH" | grep -qF "client_id=$CID"; then OK=1; break; fi; sleep 5; done
[ -n "$OK" ] || stop "the server did not answer correctly. Send Claude this message."
node -e 'const fs=require("fs"),f="../js/config.js",s=fs.readFileSync(f,"utf8"),n=s.replace(/SYNC = \{ url: \x27[^\x27]*\x27 \}/,`SYNC = { url: \x27${process.argv[1]}\x27 }`);if(!n.includes(process.argv[1]))process.exit(1);fs.writeFileSync(f,n)' "$URL" || stop "js/config.js could not be changed."
say "Done. Sign-in is on. Now publish it:"
cat <<T
cd "$(cd .. && pwd)"
git add -A
git commit -m "Google sign-in switched on"
git push
T
