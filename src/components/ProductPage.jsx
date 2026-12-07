import { useEffect, useMemo, useState } from "react";
import ArrowIcon from "./ui/ArrowIcon.jsx";

const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

function descriptionLines(rawDescription) {
  if (!rawDescription || typeof rawDescription !== "string") return [];
  const parsed = new DOMParser().parseFromString(rawDescription, "text/html");
  parsed.querySelectorAll("script,style,noscript").forEach((node) => node.remove());
  const listed = [...parsed.querySelectorAll("li")].map((node) => node.textContent.trim()).filter(Boolean);
  if (listed.length) return [...new Set(listed)];
  return parsed.body.textContent.split(/\n+|(?<=[.!?])\s+(?=[A-Z])/).map((line) => line.trim()).filter(Boolean);
}

function selectedFromUrl(variants) {
  const variantId = new URLSearchParams(window.location.search).get("variant");
  return variants.find((variant) => variant.id === variantId)?.id ?? variants.find((variant) => variant.available)?.id ?? variants[0]?.id ?? "";
}

export default function ProductPage({ product, products, onAdd, onOpenProduct, onVariantChange }) {
  const variants = product.variants ?? [];
  const [selectedVariantId, setSelectedVariantId] = useState(() => selectedFromUrl(variants));
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(product.image);
  const [justAdded, setJustAdded] = useState(false);
  const [sourceDescription, setSourceDescription] = useState(product.description || "");
  const [descriptionLoading, setDescriptionLoading] = useState(false);
  const selectedVariant = variants.find((variant) => variant.id === selectedVariantId) ?? variants[0];
  const currentPrice = selectedVariant?.price ?? product.price;
  const totalPrice = (Number(currentPrice) || 0) * quantity;
  const currentImage = selectedImage || selectedVariant?.image || product.image;
  const images = useMemo(() => [...new Set([product.image, ...(product.images ?? []), ...variants.map((variant) => variant.image)].filter(Boolean))], [product, variants]);
  const recommendations = useMemo(() => {
    const sameCategory = products.filter((item) => item.id !== product.id && item.category === product.category);
    const other = products.filter((item) => item.id !== product.id && item.category !== product.category);
    return [...sameCategory, ...other].slice(0, 4);
  }, [product, products]);
  const description = useMemo(() => descriptionLines(sourceDescription), [sourceDescription]);
  const hasRealOption = variants.length > 1 || (variants.length === 1 && !/^(default title|default)$/i.test(variants[0]?.name || ""));
  const optionHeading = product.optionNames?.[0] || (/\b(?:kg|g|ml|l|size|pack)\b/i.test(variants.map((variant) => variant.name).join(" ")) ? "Size" : "Option");

  useEffect(() => {
    const variantId = selectedFromUrl(variants);
    const variant = variants.find((item) => item.id === variantId);
    setSelectedVariantId(variantId);
    setSelectedImage(variant?.image || product.image);
    setQuantity(1);
    setJustAdded(false);
  }, [product.id]);

  useEffect(() => {
    setSourceDescription(product.description || "");
    if (product.description || !product.handle) { setDescriptionLoading(false); return undefined; }
    const controller = new AbortController();
    setDescriptionLoading(true);
    const shopUrl = `https://zbga.shopsuki.ph/products/${encodeURIComponent(product.handle)}.js`;
    fetch(shopUrl, { signal: controller.signal }).then((response) => response.ok ? response.json() : null).then((data) => {
      if (!controller.signal.aborted && data?.description) setSourceDescription(data.description);
    }).catch(() => {}).finally(() => { if (!controller.signal.aborted) setDescriptionLoading(false); });
    return () => controller.abort();
  }, [product.description, product.handle, product.id]);

  function chooseVariant(variant) {
    setSelectedVariantId(variant.id);
    setSelectedImage(variant.image || product.image);
    setJustAdded(false);
    onVariantChange(variant);
  }

  function addSelected() {
    if (product.available === false || selectedVariant?.available === false) return;
    onAdd(product, selectedVariant, quantity);
    setJustAdded(true);
  }

  function openProduct(event, item) {
    event.preventDefault();
    onOpenProduct(item);
  }

  return <div className="product-page page-shell">
    <nav className="product-breadcrumbs" aria-label="Breadcrumb"><a href="/" onClick={(event) => { event.preventDefault(); onOpenProduct(null); }}>Home</a><i aria-hidden="true" /><a href="#catalog" onClick={(event) => { event.preventDefault(); onOpenProduct(null); }}>{product.category || "Products"}</a><i aria-hidden="true" /><strong>{product.name}</strong></nav>
    <div className="product-detail-layout">
      <div className="product-gallery-column">
        <section className="product-gallery" aria-label={`${product.name} photos`}>
          <div className="product-main-image"><img src={currentImage || product.image} alt={product.name} /></div>
          {images.length > 1 && <div className="product-thumbnails">{images.map((image, index) => <button key={image} type="button" className={currentImage === image ? "thumbnail is-selected" : "thumbnail"} onClick={() => setSelectedImage(image)} aria-label={`View product photo ${index + 1}`}><img src={image} alt="" /></button>)}</div>}
        </section>
      </div>
      <div className="product-buy-column">
       <section className="product-buy-panel" aria-labelledby="product-title">
        <span className="product-detail-vendor">{product.brand || "ShopSuki"}</span>
        <h1 id="product-title">{product.name}</h1>
        <div className="product-detail-divider" />
        {hasRealOption && <><div className="product-options-heading"><strong>{optionHeading}</strong>{variants.length > 1 && selectedVariant && <span>{selectedVariant.name}</span>}</div>{variants.length > 1 ? <div className="variant-options" role="group" aria-label={`Choose ${optionHeading.toLowerCase()}`}>{variants.map((variant) => <button key={variant.id} type="button" className={`variant-option${variant.id === selectedVariantId ? " is-selected" : ""}`} aria-pressed={variant.id === selectedVariantId} disabled={!variant.available} onClick={() => chooseVariant(variant)}><span>{variant.name}</span><small>{peso.format(variant.price)}</small></button>)}</div> : <p className="single-option-note">{selectedVariant?.name}</p>}</>}
        <div className="product-price-row"><span>Total price</span><div><strong>{currentPrice > 0 ? peso.format(totalPrice) : "See options"}</strong>{currentPrice > 0 && <small>{peso.format(currentPrice)} each × {quantity}</small>}</div></div>
        <div className="product-availability"><span className={product.available === false || selectedVariant?.available === false ? "availability-dot unavailable" : "availability-dot"} />{product.available === false || selectedVariant?.available === false ? "Currently unavailable" : "Available"}</div>
        <div className="product-purchase-controls"><div className="detail-quantity" aria-label="Quantity"><button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Decrease quantity">−</button><span>{quantity}</span><button type="button" onClick={() => setQuantity((value) => value + 1)} aria-label="Increase quantity">+</button></div><button className="detail-add-button" type="button" disabled={product.available === false || selectedVariant?.available === false} onClick={addSelected}>{justAdded ? "Added to cart ✓" : "Add to cart"}</button></div>
        {justAdded && <p className="added-confirmation" role="status">Added {quantity} of {product.name}{selectedVariant ? ` · ${selectedVariant.name}` : ""} to your cart.</p>}
        <div className="product-detail-meta"><span><b>Brand</b>{product.brand || "ShopSuki"}</span><span><b>Category</b>{product.category || "Grocery"}</span>{selectedVariant?.sku && <span><b>Item code</b>{selectedVariant.sku}</span>}</div>
       </section>
       <section className="product-description" aria-labelledby="description-heading"><span className="section-kicker">PRODUCT INFORMATION</span><h2 id="description-heading">Description</h2>{description.length ? <ul>{description.map((line, index) => <li key={`${index}-${line}`}>{line}</li>)}</ul> : descriptionLoading ? <p>Loading product information from the ShopSuki listing…</p> : <><p>Detailed ingredients, nutrition, health, and expiry information was not included in the available listing for this product.</p>{product.url && <a className="product-source-link" href={product.url} target="_blank" rel="noreferrer">Check the ShopSuki listing for details <ArrowIcon diagonal /></a>}</>}</section>
      </div>
    </div>
    {recommendations.length > 0 && <section className="related-products" aria-labelledby="related-heading"><div className="section-heading"><div><span className="section-kicker">MORE TO EXPLORE</span><h2 id="related-heading">You may also <em>like</em></h2></div><a className="section-link" href="/#catalog" onClick={(event) => { event.preventDefault(); onOpenProduct(null); }}>Back to all products <ArrowIcon diagonal /></a></div><div className="related-grid">{recommendations.map((item) => <a href={`/products/${item.handle}`} className="related-card" key={item.id} onClick={(event) => openProduct(event, item)}><span className="related-image"><img src={item.image} alt="" loading="lazy" /></span><span className="related-brand">{item.brand}</span><strong>{item.name}</strong><span className="related-price"><span className="related-price-value">From {peso.format(item.price || 0)}</span><span className="related-option-label">View options <ArrowIcon diagonal /></span></span></a>)}</div></section>}
  </div>;
}
