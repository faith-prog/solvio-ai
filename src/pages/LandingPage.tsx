import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Leaf, Menu, Search, ShieldCheck, ShoppingBag, Truck, X } from 'lucide-react';
import { KitoMascot } from '../components/KitoMascot';
import { useAuth } from '../context/AuthContext';
import './landing.css';

const collections = [
  { name: 'Modular Shelving Units', kind: 'shelves', description: 'A place for the things you keep.', modules: 'Open shelving / flexible layouts' },
  { name: 'Living Room Systems', kind: 'living', description: 'Make room for everyday living.', modules: 'Low storage / living room' },
  { name: 'Bedroom Modular Storage', kind: 'bedroom', description: 'A little order. A quieter room.', modules: 'Closed storage / bedroom' },
];
const steps = [
  ['Report Issue', 'Catat pesanan, komponen hilang atau rusak, dan bukti foto.'],
  ['AI Investigation', 'KITO memeriksa BOM, garansi, serta alternatif stok atau slot teknisi.'],
  ['Supervisor Approval', 'Supervisor meninjau proposal sebelum reservasi atau permintaan layanan dibuat.'],
  ['Fast Fulfillment', 'Supervisor mengonfirmasi penyelesaian secara manual. Bukan pelacakan kurir live.'],
];

export function LandingPage() {
  const { user } = useAuth();
  const claimTo = user ? '/cases/new' : '/login?next=%2Fcases%2Fnew';
  const [menuOpen, setMenuOpen] = useState(false);
  const [panel, setPanel] = useState<'search' | 'cart' | null>(null);
  const [query, setQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const visibleCollections = collections.filter((item) => item.name.toLowerCase().includes(appliedQuery.toLowerCase()));

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'WoodCraft | Furniture & Solvio.AI Care';
    return () => { document.title = previousTitle; };
  }, []);
  useEffect(() => {
    if (panel && !dialog.current?.open) dialog.current?.showModal();
  }, [panel]);

  function searchCollections(event: FormEvent) {
    event.preventDefault();
    setAppliedQuery(query.trim());
    dialog.current?.close();
    document.getElementById('products')?.scrollIntoView();
  }

  return (
    <div className="woodcraft">
      <a className="wc-skip" href="#woodcraft-main">Langsung ke konten</a>
      <section className="wc-opening" id="home" aria-label="WoodCraft furniture">
        <img className="wc-room" src="/images/woodcraft-room-photo-v2.png" width="1672" height="941" fetchPriority="high" alt="Visual fotorealistis ruang walnut dengan kursi kayu berlapis linen, meja kayu bundar, dan cahaya sore. Gambar hasil generasi." />
        <header className="wc-header">
          <a href="#home" className="wc-brand"><Leaf aria-hidden="true" /><span>WoodCraft<small>Powered by Solvio.AI</small></span></a>
          <button ref={menuTrigger} type="button" className="wc-icon wc-menu" aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'} aria-expanded={menuOpen} aria-controls="woodcraft-nav" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button>
          <nav id="woodcraft-nav" aria-label="Navigasi WoodCraft" className={menuOpen ? 'wc-navigation is-open' : 'wc-navigation'} onKeyDown={(e) => { if (e.key === 'Escape') { setMenuOpen(false); menuTrigger.current?.focus(); } }}>
            {['Home', 'Products', 'About', 'Gallery', 'Contact'].map((label) => <a key={label} href={`#${label.toLowerCase()}`} onClick={() => setMenuOpen(false)}>{label}</a>)}
          </nav>
          <div className="wc-header-tools">
            <button className="wc-icon" aria-label="Cari koleksi" onClick={() => setPanel('search')}><Search aria-hidden="true" /></button>
            <button className="wc-icon wc-cart" aria-label="Keranjang demo, 0 item" onClick={() => setPanel('cart')}><ShoppingBag aria-hidden="true" /><span>0</span></button>
          </div>
        </header>
        <main id="woodcraft-main">
          <div className="wc-hero-copy">
            <h1>Natural<br />Wood Furniture</h1>
            <p>Timeless design, natural materials, and craftsmanship that brings warmth to your home.</p>
            <div className="wc-hero-actions"><a className="wc-button" href="#products">Shop Now <ArrowRight size={18} aria-hidden="true" /></a><a className="wc-button wc-outline" href="#gallery">Explore Collection</a></div>
          </div>
          <p className="wc-image-note">Concept showroom · AI-generated imagery</p>
        </main>
      </section>

      <aside className="wc-benefits" aria-label="Materi kampanye demo, belum merupakan kebijakan toko">
        {[[Leaf, 'Sustainable Wood', 'Materials considered'], [Award, 'Premium Quality', 'Crafted with care'], [Truck, 'Free Shipping', 'Demo offer, terms unconfirmed'], [ShieldCheck, '2 Years Warranty', 'Demo policy, subject to confirmation']].map(([Icon, title, note]) => {
          const BenefitIcon = Icon as typeof Leaf;
          return <div key={String(title)}><BenefitIcon aria-hidden="true" /><p><strong>{String(title)}</strong><small>{String(note)}</small></p></div>;
        })}
      </aside>

      <div className="wc-content">
        <section id="products" className="wc-section wc-collections" aria-labelledby="collections-title">
          <div className="wc-section-heading"><div><p className="wc-kicker">Made to fit your life</p><h2 id="collections-title">A home, piece by piece.</h2></div><p>Flat-pack systems include clear assembly component mapping.</p></div>
          <p className="wc-demo-note">Concept collection · visual configuration preview, not a live shop</p>
          {appliedQuery && <div className="wc-results" role="status">{visibleCollections.length} koleksi untuk “{appliedQuery}” <button onClick={() => { setAppliedQuery(''); setQuery(''); }}>Hapus pencarian</button></div>}
          <div className="wc-collection-grid" id="gallery">
            {visibleCollections.map((item, i) => <article key={item.name} className="wc-product">
              <div className={`wc-product-visual wc-${item.kind}`} role="img" aria-label={`Ilustrasi konsep ${item.name}`}><div className="wc-furniture"><i /><i /><i /><i /><i /><i /></div><span>WoodCraft / concept {i + 1}</span></div>
              <p className="wc-product-meta">{item.modules}</p><h3>{item.name}</h3><p>{item.description}</p><a href="#care" className="wc-text-link">Configure Yours <ArrowRight size={16} aria-hidden="true" /></a>
            </article>)}
          </div>
          {visibleCollections.length === 0 && <p className="wc-empty">Tidak ada koleksi yang sesuai. Coba “living”, “shelving”, atau “bedroom”.</p>}
        </section>

        <section className="wc-about wc-section" id="about"><span className="wc-small-leaf"><Leaf aria-hidden="true" /></span><p>Good furniture belongs in your life.<br /><em>And so does good care.</em></p><div>Desain modular tidak berhenti saat dirakit. Setiap komponen punya tempat, setiap laporan punya tindak lanjut.<a href="#how-it-works" className="wc-text-link">Lihat alur purnajual</a></div></section>

        <section id="care" className="wc-care wc-section" aria-labelledby="care-title">
          <div className="wc-care-intro"><p className="wc-kicker">Solvio.AI Care Hub</p><h2 id="care-title">A missing piece?<br />Meet KITO.</h2><div className="wc-kito"><KitoMascot size={215} variant="investigator" /></div><h3>Meet KITO, Your Component Resolution Agent</h3><p>Komponen hilang atau rusak? Catat laporan agar tim dapat menelusuri pesanan dan menyiapkan solusi.</p><Link className="wc-button wc-dark-button" to={claimTo}>Report Missing / Damaged Component <ArrowRight size={18} aria-hidden="true" /></Link><small>Portal operasional untuk Customer Service dan Supervisor. Pelanggan dibantu oleh tim, bukan akun self-service.</small></div>
          <div className="wc-case-preview"><div className="wc-preview-heading"><span>Illustrative workflow</span><strong>AI Investigating · Case SV-2026</strong></div><ol>
            <li><span>01</span><div><strong>Identify the component</strong><p>BOM match: LEG-001 Kaki Meja</p></div></li>
            <li><span>02</span><div><strong>Evaluate warranty</strong><p>Contoh keputusan Core: ELIGIBLE</p></div></li>
            <li><span>03</span><div><strong>Find an alternative</strong><p>Stok gudang utama kosong. Cari alternatif WH-JKT-02 dalam run yang sama.</p></div></li>
            <li><span>04</span><div><strong>Human review, then action</strong><p>Supervisor meninjau proposal. Setelah disetujui, Core membuat reservasi atau permintaan layanan.</p></div></li>
          </ol><p className="wc-preview-note">Ilustrasi/demo, bukan proses live. Status kasus asli bersumber dari Core Backend melalui /api/v1/*. Integrasi eksekusi KITO live belum tersedia pada frontend ini.</p><Link className="wc-text-link" to="/cases">Buka portal tim <ArrowRight size={16} aria-hidden="true" /></Link></div>
        </section>

        <section id="how-it-works" className="wc-section wc-process" aria-labelledby="process-title"><p className="wc-kicker">From a report to a resolution</p><h2 id="process-title">Care, without the guesswork.</h2><ol>{steps.map(([title, copy], i) => <li key={title}><span>{String(i + 1).padStart(2, '0')}</span><h3>{title}</h3><p>{copy}</p></li>)}</ol></section>

        <section className="wc-section wc-trust" aria-labelledby="trust-title"><div><p className="wc-kicker">Measure what matters</p><h2 id="trust-title">Built on traceable parts.<br />Not empty promises.</h2><p>Metrik layanan dan cerita pelanggan akan ditampilkan setelah ada data terverifikasi. Tidak ada klaim tingkat kecocokan atau waktu penyelesaian pada demo ini.</p></div><div className="wc-trust-list"><p><strong>BOM component mapping</strong><span>Komponen ditelusuri ke item pesanan.</span></p><p><strong>Supervisor in the loop</strong><span>Proposal membutuhkan keputusan manusia.</span></p><p><strong>Recorded case history</strong><span>Riwayat membantu tim meninjau setiap langkah.</span></p></div></section>
      </div>

      <footer className="wc-footer" id="contact"><div className="wc-footer-top"><a href="#home" className="wc-brand"><Leaf aria-hidden="true" /><span>WoodCraft<small>Furniture, with a little more care.</small></span></a><div><p>Need a hand with a component?</p><Link to={claimTo}>After-Sales &amp; Warranty <ArrowRight size={16} aria-hidden="true" /></Link></div></div><nav aria-label="Tautan footer"><a href="#products">Shop</a><a href="#about">Company</a><a href="#care">After-Sales &amp; Warranty</a><Link to="/cases">Solvio.AI Care Portal</Link></nav><p className="wc-copyright">2026 WoodCraft Modular Furniture. Powered by Solvio.AI <span>Concept storefront · no online checkout</span></p></footer>

      <dialog ref={dialog} className="wc-dialog" onClose={() => setPanel(null)}><div className="wc-dialog-header"><h2>{panel === 'search' ? 'Cari koleksi' : 'Keranjang demo'}</h2><button className="wc-icon" aria-label="Tutup dialog" onClick={() => dialog.current?.close()}><X aria-hidden="true" /></button></div>{panel === 'search' ? <form onSubmit={searchCollections}><label htmlFor="collection-query">Nama koleksi</label><input id="collection-query" autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Living, shelving, bedroom" maxLength={100} /><button className="wc-button wc-dark-button" type="submit">Cari koleksi</button></form> : <><p>Keranjang kosong. Halaman ini adalah showcase konsep, belum mendukung checkout atau pembelian.</p><a className="wc-text-link" href="#products" onClick={() => dialog.current?.close()}>Lihat koleksi</a></>}</dialog>
    </div>
  );
}
