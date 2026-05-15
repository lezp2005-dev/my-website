# MotoElite — Product Requirements (PRD)

## Original Problem Statement
Premium Malaysian motorcycle browsing platform fully in Bahasa Melayu. Minimalist luxury black-and-white theme inspired by Apple/Tesla. 3 categories (Bawah 250cc, 250cc Ke Atas, Elektrik). Each motorcycle card shows only image/model/brand. Detail page with gallery, full specs (engine, hp, fuel tank, transmission, seat height, weight, ABS, colors), cash price, monthly installment, financing calculator (downpayment + duration → monthly), WhatsApp CTA. Admin dashboard for CRUD with image upload. Search + filters by brand/cc/price/type.

## Architecture
- **Backend**: FastAPI + MongoDB (motor) + JWT auth (Bearer token + httpOnly cookie) + Emergent Object Storage
- **Frontend**: React 19 + React Router v7 + Tailwind + Shadcn UI + Sonner toasts
- **Auth**: JWT custom (admin-only). Admin seeded on startup.

## User Personas
- **Browser**: Casual visitor browsing motorcycles → no login needed
- **Buyer**: Clicks WhatsApp CTA on detail page for inquiry
- **Admin**: Manages catalog (CRUD + image uploads) at `/admin`

## Core Requirements (static)
- Bahasa Melayu UI throughout
- Dark premium aesthetic
- 3 category routes
- Filtering, financing calculator, WhatsApp deep-link
- Admin CRUD with image upload

## Implemented (2026-02)
- ✅ Backend: JWT auth, motorcycle CRUD, brands listing, file upload, image serving
- ✅ 15 seeded motorcycles across 3 categories with realistic specs
- ✅ Homepage: hero, category cards, featured, promotions, financing highlight, why-us, testimonials, contact
- ✅ Catalog page with brand/type/search/price filters
- ✅ Detail page with image gallery, specs table, WhatsApp CTA, financing calculator
- ✅ Admin login + dashboard with add/edit/delete + image upload to Emergent Object Storage
- ✅ Floating WhatsApp button site-wide
- ✅ Premium dark Outfit/Manrope typography, smooth hover animations

## Tested
- 15/15 backend pytest passed
- Frontend homepage, catalog, detail (calc + WA), admin login & dashboard verified

## Backlog (P1/P2)
- P1: Newsletter signup / lead capture form
- P1: SEO meta tags per motorcycle (og:image, structured data)
- P2: Compare 2 motorcycles side-by-side
- P2: Wishlist / save for later
- P2: Admin: image reorder, bulk import via CSV
- P2: Multi-language toggle (BM ↔ EN)
- P2: Analytics dashboard for admin (views per bike, WA click tracking)

## Test Credentials
See `/app/memory/test_credentials.md`
