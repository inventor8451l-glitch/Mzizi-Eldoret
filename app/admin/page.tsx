import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function AdminPage(){
  const supabase=await createClient();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user || user.app_metadata?.role!=="admin") redirect("/admin/login");
  const [{count:products},{count:orders},{count:lowStock}] = await Promise.all([
    supabase.from("products").select("*",{count:"exact",head:true}),
    supabase.from("orders").select("*",{count:"exact",head:true}),
    supabase.from("inventory").select("*",{count:"exact",head:true}).lte("quantity_on_hand",3)
  ]);
  return <main className="admin-dashboard"><header><a href="/" className="admin-login-brand">MIZIZI <span>KENYA</span></a><form action="/auth/signout" method="post"><button className="admin-signout">Sign out</button></form></header><div className="admin-welcome"><span className="shop-kicker">MIZIZI STORE CONTROL</span><h1>Good day.</h1><p>Your store at a glance.</p></div><section className="admin-stats"><article><span>PRODUCTS</span><strong>{products??0}</strong></article><article><span>ORDERS</span><strong>{orders??0}</strong></article><article><span>LOW STOCK</span><strong>{lowStock??0}</strong></article></section><section className="admin-next"><h2>Store management</h2><p>The secure dashboard shell is ready. Product editing, image uploads, stock adjustments and order processing are the next modules to connect.</p><a href="/shop">View storefront ↗</a></section></main>;
}
