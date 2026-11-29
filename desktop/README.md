# Napo ES — Windows apps

One Electron shell, two desktop apps:

| App | Installer | Start menu name |
|---|---|---|
| Napo ES (public site) | `napo-elementary-school.exe` | Napo ES |
| NES Admin (admin panel) | `nes-admin.exe` | NES Admin |

The third desktop app, **NES Dev**, is built from its own repository
(`saducasjeaboo/nes-dev-app`) with the same shell, because the Developer Panel
ships separately.

## What the shell does

- Loads the live site in the bundled Chromium, so sessions, uploads and the
  service worker behave exactly as they do in a browser.
- Gives each app its own cookie jar (`persist:nes-public`, `persist:nes-admin`),
  so signing in to the admin panel never signs the public app in.
- Opens every link that is not the school's own site in the visitor's normal
  browser — that is where their GitHub, Google and Microsoft sessions live.
- Shows the app's own "No connection" page with a **Try again** button instead
  of Chrome's error page.
- Adds a **Home** item, zoom controls and an **About** box, and remembers the
  last window size per app.

## Build it locally

```bash
cd desktop
npm install
npm run dist:public     # dist/public/napo-elementary-school.exe
npm run dist:admin      # dist/admin/nes-admin.exe
```

`scripts/prepare.js` copies `src/targets/<name>.json` to `src/app-config.json`
before electron-builder runs, so each installer contains exactly one target.

## Automated builds

`.github/workflows/apps.yml` builds the Android and Windows apps on every push
to `main` (or by hand from the Actions tab) and publishes one release,
`app-v<run_number>`, containing:

- `napo-elementary-school.apk`
- `napo-elementary-school.exe`
- `nes-admin.apk`
- `nes-admin.exe`
- `assetlinks.json`

Both platforms share the release on purpose: the site's download links use
`releases/latest/download/<file>`, and GitHub's "latest" is one release.

The Windows installers are not code-signed with a paid certificate, so Windows
SmartScreen may ask for **More info → Run anyway** the first time.
