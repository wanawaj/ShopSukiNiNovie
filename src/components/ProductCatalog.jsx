import { useEffect, useMemo, useRef, useState } from "react";
import { isProductInDepartment } from "../data/departments.js";

const pageSize = 24;
const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

function priceLabel(price) {
  return typeof price === "number" && price > 0 ? peso.format(price) : "See options";
}

function productSizes(product) {
  const values = [product.name, ...(product.variants ?? []).flatMap((variant) => [variant.name, ...(variant.options ?? [])])];
  const matches = values.flatMap((value) => String(value ?? "").match(/\b\d+(?:\.\d+)?\s?(?:kg|g|mg|ml|l|pcs?|ct|pack|sachets?)\b/gi) ?? []);
  return [...new Set(matches.map((value) => value.replace(/\s+/g, "").toLowerCase()))];
}

function FilterSection({ title, children }) {
  return <details className="filter-section" open><summary>{title}</summary><div className="filter-section-content">{children}</div></details>;
}

function FilterChoices({ entries, selected, onToggle, limit = 12 }) {
  const [showAll, setShowAll] = useState(false);
  return <>
    <div className="filter-choice-list">{entries.slice(0, showAll ? undefined : limit).map(([name, count]) => <label className="filter-choice" key={name}>
      <input type="checkbox" checked={selected.has(name)} onChange={() => onToggle(name)} /><span>{name}</span><small>({count})</small>
    </label>)}</div>
    {entries.length > limit && <button className="filter-show-more" type="button" onClick={() => setShowAll((value) => !value)}>{showAll ? "Show less" : `Show ${entries.length - limit} more`}</button>}
  </>;
}

