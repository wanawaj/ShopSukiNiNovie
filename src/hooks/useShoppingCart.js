import { useEffect, useMemo, useState } from "react";

const CART_KEY = "shopsuki-zambo-cart-v1";
const FAVORITES_KEY = "shopsuki-zambo-favorites-v1";

function readStored(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}

export function useShoppingCart() {
  const [items, setItems] = useState(() => readStored(CART_KEY, []));
  const [favorites, setFavorites] = useState(() => readStored(FAVORITES_KEY, []));

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  }, [favorites]);

  const itemCount = useMemo(() => items.reduce((sum, item) => sum + item.quantity, 0), [items]);
  const subtotal = useMemo(() => items.reduce((sum, item) => sum + item.price * item.quantity, 0), [items]);

  function addItem(product, variant = null, quantity = 1) {
    const rawPrice = variant?.price ?? product.priceValue ?? product.price;
    const price = typeof rawPrice === "number" ? rawPrice : Number(String(rawPrice).replace(/[^\d.]/g, ""));
    if (!Number.isFinite(price) || price <= 0) return;
    const id = `${product.id ?? product.handle ?? product.name}:${variant?.id ?? "default"}`;
    const cartProduct = {
      id,
      name: product.name,
      brand: product.brand || "ShopSuki",
      variantName: variant?.name || "",
      image: variant?.image || product.image || "",
      price,
    };
    setItems((current) => {
      const existing = current.find((item) => item.id === id);
      return existing
        ? current.map((item) => item.id === id ? { ...item, quantity: item.quantity + quantity } : item)
        : [...current, { ...cartProduct, quantity }];
    });
  }

  function setQuantity(id, quantity) {
    setItems((current) => quantity <= 0
      ? current.filter((item) => item.id !== id)
      : current.map((item) => item.id === id ? { ...item, quantity } : item));
  }

  function toggleFavorite(product) {
    const id = String(product.id ?? product.handle ?? product.name);
    setFavorites((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  return { items, itemCount, subtotal, favorites, addItem, setQuantity, toggleFavorite };
}
