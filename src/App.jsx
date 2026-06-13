import { useState, useEffect, useRef, useCallback } from "react";
import { supabase } from './lib/supabase';
// ============================================================
// STORAGE HELPERS (localStorage — swap for Supabase in prod)
// ============================================================
const STORAGE_KEY = "rachalya_data";
const ADMIN_HASH_KEY = "rachalya_admin_hash";

function simpleHash(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  }
  return h.toString(16);
}

function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveData(data) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch {}
}

// ============================================================
// DEFAULT DATA
// ============================================================
const DEFAULT_DATA = {
  settings: {
    siteName: "Rachalya",
    tagline: "Naviguez avec Rachalya",
    heroDesc: "Découvrez la Méditerranée tunisienne à bord de nos catamarans — sorties en mer, location privée, expériences inoubliables.",
    phone: "+216 XX XXX XXX",
    email: "contact@rachalya.tn",
    location: "La Goulette, Tunis",
    hours: "Tous les jours 7h – 20h",
    exp: "10+",
    clients: "500+",
    logoUrl: "",
    primaryColor: "#0B4F8A",
    accentColor: "#C9A84C",
    adminHash: simpleHash("rachalya2024"),
  },
  services: [
    { id: 1, name: "Sortie journée", desc: "Full day en mer avec snorkeling, déjeuner à bord et coucher de soleil.", price: "À définir", icon: "⛵", active: true },
    { id: 2, name: "Coucher de soleil", desc: "Croisière romantique 3h avec apéritif et ambiance musicale en mer.", price: "À définir", icon: "🌅", active: true },
    { id: 3, name: "Location privée", desc: "Catamaran entier pour votre groupe — fêtes, team building, célébrations.", price: "À définir", icon: "👥", active: true },
    { id: 4, name: "Pêche sportive", desc: "Journée pêche avec équipement complet et guide expérimenté à bord.", price: "À définir", icon: "🎣", active: true },
  ],
  fleet: [
    { id: 1, name: "Méditerranée I", capacity: 12, length: "14m", features: "Climatisé · Cuisine", available: true },
    { id: 2, name: "Carthage Dream", capacity: 8, length: "11m", features: "Luxe · Jacuzzi", available: true },
    { id: 3, name: "Jasmin Bleu", capacity: 16, length: "16m", features: "Groupe · Bar", available: false },
  ],
  gallery: [],
  bookings: [],
};
const loadSettings = async () => {
  const { data: settingsData, error } = await supabase
    .from('settings')
    .select('*')
    .eq('id', 1)
    .single(); // ← utiliser .single() au lieu de [0]

  console.log("Settings Supabase:", settingsData, error);
  
  if (settingsData) {
    updateData(prev => ({
      ...prev,
      settings: {
        ...prev.settings,
        siteName: settingsData.site_name || prev.settings.siteName,
        tagline: settingsData.tagline || prev.settings.tagline,
        // ... etc
      }
    }));
  }
};
// ============================================================
// ROOT APP
// ============================================================
export default function App() {
  const [data, setData] = useState(() => {
    const stored = loadData();
    // On garde seulement bookings/services/fleet du localStorage, pas les settings
    return stored 
      ? { ...DEFAULT_DATA, ...stored, settings: DEFAULT_DATA.settings } 
      : DEFAULT_DATA;
  });

  const [view, setView] = useState("site"); // "site" | "admin"
  const [toast, setToast] = useState(null);

  const updateData = useCallback((updater) => {
    setData(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      saveData(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const loadGallery = async () => {
      const { data: galleryData } = await supabase.from('gallery').select('*');
      if (galleryData) {
        updateData(prev => ({ ...prev, gallery: galleryData }));
      }
    };
    
    const loadSettings = async () => {
      const { data: settingsData } = await supabase.from('settings').select('*').eq('id', 1);
      if (settingsData && settingsData[0]) {
        const s = settingsData[0];
        updateData(prev => ({ 
          ...prev, 
          settings: {
            ...prev.settings,
            siteName: s.site_name || prev.settings.siteName,
            tagline: s.tagline || prev.settings.tagline,
            heroDesc: s.hero_desc || prev.settings.heroDesc,
            phone: s.phone || prev.settings.phone,
            email: s.email || prev.settings.email,
            location: s.location || prev.settings.location,
            hours: s.hours || prev.settings.hours,
            exp: s.exp || prev.settings.exp,
            clients: s.clients || prev.settings.clients,
            logoUrl: s.logo_url || prev.settings.logoUrl,
            primaryColor: s.primary_color || prev.settings.primaryColor,
            accentColor: s.accent_color || prev.settings.accentColor,
          }
        }));
      }
    };
    
    loadGallery();
    loadSettings();
  }, [updateData]);
  
  const showToast = useCallback((msg, type = "info") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  }, []);

  const s = data.settings;
  const cssVars = {
    "--sea": s.primaryColor,
    "--sea2": lighten(s.primaryColor, 20),
    "--sea3": lighten(s.primaryColor, 45),
    "--sea-pale": hexToRgba(s.primaryColor, 0.08),
    "--gold": s.accentColor,
    "--gold-light": lighten(s.accentColor, 20),
  };

  return (
    <div style={cssVars}>
      <style>{globalCSS}</style>
      {view === "site" ? (
        <SitePage data={data} onAdminNav={() => setView("admin")} showToast={showToast} updateData={updateData}  />
      ) : (
        <AdminPage data={data} updateData={updateData} showToast={showToast} onBack={() => setView("site")} />
      )}
      {toast && <Toast msg={toast.msg} type={toast.type} />}
    </div>
  );
}

// ============================================================
// COLOR HELPERS
// ============================================================
function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
}
function hexToRgba(hex, a) {
  try {
    const { r, g, b } = hexToRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  } catch { return hex; }
}
function lighten(hex, pct) {
  try {
    const { r, g, b } = hexToRgb(hex);
    const amt = Math.round(2.55 * pct);
    const clamp = v => Math.min(255, v + amt);
    return `#${clamp(r).toString(16).padStart(2,"0")}${clamp(g).toString(16).padStart(2,"0")}${clamp(b).toString(16).padStart(2,"0")}`;
  } catch { return hex; }
}

