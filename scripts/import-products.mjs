import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDirectory = path.join(root, "public", "data");
const outputFile = path.join(outputDirectory, "products.json");
const shopUrl = "https://zbga.shopsuki.ph/products.json";
const pageSize = 250;
const maxPages = 500;

function pause(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function fetchPage(page) {
  const url = new URL(shopUrl);
  url.searchParams.set("limit", String(pageSize));
  url.searchParams.set("page", String(page));

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: { accept: "application/json" },
        signal: AbortSignal.timeout(30_000),
      });
      if (!response.ok) {
        throw new Error(`ShopSuki returned HTTP ${response.status} on page ${page}.`);
      }
      const payload = await response.json();
      if (!Array.isArray(payload.products)) {
        throw new Error(`ShopSuki returned an unexpected response on page ${page}.`);
      }
      return payload.products;
    } catch (error) {
      if (attempt === 3) throw error;
      console.warn(`Page ${page} failed (${attempt}/3). Retrying in ${attempt * 1000} ms.`);
      await pause(attempt * 1000);
    }
  }
  return [];
}

function cleanProduct(product) {
  const variants = (product.variants ?? []).map((variant) => ({
    id: String(variant.id),
    name: variant.title,
    sku: variant.sku ?? "",
    price: Number(variant.price) || 0,
    compareAtPrice: variant.compare_at_price ? Number(variant.compare_at_price) : null,
    available: Boolean(variant.available),
    options: [variant.option1, variant.option2, variant.option3].filter(Boolean),
    image: variant.featured_image?.src ?? null,
  }));

  const images = [...new Set([
    ...(product.images ?? []).map((image) => image.src),
    ...variants.map((variant) => variant.image),
  ].filter(Boolean))];
  const availablePrices = variants.filter((variant) => variant.available).map((variant) => variant.price);
  const prices = variants.map((variant) => variant.price).filter((price) => price > 0);

  return {
    id: String(product.id),
    name: product.title,
    handle: product.handle,
    brand: product.vendor || "ShopSuki",
    category: product.product_type || "Other",
    price: availablePrices.length ? Math.min(...availablePrices) : (prices.length ? Math.min(...prices) : null),
    available: variants.some((variant) => variant.available),
    image: images[0] ?? null,
    images,
    variants,
    description: product.body_html ?? "",
    optionNames: (product.options ?? []).map((option) => option.name).filter(Boolean),
    tags: Array.isArray(product.tags) ? product.tags : [],
    createdAt: product.created_at ?? null,
    url: `https://zbga.shopsuki.ph/products/${product.handle}`,
  };
}

console.log("Importing public product listings from ShopSuki Zamboanga…");
const products = [];
const seenIds = new Set();
let pagesFetched = 0;

for (let page = 1; page <= maxPages; page += 1) {
  const pageProducts = await fetchPage(page);
  pagesFetched = page;
  let added = 0;
  for (const product of pageProducts) {
    const id = String(product.id);
    if (seenIds.has(id)) continue;
    seenIds.add(id);
    products.push(cleanProduct(product));
    added += 1;
  }
  console.log(`Page ${page}: ${added} products added (${products.length} total).`);

  if (!pageProducts.length || !added || pageProducts.length < pageSize) break;
  await pause(300);
}

if (pagesFetched === maxPages && products.length >= pageSize * maxPages) {
  throw new Error(`Stopped at the safety limit of ${maxPages} pages; no output was written.`);
}
if (!products.length) {
  throw new Error("No products were returned, so the existing catalog file was left unchanged.");
}

await mkdir(outputDirectory, { recursive: true });
await writeFile(outputFile, `${JSON.stringify({
  source: "https://zbga.shopsuki.ph/",
  importedAt: new Date().toISOString(),
  pageCount: pagesFetched,
  productCount: products.length,
  products,
}, null, 2)}\n`);
console.log(`Saved ${products.length} products to ${path.relative(root, outputFile)}.`);
