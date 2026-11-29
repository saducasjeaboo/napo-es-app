# Napo ES — apps for Android and Windows

Build configuration for the **Napo Elementary School** apps:

| App | Package | Download assets |
|---|---|---|
| Napo ES (public site) | `je.site.napoelementaryschool.twa` | `napo-elementary-school.apk`, `napo-elementary-school.exe` |
| NES Admin (admin panel) | `je.site.napoelementaryschool.admin` | `nes-admin.apk`, `nes-admin.exe` |

Both are Trusted Web Activities: a thin native shell around
`https://napoelementaryschool.site.je` using the visitor's own Chrome engine, so
the site's service worker keeps working (visited pages stay readable offline,
and `offline.php` / `admin/offline.php` show when nothing is cached).

Minimum Android version: 7.0 (API 24), required by `androidx.browser` 2.7.4.

## Download links

Stable — always the newest release:

- https://github.com/saducasjeaboo/napo-es-app/releases/latest/download/napo-elementary-school.apk
- https://github.com/saducasjeaboo/napo-es-app/releases/latest/download/nes-admin.apk
- https://github.com/saducasjeaboo/napo-es-app/releases/latest/download/assetlinks.json

- https://github.com/saducasjeaboo/napo-es-app/releases/latest/download/napo-elementary-school.exe
- https://github.com/saducasjeaboo/napo-es-app/releases/latest/download/nes-admin.exe

The school site's `install.php` and `admin/install-app.php` render these from
`APP_APK_URL`, `APP_WINDOWS_URL` and `APP_ADMIN_*` in `config/config.php`. The
public site never links a file directly: the Install page sends visitors to
`/install/android-download` or `/install/windows-download` first, and only those
pages have the download buttons.

## Desktop (Windows)

`desktop/` is one Electron shell built as two apps: the public site and the
admin panel. NES Dev uses a copy of the same shell in its own repository
(`saducasjeaboo/nes-dev-app`), because the Developer Panel ships separately.

- `desktop/src/main.js` — the shell: loads the live site, gives each app its own
  cookie jar, opens other sites in the normal browser, and shows its own
  "No connection" page with a retry button.
- `desktop/src/targets/*.json` — one JSON file per app (URL, window title,
  colours, cookie partition).
- `desktop/scripts/prepare.js` — copies the chosen target to
  `src/app-config.json` before electron-builder runs, so each installer carries
  exactly one app.
- `desktop/build/*.yml` — electron-builder config per app, including the exact
  `artifactName` the site's download links expect.

Build locally with `cd desktop && npm install && npm run dist:public` (or
`dist:admin`). The installers land in `desktop/dist/<target>/` and are build
output, never committed.

iOS is still to come; `APP_IOS_URL` points at a file that does not exist yet.

## Icons

The seal keeps a safe margin on every icon so no launcher mask clips it:

| File | Use |
|---|---|
| `assets/icon-maskable-512.png` | Android adaptive/launcher icon (white background, seal at 70%) |
| `assets/icon-512.png` | Any-purpose manifest icon |
| `assets/icon-windows.png` | Future Windows build — transparent background, circular seal only |

The site generates the same padding for its PWA icons
(`assets/images/icon-maskable-512.png`, `icon-maskable-192.png`,
`apple-touch-icon.png`) and for the transparent desktop icon
(`icon-windows.png`).

## How a build happens

`.github/workflows/apps.yml` runs on every push to `main` and on demand, in
three jobs:

1. **android** (Ubuntu) — installs JDK 17 + the Android SDK, builds both TWAs
   with Bubblewrap using the release keystore from repo secrets, and prints the
   signing SHA-256.
2. **windows** (Windows) — `npm ci` in `desktop/`, then electron-builder for
   both apps, producing the two NSIS installers.
3. **release** — collects whatever the two jobs produced and attaches
   `napo-elementary-school.apk`, `napo-elementary-school.exe`, `nes-admin.apk`,
   `nes-admin.exe` and `assetlinks.json` to one release tagged
   `app-v<run_number>` (marked latest).

Both platforms share a single release on purpose: every download link on the
site uses `releases/latest/download/<file>`, and GitHub's "latest" is one
release, so a separate Windows release would hide the APKs from those links.

The Windows installers are not code-signed with a paid certificate, so
SmartScreen may offer **More info → Run anyway** the first time.

### Build-time workarounds

These exist because of how the hosted runner and the school's host behave:

- `android-actions/setup-android` is pinned to `platform-tools`; its default
  package list still asks for `tools`, which no longer exists in the SDK repo.
- Bubblewrap only accepts an SDK that has a `tools` or `bin` folder at its root,
  so the workflow symlinks `$ANDROID_HOME/bin` to the versioned `cmdline-tools`.
- Bubblewrap reads the version name from the manifest's `appVersion` key and
  blocks on a prompt unless it equals the current `appVersionCode`; the workflow
  writes both from the run number and answers the "regenerate project?" prompt.
- The icon and web-manifest URLs point at copies in `assets/`, because the school
  host answers automated requests with its `aes.js` challenge page instead of the
  file. Chrome still reads the real `/manifest.json` from the site at runtime.
  If the site's manifest changes materially (name, colours, start URL), copy the
  new file into `assets/` again.

## Required secrets

| Secret | Meaning |
|---|---|
| `ANDROID_KEYSTORE_B64` | base64 of `android.keystore` |
| `KEYSTORE_PASSWORD` | keystore password |
| `KEY_PASSWORD` | key password (same value) |
| `KEY_ALIAS` | key alias (`napo`) |

Losing the keystore means Android refuses to install an update over an existing
install (signature mismatch) — back it up.

## Signing certificate

SHA-256: `F6:CE:D3:AF:75:FE:5A:76:07:FE:9A:B2:3B:99:0E:CC:33:B9:9A:D6:90:BE:AD:45:21:B0:78:54:6B:4E:9C:53`

## Site verification (removes the address bar)

Upload the release's `assetlinks.json` to
`https://napoelementaryschool.site.je/.well-known/assetlinks.json`. It lists both
package names with the fingerprint above. Until it is uploaded the apps work but
show Chrome's address bar inside the app.