// ============================================================
// SITE PAGE
// ============================================================
function SitePage({ data, onAdminNav, showToast, updateData }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [bookingDone, setBookingDone] = useState(false);
  const [lightboxImg, setLightboxImg] = useState(null);
  const { settings: s, services, fleet, gallery, bookings } = data;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const submitBooking = async (booking) => {
    try {
      const { error } = await supabase
        .from('bookings')
        .insert([{
          name: booking.name,
          phone: booking.phone,
          email: booking.email || null,
          date: booking.date,
          service: booking.service,
          boat: booking.boat || null,
          persons: booking.persons,
          message: booking.message || null,
          status: 'new'
        }]);
  
      if (error) throw error;
  
      await supabase.functions.invoke('send-booking-notification', {
        body: booking
      });
  
      const nb = { ...booking, id: Date.now(), status: "new", created_at: new Date().toISOString() };
      updateData(prev => ({ ...prev, bookings: [...prev.bookings, nb] }));
      setBookingDone(true);
      showToast("Demande envoyée avec succès !", "success");
  
    } catch (error) {
      console.error('Erreur:', error);
      showToast("Erreur lors de l'envoi, veuillez réessayer", "error");
    }
  };

  const navLinkStyle = { color: "rgba(255,255,255,0.85)", fontSize: 14, transition: "color .2s", textDecoration: "none" };

  return (
    <>
      {/* ===== NAV ===== */}
      <nav className={`site-nav${scrolled ? " scrolled" : ""}`}>
        <div className="nav-inner">
          <a href="#home" className="nav-logo" onClick={() => setMobileOpen(false)}>
            {s.logoUrl
              ? <img src={s.logoUrl} alt={s.siteName} style={{ height: 36, objectFit: "contain" }} />
              : <span>{s.siteName}<span style={{ color: "var(--gold-light)" }}>.</span></span>
            }
          </a>
          <div className="nav-links">
            {["#services:Nos sorties","#flotte:La flotte","#galerie:Galerie","#reservation:Réserver","#contact:Contact"].map(x => {
              const [href, label] = x.split(":");
              return <a key={href} href={href} style={navLinkStyle} onMouseEnter={e=>e.target.style.color="#fff"} onMouseLeave={e=>e.target.style.color="rgba(255,255,255,0.85)"}>{label}</a>;
            })}
            <a href="#reservation" className="nav-cta">Réserver maintenant</a>
          </div>
          <button className="nav-mobile-toggle" onClick={() => setMobileOpen(true)}>☰</button>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="mobile-menu">
          <button className="mobile-close" onClick={() => setMobileOpen(false)}>✕</button>
          {["#services:Nos sorties","#flotte:La flotte","#galerie:Galerie","#reservation:Réserver","#contact:Contact"].map(x => {
            const [href, label] = x.split(":");
            return <a key={href} href={href} onClick={() => setMobileOpen(false)}>{label}</a>;
          })}
        </div>
      )}

      {/* ===== HERO ===== */}
      <section className="hero" id="home">
        <div className="hero-content">
          <div className="hero-badge">📍 Tunisie, Mer Méditerranée</div>
          <h1 dangerouslySetInnerHTML={{ __html: s.tagline.replace(s.siteName, `<em>${s.siteName}</em>`) }} />
          <p>{s.heroDesc}</p>
          <div className="hero-btns">
            <a href="#reservation" className="btn-gold">📅 Réserver une sortie</a>
            <a href="#services" className="btn-ghost">Voir nos offres</a>
          </div>
        </div>
        <svg className="hero-bg-waves" viewBox="0 0 1440 120" fill="none">
          <path d="M0 60 C360 120,720 0,1080 60 S1440 120,1440 60 L1440 120 L0 120 Z" fill="white" opacity="0.05"/>
          <path d="M0 80 C360 20,720 100,1080 40 S1440 80,1440 40 L1440 120 L0 120 Z" fill="white" opacity="0.05"/>
        </svg>
        <div className="hero-scroll">⌄<span>Défiler</span></div>
      </section>

      {/* ===== STATS ===== */}
      <div className="stats-section">
        <div className="stats-inner">
          {[{ num: s.exp, label: "Ans d'expérience" }, { num: fleet.length, label: "Catamarans" }, { num: s.clients, label: "Clients heureux" }, { num: "4.9★", label: "Note moyenne" }].map((st, i) => (
            <div className="stat-item" key={i}>
              <div className="stat-num">{st.num}</div>
              <div className="stat-label">{st.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ===== SERVICES ===== */}
      <section className="services-section" id="services">
        <div className="section-inner">
          <div className="section-header">
            <div className="section-eyebrow">Ce qu'on propose</div>
            <div className="section-title">Nos sorties & services</div>
            <div className="section-sub">Des expériences uniques sur la mer Méditerranée, adaptées à chaque envie.</div>
          </div>
          <div className="services-grid">
            {services.filter(sv => sv.active).map(sv => (
              <div className="service-card" key={sv.id}>
                <div className="svc-icon">{sv.icon}</div>
                <div className="svc-title">{sv.name}</div>
                <div className="svc-desc">{sv.desc}</div>
                <div className="svc-price">{sv.price}<span> / personne</span></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FLOTTE ===== */}
      <section id="flotte" style={{ padding: "80px 24px" }}>
        <div className="section-inner">
          <div className="section-header">
            <div className="section-eyebrow">Notre flotte</div>
            <div className="section-title">Des catamarans modernes</div>
            <div className="section-sub">Chacun de nos bateaux est entretenu avec soin pour votre confort et sécurité.</div>
          </div>
          <div className="fleet-grid">
            {fleet.map(b => (
              <div className="fleet-card" key={b.id}>
                <div className="fleet-visual">
                  <span style={{ fontSize: 56, opacity: 0.85 }}>⛵</span>
                  <div className={`fleet-badge${b.available ? "" : " busy"}`}>{b.available ? "Disponible" : "Sur demande"}</div>
                </div>
                <div className="fleet-body">
                  <div className="fleet-name">{b.name}</div>
                  <div className="fleet-specs">
                    <span className="fleet-spec">👥 {b.capacity} pers.</span>
                    <span className="fleet-spec">📏 {b.length}</span>
                    <span className="fleet-spec">⭐ {b.features}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== GALERIE ===== */}
      <section className="gallery-section" id="galerie">
        <div className="section-inner">
          <div className="section-header">
            <div className="section-eyebrow" style={{ color: "var(--gold-light)" }}>Galerie</div>
            <div className="section-title" style={{ color: "#fff" }}>Moments en mer</div>
            <div className="section-sub" style={{ color: "rgba(255,255,255,0.6)" }}>
              {gallery.length === 0 ? "Les photos apparaîtront ici une fois ajoutées depuis le panel admin." : `${gallery.length} photo${gallery.length > 1 ? "s" : ""}`}
            </div>
          </div>
          {gallery.length > 0 ? (
            <div className="gallery-grid">
              {gallery.map((img, i) => (
                <div className={`gallery-item${i === 0 ? " featured" : ""}`} key={img.id} onClick={() => setLightboxImg(img)}>
                  <img src={img.url} alt={img.caption || "Photo"} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  {img.caption && <div className="gallery-caption">{img.caption}</div>}
                </div>
              ))}
            </div>
          ) : (
            <div className="gallery-empty">
              <div style={{ fontSize: 48, marginBottom: 12 }}>📸</div>
              <p style={{ color: "rgba(255,255,255,0.5)", fontSize: 14 }}>Ajoutez des photos depuis le panel admin</p>
            </div>
          )}
        </div>
      </section>

      {/* Lightbox */}
      {lightboxImg && (
        <div className="lightbox" onClick={() => setLightboxImg(null)}>
          <img src={lightboxImg.url} alt={lightboxImg.caption || ""} onClick={e => e.stopPropagation()} />
          {lightboxImg.caption && <div className="lightbox-caption">{lightboxImg.caption}</div>}
          <button className="lightbox-close" onClick={() => setLightboxImg(null)}>✕</button>
        </div>
      )}

      {/* ===== RÉSERVATION ===== */}
      <section className="booking-section" id="reservation">
        <div className="section-inner">
          <div className="section-header">
            <div className="section-eyebrow">Réservation</div>
            <div className="section-title">Planifiez votre sortie</div>
          </div>
          <div className="booking-layout">
            <div className="booking-info">
              <h3>Comment ça marche ?</h3>
              <p>Remplissez le formulaire et nous vous contactons dans les 24h pour confirmer votre réservation.</p>
              <div className="booking-steps">
                {[["1","Choisissez votre sortie","Sélectionnez la date, le type et le nombre de personnes"],["2","On vous rappelle","Notre équipe confirme les détails par téléphone"],["3","Embarquez !","Rendez-vous au port à l'heure convenue"]].map(([n,t,d]) => (
                  <div className="bstep" key={n}>
                    <div className="bstep-num">{n}</div>
                    <div><strong style={{ display:"block",fontSize:14,marginBottom:2 }}>{t}</strong><span style={{ fontSize:13,color:"var(--muted)" }}>{d}</span></div>
                  </div>
                ))}
              </div>
            </div>
            <div className="booking-form-wrap">
              {bookingDone ? (
                <div className="form-success">
                  <div style={{ fontSize: 48 }}>✅</div>
                  <h3>Demande envoyée !</h3>
                  <p>Nous vous contacterons dans les 24h pour confirmer votre réservation. Merci !</p>
                  <button className="btn-gold" style={{ marginTop: 16 }} onClick={() => setBookingDone(false)}>Nouvelle réservation</button>
                </div>
              ) : (
                <BookingForm services={services} fleet={fleet} onSubmit={submitBooking} />
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ===== CONTACT ===== */}
      <section id="contact" style={{ padding: "80px 24px" }}>
        <div className="section-inner">
          <div className="section-header">
            <div className="section-eyebrow">Nous contacter</div>
            <div className="section-title">On est là pour vous</div>
          </div>
          <div className="contact-grid">
            {[["📞","Téléphone",s.phone],["✉️","Email",s.email],["📍","Port de départ",s.location],["🕐","Disponibilité",s.hours]].map(([icon,label,value]) => (
              <div className="contact-card" key={label}>
                <div className="contact-icon">{icon}</div>
                <div><div className="contact-label">{label}</div><div className="contact-value">{value}</div></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer>
        <div className="footer-inner">
          <div className="footer-top">
            <div className="footer-brand">
              <div className="logo">{s.siteName}<span style={{ color: "var(--gold-light)" }}>.</span></div>
              <p>{s.heroDesc}</p>
            </div>
            <div className="footer-col"><h4>Navigation</h4>{["#services:Nos sorties","#flotte:La flotte","#galerie:Galerie","#reservation:Réserver"].map(x=>{const[h,l]=x.split(":");return <a key={h} href={h}>{l}</a>;})}</div>
            <div className="footer-col"><h4>Sorties</h4>{services.slice(0,4).map(sv=><a key={sv.id} href="#services">{sv.name}</a>)}</div>
            <div className="footer-col"><h4>Contact</h4><a href={`tel:${s.phone}`}>{s.phone}</a><a href={`mailto:${s.email}`}>{s.email}</a><span>{s.location}</span></div>
          </div>
          <div className="footer-bottom">
            <span>© 2026 {s.siteName} — Tous droits réservés</span>
            <button className="admin-link" onClick={onAdminNav}>⚙</button>
          </div>
        </div>
      </footer>
{/* WhatsApp Button */}
      
<a href={`https://wa.me/${s.phone.replace(/\s/g, '').replace('+', '')}`}
  target="_blank"
  rel="noopener noreferrer"
  style={{
    position: "fixed",
    bottom: 28,
    right: 28,
    width: 58,
    height: 58,
    borderRadius: "50%",
    background: "#25D366",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 4px 20px rgba(37,211,102,0.4)",
    zIndex: 999,
    transition: "transform .2s",
  }}
  onMouseEnter={e => e.currentTarget.style.transform = "scale(1.1)"}
  onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
  title="Contactez-nous sur WhatsApp"
>
  <svg width="30" height="30" viewBox="0 0 24 24" fill="white">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
</a>
    </>
  );
}

// ============================================================
// BOOKING FORM
// ============================================================
function BookingForm({ services, fleet, onSubmit }) {
  const [form, setForm] = useState({ name:"", phone:"", email:"", date:"", service:"", boat:"", persons:"1-2", message:"" });
  const [loading, setLoading] = useState(false);

  const handle = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    await new Promise(r => setTimeout(r, 600));
    onSubmit(form);
    setLoading(false);
  };

  return (
    <div className="booking-form">
      <div className="form-title">Demande de réservation</div>
      <form onSubmit={submit}>
        <div className="form-grid">
          <div className="form-group"><label>Nom complet *</label><input required value={form.name} onChange={e=>handle("name",e.target.value)} placeholder="Votre nom"/></div>
          <div className="form-group"><label>Téléphone *</label><input required value={form.phone} onChange={e=>handle("phone",e.target.value)} placeholder="+216 XX XXX XXX"/></div>
          <div className="form-group"><label>Email</label><input type="email" value={form.email} onChange={e=>handle("email",e.target.value)} placeholder="email@exemple.com"/></div>
          <div className="form-group"><label>Date souhaitée *</label><input required type="date" value={form.date} onChange={e=>handle("date",e.target.value)}/></div>
          <div className="form-group"><label>Type de sortie *</label>
            <select required value={form.service} onChange={e=>handle("service",e.target.value)}>
              <option value="">Choisir...</option>
              {services.filter(sv=>sv.active).map(sv=><option key={sv.id} value={sv.name}>{sv.name}</option>)}
            </select>
          </div>
          <div className="form-group"><label>Catamaran</label>
            <select value={form.boat} onChange={e=>handle("boat",e.target.value)}>
              <option value="">Peu importe</option>
              {fleet.map(b=><option key={b.id} value={b.name}>{b.name}</option>)}
            </select>
          </div>
          <div className="form-group"><label>Nombre de personnes *</label>
            <select required value={form.persons} onChange={e=>handle("persons",e.target.value)}>
              {[["1-2","1–2 personnes"],["3-5","3–5 personnes"],["6-10","6–10 personnes"],["10+","Plus de 10"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div className="form-group full"><label>Message (optionnel)</label><textarea value={form.message} onChange={e=>handle("message",e.target.value)} placeholder="Occasions spéciales, besoins particuliers..."/></div>
        </div>
        <button type="submit" className="btn-submit" disabled={loading}>{loading ? "⏳ Envoi..." : "📨 Envoyer la demande"}</button>
      </form>
    </div>
  );
}

// ============================================================
// ADMIN PAGE (secured)
// ============================================================
function AdminPage({ data, updateData, showToast, onBack }) {
  const [authenticated, setAuthenticated] = useState(false);
  const [pwd, setPwd] = useState("");
  const [loginErr, setLoginErr] = useState(false);
  const [activeTab, setActiveTab] = useState("bookings");

  const login = () => {
    if (simpleHash(pwd) === data.settings.adminHash) {
      setAuthenticated(true);
      setLoginErr(false);
    } else {
      setLoginErr(true);
    }
  };

  if (!authenticated) {
    return (
      <div className="admin-login-page">
        <div className="admin-login-box">
          <div style={{ fontSize: 48, marginBottom: 12 }}>🔒</div>
          <h2>Accès administrateur</h2>
          <p>Entrez le mot de passe pour accéder au panel de gestion.</p>
          {loginErr && <div className="login-error">Mot de passe incorrect</div>}
          <input type="password" value={pwd} onChange={e=>setPwd(e.target.value)} onKeyDown={e=>e.key==="Enter"&&login()} placeholder="Mot de passe admin" autoFocus />
          <button className="btn-login" onClick={login}>Se connecter</button>
          <button className="btn-ghost-sm" onClick={onBack} style={{ marginTop: 12 }}>← Retour au site</button>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "bookings", label: "📋 Réservations" },
    { id: "services", label: "⛵ Services" },
    { id: "fleet", label: "🚢 Flotte" },
    { id: "gallery", label: "🖼️ Galerie" },
    { id: "settings", label: "⚙️ Paramètres" },
  ];

  return (
    <div className="admin-page">
      <div className="admin-header">
        <div className="admin-header-inner">
          <h1>Panel Admin — {data.settings.siteName}</h1>
          <div style={{ display:"flex", gap:12 }}>
            <button className="btn-ghost-sm" onClick={onBack}>← Site public</button>
            <button className="btn-ghost-sm" onClick={() => { setAuthenticated(false); setPwd(""); }}>Déconnexion</button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="admin-stats-bar">
        {[
          ["Total", data.bookings.length],
          ["Nouvelles", data.bookings.filter(b=>b.status==="new").length],
          ["Confirmées", data.bookings.filter(b=>b.status==="confirmed").length],
          ["Annulées", data.bookings.filter(b=>b.status==="cancelled").length],
        ].map(([l,n]) => (
          <div className="astat" key={l}><div className="astat-num">{n}</div><div className="astat-label">{l}</div></div>
        ))}
      </div>

      <div className="admin-body">
        {/* Sidebar */}
        <div className="admin-sidebar">
          {tabs.map(t => (
            <button key={t.id} className={`sidebar-tab${activeTab===t.id?" active":""}`} onClick={() => setActiveTab(t.id)}>{t.label}</button>
          ))}
        </div>

        {/* Content */}
        <div className="admin-content">
          {activeTab === "bookings" && <AdminBookings data={data} updateData={updateData} showToast={showToast} />}
          {activeTab === "services" && <AdminServices data={data} updateData={updateData} showToast={showToast} />}
          {activeTab === "fleet" && <AdminFleet data={data} updateData={updateData} showToast={showToast} />}
          {activeTab === "gallery" && <AdminGallery data={data} updateData={updateData} showToast={showToast} />}
          {activeTab === "settings" && <AdminSettings data={data} updateData={updateData} showToast={showToast} />}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// ADMIN — RESERVATIONS
// ============================================================
function AdminBookings({ data, updateData, showToast }) {
  const { bookings } = data;
  const [filter, setFilter] = useState("all");

  const filtered = filter === "all" ? bookings : bookings.filter(b => b.status === filter);
  const sorted = [...filtered].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const updateStatus = async (id, status) => {
    updateData(prev => ({ ...prev, bookings: prev.bookings.map(b => b.id === id ? { ...b, status } : b) }));
    
    const booking = data.bookings.find(b => b.id === id);
    if (booking) {
      await supabase.functions.invoke('send-booking-status', {
        body: { booking, status }
      });
    }
  
    showToast(status === "confirmed" ? "✅ Réservation confirmée !" : "Réservation annulée.", status === "confirmed" ? "success" : "info");
  };

  const deleteBooking = (id) => {
    if (!window.confirm("Supprimer cette réservation ?")) return;
    updateData(prev => ({ ...prev, bookings: prev.bookings.filter(b => b.id !== id) }));
    showToast("Réservation supprimée.");
  };

  return (
    <div>
      <div className="admin-section-header">
        <h2>Réservations</h2>
        <div className="filter-tabs">
          {[["all","Toutes"],["new","Nouvelles"],["confirmed","Confirmées"],["cancelled","Annulées"]].map(([v,l]) => (
            <button key={v} className={`filter-tab${filter===v?" active":""}`} onClick={() => setFilter(v)}>{l}</button>
          ))}
        </div>
      </div>
      {sorted.length === 0 ? (
        <div className="empty-state">📭 Aucune réservation {filter !== "all" ? "dans cette catégorie" : "pour le moment"}</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>Client</th><th>Date</th><th>Service</th><th>Pers.</th><th>Statut</th><th>Actions</th></tr></thead>
            <tbody>
              {sorted.map(b => (
                <tr key={b.id}>
                  <td><strong>{b.name}</strong>{b.phone&&<><br/><small style={{color:"var(--muted)"}}>{b.phone}</small></>}{b.email&&<><br/><small style={{color:"var(--muted)"}}>{b.email}</small></>}</td>
                  <td>{b.date || "—"}</td>
                  <td>{b.service || "—"}</td>
                  <td>{b.persons || "—"}</td>
                  <td><span className={`status-badge status-${b.status}`}>{b.status==="new"?"Nouvelle":b.status==="confirmed"?"Confirmée":"Annulée"}</span></td>
                  <td style={{ whiteSpace:"nowrap" }}>
                    {b.status==="new"&&<button className="action-btn btn-confirm" onClick={()=>updateStatus(b.id,"confirmed")}>Confirmer</button>}
                    {b.status!=="cancelled"&&<button className="action-btn btn-cancel" onClick={()=>updateStatus(b.id,"cancelled")}>Annuler</button>}
                    <button className="action-btn btn-delete" onClick={()=>deleteBooking(b.id)}>🗑</button>
                    {b.message&&<div style={{fontSize:11,color:"var(--muted)",marginTop:4,maxWidth:180}}>💬 {b.message}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ============================================================
// ADMIN — SERVICES
// ============================================================
function AdminServices({ data, updateData, showToast }) {
  const [services, setServices] = useState(data.services.map(s => ({ ...s })));
  const [newSvc, setNewSvc] = useState({ name: "", desc: "", price: "", icon: "⛵" });

  const save = () => {
    updateData(prev => ({ ...prev, services }));
    showToast("✅ Services sauvegardés !", "success");
  };

  const update = (id, k, v) => setServices(prev => prev.map(s => s.id === id ? { ...s, [k]: v } : s));
  const toggle = (id) => setServices(prev => prev.map(s => s.id === id ? { ...s, active: !s.active } : s));
  const remove = (id) => setServices(prev => prev.filter(s => s.id !== id));

  const addService = () => {
    if (!newSvc.name) return;
    setServices(prev => [...prev, { ...newSvc, id: Date.now(), active: true }]);
    setNewSvc({ name: "", desc: "", price: "", icon: "⛵" });
  };

  const ICONS = ["⛵","🌅","👥","🎣","🏊","🚤","🌊","🍹","🎉","🔱"];

  return (
    <div>
      <div className="admin-section-header"><h2>Services</h2><button className="btn-save" onClick={save}>💾 Sauvegarder</button></div>
      <div className="cards-admin-list">
        {services.map(sv => (
          <div className="card-admin-item" key={sv.id}>
            <div className="card-admin-row">
              <select value={sv.icon} onChange={e=>update(sv.id,"icon",e.target.value)} className="icon-select">
                {ICONS.map(ic=><option key={ic} value={ic}>{ic}</option>)}
              </select>
              <input value={sv.name} onChange={e=>update(sv.id,"name",e.target.value)} placeholder="Nom du service" className="input-field" style={{flex:1}}/>
              <input value={sv.price} onChange={e=>update(sv.id,"price",e.target.value)} placeholder="Prix (ex: 150 TND)" className="input-field" style={{width:140}}/>
              <button onClick={()=>toggle(sv.id)} className={`toggle-btn${sv.active?" active":""}`}>{sv.active?"Actif":"Inactif"}</button>
              <button onClick={()=>remove(sv.id)} className="remove-btn">✕</button>
            </div>
            <textarea value={sv.desc} onChange={e=>update(sv.id,"desc",e.target.value)} placeholder="Description" className="input-field" style={{width:"100%",marginTop:8,minHeight:60,resize:"vertical"}}/>
          </div>
        ))}
      </div>
      <div className="add-item-form">
        <h4>Ajouter un service</h4>
        <div className="card-admin-row">
          <select value={newSvc.icon} onChange={e=>setNewSvc(p=>({...p,icon:e.target.value}))} className="icon-select">
            {ICONS.map(ic=><option key={ic} value={ic}>{ic}</option>)}
          </select>
          <input value={newSvc.name} onChange={e=>setNewSvc(p=>({...p,name:e.target.value}))} placeholder="Nom" className="input-field" style={{flex:1}}/>
          <input value={newSvc.price} onChange={e=>setNewSvc(p=>({...p,price:e.target.value}))} placeholder="Prix" className="input-field" style={{width:140}}/>
          <button className="btn-save" onClick={addService}>+ Ajouter</button>
        </div>
        <textarea value={newSvc.desc} onChange={e=>setNewSvc(p=>({...p,desc:e.target.value}))} placeholder="Description" className="input-field" style={{width:"100%",marginTop:8,minHeight:60,resize:"vertical"}}/>
      </div>
    </div>
  );
}

// ============================================================
// ADMIN — FLEET
// ============================================================
function AdminFleet({ data, updateData, showToast }) {
  const [fleet, setFleet] = useState(data.fleet.map(b => ({ ...b })));
  const [newBoat, setNewBoat] = useState({ name: "", capacity: 10, length: "", features: "" });

  const save = () => {
    updateData(prev => ({ ...prev, fleet }));
    showToast("✅ Flotte sauvegardée !", "success");
  };

  const update = (id, k, v) => setFleet(prev => prev.map(b => b.id === id ? { ...b, [k]: v } : b));
  const toggle = (id) => setFleet(prev => prev.map(b => b.id === id ? { ...b, available: !b.available } : b));
  const remove = (id) => setFleet(prev => prev.filter(b => b.id !== id));
  const add = () => {
    if (!newBoat.name) return;
    setFleet(prev => [...prev, { ...newBoat, id: Date.now(), available: true }]);
    setNewBoat({ name: "", capacity: 10, length: "", features: "" });
  };

  return (
    <div>
      <div className="admin-section-header"><h2>Flotte</h2><button className="btn-save" onClick={save}>💾 Sauvegarder</button></div>
      <div className="cards-admin-list">
        {fleet.map(b => (
          <div className="card-admin-item" key={b.id}>
            <div className="card-admin-row">
              <span style={{fontSize:24}}>⛵</span>
              <input value={b.name} onChange={e=>update(b.id,"name",e.target.value)} placeholder="Nom du bateau" className="input-field" style={{flex:1}}/>
              <input value={b.capacity} onChange={e=>update(b.id,"capacity",e.target.value)} placeholder="Capacité" className="input-field" style={{width:80}} type="number"/>
              <input value={b.length} onChange={e=>update(b.id,"length",e.target.value)} placeholder="Longueur (ex: 14m)" className="input-field" style={{width:110}}/>
              <button onClick={()=>toggle(b.id)} className={`toggle-btn${b.available?" active":""}`}>{b.available?"Disponible":"Indisponible"}</button>
              <button onClick={()=>remove(b.id)} className="remove-btn">✕</button>
            </div>
            <input value={b.features} onChange={e=>update(b.id,"features",e.target.value)} placeholder="Caractéristiques (ex: Climatisé · Cuisine)" className="input-field" style={{width:"100%",marginTop:8}}/>
          </div>
        ))}
      </div>
      <div className="add-item-form">
        <h4>Ajouter un bateau</h4>
        <div className="card-admin-row">
          <input value={newBoat.name} onChange={e=>setNewBoat(p=>({...p,name:e.target.value}))} placeholder="Nom" className="input-field" style={{flex:1}}/>
          <input value={newBoat.capacity} onChange={e=>setNewBoat(p=>({...p,capacity:e.target.value}))} placeholder="Capacité" className="input-field" style={{width:80}} type="number"/>
          <input value={newBoat.length} onChange={e=>setNewBoat(p=>({...p,length:e.target.value}))} placeholder="Longueur" className="input-field" style={{width:110}}/>
          <button className="btn-save" onClick={add}>+ Ajouter</button>
        </div>
        <input value={newBoat.features} onChange={e=>setNewBoat(p=>({...p,features:e.target.value}))} placeholder="Caractéristiques" className="input-field" style={{width:"100%",marginTop:8}}/>
      </div>
    </div>
  );
}

// ============================================================
// ADMIN — GALLERY (avec Supabase)
// ============================================================
function AdminGallery({ data, updateData, showToast }) {
  const [caption, setCaption] = useState("");
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileRef = useRef();

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { 
      showToast("Fichier trop grand (max 5MB)", "error"); 
      return; 
    }
    const reader = new FileReader();
    reader.onload = (ev) => setPreview({ url: ev.target.result, name: file.name });
    reader.readAsDataURL(file);
  };

  const addPhoto = async () => {
    if (!preview) return;
    setLoading(true);
    
    const { data: newPhoto, error } = await supabase
      .from('gallery')
      .insert([{ url: preview.url, caption }])
      .select();
    
    setLoading(false);
    
    if (error) {
      showToast("Erreur lors de l'ajout", "error");
      return;
    }
    
    updateData(prev => ({ ...prev, gallery: [...prev.gallery, newPhoto[0]] }));
    setPreview(null);
    setCaption("");
    if (fileRef.current) fileRef.current.value = "";
    showToast("✅ Photo ajoutée !", "success");
  };

  const removePhoto = async (id) => {
    if (!confirm("Supprimer cette photo ?")) return;
    
    const { error } = await supabase.from('gallery').delete().eq('id', id);
    
    if (error) {
      showToast("Erreur lors de la suppression", "error");
      return;
    }
    
    updateData(prev => ({ ...prev, gallery: prev.gallery.filter(g => g.id !== id) }));
    showToast("Photo supprimée.");
  };

  const move = (id, dir) => {
    const arr = [...data.gallery];
    const i = arr.findIndex(g => g.id === id);
    const j = dir === "up" ? i - 1 : i + 1;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    updateData(prev => ({ ...prev, gallery: arr }));
  };

  return (
    <div>
      <div className="admin-section-header">
        <h2>Galerie photos</h2>
        <span style={{color:"var(--muted)",fontSize:13}}>{data.gallery.length} photo(s)</span>
      </div>

      <div className="upload-zone" onClick={() => fileRef.current?.click()}>
        <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} style={{display:"none"}}/>
        {preview ? (
          <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:12}}>
            <img src={preview.url} alt="" style={{maxWidth:200,maxHeight:150,borderRadius:8,objectFit:"cover"}}/>
            <span style={{fontSize:13,color:"var(--muted)"}}>{preview.name}</span>
          </div>
        ) : (
          <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:8}}>
            <span style={{fontSize:40}}>📸</span>
            <span style={{fontWeight:600}}>Cliquer pour choisir une photo</span>
            <span style={{fontSize:13,color:"var(--muted)"}}>JPG, PNG, WebP — max 5MB</span>
          </div>
        )}
      </div>
      
      {preview && (
        <div style={{display:"flex",gap:12,marginTop:12,alignItems:"flex-end"}}>
          <div className="form-group" style={{flex:1}}>
            <label style={{fontSize:13,fontWeight:600}}>Légende (optionnel)</label>
            <input className="input-field" value={caption} onChange={e=>setCaption(e.target.value)} placeholder="Description de la photo..."/>
          </div>
          <button className="btn-save" onClick={addPhoto} disabled={loading}>
            {loading ? "⏳ Ajout..." : "+ Ajouter à la galerie"}
          </button>
          <button className="remove-btn" style={{height:40}} onClick={()=>{setPreview(null);setCaption("")}}>✕</button>
        </div>
      )}

      {data.gallery.length > 0 && (
        <div className="gallery-admin-grid">
          {data.gallery.map((img, i) => (
            <div className="gallery-admin-item" key={img.id}>
              {i === 0 && <div className="gallery-featured-badge">⭐ Photo principale</div>}
              <img src={img.url} alt={img.caption||""} style={{width:"100%",height:130,objectFit:"cover",borderRadius:6}}/>
              {img.caption && <div style={{fontSize:12,color:"var(--muted)",marginTop:6,padding:"0 4px"}}>{img.caption}</div>}
              <div className="gallery-admin-actions">
                <button onClick={()=>move(img.id,"up")} disabled={i===0} title="Monter">↑</button>
                <button onClick={()=>move(img.id,"down")} disabled={i===data.gallery.length-1} title="Descendre">↓</button>
                <button onClick={()=>removePhoto(img.id)} className="remove-btn-sm" title="Supprimer">🗑</button>
              </div>
            </div>
          ))}
        </div>
      )}
      {data.gallery.length === 0 && <div className="empty-state">📷 Aucune photo dans la galerie</div>}
    </div>
  );
}

// ============================================================
// ADMIN — SETTINGS (avec Supabase)
// ============================================================
function AdminSettings({ data, updateData, showToast }) {
  const [form, setForm] = useState({ 
    siteName: data.settings.siteName,
    tagline: data.settings.tagline,
    heroDesc: data.settings.heroDesc,
    phone: data.settings.phone,
    email: data.settings.email,
    location: data.settings.location,
    hours: data.settings.hours,
    exp: data.settings.exp,
    clients: data.settings.clients,
    logoUrl: data.settings.logoUrl,
    primaryColor: data.settings.primaryColor,
    accentColor: data.settings.accentColor,
    newPwd: "", 
    confirmPwd: "" 
  });
  const [loading, setLoading] = useState(false);
  const logoRef = useRef();

  const handle = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleLogo = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { 
      showToast("Logo trop grand (max 2MB)", "error"); 
      return; 
    }
    const reader = new FileReader();
    reader.onload = (ev) => handle("logoUrl", ev.target.result);
    reader.readAsDataURL(file);
  };

  const save = async () => {
    if (form.newPwd) {
      if (form.newPwd !== form.confirmPwd) { 
        showToast("Les mots de passe ne correspondent pas", "error"); 
        return; 
      }
      if (form.newPwd.length < 6) { 
        showToast("Mot de passe trop court (min 6 caractères)", "error"); 
        return; 
      }
    }
    
    setLoading(true);
    
    console.log("=== DÉBUT SAUVEGARDE ===");
    console.log("Données à envoyer:", {
      site_name: form.siteName,
      logo_url: form.logoUrl ? "LOGO PRESENT (longueur: " + form.logoUrl.length + ")" : "PAS DE LOGO",
      primary_color: form.primaryColor,
    });
    
    const updateData_supabase = {
      site_name: form.siteName,
      tagline: form.tagline,
      hero_desc: form.heroDesc,
      phone: form.phone,
      email: form.email,
      location: form.location,
      hours: form.hours,
      exp: form.exp,
      clients: form.clients,
      logo_url: form.logoUrl,
      primary_color: form.primaryColor,
      accent_color: form.accentColor,
      updated_at: new Date().toISOString()
    };
    
    const { data: supabaseResult, error } = await supabase
    .from('settings')
    .update(updateData_supabase)
    .eq('id', 1)
    .select();
  
  console.log("SUCCÈS! Données mises à jour dans Supabase:", supabaseResult);
    
    console.log("Réponse Supabase:", { data, error });
    
    if (error) {
      console.error("ERREUR:", error);
      showToast("Erreur: " + error.message, "error");
      setLoading(false);
      return;
    }
    
    console.log("SUCCÈS! Données mises à jour dans Supabase:", data);
    
    const { newPwd, confirmPwd, ...rest } = form;
    updateData(prev => ({ 
      ...prev, 
      settings: {
        ...prev.settings,
        siteName: rest.siteName,
        tagline: rest.tagline,
        heroDesc: rest.heroDesc,
        phone: rest.phone,
        email: rest.email,
        location: rest.location,
        hours: rest.hours,
        exp: rest.exp,
        clients: rest.clients,
        logoUrl: rest.logoUrl,
        primaryColor: rest.primaryColor,
        accentColor: rest.accentColor
      }
    }));
    
    setForm(f => ({ ...f, newPwd: "", confirmPwd: "" }));
    setLoading(false);
    showToast("✅ Paramètres sauvegardés !", "success");
    console.log("=== FIN SAUVEGARDE ===");
  };

  return (
    <div>
      <div className="admin-section-header">
        <h2>Paramètres du site</h2>
        <button className="btn-save" onClick={save} disabled={loading}>
          {loading ? "💾 Sauvegarde..." : "💾 Sauvegarder"}
        </button>
      </div>

      <div className="settings-sections">
        <div className="settings-block">
          <h3 className="settings-block-title">🏷️ Identité</h3>
          <div className="settings-grid">
            <div className="settings-group"><label>Nom du site</label><input className="input-field" value={form.siteName} onChange={e=>handle("siteName",e.target.value)}/></div>
            <div className="settings-group"><label>Tagline hero</label><input className="input-field" value={form.tagline} onChange={e=>handle("tagline",e.target.value)}/></div>
            <div className="settings-group full"><label>Description principale</label><textarea className="input-field" value={form.heroDesc} onChange={e=>handle("heroDesc",e.target.value)} style={{minHeight:80,resize:"vertical"}}/></div>
          </div>
        </div>

        <div className="settings-block">
          <h3 className="settings-block-title">🖼️ Logo</h3>
          <div style={{display:"flex",alignItems:"center",gap:20,flexWrap:"wrap"}}>
            {form.logoUrl
              ? <img src={form.logoUrl} alt="Logo" style={{height:60,objectFit:"contain",borderRadius:8,border:"1px solid #eee",padding:4,background:"#fff"}}/>
              : <div style={{height:60,width:120,borderRadius:8,border:"2px dashed #ccc",display:"flex",alignItems:"center",justifyContent:"center",color:"#aaa",fontSize:13}}>Aucun logo</div>
            }
            <div style={{display:"flex",flexDirection:"column",gap:8}}>
              <button className="btn-save" onClick={()=>logoRef.current?.click()}>📤 Uploader un logo</button>
              {form.logoUrl && <button className="remove-btn" onClick={()=>handle("logoUrl","")}>Supprimer le logo</button>}
              <input ref={logoRef} type="file" accept="image/*" onChange={handleLogo} style={{display:"none"}}/>
            </div>
          </div>
          <p style={{fontSize:12,color:"var(--muted)",marginTop:8}}>Format recommandé : PNG ou SVG transparent, max 2MB. Si aucun logo, le nom du site sera affiché.</p>
        </div>

        <div className="settings-block">
          <h3 className="settings-block-title">🎨 Couleurs du site</h3>
          <div className="settings-grid">
            <div className="settings-group">
              <label>Couleur principale (bleu mer)</label>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <input type="color" value={form.primaryColor} onChange={e=>handle("primaryColor",e.target.value)} style={{width:48,height:40,border:"none",borderRadius:6,cursor:"pointer"}}/>
                <input className="input-field" value={form.primaryColor} onChange={e=>handle("primaryColor",e.target.value)} style={{flex:1,fontFamily:"monospace"}}/>
              </div>
            </div>
            <div className="settings-group">
              <label>Couleur accent (or)</label>
              <div style={{display:"flex",alignItems:"center",gap:10}}>
                <input type="color" value={form.accentColor} onChange={e=>handle("accentColor",e.target.value)} style={{width:48,height:40,border:"none",borderRadius:6,cursor:"pointer"}}/>
                <input className="input-field" value={form.accentColor} onChange={e=>handle("accentColor",e.target.value)} style={{flex:1,fontFamily:"monospace"}}/>
              </div>
            </div>
          </div>
        </div>

        <div className="settings-block">
          <h3 className="settings-block-title">📞 Informations de contact</h3>
          <div className="settings-grid">
            <div className="settings-group"><label>Téléphone</label><input className="input-field" value={form.phone} onChange={e=>handle("phone",e.target.value)}/></div>
            <div className="settings-group"><label>Email</label><input className="input-field" type="email" value={form.email} onChange={e=>handle("email",e.target.value)}/></div>
            <div className="settings-group"><label>Port / Localisation</label><input className="input-field" value={form.location} onChange={e=>handle("location",e.target.value)}/></div>
            <div className="settings-group"><label>Horaires</label><input className="input-field" value={form.hours} onChange={e=>handle("hours",e.target.value)}/></div>
          </div>
        </div>

        <div className="settings-block">
          <h3 className="settings-block-title">📊 Statistiques affichées</h3>
          <div className="settings-grid">
            <div className="settings-group"><label>Années d'expérience</label><input className="input-field" value={form.exp} onChange={e=>handle("exp",e.target.value)} placeholder="ex: 10+"/></div>
            <div className="settings-group"><label>Clients satisfaits</label><input className="input-field" value={form.clients} onChange={e=>handle("clients",e.target.value)} placeholder="ex: 500+"/></div>
          </div>
        </div>

        <div className="settings-block">
          <h3 className="settings-block-title">🔐 Mot de passe admin</h3>
          <div className="settings-grid">
            <div className="settings-group"><label>Nouveau mot de passe</label><input className="input-field" type="password" value={form.newPwd} onChange={e=>handle("newPwd",e.target.value)} placeholder="Laisser vide pour ne pas changer"/></div>
            <div className="settings-group"><label>Confirmer le mot de passe</label><input className="input-field" type="password" value={form.confirmPwd} onChange={e=>handle("confirmPwd",e.target.value)} placeholder="Répétez le nouveau mot de passe"/></div>
          </div>
          <p style={{fontSize:12,color:"var(--muted)",marginTop:8}}>Le mot de passe par défaut est <code>rachalya2024</code>. Changez-le avant de mettre en ligne.</p>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// TOAST
// ============================================================
function Toast({ msg, type }) {
  const colors = { success: "#0F6E56", error: "#A32D2D", info: "#0D1B2A" };
  return (
    <div style={{ position:"fixed",bottom:24,right:24,background:colors[type]||colors.info,color:"#fff",padding:"12px 20px",borderRadius:10,fontSize:14,zIndex:9999,maxWidth:300,boxShadow:"0 4px 20px rgba(0,0,0,0.3)",animation:"slideUp .3s ease" }}>
      {msg}
    </div>
  );
}

// ============================================================
// CSS
// ============================================================
const globalCSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
  * { margin:0; padding:0; box-sizing:border-box; }
  :root {
    --sea: #0B4F8A; --sea2: #1A7BC4; --sea3: #5BB8F5; --sea-pale: #E6F4FF;
    --sand: #F5F0E8; --gold: #C9A84C; --gold-light: #E8C97A;
    --dark: #0D1B2A; --dark2: #1A2D40; --white: #FFFFFF;
    --text: #1A2D40; --muted: #5A7A9A; --light: #F0F6FF;
    --success: #0F6E56; --danger: #A32D2D; --warn: #854F0B;
    --radius: 12px; --radius-sm: 8px;
    --shadow: 0 4px 24px rgba(11,79,138,0.10);
  }
  html { scroll-behavior: smooth; }
  body { font-family: 'Inter', 'Segoe UI', system-ui, sans-serif; background: #fff; color: var(--text); overflow-x: hidden; }
  a { text-decoration: none; color: inherit; }
  button { cursor: pointer; font-family: inherit; }
  input, select, textarea { font-family: inherit; }
  @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
  @keyframes bounce { 0%,100% { transform: translateX(-50%) translateY(0); } 50% { transform: translateX(-50%) translateY(6px); } }

  /* NAV */
  .site-nav { position:fixed; top:0; left:0; right:0; z-index:100; transition:all .3s; }
  .site-nav.scrolled { background:rgba(11,79,138,0.97); backdrop-filter:blur(10px); box-shadow:0 2px 20px rgba(0,0,0,0.2); }
  .nav-inner { max-width:1200px; margin:0 auto; padding:16px 24px; display:flex; align-items:center; justify-content:space-between; }
  .nav-logo { color:#fff; font-size:22px; font-weight:800; letter-spacing:-0.5px; display:flex; align-items:center; gap:8px; }
  .nav-links { display:flex; gap:28px; align-items:center; }
  .nav-cta { background:var(--gold); color:var(--dark)!important; padding:8px 20px; border-radius:20px; font-weight:700; font-size:13px!important; }
  .nav-cta:hover { background:var(--gold-light)!important; }
  .nav-mobile-toggle { display:none; background:none; border:none; color:#fff; font-size:24px; }
  .mobile-menu { display:flex; position:fixed; top:0; left:0; right:0; bottom:0; background:var(--sea); z-index:200; flex-direction:column; align-items:center; justify-content:center; gap:28px; }
  .mobile-menu a { color:#fff; font-size:22px; font-weight:500; }
  .mobile-close { position:absolute; top:20px; right:24px; background:none; border:none; color:#fff; font-size:28px; }

  /* HERO */
  .hero { min-height:100vh; background:linear-gradient(160deg,var(--dark) 0%,var(--sea) 50%,var(--sea2) 100%); display:flex; align-items:center; justify-content:center; text-align:center; padding:120px 24px 80px; position:relative; overflow:hidden; }
  .hero-bg-waves { position:absolute; bottom:0; left:0; right:0; opacity:.15; }
  .hero-content { position:relative; z-index:1; max-width:700px; }
  .hero-badge { display:inline-flex; align-items:center; gap:6px; background:rgba(255,255,255,0.1); border:1px solid rgba(255,255,255,0.2); color:rgba(255,255,255,0.9); font-size:13px; padding:6px 16px; border-radius:20px; margin-bottom:24px; backdrop-filter:blur(4px); }
  .hero h1 { color:#fff; font-size:clamp(40px,7vw,72px); font-weight:800; line-height:1.05; letter-spacing:-2px; margin-bottom:20px; }
  .hero h1 em { font-style:normal; color:var(--gold-light); }
  .hero p { color:rgba(255,255,255,0.8); font-size:18px; line-height:1.6; margin-bottom:36px; max-width:520px; margin-left:auto; margin-right:auto; }
  .hero-btns { display:flex; gap:14px; justify-content:center; flex-wrap:wrap; }
  .btn-gold { background:var(--gold); color:var(--dark); border:none; padding:14px 28px; border-radius:30px; font-size:15px; font-weight:700; transition:all .2s; display:inline-flex; align-items:center; gap:8px; cursor:pointer; }
  .btn-gold:hover { background:var(--gold-light); transform:translateY(-2px); }
  .btn-ghost { background:transparent; color:#fff; border:1.5px solid rgba(255,255,255,0.5); padding:14px 28px; border-radius:30px; font-size:15px; transition:all .2s; cursor:pointer; }
  .btn-ghost:hover { background:rgba(255,255,255,0.1); }
  .hero-scroll { position:absolute; bottom:32px; left:50%; transform:translateX(-50%); color:rgba(255,255,255,0.5); font-size:12px; display:flex; flex-direction:column; align-items:center; gap:6px; animation:bounce 2s infinite; }

  /* STATS */
  .stats-section { background:#fff; padding:0 24px; }
  .stats-inner { max-width:1200px; margin:0 auto; display:grid; grid-template-columns:repeat(4,1fr); gap:1px; background:#EAE3D6; border-radius:var(--radius); overflow:hidden; transform:translateY(-40px); box-shadow:var(--shadow); }
  .stat-item { background:#fff; padding:28px 20px; text-align:center; }
  .stat-num { font-size:32px; font-weight:800; color:var(--sea); letter-spacing:-1px; }
  .stat-label { font-size:13px; color:var(--muted); margin-top:4px; }

  /* SECTIONS */
  .section-inner { max-width:1200px; margin:0 auto; }
  .section-eyebrow { font-size:12px; font-weight:700; letter-spacing:2px; text-transform:uppercase; color:var(--gold); margin-bottom:10px; }
  .section-title { font-size:clamp(28px,4vw,42px); font-weight:800; letter-spacing:-1px; color:var(--dark); margin-bottom:12px; }
  .section-sub { font-size:16px; color:var(--muted); max-width:520px; line-height:1.6; }
  .section-header { margin-bottom:48px; }

  /* SERVICES */
  .services-section { background:#F0F6FF; padding:80px 24px; }
  .services-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:20px; }
  .service-card { background:#fff; border-radius:var(--radius); padding:28px 24px; border:1px solid rgba(11,79,138,0.08); transition:all .3s; position:relative; overflow:hidden; }
  .service-card::before { content:''; position:absolute; top:0; left:0; right:0; height:3px; background:linear-gradient(90deg,var(--sea),var(--sea3)); opacity:0; transition:.3s; }
  .service-card:hover { transform:translateY(-4px); box-shadow:var(--shadow); }
  .service-card:hover::before { opacity:1; }
  .svc-icon { width:52px; height:52px; border-radius:12px; background:var(--sea-pale); display:flex; align-items:center; justify-content:center; margin-bottom:18px; font-size:26px; }
  .svc-title { font-size:17px; font-weight:700; margin-bottom:8px; color:var(--dark); }
  .svc-desc { font-size:14px; color:var(--muted); line-height:1.6; margin-bottom:14px; }
  .svc-price { font-size:20px; font-weight:800; color:var(--sea); }
  .svc-price span { font-size:13px; font-weight:400; color:var(--muted); }

  /* FLEET */
  .fleet-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(280px,1fr)); gap:24px; }
  .fleet-card { border-radius:var(--radius); overflow:hidden; border:1px solid rgba(11,79,138,0.1); transition:all .3s; }
  .fleet-card:hover { transform:translateY(-4px); box-shadow:var(--shadow); }
  .fleet-visual { height:160px; background:linear-gradient(135deg,var(--sea),var(--sea3)); display:flex; align-items:center; justify-content:center; position:relative; }
  .fleet-badge { position:absolute; top:12px; right:12px; background:rgba(255,255,255,0.2); color:#fff; font-size:11px; padding:4px 10px; border-radius:20px; backdrop-filter:blur(4px); }
  .fleet-badge.busy { background:rgba(163,45,45,0.7); }
  .fleet-body { padding:20px; }
  .fleet-name { font-size:18px; font-weight:700; color:var(--dark); margin-bottom:10px; }
  .fleet-specs { display:flex; gap:14px; flex-wrap:wrap; }
  .fleet-spec { font-size:13px; color:var(--muted); }

  /* GALLERY */
  .gallery-section { background:var(--dark); padding:80px 24px; }
  .gallery-grid { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; }
  .gallery-item { border-radius:var(--radius-sm); overflow:hidden; aspect-ratio:4/3; cursor:pointer; transition:.3s; position:relative; }
  .gallery-item.featured { grid-column:span 2; grid-row:span 2; aspect-ratio:auto; }
  .gallery-item:hover { opacity:.85; }
  .gallery-caption { position:absolute; bottom:0; left:0; right:0; background:rgba(0,0,0,0.6); color:#fff; font-size:12px; padding:8px 12px; }
  .gallery-empty { text-align:center; padding:60px 24px; }
  .lightbox { position:fixed; inset:0; background:rgba(0,0,0,0.92); z-index:9998; display:flex; align-items:center; justify-content:center; flex-direction:column; gap:16px; }
  .lightbox img { max-width:90vw; max-height:80vh; border-radius:8px; object-fit:contain; }
  .lightbox-caption { color:rgba(255,255,255,0.8); font-size:14px; }
  .lightbox-close { position:absolute; top:20px; right:24px; background:none; border:none; color:#fff; font-size:28px; }

  /* BOOKING */
  .booking-section { background:linear-gradient(135deg,#E6F4FF,#fff); padding:80px 24px; }
  .booking-layout { display:grid; grid-template-columns:1fr 1.2fr; gap:48px; align-items:start; }
  .booking-info h3 { font-size:22px; font-weight:700; color:var(--dark); margin-bottom:16px; }
  .booking-info p { color:var(--muted); font-size:15px; line-height:1.7; margin-bottom:24px; }
  .booking-steps { display:flex; flex-direction:column; gap:16px; }
  .bstep { display:flex; align-items:flex-start; gap:14px; }
  .bstep-num { width:32px; height:32px; border-radius:50%; background:var(--sea); color:#fff; font-size:13px; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
  .booking-form { background:#fff; border-radius:var(--radius); padding:32px; box-shadow:var(--shadow); border:1px solid rgba(11,79,138,0.08); }
  .booking-form-wrap { background:#fff; border-radius:var(--radius); box-shadow:var(--shadow); border:1px solid rgba(11,79,138,0.08); overflow:hidden; }
  .form-title { font-size:18px; font-weight:700; color:var(--dark); margin-bottom:24px; padding:32px 32px 0; }
  .form-grid { display:grid; grid-template-columns:1fr 1fr; gap:14px; padding:0 32px; }
  .form-group { display:flex; flex-direction:column; gap:6px; }
  .form-group.full { grid-column:span 2; }
  .form-group label { font-size:13px; font-weight:600; color:var(--dark); }
  .form-group input,.form-group select,.form-group textarea { border:1.5px solid #E2EAF4; border-radius:var(--radius-sm); padding:10px 14px; font-size:14px; color:var(--text); background:#fff; outline:none; transition:border .2s; }
  .form-group input:focus,.form-group select:focus,.form-group textarea:focus { border-color:var(--sea2); }
  .form-group textarea { resize:vertical; min-height:80px; }
  .btn-submit { width:calc(100% - 64px); margin:16px 32px 32px; padding:14px; background:var(--sea); color:#fff; border:none; border-radius:var(--radius-sm); font-size:15px; font-weight:700; display:flex; align-items:center; justify-content:center; gap:8px; transition:background .2s; }
  .btn-submit:hover:not(:disabled) { background:var(--sea2); }
  .btn-submit:disabled { opacity:.6; cursor:not-allowed; }
  .form-success { text-align:center; padding:40px 24px; }
  .form-success h3 { font-size:20px; font-weight:700; margin-bottom:8px; }
  .form-success p { color:var(--muted); font-size:14px; }

  /* CONTACT */
  .contact-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:20px; }
  .contact-card { background:#fff; border:1px solid rgba(11,79,138,0.1); border-radius:var(--radius); padding:24px; display:flex; align-items:flex-start; gap:16px; transition:.3s; }
  .contact-card:hover { box-shadow:var(--shadow); }
  .contact-icon { width:44px; height:44px; border-radius:10px; background:var(--sea-pale); display:flex; align-items:center; justify-content:center; flex-shrink:0; font-size:22px; }
  .contact-label { font-size:12px; color:var(--muted); margin-bottom:4px; }
  .contact-value { font-size:14px; font-weight:600; color:var(--dark); }

  /* FOOTER */
  footer { background:var(--dark); color:#fff; padding:60px 24px 24px; }
  .footer-inner { max-width:1200px; margin:0 auto; }
  .footer-top { display:grid; grid-template-columns:2fr 1fr 1fr 1fr; gap:40px; margin-bottom:48px; }
  .footer-brand .logo { font-size:24px; font-weight:800; letter-spacing:-1px; margin-bottom:12px; }
  .footer-brand p { color:rgba(255,255,255,0.55); font-size:14px; line-height:1.7; }
  .footer-col h4 { font-size:13px; font-weight:700; letter-spacing:1px; text-transform:uppercase; color:rgba(255,255,255,0.4); margin-bottom:16px; }
  .footer-col a,.footer-col span { display:block; color:rgba(255,255,255,0.7); font-size:14px; margin-bottom:8px; transition:.2s; }
  .footer-col a:hover { color:#fff; }
  .footer-bottom { border-top:1px solid rgba(255,255,255,0.1); padding-top:20px; display:flex; align-items:center; justify-content:space-between; font-size:13px; color:rgba(255,255,255,0.4); }
  .admin-link { background:none; border:none; color:rgba(255,255,255,0.2); font-size:12px; transition:.2s; }
  .admin-link:hover { color:rgba(255,255,255,0.5); }

  /* ADMIN LOGIN */
  .admin-login-page { min-height:100vh; background:linear-gradient(160deg,var(--dark) 0%,var(--sea) 100%); display:flex; align-items:center; justify-content:center; padding:24px; }
  .admin-login-box { background:#fff; border-radius:16px; padding:48px 40px; max-width:400px; width:100%; text-align:center; box-shadow:0 20px 60px rgba(0,0,0,0.3); }
  .admin-login-box h2 { font-size:22px; font-weight:700; margin-bottom:8px; }
  .admin-login-box p { color:var(--muted); font-size:14px; margin-bottom:24px; }
  .login-error { background:#FCEBEB; color:var(--danger); font-size:13px; padding:8px 12px; border-radius:8px; margin-bottom:12px; }
  .admin-login-box input { width:100%; padding:12px 16px; border:1.5px solid #E2EAF4; border-radius:var(--radius-sm); font-size:15px; margin-bottom:12px; outline:none; }
  .admin-login-box input:focus { border-color:var(--sea2); }
  .btn-login { width:100%; padding:12px; background:var(--sea); color:#fff; border:none; border-radius:var(--radius-sm); font-size:15px; font-weight:700; }
  .btn-login:hover { background:var(--sea2); }
  .btn-ghost-sm { background:transparent; border:1.5px solid #E2EAF4; color:var(--text); padding:8px 18px; border-radius:var(--radius-sm); font-size:13px; transition:.2s; }
  .btn-ghost-sm:hover { border-color:var(--sea2); color:var(--sea); }

  /* ADMIN LAYOUT */
  .admin-page { min-height:100vh; background:#F4F7FB; font-family:'Inter',system-ui,sans-serif; }
  .admin-header { background:var(--sea); color:#fff; padding:0 24px; position:sticky; top:0; z-index:100; }
  .admin-header-inner { max-width:1400px; margin:0 auto; height:64px; display:flex; align-items:center; justify-content:space-between; }
  .admin-header h1 { font-size:18px; font-weight:700; }
  .admin-stats-bar { background:#fff; border-bottom:1px solid #E2EAF4; padding:0 24px; }
  .admin-stats-bar { max-width:none; display:flex; gap:0; }
  .admin-stats-bar { display:grid; grid-template-columns:repeat(4,1fr); max-width:800px; margin:0 auto; gap:1px; background:#E2EAF4; border-radius:0 0 12px 12px; overflow:hidden; }
  .astat { background:#fff; padding:16px 20px; text-align:center; }
  .astat-num { font-size:26px; font-weight:800; color:var(--sea); letter-spacing:-1px; }
  .astat-label { font-size:12px; color:var(--muted); margin-top:2px; }
  .admin-body { max-width:1400px; margin:0 auto; display:grid; grid-template-columns:220px 1fr; gap:24px; padding:24px; }
  .admin-sidebar { background:#fff; border-radius:12px; padding:12px; box-shadow:0 1px 8px rgba(0,0,0,0.06); height:fit-content; position:sticky; top:88px; }
  .sidebar-tab { display:block; width:100%; text-align:left; padding:11px 16px; border:none; background:none; font-size:13px; font-weight:600; color:var(--muted); border-radius:8px; margin-bottom:4px; transition:.15s; }
  .sidebar-tab:hover { background:#F0F6FF; color:var(--sea); }
  .sidebar-tab.active { background:var(--sea); color:#fff; }
  .admin-content { background:#fff; border-radius:12px; padding:28px; box-shadow:0 1px 8px rgba(0,0,0,0.06); min-height:400px; }

  /* ADMIN SHARED */
  .admin-section-header { display:flex; align-items:center; justify-content:space-between; margin-bottom:24px; flex-wrap:wrap; gap:12px; }
  .admin-section-header h2 { font-size:20px; font-weight:700; }
  .filter-tabs { display:flex; gap:6px; flex-wrap:wrap; }
  .filter-tab { padding:6px 14px; border:1.5px solid #E2EAF4; border-radius:20px; font-size:12px; font-weight:600; background:#fff; color:var(--muted); transition:.2s; }
  .filter-tab.active { background:var(--sea); border-color:var(--sea); color:#fff; }
  .empty-state { text-align:center; padding:48px 24px; color:var(--muted); font-size:15px; }
  .admin-table-wrap { overflow-x:auto; }
  .admin-table { width:100%; border-collapse:collapse; font-size:13px; }
  .admin-table th { text-align:left; padding:10px 12px; background:#F0F6FF; color:var(--muted); font-weight:700; font-size:11px; text-transform:uppercase; letter-spacing:.5px; }
  .admin-table td { padding:12px; border-bottom:1px solid #F0F6FF; color:var(--text); vertical-align:top; }
  .admin-table tr:hover td { background:#FAFCFF; }
  .status-badge { display:inline-block; padding:3px 10px; border-radius:20px; font-size:11px; font-weight:700; }
  .status-new { background:#E6F4FF; color:var(--sea); }
  .status-confirmed { background:#E1F5EE; color:var(--success); }
  .status-cancelled { background:#FCEBEB; color:var(--danger); }
  .action-btn { border:none; border-radius:6px; padding:5px 10px; font-size:11px; font-weight:600; cursor:pointer; margin-right:4px; margin-bottom:2px; }
  .btn-confirm { background:#E1F5EE; color:var(--success); }
  .btn-confirm:hover { background:var(--success); color:#fff; }
  .btn-cancel { background:#FFF3CD; color:var(--warn); }
  .btn-cancel:hover { background:var(--warn); color:#fff; }
  .btn-delete { background:#FCEBEB; color:var(--danger); }
  .btn-delete:hover { background:var(--danger); color:#fff; }
  .btn-save { background:var(--sea); color:#fff; border:none; border-radius:var(--radius-sm); padding:10px 20px; font-size:13px; font-weight:700; transition:.2s; white-space:nowrap; }
  .btn-save:hover { background:var(--sea2); }
  .input-field { border:1.5px solid #E2EAF4; border-radius:var(--radius-sm); padding:9px 12px; font-size:13px; color:var(--text); background:#fff; outline:none; transition:border .2s; width:100%; }
  .input-field:focus { border-color:var(--sea2); }
  .icon-select { border:1.5px solid #E2EAF4; border-radius:var(--radius-sm); padding:8px 10px; font-size:18px; background:#fff; cursor:pointer; width:54px; }
  .toggle-btn { border:none; border-radius:6px; padding:8px 14px; font-size:12px; font-weight:700; background:#FCEBEB; color:var(--danger); transition:.2s; white-space:nowrap; }
  .toggle-btn.active { background:#E1F5EE; color:var(--success); }
  .remove-btn { background:none; border:1.5px solid #E2EAF4; border-radius:6px; padding:7px 12px; font-size:13px; color:var(--muted); transition:.2s; }
  .remove-btn:hover { border-color:var(--danger); color:var(--danger); }
  .cards-admin-list { display:flex; flex-direction:column; gap:12px; margin-bottom:20px; }
  .card-admin-item { background:#F8FAFF; border-radius:var(--radius-sm); padding:16px; border:1px solid #E2EAF4; }
  .card-admin-row { display:flex; gap:10px; align-items:center; flex-wrap:wrap; }
  .add-item-form { background:#F0F6FF; border-radius:var(--radius-sm); padding:20px; border:1.5px dashed var(--sea3); }
  .add-item-form h4 { font-size:14px; font-weight:700; color:var(--sea); margin-bottom:12px; }

  /* GALLERY ADMIN */
  .upload-zone { border:2.5px dashed var(--sea3); border-radius:var(--radius); padding:32px 24px; text-align:center; cursor:pointer; transition:.2s; background:#FAFCFF; margin-bottom:16px; }
  .upload-zone:hover { border-color:var(--sea); background:#F0F6FF; }
  .gallery-admin-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:16px; margin-top:20px; }
  .gallery-admin-item { background:#F8FAFF; border-radius:var(--radius-sm); padding:10px; border:1px solid #E2EAF4; position:relative; }
  .gallery-featured-badge { background:var(--gold); color:var(--dark); font-size:10px; font-weight:700; padding:3px 8px; border-radius:20px; margin-bottom:6px; display:inline-block; }
  .gallery-admin-actions { display:flex; gap:6px; margin-top:8px; justify-content:flex-end; }
  .gallery-admin-actions button { border:1.5px solid #E2EAF4; background:#fff; border-radius:6px; padding:4px 8px; font-size:13px; cursor:pointer; }
  .gallery-admin-actions button:hover:not(:disabled) { background:#F0F6FF; }
  .gallery-admin-actions button:disabled { opacity:.4; cursor:not-allowed; }
  .remove-btn-sm { background:none; border:none; font-size:15px; cursor:pointer; }
  .remove-btn-sm:hover { transform:scale(1.2); }

  /* SETTINGS */
  .settings-sections { display:flex; flex-direction:column; gap:24px; }
  .settings-block { border:1px solid #E2EAF4; border-radius:var(--radius); padding:24px; }
  .settings-block-title { font-size:15px; font-weight:700; margin-bottom:20px; color:var(--dark); }
  .settings-grid { display:grid; grid-template-columns:1fr 1fr; gap:16px; }
  .settings-group { display:flex; flex-direction:column; gap:6px; }
  .settings-group.full { grid-column:span 2; }
  .settings-group label { font-size:13px; font-weight:600; color:var(--dark); }

  /* RESPONSIVE */
  @media(max-width:1024px) {
    .admin-body { grid-template-columns:180px 1fr; }
  }
  @media(max-width:900px) {
    .booking-layout { grid-template-columns:1fr; }
    .footer-top { grid-template-columns:1fr 1fr; }
    .stats-inner { grid-template-columns:repeat(2,1fr); }
    .settings-grid { grid-template-columns:1fr; }
    .settings-group.full { grid-column:span 1; }
    .admin-body { grid-template-columns:1fr; }
    .admin-sidebar { position:static; display:flex; flex-wrap:wrap; gap:6px; padding:12px; }
    .sidebar-tab { display:inline-flex; width:auto; }
    .admin-stats-bar { grid-template-columns:repeat(2,1fr); }
  }
  @media(max-width:600px) {
    .nav-links { display:none; }
    .nav-mobile-toggle { display:block; }
    .gallery-grid { grid-template-columns:1fr 1fr; }
    .gallery-item.featured { grid-column:span 2; grid-row:span 1; }
    .form-grid { grid-template-columns:1fr; }
    .form-group.full { grid-column:span 1; }
    .footer-top { grid-template-columns:1fr; }
    .card-admin-row { flex-direction:column; align-items:stretch; }
    .admin-section-header { flex-direction:column; align-items:flex-start; }
    .admin-login-box { padding:32px 24px; }
  }
`;
