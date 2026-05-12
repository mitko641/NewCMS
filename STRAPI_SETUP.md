# Strapi CMS setup

This workspace now has a local Strapi CMS in [cms](C:\Users\dimitar.dimitrov\OneDrive - Benedictuspoort\Documents\Playground\cms) and a sample Next.js integration page at [app/cms/page.tsx](C:\Users\dimitar.dimitrov\OneDrive - Benedictuspoort\Documents\Playground\app\cms\page.tsx).

## What was added

- A Strapi 5 project scaffolded on April 27, 2026 with `create-strapi-app@5.43.0`
- A starter `Article` collection type in `cms/src/api/article`
- A Next.js helper in `lib/strapi.ts`
- A preview route at `/cms` that reads `GET /api/articles`
- A frontend env template in `.env.local.example`

## Run it locally

1. In one terminal:

   ```powershell
   cd "C:\Users\dimitar.dimitrov\OneDrive - Benedictuspoort\Documents\Playground\cms"
   npm run develop
   ```

2. Create your first Strapi admin user at `http://localhost:1337/admin`.

3. In another terminal:

   ```powershell
   cd "C:\Users\dimitar.dimitrov\OneDrive - Benedictuspoort\Documents\Playground"
   Copy-Item .env.local.example .env.local -Force
   npm run dev
   ```

4. Open `http://localhost:3000/cms`.

## Make the Article API readable

Choose one of these approaches:

- Public role:
  Go to `Settings -> Users & Permissions Plugin -> Roles -> Public -> Article` and enable `find` and `findOne`.
- API token:
  Go to `Settings -> API Tokens`, create a read-only token, and place it in `.env.local` as `STRAPI_API_TOKEN=...`.

## Create sample content

In Strapi admin:

1. Open `Content-Type Builder` and confirm the `Article` type exists.
2. Go to `Content Manager -> Article`.
3. Create an article with `title`, `excerpt`, and `body`.
4. Publish it.

## Notes

- The frontend expects Strapi at `http://localhost:1337` unless `NEXT_PUBLIC_STRAPI_URL` is changed.
- The `/cms` route is isolated from the existing Supabase-based train admin, so your current flow stays untouched.
- Strapi’s official docs hub for the current major version is [Strapi 5 Documentation](https://docs.strapi.io/).
