# SmartBuy AI

**Find the smartest way to shop. Save more with AI.**

SmartBuy AI is a shopping-list optimization platform. Instead of only
comparing the sticker price of one product, it calculates the cheapest way
to buy the whole list after shipping thresholds and tax.

> MVP 0.1 uses clearly labeled demo data. Prices in this version are fictional
> and are not live retailer quotes.

## Run locally

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Test

```bash
npm test
npm run typecheck
npm run build
```

## What works in MVP 0.1

- Product search over a demo catalog
- Shopping list with quantities, saved in the browser
- Multi-store price comparison
- Shopping Basket Optimization algorithm (exhaustive search)
- Shipping fees, free-shipping thresholds, tax, and budget check
- Savings compared with buying everything from one store

## Architecture

```text
app/page.tsx          UI: search, cart, optimized plan
lib/catalog.ts        Demo stores and products
lib/optimizer.ts      Core basket-optimization algorithm
lib/adapters.ts       Retailer adapter interface
lib/types.ts          Shared product/store/cart types
tests/                Optimizer tests
```

Each retailer will be integrated through its own adapter. Only official APIs
or other authorized data sources should be used, following each platform's
developer terms.

Planned data-source order, subject to approval and free-tier terms:

1. Best Buy Developer API
2. eBay Browse API
3. Amazon Creators API
4. Walmart developer/affiliate programs
5. Target and Costco when an authorized route is available

## Roadmap

- [ ] Connect a first real product data source (Best Buy or eBay)
- [ ] Product matching across stores (brand, model, specs, condition)
- [ ] Supabase database for products, price history, and user lists
- [ ] Coupon and student-discount finder
- [ ] Price history and drop alerts
- [ ] AI shopping assistant grounded in real offer data
- [ ] Deploy on Vercel and recruit real testers
- [ ] Chrome extension

## Budget

Initial development budget: $0/month. Next.js, GitHub, Vercel Hobby, and
Supabase Free are the planned starting stack. Paid AI APIs are intentionally
deferred until the core optimizer and real data are reliable.
