# Penny

A static, offline-capable personal expense tracker.

## Publish with GitHub Pages

1. Create a public GitHub repository, for example penny.
2. Extract the ZIP. Use Add file → Upload files and upload all extracted files directly into the repository root. Commit to main. Check that index.html is at the top level.
3. Under Settings → Pages, select Deploy from a branch, choose main and / (root), then Save.
4. Open the URL shown in Pages after deployment, usually https://USERNAME.github.io/penny/.

## Getting started

Open the site online once to cache the app. In Chrome use Install app, or on iPhone use Safari → Share → Add to Home Screen. Choose Start fresh or add your first transaction to clear examples. PKR is the default currency. Settings lets you change the currency label without currency conversion. Amounts support up to two decimal places. Monthly balance equals that month's income minus expenses.

Sign in with your existing Supabase password or choose Sign in by email instead. To change your password, open the cloud status button and select Change password. An internet connection is required to verify access on launch. Copy the sign-in link address from the Supabase email without opening it, then paste it into Penny. A numeric code works if provided. Repeat on each device. Supabase stores the real ledger after sign-in. Offline edits sync on reconnection. Sign-out keeps the device copy. Use a trusted personal device. The bundled Supabase publishable key is public by design. Row-level security restricts access to the verified owner. Use Settings to download a JSON backup and restore it in another browser or installed app. Clearing site data can erase records. Keep backups and CSV exports private and out of GitHub. Scripts on the same origin can access browser storage, so host only trusted projects on that domain.

## Development

Run python3 -m http.server 8000 in this folder and visit http://localhost:8000/. Increment the version in sw.js whenever changing cached files. Close all app tabs after an update and reopen to use the new cache.

Icons by Lucide, distributed with icons-license.txt.
Supabase JS is distributed with supabase-license.txt.
