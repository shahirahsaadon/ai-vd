# Site DNA: LG Subscribe Malaysia storefront (Nurul Jannah)

Source: https://nuruljannah-lg-subscribe-r4w0.netlify.app/ (scraped 2026-12-17).
A reusable blueprint: copy this to clone the look, structure and sales logic for another agent or brand.

## 1. Essence

| Gene | Value |
|---|---|
| Type | Single-agent affiliate storefront for a subscription catalog (not a checkout shop) |
| Offer | Appliances on monthly subscription: no upfront purchase, 5 or 7 year plans |
| Conversion goal | Visitor builds a price, then taps **WhatsApp the manager** with a prefilled message |
| Voice | Bahasa Melayu, warm, first person ("Jannah akan sahkan..."), short plain sentences |
| Trust stance | Honest hedging: "tertakluk kepada kelulusan dan perjanjian", "Jannah akan sahkan" |
| Personality | Clean, corporate-premium, rounded, lots of white space; the agent's face is the brand |

## 2. Visual genes

**Palette**
- Primary (CTA, success): `#128C4A` green
- Accent / links / promo highlights: `#A50034` LG magenta-red
- Body text and secondary: `#5F6270`
- Heading text and secondary-button text: `#101114`
- Borders: `#E2E2E7`
- Background: `#FFFFFF` (light theme)

**Typography**: Plus Jakarta Sans for everything. Fallback stack: Noto Sans SC, Noto Sans Tamil, system-ui, -apple-system, Segoe UI, sans-serif (Malaysia's three scripts).
Scale: h1 64px, h2 48px, h3 20px, body 18px. H1 is all caps and tagline-shaped.

**Shape and depth**
- Base spacing unit 4px
- Buttons and pills: fully rounded (9999px). Primary = solid green, white text, no shadow. Secondary = white, `#101114` text, 1px `#E2E2E7` border
- Cards: white, 16px radius, 1px `#E2E2E7` border
- One elevation token: `0 20px 25px -5px rgba(0,0,0,.1), 0 8px 10px -6px rgba(0,0,0,.1)`
- Icons: Lucide line icons (2px stroke, `#101114`)

**Imagery**: real photography only: LG Twin Towers day and night, a brand store, a home lifestyle shot, product cut-outs on white, a portrait of the manager. Credit line under the gallery. OG image is the showroom photo.

## 3. Page skeleton (home, top to bottom)

1. **Hero**: all-caps tagline ("INOVASI GLOBAL. TEKNOLOGI KOREA. DIREKA UNTUK GAYA HIDUP ANDA."), one-line subtitle, 2 CTAs (browse products, learn about LG Subscribe), HQ photo with brand-store photo inset, "scroll down" cue.
2. **Pengalaman LG**: 3-slide story (global HQ, Malaysia store, lifestyle), each with a headline stat (countries served, number of stores in Malaysia).
3. **Value pitch**: one h2 plus 3 CTAs (products, promotions, WhatsApp), then 6 benefit tiles: up to 88% OFF, Zero Deposit, delivery and installation, service, warranty, flexible monthly plan. Followed by a disclaimer line.
4. **Category grid**: 7 image cards with product counts (water purifier, fridge, washer and dryer, WashTower, air conditioner, air purifier, TV). Each links to `/products?cat=<key>`.
5. **Promotions**: 3 cards, each with a big badge (`88% OFF`, `RM10 OFF`, `50% OFF`), validity dates, a plain-language rule and a "Kira harga anda · N produk" link.
6. **Featured products**: 12 cards. Each has a promo badge, product image, model number, name, spec line, 2 bullet features, "dari **RMxx**/bulan", struck-through regular price plus promo duration, "Lihat butiran", and a WhatsApp button.
7. **Manager block**: portrait, name and title, short promise, 3 numbered steps (choose and calculate, WhatsApp, LG delivers and installs), WhatsApp CTA.

Routes: `/`, `/products` (filters `?cat=`, `?promo=1`), `/product/<slug>`, `/promotions`, `/about`.

## 4. Component DNA

**Product card**
`badge? -> image -> model no. -> name (h3, links to detail) -> spec -> 2 feature bullets -> "dari RMx/bulan" -> "Harga biasa RMy · first N bulan" -> [Lihat butiran] [WhatsApp]`
Badge variants: `NN% OFF`, `Jimat RMxx/bln`, `Baharu`.

**Promo card**: badge, h3 headline, validity line, rule paragraph, calculator link with eligible-product count.

**WhatsApp deep link** (the core conversion mechanism): `https://wa.me/<number>?text=<urlencoded message>` where the message is generated per product:
```
Hello, I am interested in LG Subscribe.

Product: <name>
Model: <model no.>
Plan: <years>, <service type>
Promotional Monthly Payment: RMx/month for the first N months, then RMy/month
   (or: RMx/month for the whole contract / RMx/month (no active promotion))

I would like to know more about the subscription and application process.

(Preferred language: Bahasa Melayu)
```
The lead arrives pre-qualified with product, plan and the price the customer saw.

## 5. Data model (inferred)

```
Product  { slug, model, name, category, spec, features[2], image,
           plan { years: 5|7, service: self | regular-12m | regular-24m | combined-6/12m | full-warranty-no-service },
           price { regular, promo?: { amount, months | "whole-contract" }, promoId? } }
Promo    { id, badge, title, validFrom, validTo, rule, eligibleCount }
Category { key, label, count, image }
```
Pricing logic seen on the page:
- Promo A: about 88% off the monthly fee for the first 6, 8 or 12 months (varies by product and plan), then regular price. Some products instead get a flat RM5, RM14 or RM20 off for the whole contract.
- Combo: RM10 off per product per month when subscribing to 2 or more products.
- Percent promo: 50% off months 1 to 9 for selected products.
- A product with no promo shows the plain price and says "no active promotion".

## 6. Content and compliance patterns
- Every benefit claim is qualified ("berbeza mengikut produk dan pelan").
- Promo validity dates are always printed.
- Photo credits and copyright notice for LG imagery.
- Contact is only via WhatsApp: there is no cart, login or payment.

## 7. How to reuse this DNA
1. Swap brand tokens: primary, accent, font and hero photography.
2. Swap the catalog: fill the Product, Promo and Category data.
3. Keep the invariants: pill buttons, 16px cards, per-product WhatsApp message, promo badge plus validity, manager block with a 3-step flow.
4. Keep the language policy: one primary language, with the font stack ready for others.

## 8. Not captured
This is from the home page only. `/products`, `/product/<slug>`, `/promotions` and `/about` were not crawled, so the price calculator, filters and detail layout are inferred from links and card text. Measured values (colors, sizes) come from the scraped computed styles. Extend this file after a crawl of those routes if you need pixel-level fidelity.
