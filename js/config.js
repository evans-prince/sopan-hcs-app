// The app maker's public details. Everyone can see these. Leave a value empty ('') and its button stays hidden.
export const MAKER = {
  email: 'princeevans.apps@gmail.com',   // mistake reports go here, for example 'sopan.app@gmail.com'. Use a separate address, not a personal one.
  upiId: 'princeevans@ptyes',   // optional donations, for example 'yourname@okbank'. It must not contain a phone number.
  upiName: 'Prince', // the name shown in the payer's UPI app, for example 'Prince'
};

// Sign-in and sync (update 35). Paste the address that Cloudflare gives you, for example 'https://sopan-sync.yourname.workers.dev' (no slash at the end).
// While it is empty, sign-in stays hidden and the app keeps everything on the device. Setup steps: server/README.md
export const SYNC = { url: '' };
