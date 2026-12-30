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

## GitHub downloads (Windows and Mac)
The files are in `papers-src/release/` (not in Git, because they are over 100 MB each).
1. Push the code first.
2. Publish, with GitHub's own tool:
```
cd /Users/prince/projects/sopan-hcs-app
gh release create v1.0.0 papers-src/release/Sopan-* --title "Sopan 1.0.0" --notes-file docs/release-notes-1.0.0.md
```
Without `gh`: on GitHub open Releases > Draft a new release, tag `v1.0.0`, drag the three files in, paste the notes, publish.

You rarely need a new release: the desktop app shows the live site, so a normal push updates it. Make one only when a file in `desktop/` changes: raise the version in `desktop/package.json`, build again (`desktop/build.mjs`, `rcodesign sign` for the Mac apps, `desktop/installer.nsi` for Windows) and change the tag in `js/config.js`.

## Android APK
1. Open https://www.pwabuilder.com, enter `https://princeevans.dev/sopan-hcs-app/`, then Package for stores > Android > **Other Android** (or All settings).
2. Package ID `dev.princeevans.sopan`, app name `Sopan`, version `1.0.0`, signing key **Create new**, your name. Download the zip.
3. **Keep `signing.keystore` and `signing-key-info.txt` safe and private, never on GitHub.** Without them you cannot update the app later.
4. In the **evans-prince.github.io** repo, add the zip's `assetlinks.json` as `.well-known/assetlinks.json`. If that repo has no `.nojekyll` file, add an empty one. Without this step the app shows a browser bar at the top.
5. Rename the APK to `Sopan-Android.apk` and add it: `gh release upload v1.0.0 Sopan-Android.apk`
6. In `js/config.js` set `android: true`, commit and push.
Google is bringing in checks for apps installed outside its store during 2027, so this file may stop installing on new phones unless you register as a developer.

## Microsoft Store
1. Go to https://storedeveloper.microsoft.com and choose **Individual developer** (free; it asks for a government ID and a selfie).
2. In Partner Center: new product > MSIX or PWA app. Reserve the name.
3. Open **Product identity**. Copy the Package ID, Publisher ID and Publisher display name.
4. Go to https://www.pwabuilder.com, enter `https://princeevans.dev/sopan-hcs-app/`, choose **Package for stores > Windows**, paste the three values and download.
5. Upload the `.msixbundle` file in Partner Center. Category: Education. Price: Free. Privacy page: `https://princeevans.dev/sopan-hcs-app/privacy.html`.
6. Description: say plainly that it is **not an official app** and is not run by HPSC. Do not use HPSC's logo or a government emblem.
7. Submit and wait for the review.
