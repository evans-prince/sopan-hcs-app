// Builds the Windows and Mac apps. Run in an empty folder that has icon.ico and icon.icns:
//   npm i electron@45.8.3 @electron/packager electron-builder && node <repo>/desktop/build.mjs
// Then make the Windows installer and sign the Mac apps: see docs/release-guide.md
import { packager } from '@electron/packager'; import path from 'path'; import { fileURLToPath } from 'url'; import fs from 'fs';
const here = path.dirname(fileURLToPath(import.meta.url)), { version } = JSON.parse(fs.readFileSync(path.join(here, 'package.json')));
for (const [platform, arch] of [['win32', 'x64'], ['darwin', 'arm64'], ['darwin', 'x64']]) {
  console.log((await packager({ dir: here, name: 'Sopan', platform, arch, electronVersion: '45.8.3', out: 'out', overwrite: true, asar: true, prune: false, ignore: [/build\.mjs$/], icon: platform === 'win32' ? 'icon.ico' : 'icon.icns', appVersion: version, appCopyright: 'Prince Evans',
    appBundleId: 'dev.princeevans.sopan', appCategoryType: 'public.app-category.education', protocols: [{ name: 'Sopan sign-in', schemes: ['sopan'] }], win32metadata: { CompanyName: 'Prince Evans', FileDescription: 'Sopan', ProductName: 'Sopan' } }))[0]);
}
