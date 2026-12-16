const categories = [
  { number: "01", title: "Art & Objects", copy: "Distinctive pieces that bring character, meaning and thoughtful detail into your space." },
  { number: "02", title: "Home & Living", copy: "Heritage-inspired accents selected to make everyday spaces feel considered and personal." },
  { number: "03", title: "Gifts & Keepsakes", copy: "Memorable finds chosen for the stories they carry and the people they celebrate." },
];

export default function Home() {
  return (
    <main className="site-shell">
      <div className="announcement">A celebration of craft, culture and considered living</div>
      <header className="nav">
        <a className="brand" href="/" aria-label="Mizizi Kenya home">
          <span className="brand-mark">M</span>
          <span><span className="brand-name">MIZIZI</span><span className="brand-sub" style={{display:"block"}}>KENYA · ROOTED IN CULTURE</span></span>
        </a>
        <nav className="nav-links" aria-label="Main navigation">
          <a href="#collections">Collections</a><a href="#story">Our story</a><a href="#contact">Contact</a>
        </nav>
        <a className="nav-cta" href="#collections">Explore the shop ↗</a>
      </header>

      <section className="hero">
        <div>
          <div className="eyebrow">Where heritage meets champions</div>
          <h1>Objects with roots.<br/><em>Stories that stay.</em></h1>
          <p className="hero-copy">Discover a thoughtful collection of art, handcrafted pieces and heritage-inspired finds. Every piece has a place, a purpose and a story worth bringing home.</p>
          <div className="hero-actions"><a className="button-dark" href="#collections">Discover the collection ↗</a><a className="button-outline" href="#story">Our philosophy</a></div>
          <div className="hero-note">ROOTED IN CULTURE · MADE TO BE KEPT</div>
        </div>
        <div className="hero-visual">
          <img src="https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=1400&q=85" alt="Handcrafted ceramic art and sculptural objects" />
          <div className="hero-stamp">Curated<br/>with purpose<br/>✳</div>
          <div className="visual-caption">The art of meaningful living.</div>
        </div>
      </section>

      <section className="section" id="collections">
        <div className="section-head"><div><div className="eyebrow">Explore Mizizi</div><h2>Find something<br/>that speaks to you.</h2></div><p className="section-intro">A growing collection of distinctive pieces. Explore by collection and discover the details that make each find special.</p></div>
        <div className="category-grid">{categories.map((category) => <a className="category-card" href="/shop" key={category.number}><span className="category-index">COLLECTION {category.number}</span><h3>{category.title}</h3><p>{category.copy}</p></a>)}</div>
      </section>

      <section className="section story" id="story">
        <div><div className="eyebrow">The Mizizi philosophy</div><h2>Rooted in heritage.<br/>Made for today.</h2></div>
        <div><p>Mizizi celebrates the connection between culture, creativity and the objects we choose to live with. We believe the things around us should carry meaning — reflecting craftsmanship, identity and the stories that connect us.</p><p>Our collection is growing. Join us as we bring more remarkable pieces into view.</p><a className="button-outline" href="#contact" style={{display:"inline-block",marginTop:12,borderColor:"#aeb4a3"}}>Get in touch ↗</a></div>
      </section>

      <footer className="footer" id="contact"><span>© {new Date().getFullYear()} MIZIZI KENYA</span><span>WHERE HERITAGE MEETS CHAMPIONS</span><span>Thoughtfully rooted. Beautifully lived.</span></footer>
    </main>
  );
}