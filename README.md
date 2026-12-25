# WealthNest — User Manual

**Track. Invest. Grow.**  
WealthNest is a **private, offline-first personal investment tracker** built by VISIRA. Everything you record stays directly on your device — there are no bank connections, no logins, no ads, and no cloud servers.

---

## Table of Contents

1. [Getting Started](#1-getting-started)
2. [Home Screen](#2-home-screen)
3. [Portfolio Screen](#3-portfolio-screen)
4. [Adding an Investment](#4-adding-an-investment)
5. [Transactions Screen](#5-transactions-screen)
6. [Transaction Details (Edit, Duplicate, Delete, Share)](#6-transaction-details)
7. [Settings (Reminders, Backup, CSV, App Lock)](#7-settings)
8. [Using the Calendar & Date Picker](#8-using-the-calendar--date-picker)
9. [Data Safety, Privacy & Backups](#9-data-safety-privacy--backups)
10. [Installing on Your Phone (PWA)](#10-installing-on-your-phone-pwa)
11. [Frequently Asked Questions (FAQ)](#11-frequently-asked-questions)
12. [For Developers (Run Locally, Tests & Hosting)](#12-for-developers)

---

## 1. Getting Started

When you open WealthNest for the first time, you will see the **Welcome** screen:
- Tap **Get started** to enter your dashboard.
- No account or internet connection is required after the first load.
- Tap the **pencil icon** next to `Hi, Investor` on Home anytime to set your own display name.

> **Tip:** Since WealthNest stores data locally in your browser or installed app, download a JSON backup from **Settings → Device Backup** after adding important entries.

---

## 2. Home Screen

Your daily overview at a glance:

- **Portfolio Value card:**
  - Shows your total recorded portfolio value, **Total invested**, and **Next due date**.
  - Tap the **eye icon** to mask/unmask all amounts for privacy in public places.
- **Asset allocation:**
  - Shows a color-coded bar across 4 asset groups:
    - **Market** (Emerald) — Stocks, Mutual Fund, Crypto
    - **Fixed Income** (Sky Blue) — Fixed Deposit, Recurring Deposit, PPF, EPFO, Bonds, NPS
    - **Real Assets** (Indigo) — Gold / Silver, Real Estate
    - **Insurance** (Amber) — LIC
  - Any empty group is subtly dimmed and shows **Tap to add** — tap it to go straight to **Add Investment**.
  - Tap **View all** to open the **Portfolio** tab.
- **Monthly net worth:**
  - Displays recorded monthly snapshots comparing invested vs. current value.
  - Tap **Update valuation** to record a new snapshot for the month.
- **Upcoming due dates:**
  - Shows up to **4** upcoming or overdue items on Home (`Upcoming` in soft amber, `Overdue` in soft red).
  - If you have more than 4 due dates, tap **See all (N)** to expand the rest right in place (and **Show less** to collapse).

---

## 3. Portfolio Screen

Explore your holdings grouped by asset class:

- **Filter pills:** Swipe horizontally across **All**, **Market**, **Fixed Income**, **Real Assets**, and **Insurance** to filter the view.
- **Interactive Donut Chart:** Tap any slice or legend row to focus that group. The active slice lifts with a subtle highlight while other slices dim, and the center updates to that group's total. Tap **All** to reset.
- **Category Detail Screens:** Tap any category row (Stocks, Mutual Fund, FD, RD, PPF, EPFO, LIC, etc.) to view grouped holdings, accounts, or policies:
  - **Sticky Search & Sort:** On Stocks, Mutual Fund, LIC, FD, RD, PPF, and EPFO, the search bar stays pinned at the top while scrolling. Use the compact dropdown beside it to sort **A–Z** or **Highest Value**.
  - **Open vs. Closed:** Zero-balance funds, closed accounts, and matured/fully-withdrawn LIC policies automatically tuck into a collapsible **Closed** section at the bottom.
  - **Edit from Detail View:** Tap any holding, account, or policy to inspect its transactions and tap the pencil icon to edit any entry directly.

---

## 4. Adding an Investment

Tap the center **`+ Add`** button in the bottom navigation bar.

Categories are organized into the same 4 groups as **Home** and **Portfolio**:
- **Market:** Stocks, Mutual Fund, Crypto
- **Fixed Income:** Recurring Deposit, Fixed Deposit, PPF, EPFO, Bonds, NPS
- **Real Assets:** Gold / Silver, Real Estate
- **Insurance:** LIC

### Helpful Form Features
- **Stocks Basket:** Record multiple stock buy, sell, or dividend rows in a single transaction, with shared charges allocated automatically across the basket.
- **Mutual Funds:** Enter **Amount** and either **NAV** or **Units** — WealthNest calculates the missing value automatically.
- **FD / RD / PPF / EPFO:** Tracks deposits, contributions, interest, and partial/full withdrawals per account. Deposit projections use simple-interest assumptions for illustration only (not guaranteed bank balances).
- **LIC:** Supports **Premium**, **Maturity**, and **Withdrawal** (Partial or Full) transactions. Total Premium Paid excludes maturity and withdrawal payouts.

---

## 5. Transactions Screen

Browse, search, and filter every recorded entry month by month:

- **Summary Card:** Displays total matching transactions, **Net cash flow**, date range, and 3 bordered tiles for **INVESTED**, **INCOME**, and **WITHDRAWALS**.
- **Search Bar:** Search by fund name, ticker, bank, folio, account, or category. Tap the **`×`** button inside the search bar to clear instantly.
- **Type Chips:** Tap **All**, **Buy**, **Sell**, **SIP**, **Lumpsum**, **Dividends**, **Deposit**, **Contribution**, **Interest**, **Withdrawal**, **Premium**, **Maturity**, or **Rent**.
- **Filter Panel:** Tap the funnel button to filter by **Date Range**, **Category**, **Transaction Type**, **Sort By**, or **Flow**. Whenever any filter is active, a red **`×`** button appears next to the funnel button to reset all filters in one tap.
- **Month Navigation:** Use `<` and `>` to step month by month, **or tap the month name** (e.g., `December 2026`) to open the **Month Picker** popover and jump straight to any month and year.

---

## 6. Transaction Details

Tap any row on **Transactions** to open its full details. At the bottom you have 4 quick actions:

- **Edit** (blue) — Open the entry prefilled to update any field.
- **Duplicate** (amber) — Copy the entry into a new transaction with a fresh ID (great for recurring monthly SIPs or deposits).
- **Delete** (red) — Remove the entry, with a brief **Undo** toast at the bottom if tapped by mistake.
- **Share** (green) — Generate a clean shareable image summary of the transaction.

---

## 7. Settings

Manage reminders, backups, exports, and app lock:

- **Reminders:** Add, edit, complete, or delete upcoming due dates (monthly, quarterly, yearly, or one-time). Reminders appear inside the app — they do not create transactions automatically or send background push notifications.
- **Device Backup:**
  - **Download JSON backup** to save a full snapshot of your local data.
  - **Restore JSON backup** to bring back a saved file. *(Restoring replaces current local data — always back up first.)*
- **Export CSV:** Filter by date range, category, and transaction type to download a spreadsheet-ready CSV report. *(CSV files are for reporting only and cannot be restored into WealthNest.)*
- **Security — App Lock:** Enable a **4-digit PIN** to show the **Unlock WealthNest** privacy screen when opening the app. *(Note: the PIN is a privacy screen — it does not encrypt stored data or backup files.)*
- **About:** View app version, install WealthNest on your device, and review privacy info.
- **Data & Privacy — Clear Local Data:** Permanently removes all WealthNest data stored on this device. **Download a backup first** — this cannot be undone.

---

## 8. Using the Calendar & Date Picker

- Tap any date field anywhere in the app to open the custom **WealthNest Date Picker**.
- Use the separate **Month** (`Jan`–`Dec`) and **Year** dropdowns to jump quickly to past or future years (great for recording older FDs, PPF deposits, or policies).
- Use **`‹` / `›`** to step one month at a time, or tap **`Today`** to pick today's date immediately.
- Selected dates are highlighted in solid **Emerald**; today's date has an **Emerald ring**.
- On **Transactions**, tapping the month header (e.g., `December 2026`) opens the matching **Month Picker** popover with a **Year** dropdown, 12-month grid, and **This month** button.

---

## 9. Data Safety, Privacy & Backups

- WealthNest stores all data in **browser `localStorage`** tied to the exact address (hostname + port) you opened.
- Switching browsers, switching devices, clearing site data, or uninstalling without a backup can remove access to your records.
- **Best practice:** Save a **JSON backup** from **Settings → Device Backup** to your phone/cloud drive regularly (for example, once a month).
- Backup JSON files contain private financial information and are **unencrypted** — never commit them to a public GitHub repository.

---

## 10. Installing on Your Phone (PWA)

Once hosted over HTTPS (such as GitHub Pages):
- **Android (Chrome):** Open the site → tap **Install App** inside **Settings → About** (or Chrome menu **`⋮` → Add to Home screen / Install app**).
- **iPhone / iPad (Safari):** Open the site → tap **Share** → **Add to Home Screen**.
- After an update is published, open WealthNest online once, close all open tabs, and reopen the app to load the latest version.

---

## 11. Frequently Asked Questions

**Does WealthNest fetch live stock or mutual fund prices?**  
No. WealthNest is strictly manual and offline-first. You control every transaction and valuation snapshot.

**Will my data sync between my phone and laptop?**  
No — there is no cloud account. To move data to another device, download a **JSON backup** on the first device and **Restore** it on the second.

**What if I forget my 4-digit App Lock PIN?**  
Because the PIN is stored locally with no recovery server, clearing browser site data resets the lock (and removes local data unless you have a JSON backup).

**Why do two devices show different versions?**  
As an offline-capable PWA, your phone may cache an older build until refreshed online. Close the app completely and reopen it while connected to the internet to pull the latest version.

---

## 12. For Developers

Built with vanilla HTML, CSS, and ES modules — **no React, Tailwind, or bundler required**.

### Run locally
Do not open `wealthnest-app.html` directly via `file://`. Serve the folder over `localhost`:

```powershell
# Windows (recommended)
.\serve-wealthnest.ps1
```

Or with Python:

```sh
python -m http.server 8000
```

### Run tests
Uses Node.js's built-in test runner (`node --test`):

```sh
npm test
```

### Project structure
- `index.html` — PWA entry point.
- `wealthnest-app.html` — App shell linking stylesheets and ES modules.
- `offline.html` — Offline fallback page.
- `css/tokens.css`, `css/styles.css` — Fonts, design tokens, layout, animations, and responsive rules.
- `js/app.js` — State, routing, render loop, and event coordination.
- `js/formatters.js` — Shared escaping, INR currency, and date helpers.
- `js/components/` — `date-picker.js` (date & month popovers), `dialogs.js` (modals & undo toast).
- `js/screens/` — `welcome.js`, `home.js`, `portfolio.js`, `add.js`, `category-detail.js`, `forms.js`, `transactions.js`, `settings.js`.
- `js/icons.js` — Centralized SVG icon registry and master logo reference.
- `js/calculations.js`, `js/category-fields.js`, `js/reminders.js` — Core financial logic and schedules.
- `js/backup.js`, `js/legacy-import.js`, `js/backup-folder.js` — JSON/CSV backup, restore, and migration.
- `js/pwa.js`, `js/service-worker.js`, `service-worker.mjs` — Offline caching and PWA install flow.
- `fonts/` — Bundled `Alata` and `Instrument Sans` fonts.
- `scripts/generate-icons.ps1` — Generates PWA, Apple touch, favicon SVG, and ICO icons from `wealthnest-logo.png`.
- `tests/` — Automated Node.js test suite (72 tests).

### GitHub Pages deployment
`.github/workflows/deploy.yml` publishes a clean static allowlist (`index.html`, `wealthnest-app.html`, `offline.html`, `manifest.webmanifest`, icons/logo, `css/`, `js/`, and `fonts/`) and deliberately excludes any local backup JSON files. Enable **Settings → Pages → Source: GitHub Actions** on your repository to go live automatically on every push to `main`.
