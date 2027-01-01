# EduPulse LMS (website and portals)

The public website and the admin, faculty and student portals for EduPulse Academy, Aligarh. Next.js App Router,
TypeScript, Tailwind CSS v4 and shadcn/ui. All data comes from the EduPulse API (the `Edupulse-api` NestJS app).

## Run locally

Requires Node.js 20.9 or newer and npm, and the API running (see its README).

```sh
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL to the API, e.g. http://localhost:34567/api/v1
npm run dev                  # http://localhost:3000
```

## What is where

| Area | Paths | Code |
|---|---|---|
| Public website | `/`, `/courses`, `/courses/<slug>`, `/admissions`, `/aboutus`, `/faculty`, `/gallery`, `/updates`, `/toppers`, `/contact`, `/pamphlet` | `src/app/*`, `src/components/*` |
| Sign-in and accounts | `/login`, `/register`, `/forgot-password`, `/set-password`, `/verify-email` | `src/app/*`, `src/lib/auth.tsx` |
| Admin portal | `/admin/*` (head office and branch admins) | `src/app/admin`, `src/components/admin` |
| Faculty portal | `/teach/*` | `src/app/teach`, `src/components/teach` |
| Student portal | `/student/*` | `src/app/student`, `src/components/student` |

Website text, images, updates, pamphlets, the gallery, the About page and contact details are edited in
**Admin → Website** and stored in the API (`website_content`). The values in `src/lib/site-sections.ts`,
`src/lib/site-pages.ts` and `src/lib/pamphlets.ts` are the defaults shown until a section is published.
Pamphlets, updates and banner lines can be given a "show until" date and disappear by themselves after it.

## Environment

See `.env.example`: `NEXT_PUBLIC_API_URL` (required), `NEXT_PUBLIC_SITE_URL` (the public address, for the sitemap,
canonical links and social previews), and optional Google Analytics and Search Console settings. Only the
production address is indexed by search engines and tracked by Analytics; staging and local copies are not.

## Checks and production

```sh
npm run lint
npm run typecheck
npm run build
npm start
```

## Add components

```sh
npx shadcn@latest add card input label
```

Components live in `src/components/ui`; theme tokens are in `src/app/globals.css`. The `@/*` alias points to `src/*`.

Documentation: [Next.js](https://nextjs.org/docs), [shadcn/ui](https://ui.shadcn.com/docs).