export default function ProductCatalog({ products, query, onQueryChange, onAdd, favorites, onToggleFavorite, onOpenProduct, initialDepartment = "", initialCategory = "" }) {
  const [category, setCategory] = useState(initialCategory || "All products");
  const [department, setDepartment] = useState(initialDepartment);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [activeOption, setActiveOption] = useState(0);
  const [selectedBrands, setSelectedBrands] = useState(new Set());
  const [selectedCategories, setSelectedCategories] = useState(new Set());
  const [selectedSizes, setSelectedSizes] = useState(new Set());
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);
  const categoryMenu = useRef(null);

  useEffect(() => {
    setDepartment(initialDepartment);
    setCategory(initialCategory || "All products");
    setSelectedBrands(new Set());
    setSelectedCategories(new Set());
    setSelectedSizes(new Set());
    setMinPrice("");
    setMaxPrice("");
    setPage(1);
    setActiveOption(0);
  }, [initialDepartment, initialCategory]);

  useEffect(() => {
    if (!categoryOpen) return undefined;
    const closeOutside = (event) => { if (!categoryMenu.current?.contains(event.target)) setCategoryOpen(false); };
    const closeEscape = (event) => { if (event.key === "Escape") setCategoryOpen(false); };
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => { document.removeEventListener("mousedown", closeOutside); document.removeEventListener("keydown", closeEscape); };
  }, [categoryOpen]);

  const categoryOptions = useMemo(() => {
    const candidates = department ? products.filter((product) => isProductInDepartment(product, department)) : products;
    return ["All products", ...new Set(candidates.map((product) => product.category).filter(Boolean).sort((a, b) => a.localeCompare(b)))];
  }, [department, products]);

  const baseProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    return products.filter((product) => {
      const matchesDepartment = !department || isProductInDepartment(product, department);
      const matchesCategory = category === "All products" || product.category === category;
      const matchesQuery = !normalizedQuery || `${product.name} ${product.brand} ${product.category}`.toLocaleLowerCase().includes(normalizedQuery);
      return matchesDepartment && matchesCategory && matchesQuery;
    });
  }, [category, department, products, query]);

  const priceBounds = useMemo(() => {
    const prices = baseProducts.map((product) => Number(product.price)).filter((price) => Number.isFinite(price) && price > 0);
    return { min: prices.length ? Math.floor(Math.min(...prices)) : 0, max: prices.length ? Math.ceil(Math.max(...prices)) : 0 };
  }, [baseProducts]);
  const brandEntries = useMemo(() => {
    const counts = new Map();
    baseProducts.forEach((product) => { const brand = product.brand || "ShopSuki"; counts.set(brand, (counts.get(brand) || 0) + 1); });
    return [...counts].sort((a, b) => a[0].localeCompare(b[0]));
  }, [baseProducts]);
  const categoryEntries = useMemo(() => {
    const counts = new Map();
    baseProducts.forEach((product) => { const itemCategory = product.category || "Other"; counts.set(itemCategory, (counts.get(itemCategory) || 0) + 1); });
    return [...counts].sort((a, b) => a[0].localeCompare(b[0]));
  }, [baseProducts]);
  const sizeEntries = useMemo(() => {
    const counts = new Map();
    baseProducts.forEach((product) => productSizes(product).forEach((size) => counts.set(size, (counts.get(size) || 0) + 1)));
    return [...counts].sort((a, b) => {
      const aNum = Number.parseFloat(a[0]); const bNum = Number.parseFloat(b[0]);
      return aNum - bNum || a[0].localeCompare(b[0]);
    });
  }, [baseProducts]);

  const filteredProducts = useMemo(() => baseProducts.filter((product) => {
    const price = Number(product.price) || 0;
    const sizes = productSizes(product);
    return (!selectedBrands.size || selectedBrands.has(product.brand || "ShopSuki"))
      && (!selectedCategories.size || selectedCategories.has(product.category || "Other"))
      && (!selectedSizes.size || sizes.some((size) => selectedSizes.has(size)))
      && (!minPrice || price >= Number(minPrice))
      && (!maxPrice || price <= Number(maxPrice));
  }), [baseProducts, maxPrice, minPrice, selectedBrands, selectedCategories, selectedSizes]);

  const pageCount = Math.max(1, Math.ceil(filteredProducts.length / pageSize));
  const visibleProducts = filteredProducts.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => setPage(1), [category, department, query, selectedBrands, selectedCategories, selectedSizes, minPrice, maxPrice]);

  function toggle(setter, value) {
    setter((current) => { const next = new Set(current); if (next.has(value)) next.delete(value); else next.add(value); return next; });
  }
  function changeCategory(value) { setCategory(value); setPage(1); }
  function resetFilters() {
    setCategory("All products"); setSelectedBrands(new Set()); setSelectedCategories(new Set()); setSelectedSizes(new Set()); setMinPrice(""); setMaxPrice("");
  }

  return <section className="catalog-section page-shell" id="catalog" aria-labelledby="catalog-heading">
    <div className="catalog-heading-row">
      <div><span className="section-kicker">THE FULL STORE</span><h2 id="catalog-heading">{department || "Browse the"} <em>{department ? "products" : "catalog"}</em></h2>
        <p className="section-description">Shop the selected department or narrow the catalog using relevant filters.</p></div>
    </div>

    <div className="catalog-tools">
      <label className="catalog-search"><span aria-hidden="true">⌕</span><input value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Search the product list" aria-label="Search the product catalog" /></label>
      <div className="catalog-category" ref={categoryMenu}>
        <button className={`category-select-trigger${categoryOpen ? " is-open" : ""}`} type="button" aria-label="Filter products by category" aria-haspopup="listbox" aria-expanded={categoryOpen} onClick={() => { setActiveOption(Math.max(0, categoryOptions.indexOf(category))); setCategoryOpen((open) => !open); }} onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setCategoryOpen(true); setActiveOption((current) => (current + (event.key === "ArrowDown" ? 1 : categoryOptions.length - 1)) % categoryOptions.length); }
          if (event.key === "Enter" && categoryOpen) { event.preventDefault(); changeCategory(categoryOptions[activeOption]); setCategoryOpen(false); }
        }}><span>{category}</span><i aria-hidden="true" /></button>
        {categoryOpen && <div className="category-select-menu" role="listbox" aria-label="Product categories" tabIndex={-1}>{categoryOptions.map((item, index) => <button className={`category-select-option${category === item ? " is-selected" : ""}${activeOption === index ? " is-active" : ""}`} type="button" role="option" aria-selected={category === item} key={item} onMouseEnter={() => setActiveOption(index)} onClick={() => { changeCategory(item); setCategoryOpen(false); }}>{item}</button>)}</div>}
      </div>
      <span className="catalog-count">{filteredProducts.length.toLocaleString()} items</span>
    </div>

    <div className="catalog-layout">
      <aside className="catalog-filters" aria-label="Product filters">
        <div className="filter-heading"><h3>Filters</h3><button type="button" onClick={resetFilters}>Clear all</button></div>
        {brandEntries.length > 0 && <FilterSection title="Brand"><FilterChoices entries={brandEntries} selected={selectedBrands} onToggle={(value) => toggle(setSelectedBrands, value)} limit={10} /></FilterSection>}
        {categoryEntries.length > 1 && <FilterSection title="Categories"><FilterChoices entries={categoryEntries} selected={selectedCategories} onToggle={(value) => toggle(setSelectedCategories, value)} limit={10} /></FilterSection>}
        {priceBounds.max > priceBounds.min && <FilterSection title="Price (₱)"><div className="catalog-price-fields"><label>₱ <input type="number" min={priceBounds.min} max={priceBounds.max} value={minPrice} placeholder={String(priceBounds.min)} onChange={(event) => setMinPrice(event.target.value)} aria-label="Minimum price" /></label><span>–</span><label>₱ <input type="number" min={priceBounds.min} max={priceBounds.max} value={maxPrice} placeholder={String(priceBounds.max)} onChange={(event) => setMaxPrice(event.target.value)} aria-label="Maximum price" /></label></div><input className="catalog-price-range" type="range" min={priceBounds.min} max={priceBounds.max} value={maxPrice || priceBounds.max} onChange={(event) => setMaxPrice(event.target.value)} aria-label="Maximum price filter" /><div className="catalog-price-limits"><span>{peso.format(priceBounds.min)}</span><span>{peso.format(priceBounds.max)}</span></div></FilterSection>}
        {sizeEntries.length > 0 && <FilterSection title="Sizes"><FilterChoices entries={sizeEntries} selected={selectedSizes} onToggle={(value) => toggle(setSelectedSizes, value)} limit={10} /></FilterSection>}
      </aside>

      <div className="catalog-results">
        {visibleProducts.length ? <div className="product-grid catalog-product-grid">{visibleProducts.map((product) => { const isFavorite = favorites.includes(String(product.id)); const hasOptions = (product.variants?.length ?? 0) > 1; return <article className="product-card" key={product.id}>
          <div className="product-visual"><span className="product-badge">{product.category || "Grocery"}</span><button className={`favorite-button${isFavorite ? " is-favorite" : ""}`} type="button" aria-label={`${isFavorite ? "Remove" : "Save"} ${product.name} ${isFavorite ? "from" : "to"} favorites`} aria-pressed={isFavorite} onClick={() => onToggleFavorite(product)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 8.8c0 5.5-8.5 10.5-8.5 10.5S3.5 14.3 3.5 8.8a4.5 4.5 0 0 1 8.5-2 4.5 4.5 0 0 1 8.5 2Z" /></svg></button><button className="product-image-link" type="button" onClick={() => onOpenProduct(product)} aria-label={`View ${product.name}`}><img src={product.image || ""} alt={product.name} loading="lazy" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} /></button></div>
          <div className="product-details"><span className="product-brand">{product.brand || "ShopSuki"}</span><button className="product-title-link" type="button" onClick={() => onOpenProduct(product)}>{product.name}</button><div className="product-bottom"><strong>{priceLabel(product.price)}</strong>{hasOptions ? <button className="options-button" type="button" onClick={() => onOpenProduct(product)}>Choose options</button> : <button className="add-button" type="button" onClick={() => onAdd(product, product.variants?.[0] || null)} aria-label={`Add ${product.name} to cart`}>+</button>}</div></div>
        </article>; })}</div> : <div className="catalog-empty"><strong>No matching items.</strong><span>Try adjusting your search or filters.</span></div>}

        <div className="catalog-pagination"><span>Page {page} of {pageCount}</span><div><button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1}>Previous</button><button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page >= pageCount}>Next</button></div></div>
      </div>
    </div>
    <p className="catalog-import-note">{products.length.toLocaleString()} products imported from the ShopSuki Zamboanga catalog.</p>
  </section>;
}
