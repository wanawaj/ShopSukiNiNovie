import React, { useEffect, useMemo, useRef, useState } from "react";
import { categories, featuredProducts } from "../data/products.js";
import { isProductInDepartment, menuGroups } from "../data/departments.js";
import ProductCatalog from "./ProductCatalog.jsx";
import ProductPage from "./ProductPage.jsx";
import CartDrawer from "./cart/CartDrawer.jsx";
import ArrowIcon from "./ui/ArrowIcon.jsx";
import { useShoppingCart } from "../hooks/useShoppingCart.js";
import { api } from "../lib/api.js";
import { CustomerAuthPage, CustomerAccountPage } from "./CustomerAccount.jsx";
import "../styles/account.css";
import CheckoutPage, { OrderConfirmationPage } from "./CheckoutPage.jsx";

function Icon({ name, size = 20 }) {
  const paths = {
    search: <><circle cx="10.8" cy="10.8" r="6.7" /><path d="m16 16 4.5 4.5" /></>,
    pin: <><path d="M19 10.2c0 5.1-7 10.1-7 10.1S5 15.3 5 10.2a7 7 0 1 1 14 0Z" /><circle cx="12" cy="10" r="2.1" /></>,
    user: <><circle cx="12" cy="8" r="3.5" /><path d="M5.5 20c.5-3.5 2.7-5.4 6.5-5.4s6 1.9 6.5 5.4" /></>,
    cart: <><path d="M3.5 4h2l1.8 10.1a2 2 0 0 0 2 1.7h8.3a2 2 0 0 0 1.9-1.5L21 8H6.1" /><circle cx="9.5" cy="19" r="1.2" /><circle cx="17.4" cy="19" r="1.2" /></>,
    truck: <><path d="M3 7h11v10H3zM14 10h4l3 3v4h-7z" /><circle cx="7.5" cy="18" r="1.5" /><circle cx="17.5" cy="18" r="1.5" /></>,
    card: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 10h18M7 15h4" /></>,
    heart: <path d="M12 20s-7-4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 6-7 10-7 10Z" />,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">{paths[name]}</svg>;
}

function Brand({ footer = false, animate = false }) {
  return <a className={`brand${footer ? " footer-brand" : ""}`} href="/" aria-label="ShopSuki home">
    <img className={`brand-logo${animate ? " brand-logo-intro" : ""}`} src="/images/sprinting-shopper-cart.webp" alt="" />
    <span className="brand-word">shop<span>suki</span></span>
  </a>;
}

function MegaMenu({ products, activeDepartment, onDepartmentChange, onBrowseAll, onSelectCategory }) {
  const categoriesByDepartment = useMemo(() => {
    const values = [...new Set(products.map((product) => product.category).filter(Boolean))].sort((a, b) => a.localeCompare(b));
    return Object.fromEntries(menuGroups.map((group) => [group.name, [...new Set(products.filter((product) => isProductInDepartment(product, group.name)).map((product) => product.category).filter(Boolean))].sort((a, b) => a.localeCompare(b))]));
  }, [products]);
  const selectedCategories = categoriesByDepartment[activeDepartment] ?? [];
  const availableGroups = menuGroups.filter((group) => categoriesByDepartment[group.name]?.length);
  return <div className="mega-menu-panel" role="region" aria-label="Browse product departments">
    <aside className="mega-menu-departments" aria-label="Departments">
      <button className="mega-menu-all" type="button" onClick={onBrowseAll}>Browse all products <ArrowIcon diagonal /></button>
      {availableGroups.map((group) => <button key={group.name} type="button" className={`mega-menu-department${activeDepartment === group.name ? " is-active" : ""}`} onMouseEnter={() => onDepartmentChange(group.name)} onFocus={() => onDepartmentChange(group.name)} onClick={() => onDepartmentChange(group.name)}>{group.name}<span aria-hidden="true" className="menu-chevron" /></button>)}
    </aside>
    <div className="mega-menu-content">
      <div className="mega-menu-title"><div><span className="section-kicker">SHOP BY DEPARTMENT</span><h2>{activeDepartment}</h2></div><button type="button" onClick={() => onSelectCategory(null, activeDepartment)}>View all {activeDepartment.toLowerCase()} <ArrowIcon diagonal /></button></div>
      {selectedCategories.length ? <div className="mega-menu-category-grid">{selectedCategories.map((category) => <button key={category} type="button" onClick={() => onSelectCategory(category, activeDepartment)}>{category}<ArrowIcon diagonal /></button>)}</div> : <p className="mega-menu-empty">Product categories will appear here when the catalog loads.</p>}
    </div>
  </div>;
}

function Header({ query, onQueryChange, itemCount, onOpenCart, onSearchSubmit, onOpenCatalog, onOpenDepartment, logoIntro, products, customer, onAccountClick }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeDepartment, setActiveDepartment] = useState("Food");
  const menuRef = useRef(null);
  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOutside = (event) => { if (!menuRef.current?.contains(event.target)) setMenuOpen(false); };
    const closeEscape = (event) => { if (event.key === "Escape") setMenuOpen(false); };
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => { document.removeEventListener("mousedown", closeOutside); document.removeEventListener("keydown", closeEscape); };
  }, [menuOpen]);

  return <header className="site-header">
    <div className="header-main page-shell">
      <Brand animate={logoIntro} />
      <label className="searchbox"><Icon name="search" />
        <input type="search" value={query} onChange={(event) => onQueryChange(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") onSearchSubmit(); }} placeholder="Search for your everyday favorites" aria-label="Search products" />
      </label>
      <div className="header-actions">
        <a className="location-pill" href="#categories"><span className="location-icon"><Icon name="pin" size={18} /></span><span><small>Deliver to</small><strong>Zamboanga</strong></span><i className="chevron" aria-hidden="true" /></a>
        <button className="account-link" type="button" onClick={onAccountClick}><span className="action-icon"><Icon name="user" size={19} /></span><span>{customer ? "My Account" : "Sign in"}</span></button>
        <button className="cart-button" type="button" onClick={onOpenCart} aria-label={`Your cart, ${itemCount} items`}><Icon name="cart" /><span className="cart-count">{itemCount}</span></button>
      </div>
    </div>
    <div className="header-navigation" ref={menuRef}>
      <nav className="category-nav page-shell" aria-label="Main categories">
        <button className={`browse-all${menuOpen ? " is-open" : ""}`} type="button" aria-expanded={menuOpen} aria-controls="mega-menu" onClick={() => setMenuOpen((open) => !open)}><span className="menu-lines" aria-hidden="true"><i /><i /><i /></span> Browse all products</button>
      </nav>
      {menuOpen && <div id="mega-menu"><MegaMenu products={products} activeDepartment={activeDepartment} onDepartmentChange={setActiveDepartment} onBrowseAll={() => { setMenuOpen(false); onOpenCatalog(); }} onSelectCategory={(category, department) => { setMenuOpen(false); onOpenDepartment(department, category); }} /></div>}
    </div>
  </header>;
}

function HeroCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [checkoutPhase, setCheckoutPhase] = useState("idle");
  const [cursorVisible, setCursorVisible] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    let shifts = 0;
    const demoTimers = [];
    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % featuredProducts.length);
      shifts += 1;
      if (shifts === 3) {
        shifts = 0;
        setCursorVisible(true);
        setCheckoutPhase("travel");
        demoTimers.push(window.setTimeout(() => setCheckoutPhase("hover"), 2100));
        demoTimers.push(window.setTimeout(() => setCheckoutPhase("clicked"), 2450));
        demoTimers.push(window.setTimeout(() => setCheckoutPhase("success"), 2750));
        demoTimers.push(window.setTimeout(() => setCursorVisible(false), 3200));
        demoTimers.push(window.setTimeout(() => setCheckoutPhase("idle"), 4200));
      }
    }, 4800);
    return () => { window.clearInterval(timer); demoTimers.forEach(window.clearTimeout); };
  }, []);

  const slots = [
    { offset: -2, position: "far-left" },
    { offset: -1, position: "near-left" },
    { offset: 0, position: "center" },
    { offset: 1, position: "near-right" },
    { offset: 2, position: "far-right" },
  ];

  return <div className="hero-carousel" aria-label="Featured grocery items">
    {slots.map(({ offset, position }) => {
      const product = featuredProducts[(activeIndex + offset + featuredProducts.length) % featuredProducts.length];
      return <article className={`hero-carousel-card carousel-${position}`} key={product.name}>
        <div className="carousel-product-image"><img src={product.image} alt={position === "center" ? product.name : ""} /></div>
        {position !== "far-left" && position !== "far-right" && <div className="carousel-product-name">{product.name}</div>}
        {position === "center" && <div className="carousel-product-info"><span>{product.brand} · {product.price}</span><button className={`carousel-checkout${checkoutPhase === "success" ? " checkout-success" : ""}${checkoutPhase === "hover" ? " checkout-demo-hover" : ""}${checkoutPhase === "clicked" ? " checkout-demo-clicked" : ""}`} type="button" aria-label="Demo checkout button">{checkoutPhase === "success" ? "Checkout successful" : "Checkout"}</button></div>}
      </article>;
    })}
    {cursorVisible && <span className="demo-cursor" aria-hidden="true"><svg viewBox="0 0 28 34"><path d="M4 2.5c-.8-.5-1.8.1-1.8 1.1v24.1c0 1.3 1.6 1.8 2.3.7l5.1-7.2 4 9.3c.4.9 1.4 1.3 2.3.9l2.5-1.1c.9-.4 1.3-1.4.9-2.3l-4.1-9.3 8.6-.1c1.3 0 1.8-1.7.7-2.4L4 2.5Z" /></svg></span>}
  </div>;
}

