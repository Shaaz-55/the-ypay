# ypay

A wallet, bill-splitting and **group fund manager** — built as the Digital Heroes developer trial task.

## What it does

- **Wallet** — add money, send money to friends, see a running transaction ledger.
- **Split** — create a bill split across a group (equal shares), track who has settled up.
- **Groups & Funds** — create a group and turn on a shared **fund**:
  - Every member contributes a fixed amount per month into a shared pool.
  - A member can borrow up to a set cap from the pool — but only if they have no unpaid loan.
  - They must repay within the deadline. Miss it, and:
    - a **20% penalty** is added to what they owe, automatically, and
    - they're **banned from joining or being added to any other group** until the full balance (principal + penalty) is repaid.
- **Friends** — manage your contacts; banned members are clearly flagged.
- All data persists locally in the browser (`localStorage`) — no backend, no signup, ₹0 cost.

## Tech stack

React 18 + Vite, React Router, lucide-react icons. No backend — state lives in a React Context and is persisted to `localStorage`.

## Run locally

```bash
npm install
npm run dev
```

## Before you deploy

Edit `src/config.js` and fill in your real name and email:

```js
export const DEVELOPER_NAME = "Your Full Name";
export const DEVELOPER_EMAIL = "you@example.com";
```

These appear in the footer of every page, alongside the required "Built for Digital Heroes" button.

## Build

```bash
npm run build
```

Outputs a static site to `dist/` — deployable anywhere static (Vercel, Netlify, GitHub Pages).

## Deploy on Vercel (free)

1. Push this folder to a public GitHub repo.
2. Go to [vercel.com](https://vercel.com), sign in with GitHub (free).
3. "Add New Project" → import the repo → Vercel auto-detects Vite → Deploy.
4. No configuration needed, no card required on the free Hobby plan.
