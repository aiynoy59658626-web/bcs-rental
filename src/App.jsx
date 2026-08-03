import { useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Search,
  ShoppingBag,
  UserRound,
  Menu,
  X,
  Star,
  CalendarDays,
  ShieldCheck,
  Headphones,
  ArrowRight,
  ChevronDown,
  Minus,
  Plus,
  Trash2,
  Check,
  PackageCheck,
  LayoutDashboard,
  Package,
  Users,
  ClipboardList,
  LogOut,
  ScanLine,
  Languages,
  Camera,
  SlidersHorizontal,
  Heart,
  MapPin,
  Clock3,
  CircleDollarSign,
} from "lucide-react";
import { gear } from "./data";
import { supabase, isSupabaseConfigured } from "./lib/supabase";

const copy = {
  th: {
    nav: ["อุปกรณ์", "วิธีเช่า", "เกี่ยวกับเรา"],
    search: "ค้นหาอุปกรณ์ที่คุณต้องการ...",
    hero: "ของโปรที่ใช่\nในวันที่คุณต้องใช้",
    sub: "เช่าอุปกรณ์ถ่ายภาพ เสียง และงานอีเวนต์คุณภาพสูง จองง่าย รับไว มั่นใจทุกงาน",
    browse: "เลือกดูอุปกรณ์",
    how: "ดูวิธีการเช่า",
    popular: "อุปกรณ์ยอดนิยม",
    all: "ดูทั้งหมด",
    day: "วัน",
    login: "เข้าสู่ระบบ",
    cart: "ตะกร้า",
    cat: "หมวดหมู่ทั้งหมด",
    why: "เช่าง่าย มั่นใจทุกขั้นตอน",
    foot: "อุปกรณ์คุณภาพ พร้อมบริการที่ใส่ใจ",
  },
  en: {
    nav: ["Equipment", "How it works", "About us"],
    search: "Search for equipment...",
    hero: "Pro gear, ready\nwhen you need it",
    sub: "Premium camera, audio and event gear. Simple booking, fast pickup, confidence for every project.",
    browse: "Browse equipment",
    how: "How it works",
    popular: "Popular equipment",
    all: "View all",
    day: "day",
    login: "Sign in",
    cart: "Cart",
    cat: "All categories",
    why: "Simple rental, total confidence",
    foot: "Quality gear, thoughtful service",
  },
};
const cats = [
  ["all", "ทั้งหมด", "All"],
  ["camera", "กล้อง", "Cameras"],
  ["lens", "เลนส์", "Lenses"],
  ["drone", "โดรน", "Drones"],
  ["audio", "เสียง", "Audio"],
  ["light", "ไฟ", "Lighting"],
  ["accessory", "อุปกรณ์เสริม", "Accessories"],
];
const fmt = (n) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);

const normalizeCategory = (value = "") => {
  const category = value.toLowerCase();
  if (category.includes("camera")) return "camera";
  if (category.includes("lens")) return "lens";
  if (category.includes("drone")) return "drone";
  if (category.includes("audio") || category.includes("mic")) return "audio";
  if (category.includes("light")) return "light";
  return "accessory";
};

const categoryVisual = {
  camera: ["📷", "#d9fbe9"],
  lens: ["◉", "#e7defc"],
  drone: ["✣", "#d8f5f2"],
  audio: ["🎙️", "#f7dfdf"],
  light: ["☀", "#f9efc9"],
  accessory: ["▣", "#e0e9e4"],
};

const mapEquipment = (item) => {
  const cat = normalizeCategory(item.category);
  const [icon, color] = categoryVisual[cat];
  return {
    id: item.id,
    nameTh: item.name,
    nameEn: item.name,
    brand: item.brand || "BCS",
    cat,
    price: Number(item.price) || 0,
    deposit: Math.max(20, Math.round((Number(item.price) || 0) * 3)),
    rating: 4.8,
    reviews: Math.max(8, (item.id * 7) % 97),
    stock: Number(item.available) || 0,
    total: Number(item.total) || 0,
    imageUrl: item.image_url || null,
    color,
    icon,
    tag: Number(item.available) > 0 ? "" : "Out of stock",
  };
};

