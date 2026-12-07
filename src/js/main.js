import { categories, featuredProducts } from "../data/featured-products.js";

const categoryGrid = document.querySelector("#category-grid");
const productGrid = document.querySelector("#product-grid");

if (categoryGrid) {
  categoryGrid.innerHTML = categories
    .map(
      (category, index) => `
    <a class="category-card category-${category.color}" href="#featured" style="--card-order:${index}">
      <span class="category-detail">${category.detail}</span>
      <span class="category-name">${category.name}</span>
      <span class="category-arrow" aria-hidden="true">View selection</span>
    </a>
  `,
    )
    .join("");
}

if (productGrid) {
  productGrid.innerHTML = featuredProducts
    .map(
      (product) => `
    <article class="product-card">
      <div class="product-visual visual-${product.tint}">
        <span class="product-badge">${product.badge}</span>
        <button class="favorite-button" type="button" aria-label="Save ${product.name} to favorites">♡</button>
        <img src="${product.image}" alt="${product.name}" loading="lazy" />
      </div>
      <div class="product-details">
        <span class="product-brand">${product.brand}</span>
        <h3>${product.name}</h3>
        <div class="product-bottom"><strong>${product.price}</strong><button class="add-button" type="button" aria-label="Add ${product.name} to cart">+</button></div>
      </div>
    </article>
  `,
    )
    .join("");
}
