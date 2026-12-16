export default function ShopPage() {
  return (
    <main style={{minHeight:"100vh",background:"var(--paper)",padding:"48px clamp(22px,6vw,92px)"}}>
      <a href="/" style={{fontSize:12,letterSpacing:".12em",textTransform:"uppercase"}}>← Back to Mizizi</a>
      <p className="eyebrow" style={{marginTop:70}}>The collection</p>
      <h1 className="serif" style={{fontSize:"clamp(42px,6vw,72px)",fontWeight:500,maxWidth:700}}>A considered collection, growing with time.</h1>
      <p style={{color:"var(--muted)",lineHeight:1.8,maxWidth:520}}>Our product catalogue is being prepared. Please check back soon or contact the Mizizi team for current availability.</p>
    </main>
  );
}