function Hero() {
  return <section className="hero-wrap page-shell" aria-labelledby="hero-title"><div className="hero">
    <div className="hero-copy"><div className="eyebrow"><span className="eyebrow-dot" /> SHOP SUKI ZAMBOANGA</div>
      <h1 id="hero-title">Groceries made<br /><em>fresh and simple.</em></h1>
      <p>Find fresh picks, pantry staples, and everyday essentials for home.</p>
      <div className="hero-actions"><a className="button button-dark" href="#featured">Explore the shop</a><a className="text-link" href="#categories">Browse categories <ArrowIcon diagonal /></a></div>
      <div className="hero-proof">Your neighborhood grocery shop in Zamboanga City</div>
    </div>
    <div className="hero-art"><HeroCarousel /></div>
  </div></section>;
}

const services = [
  { icon: "truck", title: "Next-day delivery", detail: "Order before midnight, subject to available slots", tone: "coral" },
  { icon: "card", title: "Easy payment options", detail: "Cash, swipe, GCash, or pay online", tone: "rose" },
  { icon: "heart", title: "Here when you need us", detail: "Support every day, 7:30 AM - 10:00 PM", tone: "peach" },
];

function ServiceRow() {
  return <section className="service-row page-shell" aria-label="ShopSuki service information">
    {services.map((service, index) => <React.Fragment key={service.title}>
      {index > 0 && <span className="service-divider" />}
      <article className="service-item"><span className={`service-icon service-icon-${service.tone}`}><Icon name={service.icon} size={21} /></span><span><strong>{service.title}</strong><small>{service.detail}</small></span></article>
    </React.Fragment>)}
  </section>;
}

