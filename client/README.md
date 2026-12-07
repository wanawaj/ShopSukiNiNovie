# ShopSuki Zamboanga · desktop home

A desktop first storefront home page concept that adapts the supplied coral and blush UI reference to the ShopSuki Zamboanga grocery store.

## Project structure

- `src/index.html` — semantic page structure
- `src/css/main.css` — design tokens, layout, and responsive styles
- `src/js/main.js` — static category and product card rendering
- `src/data/featured-products.js` — verified homepage product names, prices, and image URLs
- `scripts/build.mjs` — copies the organized source into the static `dist/` output
- `.openai/hosting.json` — private Sites hosting configuration

The featured product names, prices, and photos reference the live Zamboanga ShopSuki storefront. The complete catalog is intentionally a later step; this homepage uses a small selection to establish the visual direction first.

## Build

Run `node scripts/build.mjs`, then serve the generated `dist/` folder as static files.
