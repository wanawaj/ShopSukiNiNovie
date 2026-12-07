# ShopSuki Zamboanga Homepage

A desktop-first grocery storefront homepage built with React and Vite. The visual system uses the requested forest green, sage, warm sand, and cream palette with light glass effects and green-to-white gradients.

## Run in VS Code

1. Extract the ZIP file.
2. Open the extracted project folder in VS Code.
3. Open a terminal in that folder and run:

   ```bash
   npm install
   npm run dev
   ```

4. Open the local URL Vite prints in the terminal (usually `http://localhost:5180`).
5. To refresh the ShopSuki listings later, run `npm run import:products` from the project folder.

## Folders

- `src/components/` — homepage, catalog, product pages, and shared UI
- `src/components/cart/` — shopping cart drawer
- `src/hooks/` — persistent cart and favorites state
- `src/data/` — homepage data and department/category mappings
- `src/styles/` — global styles and responsive layout
- `scripts/` — product catalog importer
- `public/data/` — imported product catalog JSON
- `public/images/` — ShopSuki logo artwork
- `dist/` — production build output

The ZIP includes 16,380 ShopSuki Zamboanga products with 18,121 variants. The import command reads the public product feed page by page and refreshes names, brands, categories, prices, availability, variants, option labels, and any seller description included in the feed. Product images load from ShopSuki's image CDN; the ZIP does not bundle thousands of image files locally.

## Shopping interactions

- The header search and catalog search stay in sync.
- Product cards can be added to the cart or saved to favorites.
- Cart contents and favorites persist in the browser on that computer.
- The cart drawer opens above the page header and has an expand/restore control for a wider two-column view of cart items.
- The cart supports quantity changes and shows a subtotal. The checkout button is a prototype notice; checkout, accounts, and order submission have not been connected yet.
- Product image or title opens its own `/products/<handle>` page. Products with variants show their applicable options and prices, a gallery, quantity controls, availability, and related products. Selecting a variant updates the page URL with its variant ID.
- The product page shows the running total for the selected quantity, and cart rows show each item's extended total as quantities change.
- Product descriptions appear below the purchase panel in the right column. The page uses description text in the local catalog when present, then tries the public ShopSuki product listing. Ingredients, nutrition, storage, health, or expiry details are only shown when supplied by the seller; otherwise the page links to that product's ShopSuki listing.
- The catalog navigation opens a department menu based on the ShopSuki categories. Selecting a department or subcategory opens the catalog with matching products. The catalog's brand, category, price, and size filters appear only when applicable to the current results.

## Homepage update

- The desktop homepage puts “Our Top Categories” before its featured aisles: Your favorites, Everyday favorites, Christmas essentials, Christmas decor & accessories, Suki Sulit Deals, Best selling products, New products, and Exclusive products.
- “Browse all products” opens a full department menu. Selecting a department, category, or Suki Savings opens the catalog with the relevant products. The category picker sits level with search above the product cards. Product cards lift gently with a soft sage glow on hover, without tilting or changing the product image.
- Search fields share the same border and focus treatment. The catalog has dynamic brand, category, price, and size filters that hide when they do not apply to the selected products.
- Key actions such as Cart and Add are solid bright orange. Secondary controls stay transparent until hover, then turn orange; press feedback uses a darker orange.
- A continuously scrolling, non-interactive ticker includes every product-feed brand plus selected community partners. Brand tiles use representative product photos when available; partner-only names use simple initials instead of official logo files.
- The hero text and item cards have their own entrance animations. The brand strip and top-category cards stay visible while other product sections reveal smoothly as they enter the viewport. The hero item carousel changes at a medium pace. After three card changes, a cursor travels to the demo checkout button, shows hover and press feedback, then displays a success state. The demo does not place an order.
- The cart-runner logo enters and waves whenever the page is opened or refreshed.
- The six top-category cards use photos from their matching product categories, with their “View selection” captions removed.
- Product photos still load from ShopSuki's image CDN; this ZIP does not bundle the thousands of source photos locally.
- Entrance, hover, and press animations respect the browser's reduced-motion preference.