function BrandTicker({ products }) {
  const brands = useMemo(() => {
    const imageByBrand = new Map();
    const allBrands = new Set();
    products.forEach((item) => {
      const name = item.brand?.trim();
      if (!name) return;
      allBrands.add(name);
      if (!imageByBrand.has(name) && item.image && !item.image.includes("NO-image")) imageByBrand.set(name, item.image);
    });
    ["KCC Malls", "Berde Renewables", "RTWPB-IX", "Kape Zambo y Busy Bee"].forEach((name) => allBrands.add(name));
    return [...allBrands].sort((a, b) => a.localeCompare(b)).map((name) => ({ name, image: imageByBrand.get(name) || imageByBrand.get(name === "KCC Malls" ? "KCC" : "") || "" }));
  }, [products]);
  return <section className="brand-ticker" aria-label="ShopSuki brands and community partners" style={{ "--ticker-duration": `${Math.max(150, brands.length * 1.2)}s` }}>
    <div className="brand-ticker-heading"><span className="section-kicker">IN THE SHOP &amp; OUR COMMUNITY</span><strong>Brands and partners around Zamboanga</strong></div>
    <div className="brand-ticker-window"><div className="brand-ticker-track">
      {[0, 1].map((copy) => <div className="brand-ticker-group" key={copy} aria-hidden={copy === 1 ? "true" : undefined}>
        {brands.map((brand, index) => <span className={`brand-wordmark${brand.image ? " has-brand-image" : ""}`} key={`${brand.name}-${index}`}>{brand.image ? <img src={brand.image} alt="" loading="lazy" /> : <i>{brand.name.slice(0, 1).toUpperCase()}</i>}{brand.name}</span>)}
      </div>)}
    </div></div>
  </section>;
}

