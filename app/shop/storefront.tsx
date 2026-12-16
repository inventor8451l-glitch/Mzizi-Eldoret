"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ShoppingBag, Menu, X, ArrowUpRight, Search } from "lucide-react";

type Product = {
  id: string; name: string; slug: string; short_description: string | null;
  price_kes: number; compare_at_price_kes: number | null; is_featured: boolean;
  categories: { name: string; slug: string }[] | null;
  product_images: { storage_path: string; alt_text: string | null; sort_order: number }[];
  inventory: { quantity_on_hand: number }[] | null;
};
type Category = { id: string; name: string; slug: string };

export default function Storefront() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const heroVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      supabase.from("products").select("id,name,slug,short_description,price_kes,compare_at_price_kes,is_featured,categories(name,slug),product_images(storage_path,alt_text,sort_order),inventory(quantity_on_hand)").eq("is_published", true).order("is_featured", { ascending: false }).order("created_at", { ascending: false }),
      supabase.from("categories").select("id,name,slug").eq("is_active", true).order("sort_order")
    ]).then(([p, c]) => {
      if (p.error) setError("We couldn’t load the collection just now. Please refresh the page.");
      else setProducts((p.data ?? []) as unknown as Product[]);
      if (!c.error) setCategories((c.data ?? []) as Category[]);
      setLoading(false);
    });
    try {
      const saved = window.localStorage.getItem("mizizi-cart");
      if (saved) setCart(JSON.parse(saved) as Record<string, number>);
    } catch { /* Ignore malformed local cart data. */ }
  }, []);

  useEffect(() => {
    const video = heroVideoRef.current;
    if (!video) return;

    let disposed = false;
    const resumePlayback = () => {
      if (disposed || document.visibilityState !== "visible") return;
      if (video.ended) video.currentTime = 0;
      if (video.paused) {
        const playback = video.play();
        if (playback) playback.catch(() => {
          // A browser can temporarily block autoplay; later media or visibility
          // events retry playback without affecting the storefront.
        });
      }
    };

    video.addEventListener("loadeddata", resumePlayback);
    video.addEventListener("canplay", resumePlayback);
    video.addEventListener("ended", resumePlayback);
    document.addEventListener("visibilitychange", resumePlayback);
    window.addEventListener("pageshow", resumePlayback);
    window.addEventListener("focus", resumePlayback);
    resumePlayback();

    return () => {
      disposed = true;
      video.removeEventListener("loadeddata", resumePlayback);
      video.removeEventListener("canplay", resumePlayback);
      video.removeEventListener("ended", resumePlayback);
      document.removeEventListener("visibilitychange", resumePlayback);
      window.removeEventListener("pageshow", resumePlayback);
      window.removeEventListener("focus", resumePlayback);
    };
  }, []);

  useEffect(() => {
    window.localStorage.setItem("mizizi-cart", JSON.stringify(cart));
  }, [cart]);

  const filtered = useMemo(() => products.filter((p) => {
    const matchesCategory = activeCategory === "all" || p.categories?.[0]?.slug === activeCategory;
    const term = search.trim().toLowerCase();
    return matchesCategory && (!term || p.name.toLowerCase().includes(term) || (p.short_description ?? "").toLowerCase().includes(term));
  }), [products, activeCategory, search]);

  const cartItems = products.filter(p => (cart[p.id] ?? 0) > 0);
  const cartCount = Object.values(cart).reduce((sum, n) => sum + n, 0);
  const cartTotal = cartItems.reduce((sum, p) => sum + Number(p.price_kes) * (cart[p.id] ?? 0), 0);
  const money = (value: number) => "KSh " + value.toLocaleString("en-KE");
  const imageUrl = (path?: string) => path ? createClient().storage.from("mizizi-products").getPublicUrl(path).data.publicUrl : "";

  function changeQty(id: string, delta: number) {
    setCart(current => {
      const next = { ...current, [id]: Math.max(0, (current[id] ?? 0) + delta) };
      if (!next[id]) delete next[id];
      return next;
    });
  }

  return (
    <main className="store">
      <div className="store-topline">A CURATED COLLECTION OF AFRICAN ART, CRAFT & DESIGN <span> · </span> ROOTED IN KENYA</div>
      <header className="store-header">
        <a className="store-brand" href="/" aria-label="Mizizi Kenya home">
          <span className="tree-emblem"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 49V25M32 31 21 21M32 34 44 22M32 26 31 12M32 39 20 36M32 41 45 35M32 49 25 56M32 49 39 56M32 49 32 59" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="M31 13c-8-8-16-2-12 5-8 1-7 11 2 11M33 13c8-8 16-2 12 5 8 1 7 11-2 11" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg></span>
          <span><strong>MIZIZI</strong><small>KENYA · WHERE HERITAGE MEETS CHAMPIONS</small></span>
        </a>
        <button className="mobile-nav-toggle" onClick={() => setMobileNavOpen(v => !v)} aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileNavOpen}>{mobileNavOpen ? <X size={19}/> : <Menu size={19}/>}</button>
        <nav className={"store-nav liquid-nav" + (mobileNavOpen ? " is-open" : "")}><a className="nav-current" href="/shop" onClick={() => setMobileNavOpen(false)}>Shop</a><a href="/#about" onClick={() => setMobileNavOpen(false)}>Our roots</a><a href="/#contact" onClick={() => setMobileNavOpen(false)}>Contact</a></nav>
        <div className="store-tools"><a className="admin-link" href="/admin/login">Admin <ArrowUpRight size={12}/></a></div>
      </header>

      <section className="shop-intro">
        <div className="shop-intro-media" aria-hidden="true">
          <video ref={heroVideoRef} className="shop-intro-video" autoPlay muted loop playsInline preload="auto" tabIndex={-1} aria-hidden="true">
            <source src="/mizizi-hero.mp4" type="video/mp4" />
          </video>
          <div className="shop-intro-shade" />
        </div>
        <div className="shop-intro-copy"><span className="shop-kicker">THE MIZIZI COLLECTION</span><h1>Find your next<br/><i>conversation piece.</i></h1><p>Artful objects, thoughtful gifts and heritage-led design. Discover pieces selected to bring character into your home.</p></div>
      </section>

      <section className="catalogue" id="collection">
        <div className="catalogue-heading"><div><span className="shop-kicker">SHOP THE COLLECTION</span><h2>Objects worth keeping</h2></div><label className="search-box"><Search aria-hidden="true" size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search the collection" aria-label="Search products"/></label></div>
        <div className="catalogue-controls"><div className="category-tabs"><button className={activeCategory === "all" ? "active" : ""} onClick={() => setActiveCategory("all")}>All pieces</button>{categories.map(c => <button key={c.id} className={activeCategory === c.slug ? "active" : ""} onClick={() => setActiveCategory(c.slug)}>{c.name}</button>)}</div><span className="result-count">{loading ? "Loading collection…" : `${filtered.length} ${filtered.length === 1 ? "piece" : "pieces"}`}</span></div>

        {error && <div className="catalogue-message">{error}</div>}
        {!loading && !error && products.length === 0 && <div className="empty-collection"><span className="empty-mark">✳</span><h3>The shelves are being arranged.</h3><p>Our first pieces will appear here as soon as the Mizizi team adds them to the catalogue.</p><a href="/admin/login">Go to store management ↗</a></div>}
        {!loading && !error && products.length > 0 && filtered.length === 0 && <div className="catalogue-message">No pieces match that search. Try another name or category.</div>}
        <div className="product-grid">{filtered.map((p, index) => {
          const photo = [...(p.product_images ?? [])].sort((a,b) => a.sort_order-b.sort_order)[0];
          const src = imageUrl(photo?.storage_path);
          const stock = p.inventory?.[0]?.quantity_on_hand;
          const isSoldOut = typeof stock === "number" && stock <= 0;
          const stockUnknown = typeof stock !== "number";
          return <article className="product-card" key={p.id}>
            <a className="product-photo" href={`/product/${p.slug}`}>
              {src ? <img src={src} alt={photo?.alt_text || p.name}/> : <div className="product-no-photo"><span>MIZIZI</span><small>OBJECTS WITH ROOTS</small></div>}
              {p.is_featured && <span className="product-badge">FEATURED</span>}
              {isSoldOut && <span className="stock-badge">SOLD OUT</span>}
              {stockUnknown && <span className="stock-badge stock-checking">STOCK CHECK</span>}
              <span className="quick-view">VIEW PIECE ↗</span>
            </a>
            <div className="product-meta"><div><span className="product-category">{p.categories?.[0]?.name ?? "MIZIZI COLLECTION"}</span><h3>{p.name}</h3></div><strong>KSh {Number(p.price_kes).toLocaleString("en-KE")}</strong></div>
            {p.short_description && <p className="product-description">{p.short_description}</p>}
            <button className="add-to-bag" disabled={isSoldOut || stockUnknown} onClick={() => { changeQty(p.id, 1); setCartOpen(true); }}>{isSoldOut ? "Currently unavailable" : stockUnknown ? "Stock being confirmed" : "Add to bag  +"}</button>
          </article>;
        })}</div>
      </section>

      <section className="store-promise" id="about"><span>THE MIZIZI POINT OF VIEW</span><p>Rooted in heritage. Selected for the way we live now.</p><a href="/#contact">Discover the Mizizi story ↗</a></section>
      <footer className="store-footer" id="contact"><a className="footer-brand" href="/">MIZIZI KENYA</a><span>WHERE HERITAGE MEETS CHAMPIONS</span><span>© {new Date().getFullYear()} MIZIZI KENYA</span></footer>

      <button className={"floating-cart" + (cartCount > 0 ? " has-items" : "")} onClick={() => setCartOpen(true)} aria-label={"Open shopping bag, " + cartCount + " items"}><span className="floating-cart-icon"><ShoppingBag size={19} strokeWidth={1.8}/><i>{cartCount}</i></span><span className="floating-cart-copy"><strong>Your bag</strong><small>{cartCount ? money(cartTotal) : "Discover the collection"}</small></span><ArrowUpRight size={16}/></button>
      {cartOpen && <div className="cart-backdrop" onClick={() => setCartOpen(false)}><aside className="cart-panel" onClick={e => e.stopPropagation()}><div className="cart-head"><div><span className="shop-kicker">YOUR SELECTION</span><h2>Shopping bag ({cartCount})</h2></div><button onClick={() => setCartOpen(false)} aria-label="Close bag">×</button></div>{cartItems.length === 0 ? <div className="cart-empty">Your bag is waiting for something special.</div> : <><div className="cart-lines">{cartItems.map(p => <div className="cart-line" key={p.id}><div><strong>{p.name}</strong><small>KSh {Number(p.price_kes).toLocaleString("en-KE")}</small></div><div className="quantity-control"><button onClick={() => changeQty(p.id,-1)} aria-label="Remove one">−</button><span>{cart[p.id]}</span><button onClick={() => changeQty(p.id,1)} aria-label="Add one">+</button></div></div>)}</div><div className="cart-total"><span>Subtotal</span><strong>KSh {cartTotal.toLocaleString("en-KE")}</strong></div><p className="cart-note">Delivery is arranged with you after checkout.</p><button className="checkout-button" disabled>M-Pesa checkout is being connected</button></>}</aside></div>}
    </main>
  );
}
