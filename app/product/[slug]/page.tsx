import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export default async function ProductPage({params}:{params:Promise<{slug:string}>}){
  const {slug}=await params;
  const supabase=await createClient();
  const {data,error}=await supabase.from("products").select("id,name,slug,description,short_description,price_kes,compare_at_price_kes,categories(name),product_images(storage_path,alt_text,sort_order),inventory(quantity_on_hand)").eq("slug",slug).eq("is_published",true).maybeSingle();
  if(error||!data) notFound();
  const images=[...(data.product_images??[])].sort((a,b)=>a.sort_order-b.sort_order);
  const image=images[0];
  const photo=image?supabase.storage.from("mizizi-products").getPublicUrl(image.storage_path).data.publicUrl:null;
  const stock=data.inventory?.[0]?.quantity_on_hand??0;
  return <main className="product-detail"><header><Link className="admin-login-brand" href="/">MIZIZI <span>KENYA</span></Link><Link className="detail-back" href="/shop">← Back to collection</Link></header><section className="detail-layout"><div className="detail-image">{photo?<img src={photo} alt={image?.alt_text||data.name}/>:<div className="product-no-photo"><span>MIZIZI</span><small>OBJECTS WITH ROOTS</small></div>}</div><div className="detail-copy"><span className="shop-kicker">{data.categories?.[0]?.name??"MIZIZI COLLECTION"}</span><h1>{data.name}</h1><strong className="detail-price">KSh {Number(data.price_kes).toLocaleString("en-KE")}</strong><p>{data.description||data.short_description||"A distinctive piece from the Mizizi collection."}</p><span className={stock>0?"detail-stock":"detail-stock sold"}>{stock>0?`IN STOCK · ${stock} AVAILABLE`:"CURRENTLY UNAVAILABLE"}</span><Link className="detail-action" href="/shop">Continue shopping ↗</Link><small>Delivery arrangements are confirmed personally after an order is placed.</small></div></section></main>;
}
