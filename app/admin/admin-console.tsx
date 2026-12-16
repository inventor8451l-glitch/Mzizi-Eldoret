"use client";

import { ChangeEvent, FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity, Archive, ArrowDownRight, ArrowUpRight, BadgeCheck, Boxes, Check,
  ChevronDown, ChevronLeft, ChevronRight, CircleAlert, ClipboardList, CloudUpload,
  CreditCard, Eye, EyeOff, FileImage, Filter, FolderPlus, Gauge, ImagePlus,
  LayoutDashboard, LogOut, Menu, MoreHorizontal, Package, Pencil, Plus, RefreshCw,
  Search, Settings2, ShoppingBag, ShoppingCart, SlidersHorizontal, Sparkles,
  Tag, Trash2, Truck, Upload, X
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Category = { id: string; name: string; slug: string; description?: string | null; sort_order?: number; is_active?: boolean };
type ProductImage = { id: string; storage_path: string; alt_text: string | null; sort_order: number };
type Product = {
  id: string; name: string; slug: string; sku: string | null; short_description: string | null;
  description: string | null; price_kes: number; compare_at_price_kes: number | null;
  category_id: string | null; is_published: boolean; is_featured: boolean; allow_backorder: boolean;
  created_at: string; categories: { name: string }[] | null;
  product_images: ProductImage[]; inventory: { quantity_on_hand: number; low_stock_threshold: number }[] | null;
};
type Order = {
  id: string; order_number: string; customer_name: string; customer_phone: string; customer_email: string | null;
  delivery_location: string; delivery_instructions: string | null; subtotal_kes: number; delivery_fee_kes: number;
  total_kes: number; payment_status: string; order_status: string; mpesa_receipt_number: string | null;
  created_at: string; order_items: { product_name: string; quantity: number; unit_price_kes: number; line_total_kes: number }[];
};
type Tab = "overview" | "products" | "orders" | "categories";
type Draft = {
  id?: string; name: string; slug: string; sku: string; category_id: string; short_description: string;
  description: string; price_kes: string; compare_at_price_kes: string; quantity: string;
  low_stock_threshold: string; is_featured: boolean; is_published: boolean; allow_backorder: boolean;
};

const blankDraft: Draft = {
  name: "", slug: "", sku: "", category_id: "", short_description: "", description: "",
  price_kes: "", compare_at_price_kes: "", quantity: "0", low_stock_threshold: "3",
  is_featured: false, is_published: false, allow_backorder: false
};
const money = (value: number | string) => "KSh " + Number(value || 0).toLocaleString("en-KE");
const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const dateLabel = (value: string) => new Date(value).toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
const publicImage = (path: string) => createClient().storage.from("mizizi-products").getPublicUrl(path).data.publicUrl;

export default function AdminConsole({ email }: { email: string }) {
  const supabase = useMemo(() => createClient(), []);
  const [tab, setTab] = useState<Tab>("overview");
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState<Draft>(blankDraft);
  const [files, setFiles] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<ProductImage[]>([]);
  const [removedImages, setRemovedImages] = useState<ProductImage[]>([]);
  const [saving, setSaving] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [categoryBusy, setCategoryBusy] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [orderFilter, setOrderFilter] = useState("all");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  const loadData = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true); else setLoading(true);
    const [p, c, o] = await Promise.all([
      supabase.from("products").select("id,name,slug,sku,short_description,description,price_kes,compare_at_price_kes,category_id,is_published,is_featured,allow_backorder,created_at,categories(name),product_images(id,storage_path,alt_text,sort_order),inventory(quantity_on_hand,low_stock_threshold)").order("created_at", { ascending: false }),
      supabase.from("categories").select("id,name,slug,description,sort_order,is_active").order("sort_order"),
      supabase.from("orders").select("id,order_number,customer_name,customer_phone,customer_email,delivery_location,delivery_instructions,subtotal_kes,delivery_fee_kes,total_kes,payment_status,order_status,mpesa_receipt_number,created_at,order_items(product_name,quantity,unit_price_kes,line_total_kes)").order("created_at", { ascending: false }).limit(100)
    ]);
    const errors = [p.error, c.error, o.error].filter(Boolean);
    if (errors.length) setNotice({ type: "error", text: errors[0]?.message || "Some store data could not be loaded." });
    if (!p.error) setProducts((p.data || []) as unknown as Product[]);
    if (!c.error) setCategories((c.data || []) as Category[]);
    if (!o.error) setOrders((o.data || []) as unknown as Order[]);
    setLoading(false); setRefreshing(false);
  }, [supabase]);

  useEffect(() => { void loadData(); }, [loadData]);

  const stats = useMemo(() => ({
    total: products.length,
    live: products.filter(p => p.is_published).length,
    low: products.filter(p => Number(p.inventory?.[0]?.quantity_on_hand || 0) <= Number(p.inventory?.[0]?.low_stock_threshold ?? 3)).length,
    pending: orders.filter(o => !["delivered", "cancelled"].includes(o.order_status)).length,
    revenue: orders.filter(o => o.payment_status === "paid").reduce((sum, o) => sum + Number(o.total_kes), 0)
  }), [products, orders]);

  const filteredProducts = useMemo(() => products.filter(p => {
    const q = query.toLowerCase().trim();
    const matches = !q || [p.name, p.sku || "", p.slug].some(v => v.toLowerCase().includes(q));
    return matches && (filter === "all" || (filter === "published" ? p.is_published : filter === "draft" ? !p.is_published : Number(p.inventory?.[0]?.quantity_on_hand || 0) <= Number(p.inventory?.[0]?.low_stock_threshold ?? 3)));
  }), [products, query, filter]);
  const filteredOrders = useMemo(() => orders.filter(o => orderFilter === "all" || o.order_status === orderFilter), [orders, orderFilter]);

  function openNewProduct() {
    setDraft(blankDraft); setFiles([]); setExistingImages([]); setRemovedImages([]); setEditorOpen(true); setNotice(null);
  }
  function openEditProduct(p: Product) {
    setDraft({
      id: p.id, name: p.name, slug: p.slug, sku: p.sku || "", category_id: p.category_id || "",
      short_description: p.short_description || "", description: p.description || "",
      price_kes: String(p.price_kes), compare_at_price_kes: p.compare_at_price_kes == null ? "" : String(p.compare_at_price_kes),
      quantity: String(p.inventory?.[0]?.quantity_on_hand ?? 0),
      low_stock_threshold: String(p.inventory?.[0]?.low_stock_threshold ?? 3),
      is_featured: p.is_featured, is_published: p.is_published, allow_backorder: p.allow_backorder
    });
    setExistingImages([...(p.product_images || [])].sort((a,b) => a.sort_order - b.sort_order));
    setRemovedImages([]); setFiles([]); setEditorOpen(true); setNotice(null);
  }
  function updateDraft<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft(old => ({ ...old, [key]: value }));
  }
  function handleFiles(e: ChangeEvent<HTMLInputElement>) {
    const selected = Array.from(e.target.files || []);
    const valid = selected.filter(file => ["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type) && file.size <= 5 * 1024 * 1024);
    if (valid.length !== selected.length) setNotice({ type: "error", text: "Use JPG, PNG, WebP or AVIF images up to 5 MB each." });
    setFiles(old => [...old, ...valid].slice(0, 8 - existingImages.length));
    e.target.value = "";
  }

  async function saveProduct(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setSaving(true); setNotice(null);
    try {
      const payload = {
        name: draft.name.trim(), slug: slugify(draft.slug || draft.name), sku: draft.sku.trim() || null,
        category_id: draft.category_id || null, short_description: draft.short_description.trim() || null,
        description: draft.description.trim() || null, price_kes: Number(draft.price_kes),
        compare_at_price_kes: draft.compare_at_price_kes ? Number(draft.compare_at_price_kes) : null,
        is_featured: draft.is_featured, is_published: draft.is_published, allow_backorder: draft.allow_backorder,
        updated_at: new Date().toISOString()
      };
      if (!payload.name || !payload.slug || !Number.isFinite(payload.price_kes) || payload.price_kes < 0) throw new Error("Enter a product name and a valid selling price.");
      let productId = draft.id;
      if (productId) {
        const { error } = await supabase.from("products").update(payload).eq("id", productId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("products").insert(payload).select("id").single();
        if (error) throw error;
        productId = data.id;
      }
      const { error: stockError } = await supabase.from("inventory").upsert({
        product_id: productId, quantity_on_hand: Math.max(0, Math.floor(Number(draft.quantity) || 0)),
        low_stock_threshold: Math.max(0, Math.floor(Number(draft.low_stock_threshold) || 0)), updated_at: new Date().toISOString()
      }, { onConflict: "product_id" });
      if (stockError) throw stockError;

      for (const img of removedImages) {
        await supabase.from("product_images").delete().eq("id", img.id);
        await supabase.storage.from("mizizi-products").remove([img.storage_path]);
      }
      if (files.length) {
        const uploads = await Promise.all(files.map(async (file, index) => {
          const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
          const path = productId + "/" + Date.now() + "-" + index + "." + ext;
          const { error } = await supabase.storage.from("mizizi-products").upload(path, file, { contentType: file.type, upsert: false });
          if (error) throw error;
          return { product_id: productId, storage_path: path, alt_text: draft.name.trim(), sort_order: existingImages.length + index };
        }));
        const { error } = await supabase.from("product_images").insert(uploads);
        if (error) throw error;
      }
      setEditorOpen(false); setNotice({ type: "success", text: draft.id ? "Product changes saved." : "Product added to your catalogue." });
      await loadData(true);
    } catch (err) {
      setNotice({ type: "error", text: err instanceof Error ? err.message : "The product could not be saved." });
    } finally { setSaving(false); }
  }

  async function togglePublished(p: Product) {
    const { error } = await supabase.from("products").update({ is_published: !p.is_published, updated_at: new Date().toISOString() }).eq("id", p.id);
    if (error) setNotice({ type: "error", text: error.message });
    else { setNotice({ type: "success", text: p.is_published ? "Product hidden from the shop." : "Product published to the shop." }); await loadData(true); }
  }

  async function removeProduct(p: Product) {
    if (!window.confirm("Remove " + p.name + " from the catalogue? Products already used in orders will be archived instead, preserving order history.")) return;
    const { count, error: countError } = await supabase.from("order_items").select("id", { count: "exact", head: true }).eq("product_id", p.id);
    if (countError) { setNotice({ type: "error", text: countError.message }); return; }
    if ((count || 0) > 0) {
      const { error } = await supabase.from("products").update({ is_published: false }).eq("id", p.id);
      if (error) setNotice({ type: "error", text: error.message });
      else setNotice({ type: "success", text: "This product is in order history, so it has been safely hidden instead of deleted." });
    } else {
      const paths = (p.product_images || []).map(i => i.storage_path);
      if (paths.length) await supabase.storage.from("mizizi-products").remove(paths);
      const { error } = await supabase.from("products").delete().eq("id", p.id);
      if (error) setNotice({ type: "error", text: error.message });
      else setNotice({ type: "success", text: "Product removed." });
    }
    await loadData(true);
  }

  async function createCategory(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); const name = categoryName.trim(); if (!name) return;
    setCategoryBusy(true);
    const { error } = await supabase.from("categories").insert({ name, slug: slugify(name), sort_order: categories.length });
    if (error) setNotice({ type: "error", text: error.message });
    else { setCategoryName(""); setNotice({ type: "success", text: "Category created." }); await loadData(true); }
    setCategoryBusy(false);
  }

  async function changeOrderStatus(order: Order, status: string) {
    const { error } = await supabase.from("orders").update({ order_status: status, updated_at: new Date().toISOString() }).eq("id", order.id);
    if (error) setNotice({ type: "error", text: error.message });
    else { setNotice({ type: "success", text: "Order status updated." }); setSelectedOrder(null); await loadData(true); }
  }

  const navItems: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "products", label: "Products", icon: Package },
    { id: "orders", label: "Orders", icon: ClipboardList },
    { id: "categories", label: "Categories", icon: Tag }
  ];

  return (
    <main className="mz-admin">
      <aside className={"mz-sidebar" + (mobileMenu ? " is-open" : "")}>
        <a className="mz-admin-brand" href="/"><span className="mz-brand-symbol"><svg viewBox="0 0 44 44" aria-hidden="true"><path d="M22 34V18m0 8-8-8m8 11 9-9M22 19l-1-9m1 24-6 5m6-5 6 5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/><path d="M21 10c-6-5-11 0-7 5-5 1-4 7 2 8m6-13c6-5 11 0 7 5 5 1 4 7-2 8" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></svg></span><span><strong>MIZIZI</strong><small>STORE STUDIO</small></span></a>
        <div className="mz-side-label">WORKSPACE</div>
        <nav className="mz-side-nav">{navItems.map(item => { const Icon = item.icon; return <button key={item.id} className={tab === item.id ? "active" : ""} onClick={() => { setTab(item.id); setMobileMenu(false); setEditorOpen(false); }}><Icon size={17} strokeWidth={1.8}/><span>{item.label}</span>{item.id === "orders" && stats.pending > 0 && <i>{stats.pending}</i>}</button>; })}</nav>
        <div className="mz-side-bottom"><div className="mz-side-profile"><span className="mz-avatar">M</span><span><strong>Store administrator</strong><small>{email}</small></span></div><form action="/auth/signout" method="post"><button className="mz-signout"><LogOut size={16}/> Sign out</button></form></div>
      </aside>

      <section className="mz-admin-main">
        <header className="mz-admin-topbar">
          <button className="mz-mobile-menu" onClick={() => setMobileMenu(!mobileMenu)} aria-label="Toggle navigation"><Menu size={19}/></button>
          <div className="mz-breadcrumb"><span>Workspace</span><ChevronRight size={13}/><strong>{navItems.find(n => n.id === tab)?.label}</strong></div>
          <div className="mz-top-actions"><span className="mz-live-dot">Store connected</span><button onClick={() => void loadData(true)} disabled={refreshing} aria-label="Refresh store data"><RefreshCw size={16} className={refreshing ? "mz-spin" : ""}/></button><a href="/shop" target="_blank" rel="noreferrer"><Eye size={16}/> View shop</a></div>
        </header>

        <div className="mz-admin-content">
          {notice && <div className={"mz-notice " + notice.type}><span>{notice.type === "success" ? <Check size={16}/> : <CircleAlert size={16}/>}</span>{notice.text}<button onClick={() => setNotice(null)} aria-label="Dismiss"><X size={15}/></button></div>}

          {tab === "overview" && <>
            <div className="mz-page-heading"><div><span className="mz-eyebrow">YOUR STORE, AT A GLANCE</span><h1>Good things are growing.</h1><p>Welcome back. Here’s what’s happening at Mizizi today.</p></div><button className="mz-primary" onClick={openNewProduct}><Plus size={16}/> Add a product</button></div>
            <div className="mz-stat-grid">
              <article><span className="mz-stat-icon olive"><Package size={18}/></span><small>All products</small><strong>{loading ? "—" : stats.total}</strong><em>{stats.live} visible in the shop</em></article>
              <article><span className="mz-stat-icon clay"><ShoppingBag size={18}/></span><small>Open orders</small><strong>{loading ? "—" : stats.pending}</strong><em>Awaiting fulfilment</em></article>
              <article><span className="mz-stat-icon gold"><Boxes size={18}/></span><small>Low stock</small><strong>{loading ? "—" : stats.low}</strong><em>At or below reorder level</em></article>
              <article><span className="mz-stat-icon dark"><CreditCard size={18}/></span><small>Paid order value</small><strong>{loading ? "—" : money(stats.revenue)}</strong><em>Confirmed paid orders</em></article>
            </div>
            <div className="mz-overview-grid">
              <section className="mz-panel mz-recent-products"><div className="mz-panel-head"><div><span className="mz-eyebrow">CATALOGUE</span><h2>Recently added</h2></div><button className="mz-text-button" onClick={() => setTab("products")}>All products <ArrowUpRight size={14}/></button></div>
                {products.slice(0,5).map(p => <div className="mz-mini-row" key={p.id}><div className="mz-mini-image">{p.product_images?.[0] ? <img src={publicImage(p.product_images[0].storage_path)} alt=""/> : <Package size={18}/>}</div><div className="mz-mini-copy"><strong>{p.name}</strong><small>{p.sku || "No SKU"}</small></div><b>{money(p.price_kes)}</b><span className={"mz-status " + (p.is_published ? "published" : "draft")}>{p.is_published ? "Live" : "Draft"}</span><button onClick={() => openEditProduct(p)} aria-label={"Edit " + p.name}><Pencil size={15}/></button></div>)}
                {!loading && products.length === 0 && <div className="mz-empty"><Package size={25}/><strong>Your catalogue starts here.</strong><span>Add your first piece to bring the shop to life.</span><button onClick={openNewProduct}>Create first product</button></div>}
              </section>
              <section className="mz-panel mz-recent-orders"><div className="mz-panel-head"><div><span className="mz-eyebrow">CUSTOMER ACTIVITY</span><h2>Recent orders</h2></div><button className="mz-text-button" onClick={() => setTab("orders")}>View all <ArrowUpRight size={14}/></button></div>
                {orders.slice(0,5).map(o => <button className="mz-order-row" key={o.id} onClick={() => { setSelectedOrder(o); setTab("orders"); }}><span className="mz-order-mark"><ShoppingBag size={16}/></span><span className="mz-order-copy"><strong>{o.customer_name}</strong><small>{o.order_number} · {dateLabel(o.created_at)}</small></span><span className="mz-order-value">{money(o.total_kes)}<small>{o.order_status.replaceAll("_"," ")}</small></span></button>)}
                {!loading && orders.length === 0 && <div className="mz-empty compact"><ClipboardList size={22}/><span>No customer orders yet.</span></div>}
              </section>
            </div>
            <div className="mz-tip"><Sparkles size={18}/><div><strong>A considered collection begins with the details.</strong><p>Use clear product photography, precise descriptions and accurate stock counts to keep the shop feeling intentional.</p></div></div>
          </>}

          {tab === "products" && <>
            <div className="mz-page-heading"><div><span className="mz-eyebrow">THE COLLECTION</span><h1>Products</h1><p>Manage the pieces, pricing, photography and availability in your shop.</p></div><button className="mz-primary" onClick={openNewProduct}><Plus size={16}/> Add product</button></div>
            <div className="mz-toolbar"><label className="mz-search"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by name or SKU"/></label><label className="mz-filter"><SlidersHorizontal size={15}/><select value={filter} onChange={e => setFilter(e.target.value)}><option value="all">All products</option><option value="published">Published</option><option value="draft">Drafts</option><option value="low">Low stock</option></select><ChevronDown size={14}/></label><span className="mz-count">{filteredProducts.length} items</span></div>
            <section className="mz-panel mz-products-table"><div className="mz-table-head"><span>PRODUCT</span><span>PRICE</span><span>INVENTORY</span><span>STATUS</span><span>ACTIONS</span></div>
              {filteredProducts.map(p => <div className="mz-product-row" key={p.id}><div className="mz-product-identity"><div className="mz-product-thumb">{p.product_images?.[0] ? <img src={publicImage(p.product_images[0].storage_path)} alt=""/> : <Package size={20}/>}</div><div><strong>{p.name}</strong><small>{p.sku || "No SKU"} · {p.categories?.[0]?.name || "Uncategorised"}</small></div></div><strong className="mz-row-price">{money(p.price_kes)}</strong><span className={"mz-stock " + (Number(p.inventory?.[0]?.quantity_on_hand || 0) <= Number(p.inventory?.[0]?.low_stock_threshold ?? 3) ? "low" : "")}>{p.inventory?.[0]?.quantity_on_hand ?? 0} in stock</span><span className={"mz-status " + (p.is_published ? "published" : "draft")}>{p.is_published ? "Published" : "Draft"}</span><div className="mz-row-actions"><button onClick={() => openEditProduct(p)} aria-label="Edit product"><Pencil size={15}/></button><button onClick={() => void togglePublished(p)} aria-label={p.is_published ? "Unpublish" : "Publish"}>{p.is_published ? <EyeOff size={15}/> : <Eye size={15}/>}</button><button className="danger" onClick={() => void removeProduct(p)} aria-label="Remove product"><Trash2 size={15}/></button></div></div>)}
              {!loading && filteredProducts.length === 0 && <div className="mz-empty"><Package size={25}/><strong>No products found.</strong><span>Try another search or add a new product.</span><button onClick={openNewProduct}>Add a product</button></div>}
            </section>
          </>}

          {tab === "orders" && <>
            <div className="mz-page-heading"><div><span className="mz-eyebrow">CUSTOMER FULFILMENT</span><h1>Orders</h1><p>Review customer details, payment state and delivery progress.</p></div><span className="mz-order-total">{orders.length} total orders</span></div>
            <div className="mz-toolbar"><label className="mz-filter"><Filter size={15}/><select value={orderFilter} onChange={e => setOrderFilter(e.target.value)}><option value="all">All statuses</option>{["payment_pending","paid","confirmed","processing","ready","dispatched","delivered","cancelled"].map(s => <option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}</select><ChevronDown size={14}/></label><span className="mz-count">{filteredOrders.length} orders</span></div>
            <section className="mz-panel mz-products-table"><div className="mz-order-table-head"><span>ORDER</span><span>CUSTOMER</span><span>DATE</span><span>PAYMENT</span><span>TOTAL</span><span>STATUS</span></div>
              {filteredOrders.map(o => <button className="mz-order-table-row" key={o.id} onClick={() => setSelectedOrder(o)}><strong>{o.order_number}</strong><span>{o.customer_name}<small>{o.customer_phone}</small></span><span>{dateLabel(o.created_at)}</span><span className={"mz-status " + (o.payment_status === "paid" ? "published" : "draft")}>{o.payment_status}</span><b>{money(o.total_kes)}</b><span className="mz-order-state">{o.order_status.replaceAll("_"," ")} <ChevronRight size={14}/></span></button>)}
              {!loading && filteredOrders.length === 0 && <div className="mz-empty"><ClipboardList size={25}/><strong>No orders in this view.</strong><span>New customer orders will appear here.</span></div>}
            </section>
            {selectedOrder && <div className="mz-modal-backdrop" onClick={() => setSelectedOrder(null)}><section className="mz-order-modal" onClick={e => e.stopPropagation()}><div className="mz-modal-head"><div><span className="mz-eyebrow">ORDER DETAILS</span><h2>{selectedOrder.order_number}</h2></div><button onClick={() => setSelectedOrder(null)} aria-label="Close"><X size={19}/></button></div><div className="mz-customer-details"><div><small>CUSTOMER</small><strong>{selectedOrder.customer_name}</strong><span>{selectedOrder.customer_phone}</span>{selectedOrder.customer_email && <span>{selectedOrder.customer_email}</span>}</div><div><small>DELIVERY LOCATION</small><strong>{selectedOrder.delivery_location}</strong><span>{selectedOrder.delivery_instructions || "No additional instructions"}</span></div></div><div className="mz-order-items">{(selectedOrder.order_items || []).map((item,i) => <div key={i}><span>{item.quantity} × {item.product_name}</span><b>{money(item.line_total_kes)}</b></div>)}</div><div className="mz-order-sum"><span>Subtotal</span><b>{money(selectedOrder.subtotal_kes)}</b><span>Delivery</span><b>{money(selectedOrder.delivery_fee_kes)}</b><strong>Total</strong><strong>{money(selectedOrder.total_kes)}</strong></div><div className="mz-order-payment"><span>Payment: <b>{selectedOrder.payment_status}</b></span>{selectedOrder.mpesa_receipt_number && <span>M-Pesa receipt: <b>{selectedOrder.mpesa_receipt_number}</b></span>}</div><label className="mz-status-select">Update fulfilment status<select value={selectedOrder.order_status} onChange={e => void changeOrderStatus(selectedOrder,e.target.value)}>{["payment_pending","paid","confirmed","processing","ready","dispatched","delivered","cancelled"].map(s => <option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}</select></label></section></div>}
          </>}

          {tab === "categories" && <>
            <div className="mz-page-heading"><div><span className="mz-eyebrow">COLLECTION STRUCTURE</span><h1>Categories</h1><p>Keep the collection organised and easy to discover.</p></div></div>
            <div className="mz-category-layout"><section className="mz-panel mz-category-create"><span className="mz-eyebrow">NEW CATEGORY</span><h2>Add a category</h2><form onSubmit={createCategory}><label>Category name<input value={categoryName} onChange={e => setCategoryName(e.target.value)} placeholder="e.g. Home & living" required/></label><button className="mz-primary" disabled={categoryBusy}><FolderPlus size={16}/>{categoryBusy ? "Creating…" : "Create category"}</button></form></section><section className="mz-panel mz-category-list"><div className="mz-panel-head"><div><span className="mz-eyebrow">YOUR COLLECTIONS</span><h2>Active categories</h2></div><span className="mz-count">{categories.length} total</span></div>{categories.map(c => <div className="mz-category-row" key={c.id}><span className="mz-category-icon"><Tag size={17}/></span><div><strong>{c.name}</strong><small>/{c.slug}</small></div><span>{products.filter(p => p.category_id === c.id).length} products</span><BadgeCheck size={16}/></div>)}{categories.length === 0 && <div className="mz-empty compact"><Tag size={22}/><span>No categories yet.</span></div>}</section></div>
          </>}
        </div>
      </section>

      {editorOpen && <div className="mz-modal-backdrop mz-editor-backdrop" onClick={() => !saving && setEditorOpen(false)}><section className="mz-product-editor" onClick={e => e.stopPropagation()}><div className="mz-modal-head"><div><span className="mz-eyebrow">{draft.id ? "EDIT THE DETAILS" : "GROW THE COLLECTION"}</span><h2>{draft.id ? "Edit product" : "Add a product"}</h2><p>Good photography and accurate details make all the difference.</p></div><button onClick={() => setEditorOpen(false)} disabled={saving} aria-label="Close editor"><X size={19}/></button></div><form onSubmit={saveProduct}>
        <div className="mz-editor-grid">
          <label className="mz-field mz-wide">Product name<input value={draft.name} onChange={e => { updateDraft("name",e.target.value); if (!draft.id) updateDraft("slug",slugify(e.target.value)); }} placeholder="e.g. Hand-painted ceramic vessel" required/></label>
          <label className="mz-field">URL slug<input value={draft.slug} onChange={e => updateDraft("slug",slugify(e.target.value))} placeholder="product-name" required/></label>
          <label className="mz-field">SKU / reference<input value={draft.sku} onChange={e => updateDraft("sku",e.target.value)} placeholder="MZ-001"/></label>
          <label className="mz-field">Category<select value={draft.category_id} onChange={e => updateDraft("category_id",e.target.value)}><option value="">Uncategorised</option>{categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="mz-field">Selling price (KES)<input type="number" min="0" step="0.01" value={draft.price_kes} onChange={e => updateDraft("price_kes",e.target.value)} placeholder="0.00" required/></label>
          <label className="mz-field">Compare-at price (KES)<input type="number" min="0" step="0.01" value={draft.compare_at_price_kes} onChange={e => updateDraft("compare_at_price_kes",e.target.value)} placeholder="Optional"/></label>
          <label className="mz-field">Available stock<input type="number" min="0" step="1" value={draft.quantity} onChange={e => updateDraft("quantity",e.target.value)} required/></label>
          <label className="mz-field">Low-stock alert at<input type="number" min="0" step="1" value={draft.low_stock_threshold} onChange={e => updateDraft("low_stock_threshold",e.target.value)}/></label>
          <label className="mz-field mz-wide">Short description<input value={draft.short_description} onChange={e => updateDraft("short_description",e.target.value)} placeholder="A concise introduction shown in the collection"/></label>
          <label className="mz-field mz-wide">Full product description<textarea rows={4} value={draft.description} onChange={e => updateDraft("description",e.target.value)} placeholder="Materials, dimensions, origin, care instructions and the story behind the piece…"/></label>
        </div>
        <div className="mz-upload-section"><div><span className="mz-eyebrow">PRODUCT PHOTOGRAPHY</span><h3>Show the piece at its best.</h3><p>JPG, PNG, WebP or AVIF · up to 5 MB each · maximum 8 images</p></div><label className="mz-upload-zone"><ImagePlus size={22}/><strong>Choose images</strong><span>Browse your device or camera roll</span><input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple onChange={handleFiles}/></label>
          {(existingImages.length > 0 || files.length > 0) && <div className="mz-image-previews">{existingImages.map(img => <div className="mz-image-preview" key={img.id}><img src={publicImage(img.storage_path)} alt={img.alt_text || ""}/><button type="button" onClick={() => { setRemovedImages(old => [...old,img]); setExistingImages(old => old.filter(i => i.id !== img.id)); }} aria-label="Remove image"><X size={14}/></button></div>)}{files.map((file,i) => <div className="mz-image-preview" key={file.name + i}><img src={URL.createObjectURL(file)} alt={file.name}/><button type="button" onClick={() => setFiles(old => old.filter((_,n) => n !== i))} aria-label="Remove selected image"><X size={14}/></button></div>)}</div>}
        </div>
        <div className="mz-publish-options"><label><input type="checkbox" checked={draft.is_published} onChange={e => updateDraft("is_published",e.target.checked)}/><span><strong>Publish to storefront</strong><small>Make this product visible to customers.</small></span></label><label><input type="checkbox" checked={draft.is_featured} onChange={e => updateDraft("is_featured",e.target.checked)}/><span><strong>Feature this product</strong><small>Give it priority in the collection.</small></span></label><label><input type="checkbox" checked={draft.allow_backorder} onChange={e => updateDraft("allow_backorder",e.target.checked)}/><span><strong>Allow backorders</strong><small>Accept orders when stock reaches zero.</small></span></label></div>
        <div className="mz-editor-footer"><button type="button" className="mz-secondary" onClick={() => setEditorOpen(false)} disabled={saving}>Cancel</button><button className="mz-primary" disabled={saving}>{saving ? <><RefreshCw size={15} className="mz-spin"/> Saving…</> : <><Check size={16}/> Save product</>}</button></div>
      </form></section></div>}
    </main>
  );
}
