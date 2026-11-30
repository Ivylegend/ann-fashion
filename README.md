# Ann Levi Creations · Pre-order site

A pre-order storefront for the Jael Collection. Customers pick pieces and sizes, place a pre-order, and pay by bank transfer using their order code as the narration. The owner view counts what to produce.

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

## Before deploying

Orders are saved to `data/store.json` on the server. That works locally but not on serverless hosts such as Vercel, where the file system does not persist. Replace `src/lib/store.ts` with a database (for example Supabase or Postgres) and set a strong `ADMIN_PASSCODE` before going live.
