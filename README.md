# Samul Bikers POS

Point-of-sale, inventory, staff and reporting app for Samul Bikers, built with TanStack Start and Supabase.

## Development

You need Node.js and bun (or npm).

```sh
bun install
cp .env.example .env.local
bun run dev
```

Fill `.env.local` from the Supabase project settings:

```sh
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_<key>
```

## Deploy

Vite inlines `VITE_*` values at build time, so `.env.local` must exist while you build —
without it the bundled app cannot reach Supabase and sign-in fails with
"Supabase is not configured". The production build now stops with an explicit error when those
values are missing.

```sh
npm run build
npx wrangler deploy --config .output/server/wrangler.json --name samul-bikers-pos
```

The live app is `https://samul-bikers-pos.samulbikers.workers.dev`. Always pass
`--name samul-bikers-pos`: the build auto-generates `samulbikers-samul-bikers-pos`, which is a
different worker and would leave the live URL serving the old code.

## Database

All business data lives in Supabase. Schema changes belong in `supabase/migrations/`.

To apply migrations:

```sh
supabase login
supabase link --project-ref <project-ref>
supabase db push
```

You can also paste the migration SQL into the Supabase SQL editor.

The app uses:

- `products`, `categories` for the website catalogue and POS.
- `pos_customers`, `pos_sales`, `pos_sale_items` for receipts.
- `pos_expenses`, `pos_suppliers`, `pos_purchase_orders` for operations.
- `pos_inventory_movements` for stock audit history.
- `pos_branches` and `pos_staff_accounts` for branch logins. Staff PINs are hashed and only exposed through the `pos_staff_*` RPCs.

## Install as an app (PWA)

Samul Bikers ships as an installable PWA. The **Install** control appears on the login screen, in the top bar and in the sidebar. Installing adds the POS to the home screen, app list or desktop and opens it in a standalone window.

The manifest is at `public/manifest.webmanifest`; the service worker is `public/sw.js` and is registered only in production builds. Icons, `favicon.ico`, `favicon.png` and `apple-touch-icon.png` are generated from `src/assets/samul-bikers-logo.png`.

## M-Pesa payments (PayHero)

M-Pesa sales open a payment dialog with two options:

- **Prompt customer** — enter the customer’s M-Pesa number and PayHero opens the Lipwa checkout in a popup. On success the sale is recorded, a payment reference is stored, and the receipt prints and downloads automatically. On failure the dialog shows “Payment Failed! Please Try Again.” and the POS invoice stays unpaid.
- **Manual pay** — enter the customer’s M-Pesa reference code and issue the receipt manually.

PayHero settings default to the shop’s Lipwa link and channel ID and can be overridden with `VITE_PAYHERO_PAYMENT_URL` and `VITE_PAYHERO_CHANNEL_ID` in `.env.local`.

## Barcode scanners & thermal printers

The till accepts standard USB/Bluetooth **keyboard-wedge (HID)** barcode scanners and **58 mm / 80 mm ESC/POS direct thermal** receipt printers.

### Barcode scanners

- Scanners must be set to keyboard-wedge mode with an **Enter** suffix. No driver or browser extension is needed.
- Store the barcode in each product's **SKU / barcode** field. Scanning matches SKU, slug, product ID or title, ignores case and spaces/hyphens, and tolerates leading zeros on EAN/UPC codes.
- The scan box on **Point of sale** is focused automatically. If focus moves away (for example after tapping a product tile), the POS still captures the next scan on the page. A short confirmation beep sounds on success and a low double beep on an unknown code; turn this off under **Settings → Receipt & tax → Scanner beep**.

### Thermal printers

- Install the printer with its Windows/Android driver, then print a receipt once and select it as the browser's default printer. In Chrome or Edge, enable **kiosk printing** (`--kiosk-printing`) to skip the print dialog for one-tap receipts.
- Set the receipt print size under **Settings → Receipt & tax → Receipt printer**: 80 mm or 58 mm thermal roll, or A5/A4 for a sheet printer. Receipts and Z reports are rendered for that size with monospace text and no background colours, and each receipt is forced onto a single page so it never splits.
- Use **Print test page** to confirm alignment, text width and barcode quality before going live.
- Every printed receipt includes a Code 128 barcode of the receipt number, so it can be scanned later for returns or lookups.

## Sign-in

Staff sign in with a username and 4-digit PIN. Accounts are verified against the Supabase `pos_staff_accounts` table through the `pos_staff_login` RPC.

Every user can open **Settings → My profile** to update their own display name, username and 4-digit sign-in PIN (the current PIN is required). The owner account is `acct-owner`.

| Role | Username | PIN |
| --- | --- | --- |
| Branch Manager | `Samul2019` | `2019` |

Create, edit, reset or remove cashier and manager logins from **Staff & users**. PINs are hashed in the database and never returned to the browser.
