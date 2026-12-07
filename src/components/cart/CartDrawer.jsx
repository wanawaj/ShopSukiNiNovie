import { useEffect, useState } from "react";
import ArrowIcon from "../ui/ArrowIcon.jsx";

const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

export default function CartDrawer({ open, items, itemCount, subtotal, onClose, onQuantityChange, onCheckout }) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", closeOnEscape);
    document.body.classList.add("cart-open");
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
      document.body.classList.remove("cart-open");
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) setExpanded(false);
  }, [open]);

  if (!open) return null;

  return <div className="cart-overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <aside className={`cart-drawer${expanded ? " is-expanded" : ""}`} role="dialog" aria-modal="true" aria-labelledby="cart-title">
      <div className="cart-drawer-header"><div><span className="section-kicker">YOUR SHOPPING LIST</span><h2 id="cart-title">Your cart <span>({itemCount})</span></h2></div><div className="cart-header-actions"><button className="cart-expand" type="button" onClick={() => setExpanded((value) => !value)} aria-label={expanded ? "Restore cart size" : "Expand cart for a wider view"} aria-pressed={expanded}><svg viewBox="0 0 24 24" aria-hidden="true">{expanded ? <path d="M8 4v4H4m16 0h-4V4M4 16h4v4m12-4h-4v4" /> : <path d="M4 9V4h5m6 0h5v5M20 15v5h-5m-6 0H4v-5" />}</svg></button><button className="cart-close" type="button" onClick={onClose} aria-label="Close cart"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg></button></div></div>
      {items.length ? <>
        <div className="cart-items">{items.map((item) => <article className="cart-line" key={item.id}>
          <div className="cart-line-image">{item.image && <img src={item.image} alt="" />}</div>
          <div className="cart-line-info"><span>{item.brand}</span><strong>{item.name}</strong>{item.variantName && <small>{item.variantName}</small>}<div className="cart-line-price"><b>{peso.format(item.price * item.quantity)}</b><small>{peso.format(item.price)} each × {item.quantity}</small></div>
            <div className="quantity-control" aria-label={`Quantity for ${item.name}`}><button type="button" onClick={() => onQuantityChange(item.id, item.quantity - 1)} aria-label={`Remove one ${item.name}`}>−</button><span>{item.quantity}</span><button type="button" onClick={() => onQuantityChange(item.id, item.quantity + 1)} aria-label={`Add one ${item.name}`}>+</button></div>
          </div>
          <button className="remove-item" type="button" onClick={() => onQuantityChange(item.id, 0)}>Remove</button>
        </article>)}</div>
        <div className="cart-summary"><div><span>Subtotal</span><strong>{peso.format(subtotal)}</strong></div><p>Delivery and any applicable fees are confirmed at checkout.</p><button type="button" className="checkout-button" onClick={onCheckout}>Continue to checkout <ArrowIcon /></button></div>
      </> : <div className="cart-empty"><span className="cart-empty-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5h2l2 10h10l2-7H7M10 19h.01M17 19h.01" /></svg></span><strong>Your cart is ready for a few good things.</strong><p>Browse the catalog and add your everyday favorites.</p><button className="checkout-button" type="button" onClick={onClose}>Continue shopping <ArrowIcon /></button></div>}
    </aside>
  </div>;
}
