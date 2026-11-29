# Napo ES apps — Android and Windows

The **Napo Elementary School** website and the **NES Admin** staff panel, each as
its own app. The app shows the live website, so there is nothing to set up and
nothing to update by hand.

## Download

Open the **[latest release](https://github.com/saducasjeaboo/napo-es-app/releases/latest)**
and pick the file for your device:

| Your device | Public school website | Staff admin panel |
|---|---|---|
| Android phone or tablet (7.0 or newer) | `napo-elementary-school.apk` | `nes-admin.apk` |
| Windows 10 / 11 PC | `napo-elementary-school.exe` | `nes-admin.exe` |

Everything is included in that one download page. The extra `assetlinks.json`
file is a verification file for the school's web host — **not** something to
install (see the note for the developer at the end).

## Installing

**Android**

1. Tap the `.apk` file you downloaded.
2. If Android asks, allow installs from this source: **Settings → Apps → Special
   app access → Install unknown apps**, then allow your browser or file manager.
3. Open the app.

To update later, download the newest file and install it over the old app — your
settings and sign-in are kept.

**Windows**

1. Run the `.exe` file you downloaded.
2. If Windows shows *"Windows protected your PC"*, click **More info → Run
   anyway**. The installers are not signed with a paid certificate, so this
   warning is expected the first time.
3. The app opens the live school site.

## Good to know

- Both apps are thin shells around `https://napoelementaryschool.site.je`, using
  the phone's or PC's own built-in browser engine. Pages you have already
  visited stay readable offline; a "No connection" page appears when nothing is
  cached.
- Signing in to the admin panel and to the public site are separate, so both can
  stay signed in at the same time on one computer.
- The link preview, Google Translate, Maps and the rest of the site keep working
  exactly as they do in a browser. Links to other websites open in your normal
  browser.
- Minimum Android version: 7.0 (API 24).

## For the school's developer

**Why one release holds every file.** Every download button on the site uses
`releases/latest/download/<file>`, and GitHub's "latest" is a single release. A
separate Android release would hide the Windows installers from the site and
vice versa, so both platforms are attached to the same tag, `app-v<run_number>`.

**Where the site's buttons come from.** `install.php` and `admin/install-app.php`
build them from `APP_APK_URL`, `APP_WINDOWS_URL` and `APP_ADMIN_*` in
`config/config.php`. Visitors never download a file directly: the Install page
sends them to `/install/android-download` or `/install/windows-download` first.

**The installers.** `desktop/` is one Electron shell built twice — `npm run
dist:public` and `npm run dist:admin`. Always use those scripts: they copy
`src/targets/<name>.json` to `src/app-config.json` before electron-builder runs,
so each installer carries exactly one app. A raw `electron-builder` call ships a
stale target. `desktop/build/*.yml` keeps the `artifactName` the download links
expect, and the Windows icon is the bare circular seal (transparent
background, no white tile).

**The APKs.** `.github/workflows/apps.yml` builds both TWAs on every push to
`main` with Bubblewrap, using the keystore in the repository secrets, then
publishes the release. `android/*/twa-manifest.json` must keep
`"display": "fullscreen"` — that is what removes the address bar, the custom-tab
toolbar and the Android status bar so the app looks like an ordinary app.

**Android verification.** Upload `assetlinks.json` from the release to
`https://napoelementaryschool.site.je/.well-known/assetlinks.json`. It must be
served as **JSON**, not as InfinityFree's `aes.js` challenge page — otherwise
Chrome cannot verify the app and shows a browser toolbar. Check with:

```
curl -s https://napoelementaryschool.site.je/.well-known/assetlinks.json | head -c 20
```

It should start with `[`. Signing SHA-256:
`F6:CE:D3:AF:75:FE:5A:76:07:FE:9A:B2:3B:99:0E:CC:33:B9:9A:D6:90:BE:AD:45:21:B0:78:54:6B:4E:9C:53`

**Secrets and the keystore.** `ANDROID_KEYSTORE_B64`, `KEYSTORE_PASSWORD`,
`KEY_PASSWORD` and `KEY_ALIAS` (`napo`) must stay set. Losing the keystore means
Android refuses to install an update over an existing install — back it up.

**Icons.** All of them are produced by `.tools/icons/make-icons.js` in the site
repository, which also writes the copies under `assets/` that the TWA build
downloads (the school host answers automated requests with its challenge page,
so the build cannot read the icons from the site itself). If the site's
manifest changes materially, copy the new file into `assets/` as well.

**iOS** is still to come; `APP_IOS_URL` points at a file that does not exist yet.
