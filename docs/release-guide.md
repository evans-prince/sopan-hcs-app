# Releasing Sopan for free

| Device | How people get it | Cost |
|---|---|---|
| iPhone, iPad | Safari > Share > Add to Home Screen | Free |
| Android | Chrome > Install app | Free |
| Windows | Edge or Chrome > Install, or Microsoft Store (below) | Free |
| Mac, Linux, Chromebook | Safari > Add to Dock, or Chrome > Install page as app | Free |
| Apple App Store | Not done: Apple's membership is paid every year | Paid |
| Google Play | Not done: one-time fee, and a test with 12 people for 14 days | Paid |

Updates: push to GitHub as usual. Every installed copy updates itself. The Microsoft Store version also loads the live site.

## Microsoft Store
1. Go to https://storedeveloper.microsoft.com and choose **Individual developer** (free; it asks for a government ID and a selfie).
2. In Partner Center: new product > MSIX or PWA app. Reserve the name.
3. Open **Product identity**. Copy the Package ID, Publisher ID and Publisher display name.
4. Go to https://www.pwabuilder.com, enter `https://princeevans.dev/sopan-hcs-app/`, choose **Package for stores > Windows**, paste the three values and download.
5. Upload the `.msixbundle` file in Partner Center. Category: Education. Price: Free. Privacy page: `https://princeevans.dev/sopan-hcs-app/privacy.html`.
6. Description: say plainly that it is **not an official app** and is not run by HPSC. Do not use HPSC's logo or a government emblem.
7. Submit and wait for the review.
