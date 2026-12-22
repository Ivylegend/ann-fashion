# Ann Levi Creations · Pre-order site

A pre-order storefront for the Jael Collection. Customers pick pieces and pick or type a size, then place a pre-order that opens WhatsApp with the message already written. The owner view counts what to produce.

Built with Next.js 16, TypeScript, Tailwind CSS v4 and Framer Motion.

## Run locally

```bash
npm install
npm run dev
```

- Shop: http://localhost:3000
- Owner view: http://localhost:3000/admin (passcode from `ADMIN_PASSCODE` in `.env.local`, default `annlevi`)

## Where things live

- `src/components/` – storefront sections and the owner dashboard (`admin/`)
- `src/app/api/` – `store` (public catalogue), `orders` (place and look up orders), `admin` (owner actions)
- `src/lib/store.ts` – data storage and the seed catalogue
- `public/products/` – product photos (AI-generated placeholders; swap for real shots)

## Deploying on Vercel

Locally, data is saved to `data/store.json`. Vercel's file system is read-only, so production uses Upstash Redis:

1. In the Vercel project, open **Storage → Create Database → Upstash (Redis)**, create a free database and connect it to this project. This adds `KV_REST_API_URL` and `KV_REST_API_TOKEN`. `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` also work.
2. In **Settings → Environment Variables**, add `ADMIN_PASSCODE` with a strong passcode. The owner view stays locked in production until it is set.
3. Redeploy.

Without a database, the shop still loads and pre-orders still open WhatsApp, but they aren't saved: no order code, nothing in "My orders" or the owner view, and admin changes can't be saved.