export default function App() {
  const [lang, setLang] = useState(localStorage.getItem("bcs-lang") || "th"),
    [page, setPage] = useState("home"),
    [cart, setCart] = useState([]),
    [category, setCategory] = useState("all"),
    [query, setQuery] = useState(""),
    [menu, setMenu] = useState(false),
    [toast, setToast] = useState(""),
    [user, setUser] = useState(null),
    [role, setRole] = useState("user"),
    [authOpen, setAuthOpen] = useState(false),
    [authMode, setAuthMode] = useState("login"),
    [selected, setSelected] = useState(null),
    [products, setProducts] = useState(gear),
    [productsLoading, setProductsLoading] = useState(isSupabaseConfigured),
    [productsError, setProductsError] = useState("");
  const t = copy[lang];
  useEffect(() => {
    localStorage.setItem("bcs-lang", lang);
  }, [lang]);
  useEffect(() => {
    if (!supabase) return;
    supabase.auth
      .getSession()
      .then(({ data }) => setUser(data.session?.user || null));
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_, s) => setUser(s?.user || null));
    return () => subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);
    async function loadEquipment() {
      setProductsLoading(true);
      try {
        const { data, error } = await supabase
          .from("equipment")
          .select("id,name,category,total,available,brand,price,image_url")
          .order("id", { ascending: true })
          .abortSignal(controller.signal);
        if (!active) return;
        if (error) {
          setProductsError(error.message);
        } else {
          setProducts((data || []).map(mapEquipment));
          setProductsError("");
        }
      } catch {
        if (active) setProductsError("Equipment request timed out");
      } finally {
        clearTimeout(timeoutId);
        if (active) setProductsLoading(false);
      }
    }
    loadEquipment();
    return () => {
      active = false;
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 2600);
    return () => clearTimeout(id);
  }, [toast]);
  const items = useMemo(
    () =>
      products.filter(
        (g) =>
          (category === "all" || g.cat === category) &&
          (g.nameTh.toLowerCase().includes(query.toLowerCase()) ||
            g.nameEn.toLowerCase().includes(query.toLowerCase())),
      ),
    [products, category, query],
  );
  const add = (g) => {
    setCart((c) => {
      const f = c.find((i) => i.id === g.id);
      return f
        ? c.map((i) => (i.id === g.id ? { ...i, qty: i.qty + 1 } : i))
        : [...c, { ...g, qty: 1, days: 1 }];
    });
    setToast(lang === "th" ? "เพิ่มลงตะกร้าแล้ว" : "Added to cart");
  };
  const count = cart.reduce((s, i) => s + i.qty, 0);
  const go = (p) => {
    setPage(p);
    setMenu(false);
    scrollTo(0, 0);
  };
  if (page === "admin") return <Admin lang={lang} setLang={setLang} go={go} />;
  if (page === "cart" || page === "checkout" || page === "success")
    return (
      <>
        <Header
          {...{ lang, setLang, t, go, count, menu, setMenu, user, setAuthOpen }}
        />
        <Checkout
          page={page}
          setPage={setPage}
          cart={cart}
          setCart={setCart}
          lang={lang}
          user={user}
          onLogin={() => setAuthOpen(true)}
        />
        {authOpen && (
          <AuthModal
            {...{
              lang,
              setAuthOpen,
              setUser,
              setRole,
              authMode,
              setAuthMode,
              go,
            }}
          />
        )}
      </>
    );
  return (
    <div>
      <Header
        {...{ lang, setLang, t, go, count, menu, setMenu, user, setAuthOpen }}
      />
      <main>
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow">
              <span>●</span> BCS RENTAL · SINCE 2020
            </span>
            <h1>
              {t.hero.split("\n").map((x, i) => (
                <span key={x}>
                  {x}
                  {i === 0 && <br />}
                </span>
              ))}
            </h1>
            <p>{t.sub}</p>
            <div className="hero-actions">
              <button
                className="btn primary"
                onClick={() =>
                  document
                    .getElementById("catalog")
                    .scrollIntoView({ behavior: "smooth" })
                }
              >
                {t.browse}
                <ArrowRight size={18} />
              </button>
              <button
                className="btn ghost"
                onClick={() =>
                  document
                    .getElementById("steps")
                    .scrollIntoView({ behavior: "smooth" })
                }
              >
                {t.how}
              </button>
            </div>
            <div className="trust-row">
              <div>
                <b>2,000+</b>
                <span>
                  {lang === "th" ? "ลูกค้าที่ไว้ใจ" : "happy clients"}
                </span>
              </div>
              <div>
                <b>4.9/5</b>
                <span>{lang === "th" ? "คะแนนรีวิว" : "review score"}</span>
              </div>
              <div>
                <b>24/7</b>
                <span>{lang === "th" ? "ดูแลตลอด" : "support"}</span>
              </div>
            </div>
          </div>
          <div className="hero-visual">
            <div className="orb one" />
            <div className="orb two" />
            <div className="camera-card">
              <div className="camera-top">
                <span>SONY</span>
                <span className="rec">● REC</span>
              </div>
              <div className="camera-body">
                <div className="viewfinder" />
                <div className="lens">
                  <div className="lens-inner">
                    <div />
                  </div>
                </div>
                <div className="grip" />
              </div>
              <div className="camera-label">α 7 IV</div>
            </div>
            <div className="floating-card stock">
              <span className="pulse" />
              <div>
                <b>{lang === "th" ? "พร้อมให้เช่า" : "Available now"}</b>
                <small>
                  {lang === "th" ? "รับอุปกรณ์ได้วันนี้" : "Pickup today"}
                </small>
              </div>
            </div>
            <div className="floating-card rating">
              <Star size={16} fill="#ffb11b" color="#ffb11b" />
              <b>4.9</b>
              <small>128 reviews</small>
            </div>
          </div>
        </section>
        <section className="search-wrap">
          <Search size={21} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search}
          />
          <button
            onClick={() =>
              document
                .getElementById("catalog")
                .scrollIntoView({ behavior: "smooth" })
            }
          >
            {lang === "th" ? "ค้นหา" : "Search"}
          </button>
        </section>
        <section id="catalog" className="section">
          <div className="section-head">
            <div>
              <span className="kicker">CURATED FOR CREATORS</span>
              <h2>{t.popular}</h2>
            </div>
            <button className="link-btn" onClick={() => setCategory("all")}>
              {t.all}
              <ArrowRight size={17} />
            </button>
          </div>
          <div className="cat-row">
            {cats.map((c) => (
              <button
                key={c[0]}
                className={category === c[0] ? "active" : ""}
                onClick={() => setCategory(c[0])}
              >
                {c[0] === "all" && <SlidersHorizontal size={16} />}{" "}
                {lang === "th" ? c[1] : c[2]}
              </button>
            ))}
          </div>
          {productsError && (
            <div className="data-notice">
              {lang === "th"
                ? "เชื่อมต่อ Supabase ไม่สำเร็จ กำลังแสดงข้อมูลสำรอง"
                : "Supabase unavailable — showing fallback equipment"}
            </div>
          )}
          <div className="product-grid">
            {productsLoading
              ? Array.from({ length: 8 }).map((_, index) => (
                  <div className="product-skeleton" key={index} />
                ))
              : items.map((g) => (
              <Product
                key={g.id}
                g={g}
                lang={lang}
                t={t}
                add={add}
                open={() => setSelected(g)}
              />
                ))}
          </div>
          {!productsLoading && !items.length && (
            <div className="empty">
              <Search />
              <h3>{lang === "th" ? "ไม่พบอุปกรณ์" : "No equipment found"}</h3>
              <button
                className="btn ghost"
                onClick={() => {
                  setQuery("");
                  setCategory("all");
                }}
              >
                {lang === "th" ? "ล้างการค้นหา" : "Clear search"}
              </button>
            </div>
          )}
        </section>
        <section id="steps" className="steps section">
          <div className="center">
            <span className="kicker">SIMPLE & SECURE</span>
            <h2>{t.why}</h2>
            <p>
              {lang === "th"
                ? "จบครบใน 3 ขั้นตอน แล้วออกไปสร้างผลงานของคุณได้เลย"
                : "Three easy steps, then go create your best work."}
            </p>
          </div>
          <div className="step-grid">
            {[
              [
                Search,
                "01",
                lang === "th" ? "เลือกอุปกรณ์" : "Choose gear",
                lang === "th"
                  ? "ค้นหา เปรียบเทียบ และเลือกวันที่ต้องการ"
                  : "Search, compare and pick your dates",
              ],
              [
                CalendarDays,
                "02",
                lang === "th" ? "จองและชำระ" : "Book & pay",
                lang === "th"
                  ? "ยืนยันตัวตน จ่ายอย่างปลอดภัย"
                  : "Verify and pay securely",
              ],
              [
                PackageCheck,
                "03",
                lang === "th" ? "รับของพร้อมใช้" : "Pickup & create",
                lang === "th"
                  ? "สแกน QR รับอุปกรณ์ แล้วเริ่มงาน"
                  : "Scan QR, collect and create",
              ],
            ].map(([I, n, h, p]) => (
              <div className="step" key={n}>
                <span className="step-n">{n}</span>
                <div className="step-icon">
                  <I />
                </div>
                <h3>{h}</h3>
                <p>{p}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="benefits">
          <div>
            <ShieldCheck />
            <b>{lang === "th" ? "ตรวจเช็กทุกชิ้น" : "Inspected gear"}</b>
            <span>
              {lang === "th" ? "สะอาด ปลอดภัย พร้อมใช้" : "Clean, safe, ready"}
            </span>
          </div>
          <div>
            <CircleDollarSign />
            <b>{lang === "th" ? "ราคาชัดเจน" : "Clear pricing"}</b>
            <span>
              {lang === "th" ? "ไม่มีค่าใช้จ่ายแอบแฝง" : "No hidden fees"}
            </span>
          </div>
          <div>
            <Headphones />
            <b>{lang === "th" ? "ทีมงานมืออาชีพ" : "Expert support"}</b>
            <span>
              {lang === "th"
                ? "ช่วยเหลือตลอดการเช่า"
                : "Help throughout your rental"}
            </span>
          </div>
        </section>
      </main>
      <Footer lang={lang} t={t} />
      {selected && (
        <Detail
          g={selected}
          lang={lang}
          close={() => setSelected(null)}
          add={() => {
            add(selected);
            setSelected(null);
          }}
        />
      )}
      {authOpen && (
        <AuthModal
          {...{
            lang,
            setAuthOpen,
            setUser,
            setRole,
            authMode,
            setAuthMode,
            go,
          }}
        />
      )}
      {toast && (
        <div className="toast">
          <Check size={17} />
          {toast}
        </div>
      )}
    </div>
  );
}

function Header({
  lang,
  setLang,
  t,
  go,
  count,
  menu,
  setMenu,
  user,
  setAuthOpen,
}) {
  return (
    <header>
      <div className="nav">
        <button className="brand" onClick={() => go("home")}>
          <span className="brand-mark">
            <Camera />
          </span>
          <span>
            BCS<small>RENTAL</small>
          </span>
        </button>
        <nav className={menu ? "open" : ""}>
          {t.nav.map((x, i) => (
            <button
              key={x}
              onClick={() => {
                i === 0
                  ? document
                      .getElementById("catalog")
                      ?.scrollIntoView({ behavior: "smooth" })
                  : document
                      .getElementById("steps")
                      ?.scrollIntoView({ behavior: "smooth" });
                setMenu(false);
              }}
            >
              {x}
            </button>
          ))}
          <button className="mobile-login" onClick={() => setAuthOpen(true)}>
            {t.login}
          </button>
          <button
            className="mobile-language"
            onClick={() => setLang(lang === "th" ? "en" : "th")}
          >
            <Languages size={17} />
            {lang === "th" ? "English" : "ภาษาไทย"}
          </button>
        </nav>
        <div className="nav-actions">
          <button
            className="lang"
            onClick={() => setLang(lang === "th" ? "en" : "th")}
          >
            <Languages size={17} />
            {lang === "th" ? "TH" : "EN"}
            <ChevronDown size={13} />
          </button>
          <button
            className="icon-btn"
            aria-label={t.cart}
            onClick={() => go("cart")}
          >
            <ShoppingBag />
            {count > 0 && <i>{count}</i>}
          </button>
          <button className="login-btn" onClick={() => setAuthOpen(true)}>
            <UserRound size={17} />
            {user ? user.email?.split("@")[0] : t.login}
          </button>
          <button className="hamb" onClick={() => setMenu(!menu)}>
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
function Product({ g, lang, t, add, open }) {
  const [liked, setLiked] = useState(false);
  return (
    <article className="product">
      <button
        className="heart"
        aria-label="favorite"
        onClick={() => setLiked(!liked)}
      >
        <Heart
          size={18}
          fill={liked ? "#ff5a66" : "none"}
          color={liked ? "#ff5a66" : "currentColor"}
        />
      </button>
      <button
        className="product-art"
        style={{ background: g.color }}
        onClick={open}
      >
        {g.imageUrl ? (
          <img className="equipment-image" src={g.imageUrl} alt={g.nameEn} />
        ) : (
          <span className="gear-icon">{g.icon}</span>
        )}
        {g.tag && <em>{g.tag}</em>}
      </button>
      <div className="product-info">
        <small>
          {cats.find((c) => c[0] === g.cat)?.[lang === "th" ? 1 : 2]}
        </small>
        <h3 onClick={open}>{lang === "th" ? g.nameTh : g.nameEn}</h3>
        <div className="rating-line">
          <Star size={14} fill="#ffb11b" color="#ffb11b" />
          <b>{g.rating}</b>
          <span>({g.reviews})</span>
          <span className="availability">
            ● {lang === "th" ? `เหลือ ${g.stock} ชิ้น` : `${g.stock} left`}
          </span>
        </div>
        <div className="price-row">
          <div>
              <b>{fmt(g.price)}</b>
            <span> / {t.day}</span>
          </div>
          <button
            aria-label="add to cart"
            onClick={() => add(g)}
            disabled={g.stock < 1}
          >
            <Plus />
          </button>
        </div>
      </div>
    </article>
  );
}
function Detail({ g, lang, close, add }) {
  return (
    <div
      className="modal-back"
      onMouseDown={(e) => e.target === e.currentTarget && close()}
    >
      <div className="detail-modal">
        <button className="close" onClick={close}>
          <X />
        </button>
        <div className="detail-art" style={{ background: g.color }}>
          {g.imageUrl ? (
            <img className="detail-equipment-image" src={g.imageUrl} alt={g.nameEn} />
          ) : (
            <span>{g.icon}</span>
          )}
        </div>
        <div className="detail-copy">
          <span className="kicker">READY TO RENT</span>
          <h2>{lang === "th" ? g.nameTh : g.nameEn}</h2>
          <div className="rating-line">
            <Star size={16} fill="#ffb11b" color="#ffb11b" />
            <b>{g.rating}</b>
            <span>({g.reviews} reviews)</span>
          </div>
          <p>
            {lang === "th"
              ? "อุปกรณ์เกรดมืออาชีพ ผ่านการตรวจเช็กและทำความสะอาดทุกครั้ง พร้อมอุปกรณ์พื้นฐานในชุด"
              : "Professional-grade equipment, inspected and cleaned after every rental. Essential accessories included."}
          </p>
          <div className="date-box">
            <CalendarDays />
            <div>
              <small>{lang === "th" ? "เลือกวันเช่า" : "Rental dates"}</small>
              <b>{lang === "th" ? "วันนี้ — พรุ่งนี้" : "Today — Tomorrow"}</b>
            </div>
          </div>
          <div className="detail-price">
            <span>{lang === "th" ? "ราคาเช่า" : "Rental price"}</span>
            <b>
              {fmt(g.price)} <small>/ {lang === "th" ? "วัน" : "day"}</small>
            </b>
          </div>
          <button className="btn primary full" onClick={add}>
            <ShoppingBag size={18} />
            {lang === "th" ? "เพิ่มลงตะกร้า" : "Add to cart"}
          </button>
        </div>
      </div>
    </div>
  );
}

function Checkout({ page, setPage, cart, setCart, lang, user, onLogin }) {
  const total = cart.reduce((s, i) => s + i.price * i.qty * i.days, 0),
    deposit = cart.reduce((s, i) => s + i.deposit * i.qty, 0);
  if (page === "success")
    return (
      <main className="success-page">
        <div className="success-check">
          <Check />
        </div>
        <span className="kicker">BOOKING CONFIRMED</span>
        <h1>{lang === "th" ? "จองสำเร็จแล้ว!" : "Booking confirmed!"}</h1>
        <p>
          {lang === "th"
            ? "แสดง QR Code นี้ที่จุดรับอุปกรณ์"
            : "Show this QR code at the pickup counter"}
        </p>
        <div className="qr-card">
          <QRCodeSVG
            value="BCS-R-20260803-A9X2"
            size={190}
            bgColor="#ffffff"
            fgColor="#101b3f"
            level="H"
          />
          <b>BCS-R-20260803-A9X2</b>
          <span>
            <Clock3 size={15} />
            {lang === "th"
              ? "รับของวันนี้ 14:00–18:00"
              : "Pickup today, 2–6 PM"}
          </span>
        </div>
        <div className="pickup">
          <MapPin />
          <div>
            <b>BCS Rental Studio</b>
            <span>Vientiane Capital · +856 20 5555 0101</span>
          </div>
        </div>
        <button
          className="btn primary"
          onClick={() => {
            setCart([]);
            setPage("home");
          }}
        >
          {lang === "th" ? "กลับหน้าหลัก" : "Back home"}
        </button>
      </main>
    );
  return (
    <main className="checkout-page">
      <button
        className="back-link"
        onClick={() => setPage(page === "checkout" ? "cart" : "home")}
      >
        ← {lang === "th" ? "ย้อนกลับ" : "Back"}
      </button>
      <div className="checkout-title">
        <span className="kicker">SECURE CHECKOUT</span>
        <h1>
          {page === "cart"
            ? lang === "th"
              ? "ตะกร้าของคุณ"
              : "Your cart"
            : lang === "th"
              ? "ยืนยันการเช่า"
              : "Confirm rental"}
        </h1>
      </div>
      {!cart.length ? (
        <div className="empty cart-empty">
          <ShoppingBag />
          <h2>
            {lang === "th" ? "ยังไม่มีอุปกรณ์ในตะกร้า" : "Your cart is empty"}
          </h2>
          <button className="btn primary" onClick={() => setPage("home")}>
            {lang === "th" ? "เลือกอุปกรณ์" : "Browse gear"}
          </button>
        </div>
      ) : (
        <div className="checkout-grid">
          <section className="cart-list">
            {page === "checkout" && (
              <div className="checkout-step">
                <b>
                  <span>1</span>
                  {lang === "th" ? "ข้อมูลผู้เช่า" : "Renter details"}
                </b>
                <div className="form-grid">
                  <label>
                    {lang === "th" ? "ชื่อ-นามสกุล" : "Full name"}
                    <input
                      defaultValue={user ? "BCS Member" : ""}
                      placeholder={
                        lang === "th" ? "กรอกชื่อของคุณ" : "Your full name"
                      }
                    />
                  </label>
                  <label>
                    {lang === "th" ? "เบอร์โทรศัพท์" : "Phone"}
                    <input placeholder="+856 20 xxxx xxxx" />
                  </label>
                  <label className="wide">
                    Email
                    <input
                      defaultValue={user?.email || ""}
                      type="email"
                      placeholder="you@email.com"
                    />
                  </label>
                </div>
              </div>
            )}
            {page === "checkout" && (
              <div className="checkout-step">
                <b>
                  <span>2</span>
                  {lang === "th" ? "วิธีรับอุปกรณ์" : "Pickup method"}
                </b>
                <button className="select-card selected">
                  <MapPin />
                  <span>
                    <b>{lang === "th" ? "รับที่สตูดิโอ" : "Studio pickup"}</b>
                    <small>
                      {lang === "th"
                        ? "พร้อมรับวันนี้ ไม่มีค่าใช้จ่าย"
                        : "Ready today · Free"}
                    </small>
                  </span>
                  <Check />
                </button>
              </div>
            )}
            {cart.map((i) => (
              <div className="cart-item" key={i.id}>
                <div className="cart-thumb" style={{ background: i.color }}>
                  {i.icon}
                </div>
                <div className="cart-main">
                  <small>
                    {cats.find((c) => c[0] === i.cat)?.[lang === "th" ? 1 : 2]}
                  </small>
                  <h3>{lang === "th" ? i.nameTh : i.nameEn}</h3>
                  <span>
                    <CalendarDays size={14} />
                    {lang === "th" ? "วันนี้ — พรุ่งนี้" : "Today — Tomorrow"}
                  </span>
                  <div className="qty">
                    <button
                      onClick={() =>
                        setCart((c) =>
                          c.map((x) =>
                            x.id === i.id
                              ? { ...x, qty: Math.max(1, x.qty - 1) }
                              : x,
                          ),
                        )
                      }
                    >
                      <Minus />
                    </button>
                    <b>{i.qty}</b>
                    <button
                      onClick={() =>
                        setCart((c) =>
                          c.map((x) =>
                            x.id === i.id ? { ...x, qty: x.qty + 1 } : x,
                          ),
                        )
                      }
                    >
                      <Plus />
                    </button>
                  </div>
                </div>
                <div className="cart-price">
                  <button
                    onClick={() =>
                      setCart((c) => c.filter((x) => x.id !== i.id))
                    }
                  >
                    <Trash2 />
                  </button>
                  <b>{fmt(i.price * i.qty)}</b>
                  <small>/ {lang === "th" ? "วัน" : "day"}</small>
                </div>
              </div>
            ))}
          </section>
          <aside className="summary">
            <h3>{lang === "th" ? "สรุปคำสั่งเช่า" : "Rental summary"}</h3>
            <div>
              <span>{lang === "th" ? "ค่าเช่า" : "Rental"}</span>
                <b>{fmt(total)}</b>
            </div>
            <div>
              <span>
                {lang === "th" ? "ค่ามัดจำ (คืนให้)" : "Refundable deposit"}
              </span>
                <b>{fmt(deposit)}</b>
            </div>
            <div>
              <span>{lang === "th" ? "ค่าบริการ" : "Service fee"}</span>
                <b>{fmt(0)}</b>
            </div>
            <hr />
            <div className="grand">
              <span>{lang === "th" ? "ยอดชำระวันนี้" : "Due today"}</span>
                <b>{fmt(total + deposit)}</b>
            </div>
            <small className="secure">
              <ShieldCheck />
              {lang === "th"
                ? "ชำระเงินปลอดภัย ข้อมูลถูกเข้ารหัส"
                : "Secure encrypted payment"}
            </small>
            <button
              className="btn primary full"
              onClick={() => {
                if (page === "cart") {
                  user ? setPage("checkout") : onLogin();
                } else setPage("success");
              }}
            >
              {page === "cart"
                ? user
                  ? lang === "th"
                    ? "ดำเนินการต่อ"
                    : "Continue"
                  : lang === "th"
                    ? "เข้าสู่ระบบเพื่อเช่า"
                    : "Sign in to rent"
                : lang === "th"
                  ? "ยืนยันและชำระ"
                  : "Confirm & pay"}
              <ArrowRight size={18} />
            </button>
          </aside>
        </div>
      )}
    </main>
  );
}

function AuthModal({
  lang,
  setAuthOpen,
  setUser,
  setRole,
  authMode,
  setAuthMode,
  go,
}) {
  const [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [loading, setLoading] = useState(false),
    [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    if (isSupabaseConfigured) {
      const { data, error } =
        authMode === "login"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({
              email,
              password,
              options: { data: { full_name: email.split("@")[0] } },
            });
      if (error) setError(error.message);
      else {
        setUser(data.user);
        if (authMode === "signup" && !data.session) {
          setError(
            lang === "th"
              ? "กรุณาตรวจอีเมลเพื่อยืนยันบัญชี"
              : "Check your email to confirm your account",
          );
        } else {
          const { data: profile } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", data.user.id)
            .maybeSingle();
          const nextRole = profile?.role || "user";
          setRole(nextRole);
          setAuthOpen(false);
          if (nextRole === "admin") go("admin");
        }
      }
    } else {
      await new Promise((r) => setTimeout(r, 500));
      const admin = email.toLowerCase().includes("admin");
      setUser({ email });
      setRole(admin ? "admin" : "user");
      setAuthOpen(false);
      if (admin) go("admin");
    }
    setLoading(false);
  }

  async function signInWithSocial(provider) {
    if (!isSupabaseConfigured) {
      setError("Supabase is not configured");
      return;
    }
    setLoading(true);
    setError("");
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: new URL(import.meta.env.BASE_URL, window.location.origin).href,
      },
    });
    if (oauthError) {
      setError(oauthError.message);
      setLoading(false);
    }
  }

  return (
    <div className="modal-back">
      <div className="auth-modal">
        <button className="close" onClick={() => setAuthOpen(false)}>
          <X />
        </button>
        <div className="auth-logo">
          <Camera />
        </div>
        <h2>
          {authMode === "login"
            ? lang === "th"
              ? "ยินดีต้อนรับกลับ"
              : "Welcome back"
            : lang === "th"
              ? "สร้างบัญชีใหม่"
              : "Create account"}
        </h2>
        <p>
          {lang === "th"
            ? "เข้าสู่ระบบเพื่อจองและจัดการรายการเช่า"
            : "Sign in to book and manage your rentals"}
        </p>
        <div className="social-auth">
          <button
            type="button"
            className="social-btn google"
            onClick={() => signInWithSocial("google")}
            disabled={loading}
          >
            <span className="social-icon">G</span>
            {lang === "th" ? "เข้าสู่ระบบด้วย Google" : "Continue with Google"}
          </button>
          <button
            type="button"
            className="social-btn facebook"
            onClick={() => signInWithSocial("facebook")}
            disabled={loading}
          >
            <span className="social-icon">f</span>
            {lang === "th"
              ? "เข้าสู่ระบบด้วย Facebook"
              : "Continue with Facebook"}
          </button>
        </div>
        <div className="auth-divider">
          <span>{lang === "th" ? "หรือใช้อีเมล" : "or use email"}</span>
        </div>
        <form onSubmit={submit}>
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              required
            />
          </label>
          <label>
            {lang === "th" ? "รหัสผ่าน" : "Password"}
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength="6"
            />
          </label>
          {error && <div className="form-error">{error}</div>}
          <button className="btn primary full" disabled={loading}>
            {loading
              ? "..."
              : authMode === "login"
                ? lang === "th"
                  ? "เข้าสู่ระบบ"
                  : "Sign in"
                : lang === "th"
                  ? "สมัครสมาชิก"
                  : "Create account"}
          </button>
        </form>
        <div className="demo-note">
          <b>SUPABASE AUTH</b>
          <span>
            {lang === "th"
              ? "เชื่อมต่อระบบบัญชีจริงแล้ว ข้อมูลได้รับการป้องกันด้วย RLS"
              : "Connected to live authentication with RLS protection"}
          </span>
        </div>
        <button
          className="switch-auth"
          onClick={() => {
            setError("");
            setAuthMode(authMode === "login" ? "signup" : "login");
          }}
        >
          {authMode === "login"
            ? lang === "th"
              ? "ยังไม่มีบัญชี? สมัครสมาชิก"
              : "New here? Create account"
            : lang === "th"
              ? "มีบัญชีแล้ว? เข้าสู่ระบบ"
              : "Already registered? Sign in"}
        </button>
      </div>
    </div>
  );
}

function Admin({ lang, setLang, go }) {
  const [tab, setTab] = useState("dashboard");
  const labels = {
    dashboard: ["ภาพรวม", "Overview"],
    orders: ["รายการเช่า", "Rentals"],
    products: ["อุปกรณ์", "Equipment"],
    users: ["ผู้ใช้งาน", "Users"],
  };
  return (
    <div className="admin">
      <aside className="admin-side">
        <button className="brand" onClick={() => go("home")}>
          <span className="brand-mark">
            <Camera />
          </span>
          <span>
            BCS<small>ADMIN</small>
          </span>
        </button>
        <nav>
          {[
            [LayoutDashboard, "dashboard"],
            [ClipboardList, "orders"],
            [Package, "products"],
            [Users, "users"],
          ].map(([I, k]) => (
            <button
              className={tab === k ? "active" : ""}
              onClick={() => setTab(k)}
              key={k}
            >
              <I />
              {labels[k][lang === "th" ? 0 : 1]}
            </button>
          ))}
        </nav>
        <button onClick={() => go("home")}>
          <LogOut />
          {lang === "th" ? "ออกจากระบบ" : "Sign out"}
        </button>
      </aside>
      <main className="admin-main">
        <header>
          <div>
            <small>BCS RENTAL / ADMIN</small>
            <h1>{labels[tab][lang === "th" ? 0 : 1]}</h1>
          </div>
          <button
            className="lang"
            onClick={() => setLang(lang === "th" ? "en" : "th")}
          >
            <Languages />
            {lang.toUpperCase()}
          </button>
        </header>
        {tab === "dashboard" && (
          <>
            <div className="stat-grid">
              {[
                [
                  CircleDollarSign,
                "$48,920",
                  lang === "th" ? "รายรับเดือนนี้" : "Monthly revenue",
                  "+18%",
                ],
                [
                  ClipboardList,
                  "128",
                  lang === "th" ? "รายการเช่าทั้งหมด" : "Total rentals",
                  "+12%",
                ],
                [
                  PackageCheck,
                  "42",
                  lang === "th" ? "กำลังเช่า" : "Active rentals",
                  "+8%",
                ],
                [
                  Users,
                  "1,248",
                  lang === "th" ? "ลูกค้าทั้งหมด" : "Customers",
                  "+24%",
                ],
              ].map(([I, n, l, d]) => (
                <div className="stat">
                  <span>
                    <I />
                  </span>
                  <small>{l}</small>
                  <h2>{n}</h2>
                  <em>{d}</em>
                </div>
              ))}
            </div>
            <div className="admin-panels">
              <div className="chart-panel">
                <div className="panel-head">
                  <h3>{lang === "th" ? "ภาพรวมรายรับ" : "Revenue overview"}</h3>
                  <button>
                    {lang === "th" ? "7 วัน" : "7 days"}
                    <ChevronDown />
                  </button>
                </div>
                <div className="chart">
                  {[45, 65, 52, 78, 68, 88, 72, 92, 83, 100, 78, 94].map(
                    (h, i) => (
                      <i style={{ height: h + "%" }} key={i} />
                    ),
                  )}
                </div>
                <div className="chart-labels">
                  <span>Mon</span>
                  <span>Tue</span>
                  <span>Wed</span>
                  <span>Thu</span>
                  <span>Fri</span>
                  <span>Sat</span>
                  <span>Sun</span>
                </div>
              </div>
              <div className="quick-panel">
                <h3>{lang === "th" ? "สถานะอุปกรณ์" : "Equipment status"}</h3>
                <div className="donut">
                  <b>86%</b>
                  <span>{lang === "th" ? "พร้อมใช้" : "available"}</span>
                </div>
                {[
                  [
                    "#42c98b",
                    lang === "th" ? "พร้อมให้เช่า" : "Available",
                    "86",
                  ],
                  ["#ffb11b", lang === "th" ? "กำลังเช่า" : "Rented", "24"],
                  ["#ff6b6b", lang === "th" ? "ซ่อมบำรุง" : "Maintenance", "4"],
                ].map((x) => (
                  <div className="legend">
                    <i style={{ background: x[0] }} />
                    <span>{x[1]}</span>
                    <b>{x[2]}</b>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
        {tab !== "dashboard" && <AdminTable tab={tab} lang={lang} />}
        <div className="recent">
          <div className="panel-head">
            <h3>{lang === "th" ? "รายการล่าสุด" : "Recent rentals"}</h3>
            <button>{lang === "th" ? "ดูทั้งหมด" : "View all"}</button>
          </div>
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>{lang === "th" ? "ลูกค้า" : "Customer"}</th>
                <th>{lang === "th" ? "อุปกรณ์" : "Equipment"}</th>
                <th>{lang === "th" ? "ยอดรวม" : "Total"}</th>
                <th>{lang === "th" ? "สถานะ" : "Status"}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {[
              ["#R-1048", "Noy K.", "Sony A7 IV", "$180", "active"],
              ["#R-1047", "Kham P.", "DJI Mini 4 Pro", "$142", "pending"],
              ["#R-1046", "Mali S.", "Rode Wireless Pro", "$55", "done"],
              ["#R-1045", "Anan V.", "Aputure 300D II", "$74", "active"],
              ].map((r) => (
                <tr>
                  {r.map((x, i) => (
                    <td>
                      {i === 4 ? <span className={"status " + x}>{x}</span> : x}
                    </td>
                  ))}
                  <td>
                    <button>•••</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
function AdminTable({ tab, lang }) {
  const [added, setAdded] = useState(false);
  return (
    <div className="admin-placeholder">
      <div className="panel-head">
        <h3>
          {lang === "th"
            ? `จัดการ${tab === "orders" ? "รายการเช่า" : tab === "products" ? "อุปกรณ์" : "ผู้ใช้งาน"}`
            : `Manage ${tab}`}
        </h3>
        <button className="btn primary" onClick={() => setAdded(true)}>
          <Plus /> {lang === "th" ? "เพิ่มใหม่" : "Add new"}
        </button>
      </div>
      <div className="fake-search">
        <Search />
        <input placeholder={lang === "th" ? "ค้นหา..." : "Search..."} />
      </div>
      <p>
        {added
          ? lang === "th"
            ? "เปิดโหมดเพิ่มรายการใหม่แล้ว"
            : "New record mode opened"
          : lang === "th"
            ? "เลือกเมนูและดำเนินการได้จากตารางด้านล่าง"
            : "Select and manage records from the table below."}
      </p>
    </div>
  );
}
function Footer({ lang, t }) {
  return (
    <footer>
      <div className="footer-grid">
        <div>
          <div className="brand light">
            <span className="brand-mark">
              <Camera />
            </span>
            <span>
              BCS<small>RENTAL</small>
            </span>
          </div>
          <p>{t.foot}</p>
        </div>
        <div>
          <b>{lang === "th" ? "บริการ" : "Services"}</b>
          <a>{lang === "th" ? "เช่าอุปกรณ์" : "Equipment rental"}</a>
          <a>{lang === "th" ? "วิธีการเช่า" : "How it works"}</a>
          <a>{lang === "th" ? "คำถามที่พบบ่อย" : "FAQ"}</a>
        </div>
        <div>
          <b>{lang === "th" ? "ติดต่อเรา" : "Contact"}</b>
          <a>+856 20 5555 0101</a>
          <a>hello@bcs-rental.la</a>
          <a>Vientiane Capital, Laos</a>
        </div>
      </div>
      <div className="copyright">
        © 2026 BCS Rental. All rights reserved.<span>Privacy · Terms</span>
      </div>
    </footer>
  );
}