function Categories({ products }) {
  const imageMatchers = [/fruit|vegetable|produce/i, /meat|frozen|seafood/i, /rice|pantry|canned|bread/i, /drink|beverage|juice|water/i, /household|clean|home/i, /beauty|skin|health|personal care/i];
  return <section className="category-section page-shell" id="categories" aria-labelledby="category-heading">
    <div className="section-heading"><div><span className="section-kicker">A GOOD PLACE TO START</span><h2 id="category-heading">Our Top Categories</h2><p className="section-description">Aisles for every kind of list.</p></div><a className="section-link" href="#featured">See featured picks <ArrowIcon diagonal /></a></div>
    <div className="category-grid">{categories.map((category, index) => {
      const candidate = products.find((product) => imageMatchers[index].test(product.category || "") && product.image && !product.image.includes("NO-image"));
      const photo = candidate?.image || "";
      return <a key={category.name} className={`category-card category-${category.color}`} href="#featured" style={photo ? { "--category-photo": `url("${photo}")` } : undefined}><span className="category-detail">{category.detail}</span><span className="category-name">{category.name}</span></a>;
    })}</div>
  </section>;
}

function ProductShelf({ id, title, kicker, description, items, products, addItem, favorites, toggleFavorite, onOpenProduct, emptyMessage }) {
  return <section className="featured-section page-shell" id={id} aria-label={title}>
    <div className="feature-heading-row"><div><span className="section-kicker">{kicker}</span><h2>{title}</h2>{description && <p className="section-description">{description}</p>}</div></div>
    {items.length ? <div className="product-grid">{items.slice(0, 6).map((product) => {
      const sourceProduct = products.find((item) => String(item.id) === String(product.id)) || product;
      const hasOptions = (sourceProduct.variants?.length ?? 0) > 1;
      const isFavorite = favorites.includes(String(sourceProduct.id ?? sourceProduct.handle));
      const price = sourceProduct.price > 0 ? new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(sourceProduct.price) : "See options";
      return <article className="product-card" key={sourceProduct.id ?? sourceProduct.name}>
        <div className="product-visual"><span className="product-badge">{sourceProduct.category || "ShopSuki pick"}</span><button className={`favorite-button${isFavorite ? " is-favorite" : ""}`} type="button" aria-label={`${isFavorite ? "Remove" : "Save"} ${sourceProduct.name} ${isFavorite ? "from" : "to"} favorites`} aria-pressed={isFavorite} onClick={() => toggleFavorite(sourceProduct)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 8.8c0 5.5-8.5 10.5-8.5 10.5S3.5 14.3 3.5 8.8a4.5 4.5 0 0 1 8.5-2 4.5 4.5 0 0 1 8.5 2Z" /></svg></button><button className="product-image-link" type="button" onClick={() => onOpenProduct(sourceProduct)} aria-label={`View ${sourceProduct.name}`}><img src={sourceProduct.image || ""} alt={sourceProduct.name} loading="lazy" onError={(event) => { event.currentTarget.style.visibility = "hidden"; }} /></button></div>
        <div className="product-details"><span className="product-brand">{sourceProduct.brand || "ShopSuki"}</span><button className="product-title-link" type="button" onClick={() => onOpenProduct(sourceProduct)}>{sourceProduct.name}</button><div className="product-bottom"><strong>{price}</strong>{hasOptions ? <button className="options-button" type="button" onClick={() => onOpenProduct(sourceProduct)}>Choose options</button> : <button className="add-button" type="button" onClick={() => addItem(sourceProduct, sourceProduct.variants?.find((variant) => variant.available) || sourceProduct.variants?.[0] || null)} aria-label={`Add ${sourceProduct.name} to cart`}>+</button>}</div></div>
      </article>;
    })}</div> : <div className="favorites-empty">{emptyMessage}</div>}
  </section>;
}

function Footer() {
  return <footer className="site-footer" id="help"><div className="footer-inner page-shell">
    <div className="footer-brand-block"><Brand footer /><p>Everyday groceries for homes in Zamboanga City.</p></div>
    <div className="footer-column"><strong>Explore</strong><a href="#categories">Shop categories</a><a href="#featured">Everyday favorites</a></div>
    <div className="footer-column"><strong>We're here to help</strong><span>Customer support</span><span>Daily, 7:30 AM - 10:00 PM</span></div>
    <div className="footer-location"><span className="footer-location-dot" /><span><small>Serving</small><strong>Zamboanga City</strong></span></div>
  </div><div className="footer-bottom page-shell"><span>&copy; ShopSuki Zamboanga</span><a href="https://zbga.shopsuki.ph/" target="_blank" rel="noreferrer">Visit ShopSuki Zamboanga</a></div></footer>;
}

export default function App() {
  const [query, setQuery] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [recentOrder, setRecentOrder] = useState(null);
  const [products, setProducts] = useState([]);
  const [customer, setCustomer] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [currentLocation, setCurrentLocation] = useState(`${window.location.pathname}${window.location.search}`);
  const [logoIntro] = useState(true);
  const shoppingCart = useShoppingCart(customer?.id);

  useEffect(() => {
    let active = true;
    api.me().then((data) => { if (!active) return; if (data.user?.role === "customer") setCustomer(data.user); else if (data.user?.role === "admin") window.location.replace("/admin/dashboard.php"); else if (data.user?.role === "super_admin") window.location.replace("/superadmin/dashboard.php"); }).catch(() => {}).finally(() => { if (active) setAuthLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    api.getProducts()
      .then((data) => setProducts(data.products ?? []))
      .catch((error) => { setProducts([]); setNotice(error.message || "The product catalog could not be loaded from MySQL."); });
    const handlePopState = () => setCurrentLocation(`${window.location.pathname}${window.location.search}`);
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  useEffect(() => {
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-scroll-visible");
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -36px 0px" });
    const scan = () => document.querySelectorAll(".product-card, .related-card, .catalog-filters, .product-description, .product-buy-panel").forEach((element) => {
      if (element.classList.contains("scroll-reveal")) return;
      const revealPeers = [...(element.parentElement?.children ?? [])].filter((peer) => peer.matches(".category-card, .product-card, .related-card"));
      const revealIndex = revealPeers.indexOf(element);
      if (revealIndex >= 0) element.style.setProperty("--reveal-delay", `${Math.min(revealIndex, 5) * 70}ms`);
      element.classList.add("scroll-reveal");
      revealObserver.observe(element);
    });
    scan();
    const mutations = new MutationObserver(scan);
    mutations.observe(document.getElementById("root"), { childList: true, subtree: true });
    return () => { mutations.disconnect(); revealObserver.disconnect(); };
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(""), 3600);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const onCloseCart = () => setCartOpen(false);
  async function submitOrder(delivery) {
    if (!shoppingCart.items.length) return;
    try {
      let idempotencyKey=sessionStorage.getItem("shopsuki-checkout-key");
      if(!idempotencyKey){idempotencyKey=globalThis.crypto?.randomUUID?.()||(Date.now().toString(36)+Math.random().toString(36).slice(2)+Math.random().toString(36).slice(2));sessionStorage.setItem("shopsuki-checkout-key",idempotencyKey)}
      const result = await api.createOrder({ ...delivery, idempotencyKey, sessionId:shoppingCart.sessionId, items:shoppingCart.items });
      shoppingCart.clearCart();
      sessionStorage.removeItem("shopsuki-checkout-key");
      setCartOpen(false);
      const paymentUrl=result.checkoutUrl||result.order?.checkoutUrl;
      if(paymentUrl){window.location.assign(paymentUrl);return;}
      setRecentOrder(result.order);
      navigateToPath("/order-confirmation");
    } catch (error) {
      setNotice(error.message || "We couldn't submit your order. Please try again.");
    }
  }
  const currentPath = currentLocation.split("?")[0];
  useEffect(()=>{if(currentPath!=="/order-confirmation")return;const params=new URLSearchParams(currentLocation.split("?")[1]||"");const orderId=params.get("order");if(!orderId)return;let active=true;let attempts=0;const refresh=async()=>{try{const result=await api.getOrder(orderId);if(!active)return;setRecentOrder(result.order);if(result.order.paymentStatus&&result.order.paymentStatus!=="Pending")window.clearInterval(timer)}catch(error){if(active)setNotice(error.message||"Could not load order confirmation.")}};refresh();const timer=window.setInterval(()=>{attempts++;if(attempts>=12){window.clearInterval(timer);return}refresh()},5000);return()=>{active=false;window.clearInterval(timer)}},[currentPath,currentLocation]);
  async function expireGcashPayment(orderId){try{await api.expirePayment(orderId);const result=await api.getOrder(orderId);setRecentOrder(result.order)}catch(error){setNotice(error.message||"Could not cancel the payment request.")}}
  const currentHandle = currentPath.match(/^\/products\/([^/]+)/)?.[1];
  const currentProduct = currentHandle ? products.find((product) => product.handle === currentHandle) : null;

  function navigateToPath(nextPath) { window.history.pushState({}, "", nextPath); setCurrentLocation(nextPath); window.scrollTo({ top:0, behavior:"smooth" }); }
  function navigateToAuth(mode) { const dest=mode === "register" ? "/create-account" : "/sign-in"; const returnTo=new URLSearchParams(window.location.search).get("returnTo"); navigateToPath(returnTo === "/checkout" ? `${dest}?returnTo=%2Fcheckout` : dest); }
  function handleAuthSuccess(user) { setCustomer(user); const returnTo=new URLSearchParams(window.location.search).get("returnTo"); navigateToPath(returnTo === "/checkout" ? "/checkout" : "/account"); }
  async function handleSignOut() { try { await api.logout(); } finally { setCustomer(null); navigateToPath("/"); } }
  function beginCheckout() { setCartOpen(false); if (!shoppingCart.items.length) return; if (!customer) { navigateToPath("/sign-in?returnTo=%2Fcheckout"); return; } navigateToPath("/checkout"); }
  function navigateToProduct(product) {
    const nextPath = product ? `/products/${product.handle}` : "/";
    window.history.pushState({}, "", nextPath);
    setCurrentLocation(nextPath);
    setCartOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function navigateToCatalog({ department, category } = {}) {
    const params = new URLSearchParams();
    if (department) params.set("department", department);
    if (category) params.set("category", category);
    const nextPath = `/collections/all${params.size ? `?${params.toString()}` : ""}`;
    window.history.pushState({}, "", nextPath);
    setCurrentLocation(nextPath);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function navigateToDepartment(department, category = null) {
    navigateToCatalog({ department, category });
  }

  function submitSearch() {
    if (currentHandle || currentPath !== "/collections/all") navigateToCatalog();
    window.setTimeout(() => document.querySelector("#catalog")?.scrollIntoView({ behavior: "smooth" }), 50);
  }

  const favoriteProducts = useMemo(() => products.filter((product) => shoppingCart.favorites.includes(String(product.id))), [products, shoppingCart.favorites]);
  const everydayProducts = useMemo(() => featuredProducts.map((item) => products.find((product) => product.name === item.name)).filter(Boolean), [products]);
  const christmasProducts = useMemo(() => products.filter((product) => /christmas|ham|fruit cocktail|queso de bola|gift box|stocking|panettone|fruit cake|carbonara set|spaghetti set|fruit salad set|baked macaroni set|seasoning bundle/i.test(product.name)), [products]);
  const decorProducts = useMemo(() => products.filter((product) => /christmas (balls|ball|tree|snowman|candy cane|santa|ornament|picks|ribbon|leaves)|parol|wreath|decoration|garland|200 led chasing light/i.test(product.name)), [products]);
  const saleProducts = useMemo(() => products.filter((product) => product.variants?.some((variant) => Number(variant.compareAtPrice) > Number(variant.price))).sort((a, b) => a.price - b.price), [products]);
  const bestSellers = useMemo(() => {
    const names = [/^Chicken Thighs$/i, /Nescafe Classic Sticks 1\.9g x 48/i, /^Kamatis$/i, /^Calamansi$/i, /^Kalabasa Slice/i, /^Fuji Apple 4's$/i];
    return names.map((pattern) => products.find((product) => pattern.test(product.name) && (pattern.source !== "^Calamansi$" || product.brand === "KCC"))).filter(Boolean);
  }, [products]);
  const newProducts = useMemo(() => {
    const names = [/Christmas Balls 10cm 6's/i, /Christmas Snowman/i, /Chinese Style Fortune Ham/i, /Candy Cane Peppermint/i, /Emborg Full Cream Milk 1L/i, /Dari Creme Buttermilk/i];
    return names.map((pattern) => products.find((product) => pattern.test(product.name))).filter(Boolean);
  }, [products]);
  const exclusiveProducts = useMemo(() => {
    const names = [/Snake Brand Relaxing Shower Gel 450ml/i, /^Red Ribbon Polvoron$/i, /Muhlach Ensaymada Limited Edition/i, /Purple Yam Messy Cup/i, /Goldilocks Mocha Overload Whole Roll/i, /Carmela Assorted Bilao/i];
    return names.map((pattern) => products.find((product) => pattern.test(product.name))).filter(Boolean);
  }, [products]);

  function selectVariant(variant) {
    const nextUrl = new URL(window.location.href);
    if (variant?.id) nextUrl.searchParams.set("variant", variant.id);
    else nextUrl.searchParams.delete("variant");
    window.history.replaceState({}, "", nextUrl);
  }

  const catalogParams = new URLSearchParams(currentLocation.split("?")[1] || "");
  return <><Header query={query} onQueryChange={setQuery} itemCount={shoppingCart.itemCount} onOpenCart={() => setCartOpen(true)} onSearchSubmit={submitSearch} onOpenCatalog={() => navigateToCatalog()} onOpenDepartment={navigateToDepartment} logoIntro={logoIntro} products={products} customer={customer} onAccountClick={() => customer ? navigateToPath("/account") : navigateToAuth("login")} /><main id="top">{currentProduct ? <ProductPage product={currentProduct} products={products} onAdd={(product, variant, quantity) => { shoppingCart.addItem(product, variant, quantity); setCartOpen(true); }} onOpenProduct={navigateToProduct} onVariantChange={selectVariant} /> : currentPath === "/checkout" ? (authLoading ? <section className="account-page page-shell"><p>Checking your account…</p></section> : customer ? <CheckoutPage customer={customer} items={shoppingCart.items} subtotal={shoppingCart.subtotal} onBack={() => navigateToPath("/")} onSubmit={submitOrder} /> : <CustomerAuthPage mode="login" onModeChange={navigateToAuth} onSuccess={handleAuthSuccess} />) : currentPath === "/order-confirmation" ? <OrderConfirmationPage order={recentOrder} onTrackOrders={()=>navigateToPath("/account")} onContinueShopping={()=>navigateToCatalog()} onContinuePayment={url=>window.location.assign(url)} onExpirePayment={expireGcashPayment} /> : currentPath === "/account" ? (authLoading ? <section className="account-page page-shell"><p>Loading your account…</p></section> : customer ? <CustomerAccountPage customer={customer} onCustomerChange={setCustomer} onSignOut={handleSignOut} onShopNow={() => navigateToCatalog()} /> : <CustomerAuthPage mode="login" onModeChange={navigateToAuth} onSuccess={handleAuthSuccess} />) : currentPath === "/sign-in" ? <CustomerAuthPage mode="login" onModeChange={navigateToAuth} onSuccess={handleAuthSuccess} /> : currentPath === "/create-account" ? <CustomerAuthPage mode="register" onModeChange={navigateToAuth} onSuccess={handleAuthSuccess} /> : currentPath === "/collections/all" ? <ProductCatalog products={products} query={query} onQueryChange={setQuery} onAdd={shoppingCart.addItem} favorites={shoppingCart.favorites} onToggleFavorite={shoppingCart.toggleFavorite} onOpenProduct={navigateToProduct} initialDepartment={catalogParams.get("department") || ""} initialCategory={catalogParams.get("category") || ""} /> : <><Hero /><BrandTicker products={products} /><Categories products={products} />
    <ProductShelf kicker="SAVED FOR YOU" title="Your favorites" description="Your saved grocery picks, ready when you are." items={favoriteProducts} products={products} addItem={shoppingCart.addItem} favorites={shoppingCart.favorites} toggleFavorite={shoppingCart.toggleFavorite} onOpenProduct={navigateToProduct} emptyMessage="Tap a heart on any product to build your favorites list." />
    <ProductShelf id="featured" kicker="LOVED BY LOCAL SUKIS" title="Everyday favorites" description="Customer favorites for the weekly shop." items={everydayProducts} products={products} addItem={shoppingCart.addItem} favorites={shoppingCart.favorites} toggleFavorite={shoppingCart.toggleFavorite} onOpenProduct={navigateToProduct} />
    <ProductShelf kicker="SEASONAL PICKS" title="Christmas essentials" items={christmasProducts} products={products} addItem={shoppingCart.addItem} favorites={shoppingCart.favorites} toggleFavorite={shoppingCart.toggleFavorite} onOpenProduct={navigateToProduct} />
    <ProductShelf kicker="MAKE IT FESTIVE" title="Christmas decor & accessories" items={decorProducts} products={products} addItem={shoppingCart.addItem} favorites={shoppingCart.favorites} toggleFavorite={shoppingCart.toggleFavorite} onOpenProduct={navigateToProduct} />
    <ProductShelf id="deals" kicker="GOOD FINDS, BETTER PRICES" title="Suki Sulit Deals" items={saleProducts} products={products} addItem={shoppingCart.addItem} favorites={shoppingCart.favorites} toggleFavorite={shoppingCart.toggleFavorite} onOpenProduct={navigateToProduct} />
    <ProductShelf kicker="SHOP FAVORITES" title="Best selling products" items={bestSellers} products={products} addItem={shoppingCart.addItem} favorites={shoppingCart.favorites} toggleFavorite={shoppingCart.toggleFavorite} onOpenProduct={navigateToProduct} />
    <ProductShelf kicker="JUST ADDED TO OUR PICKS" title="New products" items={newProducts} products={products} addItem={shoppingCart.addItem} favorites={shoppingCart.favorites} toggleFavorite={shoppingCart.toggleFavorite} onOpenProduct={navigateToProduct} />
    <ProductShelf kicker="LOCAL & SHOP PICKS" title="Exclusive products" items={exclusiveProducts} products={products} addItem={shoppingCart.addItem} favorites={shoppingCart.favorites} toggleFavorite={shoppingCart.toggleFavorite} onOpenProduct={navigateToProduct} />
    </>}</main><Footer />
    <CartDrawer open={cartOpen} items={shoppingCart.items} itemCount={shoppingCart.itemCount} subtotal={shoppingCart.subtotal} onClose={onCloseCart} onQuantityChange={shoppingCart.setQuantity} onCheckout={beginCheckout} />
    {notice && <div className="app-toast" role="status">{notice}</div>}
  </>;
}
