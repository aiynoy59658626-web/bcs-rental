import { useEffect, useMemo, useRef, useState } from "react";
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
  ArrowLeft,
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
  Heart,
  MapPin,
  Clock3,
  CircleDollarSign,
  Eye,
  EyeOff,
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

const normalizeSearch = (value = "") =>
  String(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .trim();

const matchesSearch = (values, query) => {
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return true;
  const searchableText = values
    .filter((value) => value !== null && value !== undefined)
    .map(normalizeSearch)
    .join(" ");
  return terms.every((term) => searchableText.includes(term));
};

const normalizeCategory = (value = "") => {
  const category = value.toLowerCase();
  if (category.includes("camera")) return "camera";
  if (category.includes("lens")) return "lens";
  if (category.includes("drone")) return "drone";
  if (category.includes("audio") || category.includes("mic")) return "audio";
  if (category.includes("light")) return "light";
  return "accessory";
};

const categoryKey = (value = "") =>
  normalizeSearch(value)
    .replace(/[^a-z0-9ก-๙]+/g, "-")
    .replace(/^-|-$/g, "") || "other";

const categoryVisual = {
  camera: ["📷", "#d9fbe9"],
  lens: ["◉", "#e7defc"],
  drone: ["✣", "#d8f5f2"],
  audio: ["🎙️", "#f7dfdf"],
  light: ["☀", "#f9efc9"],
  accessory: ["▣", "#e0e9e4"],
};

const readFavoriteIds = () => {
  try {
    const saved = JSON.parse(localStorage.getItem("bcs-favorites") || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
};

const equipmentImages = {
  camera:
    "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1000&q=85",
  lens: "https://images.unsplash.com/photo-1617005082133-548c4dd27f35?auto=format&fit=crop&w=1000&q=85",
  drone:
    "https://images.unsplash.com/photo-1473968512647-3e447244af8f?auto=format&fit=crop&w=1000&q=85",
  audio:
    "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=1000&q=85",
  light:
    "https://images.unsplash.com/photo-1504509546545-e000b0a62425?auto=format&fit=crop&w=1000&q=85",
  accessory:
    "https://images.unsplash.com/photo-1606986628253-8c682b4b3c68?auto=format&fit=crop&w=1000&q=85",
};

const getUserRole = (user) =>
  user?.app_metadata?.role === "admin" ? "admin" : "user";

const resolveUserRole = async (user) => {
  if (!user) return "user";
  if (getUserRole(user) === "admin") return "admin";
  if (!supabase) return "user";
  const { data, error } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  return !error && data?.role === "admin" ? "admin" : "user";
};

const mapEquipment = (item) => {
  const visualCategory = normalizeCategory(item.category);
  const [icon, color] = categoryVisual[visualCategory];
  return {
    id: item.id,
    nameTh: item.name,
    nameEn: item.name,
    brand: item.brand || "BCS",
    cat: categoryKey(item.category),
    categoryLabel: item.category || "Other",
    price: Number(item.price) || 0,
    deposit: Math.max(20, Math.round((Number(item.price) || 0) * 3)),
    rating: 4.8,
    reviews: Math.max(8, (item.id * 7) % 97),
    stock: Number(item.available) || 0,
    total: Number(item.total) || 0,
    imageUrl: item.image_url || equipmentImages[visualCategory],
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
    [searchOpen, setSearchOpen] = useState(false),
    [menu, setMenu] = useState(false),
    [toast, setToast] = useState(""),
    [user, setUser] = useState(null),
    [role, setRole] = useState("user"),
    [authLoading, setAuthLoading] = useState(isSupabaseConfigured),
    [authOpen, setAuthOpen] = useState(false),
    [authMode, setAuthMode] = useState("login"),
    [selected, setSelected] = useState(null),
    [favoriteIds, setFavoriteIds] = useState(readFavoriteIds),
    [products, setProducts] = useState(gear),
    [productsLoading, setProductsLoading] = useState(isSupabaseConfigured),
    [productsError, setProductsError] = useState("");
  const t = copy[lang];
  const categoryRailRef = useRef(null);
  useEffect(() => {
    localStorage.setItem("bcs-lang", lang);
  }, [lang]);
  useEffect(() => {
    localStorage.setItem("bcs-favorites", JSON.stringify(favoriteIds));
  }, [favoriteIds]);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth.getUser().then(async ({ data, error }) => {
      if (!active) return;
      const currentUser = error ? null : data.user;
      setUser(currentUser);
      setRole(await resolveUserRole(currentUser));
      setAuthLoading(false);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const currentUser = session?.user || null;
      setUser(currentUser);
      setRole(getUserRole(currentUser));
      resolveUserRole(currentUser).then((nextRole) => {
        setRole(nextRole);
        setAuthLoading(false);
      });
      if (event === "PASSWORD_RECOVERY") {
        setAuthMode("recovery");
        setAuthOpen(true);
      }
    });
    return () => {
      active = false;
      subscription.unsubscribe();
    };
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
          matchesSearch(
            [g.nameTh, g.nameEn, g.brand, g.cat, g.tag, g.price],
            query,
          ),
      ),
    [products, category, query],
  );
  const allSearchMatches = useMemo(
    () =>
      normalizeSearch(query)
        ? products.filter((g) =>
            matchesSearch(
              [g.nameTh, g.nameEn, g.brand, g.cat, g.tag, g.price],
              query,
            ),
          )
        : [],
    [products, query],
  );
  const heroProduct = useMemo(
    () =>
      products.find(
        (product) =>
          product.imageUrl &&
          normalizeSearch(product.nameEn).includes("pyxis 6k"),
      ) ||
      products.find((product) => product.imageUrl) ||
      gear[0],
    [products],
  );
  const categoryOptions = useMemo(() => {
    const grouped = new Map();
    products.forEach((product) => {
      const key = product.cat || "other";
      const fallback = cats.find((item) => item[0] === key);
      const label =
        product.categoryLabel ||
        fallback?.[lang === "th" ? 1 : 2] ||
        key.replace(/-/g, " ");
      const current = grouped.get(key);
      grouped.set(key, {
        key,
        label,
        count: (current?.count || 0) + 1,
        icon: product.icon,
      });
    });
    return [
      {
        key: "all",
        label: lang === "th" ? "ทั้งหมด" : "All equipment",
        count: products.length,
        icon: "✦",
      },
      ...Array.from(grouped.values()).sort((a, b) =>
        a.label.localeCompare(b.label),
      ),
    ];
  }, [products, lang]);
  const add = (g) => {
    setCart((c) => {
      const f = c.find((i) => i.id === g.id);
      return f
        ? c.map((i) => (i.id === g.id ? { ...i, qty: i.qty + 1 } : i))
        : [...c, { ...g, qty: 1, days: 1 }];
    });
    setToast(lang === "th" ? "เพิ่มลงตะกร้าแล้ว" : "Added to cart");
  };
  const toggleFavorite = (id) => {
    setFavoriteIds((current) =>
      current.includes(id)
        ? current.filter((favoriteId) => favoriteId !== id)
        : [...current, id],
    );
  };
  const count = cart.reduce((s, i) => s + i.qty, 0);
  const go = (p) => {
    setPage(p);
    setMenu(false);
    scrollTo(0, 0);
  };
  const signOut = async () => {
    if (supabase) await supabase.auth.signOut();
    setUser(null);
    setRole("user");
    go("home");
  };
  if (page === "admin") {
    if (authLoading) return <AdminGate lang={lang} loading />;
    if (!user || role !== "admin") {
      return <AdminGate lang={lang} user={user} go={go} />;
    }
    return (
      <Admin
        lang={lang}
        setLang={setLang}
        go={go}
        user={user}
        onSignOut={signOut}
      />
    );
  }
  if (page === "cart" || page === "checkout" || page === "success")
    return (
      <>
        <Header
          {...{
            lang,
            setLang,
            t,
            go,
            count,
            favoriteCount: favoriteIds.length,
            menu,
            setMenu,
            user,
            role,
            setAuthOpen,
            setAuthMode,
          }}
          onSignOut={signOut}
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
  if (page === "favorites") {
    const favoriteProducts = products.filter((product) =>
      favoriteIds.includes(product.id),
    );
    return (
      <div>
        <Header
          {...{
            lang,
            setLang,
            t,
            go,
            count,
            favoriteCount: favoriteIds.length,
            menu,
            setMenu,
            user,
            role,
            setAuthOpen,
            setAuthMode,
          }}
          onSignOut={signOut}
        />
        <main className="favorites-page">
          <section className="section">
            <div className="section-head">
              <div>
                <span className="kicker">SAVED FOR LATER</span>
                <h2>{lang === "th" ? "รายการโปรด" : "Favorites"}</h2>
              </div>
              <button className="link-btn" onClick={() => go("home")}>
                {lang === "th" ? "ดูอุปกรณ์ทั้งหมด" : "Browse all equipment"}
                <ArrowRight size={17} />
              </button>
            </div>
            <div className="product-grid">
              {favoriteProducts.map((g) => (
                <Product
                  key={g.id}
                  g={g}
                  lang={lang}
                  t={t}
                  add={add}
                  open={() => setSelected(g)}
                  liked
                  toggleFavorite={() => toggleFavorite(g.id)}
                />
              ))}
            </div>
            {!favoriteProducts.length && (
              <div className="empty">
                <Heart />
                <h3>
                  {lang === "th"
                    ? "ยังไม่มีสินค้าในรายการโปรด"
                    : "No favorites yet"}
                </h3>
                <button className="btn ghost" onClick={() => go("home")}>
                  {lang === "th" ? "เลือกดูอุปกรณ์" : "Browse equipment"}
                </button>
              </div>
            )}
          </section>
        </main>
        {selected && (
          <Detail
            g={selected}
            lang={lang}
            close={() => setSelected(null)}
            add={add}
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
      </div>
    );
  }
  if (page === "profile" && user) {
    return (
      <div>
        <Header
          {...{
            lang,
            setLang,
            t,
            go,
            count,
            favoriteCount: favoriteIds.length,
            menu,
            setMenu,
            user,
            role,
            setAuthOpen,
            setAuthMode,
          }}
          onSignOut={signOut}
        />
        <ProfilePage
          lang={lang}
          user={user}
          products={products}
          go={go}
          onSignOut={signOut}
        />
      </div>
    );
  }
  return (
    <div>
      <Header
        {...{
          lang,
          setLang,
          t,
          go,
          count,
          favoriteCount: favoriteIds.length,
          menu,
          setMenu,
          user,
          role,
          setAuthOpen,
          setAuthMode,
        }}
        onSignOut={signOut}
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
          <div
            className="hero-visual"
            onPointerMove={(event) => {
              if (event.pointerType === "touch") return;
              const box = event.currentTarget.getBoundingClientRect();
              const x = (event.clientX - box.left) / box.width - 0.5;
              const y = (event.clientY - box.top) / box.height - 0.5;
              event.currentTarget.style.setProperty(
                "--camera-ry",
                `${x * 16}deg`,
              );
              event.currentTarget.style.setProperty(
                "--camera-rx",
                `${y * -13}deg`,
              );
              event.currentTarget.style.setProperty(
                "--glare-x",
                `${(x + 0.5) * 100}%`,
              );
              event.currentTarget.style.setProperty(
                "--glare-y",
                `${(y + 0.5) * 100}%`,
              );
            }}
            onPointerLeave={(event) => {
              event.currentTarget.style.setProperty("--camera-ry", "0deg");
              event.currentTarget.style.setProperty("--camera-rx", "0deg");
              event.currentTarget.style.setProperty("--glare-x", "35%");
              event.currentTarget.style.setProperty("--glare-y", "20%");
            }}
          >
            <div className="orb one" />
            <div className="orb two" />
            <div className="camera-card hero-equipment-card">
              <span className="hero-equipment-glow" />
              <div className="hero-equipment-frame">
                <img
                  className="hero-equipment-image"
                  src={`${import.meta.env.BASE_URL}hero-assets/pyxis-hero-3d.png`}
                  alt={heroProduct.nameEn}
                />
              </div>
              <div className="hero-equipment-meta">
                <span>{heroProduct.brand || "BCS SELECT"}</span>
                <b>{lang === "th" ? heroProduct.nameTh : heroProduct.nameEn}</b>
              </div>
              <span className="hero-depth-line one" />
              <span className="hero-depth-line two" />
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
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSearchOpen(true);
            }}
            onFocus={() => setSearchOpen(true)}
            onBlur={() => setTimeout(() => setSearchOpen(false), 120)}
            placeholder={t.search}
            aria-label={t.search}
            autoComplete="off"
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
          {searchOpen && normalizeSearch(query) && (
            <div className="search-suggestions">
              <div className="suggestion-head">
                <span>
                  {lang === "th"
                    ? `พบ ${allSearchMatches.length} รายการ`
                    : `${allSearchMatches.length} results`}
                </span>
                <small>{query}</small>
              </div>
              {allSearchMatches.slice(0, 7).map((g) => (
                <button
                  type="button"
                  className="suggestion-item"
                  key={g.id}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setSelected(g);
                    setSearchOpen(false);
                  }}
                >
                  <span
                    className="suggestion-thumb"
                    style={{ background: g.color }}
                  >
                    {g.imageUrl ? <img src={g.imageUrl} alt="" /> : g.icon}
                  </span>
                  <span className="suggestion-copy">
                    <b>{lang === "th" ? g.nameTh : g.nameEn}</b>
                    <small>
                      {[g.brand, g.cat].filter(Boolean).join(" · ")}
                    </small>
                  </span>
                  <strong>{fmt(g.price)}</strong>
                </button>
              ))}
              {!allSearchMatches.length && (
                <p className="suggestion-empty">
                  {lang === "th"
                    ? `ไม่พบอุปกรณ์ที่มี “${query}”`
                    : `No equipment matching “${query}”`}
                </p>
              )}
            </div>
          )}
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
          <div className="category-slider">
            <button
              className="category-arrow left"
              aria-label={lang === "th" ? "เลื่อนไปทางซ้าย" : "Scroll left"}
              onClick={() =>
                categoryRailRef.current?.scrollBy({
                  left: -420,
                  behavior: "smooth",
                })
              }
            >
              ‹
            </button>
            <div className="cat-row" ref={categoryRailRef}>
              {categoryOptions.map((option) => (
                <button
                  key={option.key}
                  className={category === option.key ? "active" : ""}
                  onClick={() => setCategory(option.key)}
                >
                  <span className="category-copy">
                    <b>{option.label}</b>
                    <small>
                      {option.count} {lang === "th" ? "รายการ" : "items"}
                    </small>
                  </span>
                </button>
              ))}
            </div>
            <button
              className="category-arrow right"
              aria-label={lang === "th" ? "เลื่อนไปทางขวา" : "Scroll right"}
              onClick={() =>
                categoryRailRef.current?.scrollBy({
                  left: 420,
                  behavior: "smooth",
                })
              }
            >
              ›
            </button>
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
                    liked={favoriteIds.includes(g.id)}
                    toggleFavorite={() => toggleFavorite(g.id)}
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
  role,
  favoriteCount,
  setAuthOpen,
  setAuthMode,
  onSignOut,
}) {
  return (
    <header>
      <div className="nav">
        <button
          className="hamb"
          aria-label={lang === "th" ? "เปิดเมนู" : "Open menu"}
          onClick={() => setMenu(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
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
          {role === "admin" && (
            <button className="mobile-admin" onClick={() => go("admin")}>
              <LayoutDashboard size={17} />
              {lang === "th" ? "หน้าแอดมิน" : "Admin dashboard"}
            </button>
          )}
          <button
            className="mobile-login"
            onClick={() => {
              if (user) return onSignOut();
              setAuthMode("login");
              setAuthOpen(true);
            }}
          >
            {user ? (lang === "th" ? "ออกจากระบบ" : "Sign out") : t.login}
          </button>
          {!user && (
            <button
              className="mobile-signup"
              onClick={() => {
                setAuthMode("signup");
                setAuthOpen(true);
                setMenu(false);
              }}
            >
              {lang === "th" ? "สมัครสมาชิก" : "Create account"}
            </button>
          )}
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
            aria-label={lang === "th" ? "รายการโปรด" : "Favorites"}
            title={lang === "th" ? "รายการโปรด" : "Favorites"}
            onClick={() => go("favorites")}
          >
            <Heart />
            {favoriteCount > 0 && <i>{favoriteCount}</i>}
          </button>
          <button
            className="icon-btn"
            aria-label={t.cart}
            onClick={() => go("cart")}
          >
            <ShoppingBag />
            {count > 0 && <i>{count}</i>}
          </button>
          {role === "admin" && (
            <button className="admin-nav-btn" onClick={() => go("admin")}>
              <LayoutDashboard size={17} />
              {lang === "th" ? "แอดมิน" : "Admin"}
            </button>
          )}
          {user ? (
            <button
              className="icon-btn profile-btn"
              aria-label={lang === "th" ? "โปรไฟล์ของฉัน" : "My profile"}
              title={lang === "th" ? "โปรไฟล์ของฉัน" : "My profile"}
              onClick={() => go("profile")}
            >
              <UserRound />
            </button>
          ) : (
            <div className="header-auth-actions">
              <button
                className="signin-btn"
                onClick={() => {
                  setAuthMode("login");
                  setAuthOpen(true);
                }}
              >
                {lang === "th" ? "เข้าสู่ระบบ" : "Sign in"}
              </button>
              <button
                className="signup-btn"
                onClick={() => {
                  setAuthMode("signup");
                  setAuthOpen(true);
                }}
              >
                {lang === "th" ? "สมัครสมาชิก" : "Create account"}
              </button>
            </div>
          )}
          {user && (
            <button
              className="icon-btn signout-btn"
              aria-label={lang === "th" ? "ออกจากระบบ" : "Sign out"}
              title={lang === "th" ? "ออกจากระบบ" : "Sign out"}
              onClick={onSignOut}
            >
              <LogOut />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

function ProfilePage({ lang, user, products, go, onSignOut }) {
  const [profile, setProfile] = useState(null);
  const [rentals, setRentals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      if (!supabase) {
        setLoading(false);
        return;
      }
      const [profileResult, rentalsResult] = await Promise.all([
        supabase
          .from("profiles")
          .select("full_name,phone,avatar_url,created_at")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("rentals")
          .select(
            "id,equipment_id,quantity,rent_date,return_date,total_price,status,created_at",
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(30),
      ]);
      if (!active) return;
      setProfile(profileResult.data || null);
      setRentals(rentalsResult.data || []);
      const requestError = profileResult.error || rentalsResult.error;
      setError(requestError?.message || "");
      setLoading(false);
    }
    loadProfile();
    return () => {
      active = false;
    };
  }, [user.id]);

  const displayName =
    profile?.full_name ||
    user.user_metadata?.full_name ||
    user.email?.split("@")[0];
  const activeRentals = rentals.filter((rental) =>
    ["pending", "approved", "rented"].includes(rental.status),
  ).length;
  const totalSpent = rentals.reduce(
    (sum, rental) => sum + Number(rental.total_price || 0),
    0,
  );
  const memberSince = new Intl.DateTimeFormat(
    lang === "th" ? "th-TH" : "en-US",
    {
      month: "long",
      year: "numeric",
    },
  ).format(new Date(profile?.created_at || user.created_at || Date.now()));

  return (
    <main className="profile-page">
      <section className="profile-shell">
        <div className="profile-heading">
          <div className="profile-avatar">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" />
            ) : (
              <UserRound />
            )}
          </div>
          <div>
            <span>{lang === "th" ? "บัญชีของฉัน" : "MY ACCOUNT"}</span>
            <h1>{displayName}</h1>
            <p>{user.email}</p>
          </div>
          <div className="profile-heading-actions">
            <button className="profile-home" onClick={() => go("home")}>
              <ArrowLeft />
              {lang === "th" ? "กลับหน้าหลัก" : "Back to home"}
            </button>
            <button className="profile-signout" onClick={onSignOut}>
              <LogOut />
              {lang === "th" ? "ออกจากระบบ" : "Sign out"}
            </button>
          </div>
        </div>

        <div className="profile-stats">
          <div>
            <PackageCheck />
            <span>{lang === "th" ? "รายการเช่าทั้งหมด" : "Total rentals"}</span>
            <b>{rentals.length}</b>
          </div>
          <div>
            <Clock3 />
            <span>{lang === "th" ? "กำลังดำเนินการ" : "Active rentals"}</span>
            <b>{activeRentals}</b>
          </div>
          <div>
            <CircleDollarSign />
            <span>{lang === "th" ? "ยอดเช่ารวม" : "Total rental value"}</span>
            <b>{fmt(totalSpent)}</b>
          </div>
        </div>

        <div className="profile-grid">
          <aside className="account-card">
            <h2>{lang === "th" ? "ข้อมูลบัญชี" : "Account details"}</h2>
            <dl>
              <div>
                <dt>{lang === "th" ? "ชื่อ" : "Name"}</dt>
                <dd>{displayName}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{user.email}</dd>
              </div>
              <div>
                <dt>{lang === "th" ? "โทรศัพท์" : "Phone"}</dt>
                <dd>{profile?.phone || "—"}</dd>
              </div>
              <div>
                <dt>{lang === "th" ? "สมาชิกตั้งแต่" : "Member since"}</dt>
                <dd>{memberSince}</dd>
              </div>
            </dl>
            <div className="account-secure">
              <ShieldCheck />
              {lang === "th"
                ? "บัญชีนี้ยืนยันผ่าน Supabase Auth"
                : "Verified through Supabase Auth"}
            </div>
          </aside>

          <section className="rental-history">
            <div className="rental-history-head">
              <div>
                <span>RENTAL HISTORY</span>
                <h2>{lang === "th" ? "ประวัติการเช่า" : "Your rentals"}</h2>
              </div>
              <button onClick={() => go("home")}>
                {lang === "th" ? "เช่าอุปกรณ์เพิ่ม" : "Rent more gear"}
                <ArrowRight />
              </button>
            </div>
            {loading ? (
              <p className="profile-state">
                {lang === "th"
                  ? "กำลังโหลดข้อมูล..."
                  : "Loading your account..."}
              </p>
            ) : error ? (
              <p className="profile-state error">{error}</p>
            ) : rentals.length ? (
              <div className="rental-list">
                {rentals.map((rental) => {
                  const equipment = products.find(
                    (item) => item.id === rental.equipment_id,
                  );
                  return (
                    <article key={rental.id}>
                      <div className="rental-thumb">
                        {equipment?.imageUrl ? (
                          <img src={equipment.imageUrl} alt="" />
                        ) : (
                          <Package />
                        )}
                      </div>
                      <div className="rental-info">
                        <small>#{rental.id}</small>
                        <b>
                          {equipment?.nameEn ||
                            (lang === "th"
                              ? "อุปกรณ์ให้เช่า"
                              : "Rental equipment")}
                        </b>
                        <span>
                          <CalendarDays /> {rental.rent_date} —{" "}
                          {rental.return_date}
                        </span>
                      </div>
                      <div className="rental-total">
                        <span className={`status ${rental.status}`}>
                          {rental.status}
                        </span>
                        <b>{fmt(Number(rental.total_price || 0))}</b>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="profile-state">
                <Package />
                <b>
                  {lang === "th" ? "ยังไม่มีประวัติการเช่า" : "No rentals yet"}
                </b>
                <button className="btn primary" onClick={() => go("home")}>
                  {lang === "th" ? "เลือกดูอุปกรณ์" : "Browse equipment"}
                </button>
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}
function Product({ g, lang, t, add, open, liked, toggleFavorite }) {
  return (
    <article className="product">
      <button
        className="heart"
        aria-label={lang === "th" ? "เพิ่มหรือลบรายการโปรด" : "Toggle favorite"}
        aria-pressed={liked}
        onClick={toggleFavorite}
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
          {g.categoryLabel ||
            cats.find((c) => c[0] === g.cat)?.[lang === "th" ? 1 : 2]}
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
            <img
              className="detail-equipment-image"
              src={g.imageUrl}
              alt={g.nameEn}
            />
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
  const today = new Date().toISOString().slice(0, 10);
  const nextDay = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const [fullName, setFullName] = useState(""),
    [phone, setPhone] = useState(""),
    [email, setEmail] = useState(user?.email || ""),
    [rentDate, setRentDate] = useState(today),
    [returnDate, setReturnDate] = useState(nextDay),
    [submitting, setSubmitting] = useState(false),
    [submitError, setSubmitError] = useState(""),
    [booking, setBooking] = useState(null);
  useEffect(() => {
    if (user?.email) setEmail(user.email);
  }, [user?.email]);
  const rentalDays = Math.max(
    1,
    Math.round(
      (new Date(`${returnDate}T00:00:00`) - new Date(`${rentDate}T00:00:00`)) /
        86400000,
    ) || 1,
  );
  const total = cart.reduce((s, i) => s + i.price * i.qty * rentalDays, 0),
    deposit = cart.reduce((s, i) => s + i.deposit * i.qty, 0);
  const bookingCode = booking?.booking_ids?.length
    ? `BCS-${booking.booking_ids.join("-")}`
    : "BCS-PENDING";

  async function submitBooking() {
    setSubmitError("");
    if (!user?.id || !supabase) {
      setSubmitError(
        lang === "th"
          ? "กรุณาเข้าสู่ระบบด้วยบัญชีผู้ใช้จริงก่อนยืนยันการเช่า"
          : "Sign in with a real user account before confirming the rental.",
      );
      return;
    }
    if (!fullName.trim() || !phone.trim() || !email.trim()) {
      setSubmitError(
        lang === "th"
          ? "กรุณากรอกชื่อ เบอร์โทร และอีเมลให้ครบ"
          : "Enter your name, phone number, and email.",
      );
      return;
    }
    if (returnDate < rentDate) {
      setSubmitError(
        lang === "th"
          ? "วันคืนต้องไม่อยู่ก่อนวันรับอุปกรณ์"
          : "Return date cannot be before the rental date.",
      );
      return;
    }
    setSubmitting(true);
    const { data, error } = await supabase.rpc("create_rental_cart_booking", {
      p_items: cart.map((item) => ({
        equipment_id: item.id,
        quantity: item.qty,
      })),
      p_customer_name: fullName.trim(),
      p_rent_date: rentDate,
      p_return_date: returnDate,
      p_notes: `Phone: ${phone.trim()} | Email: ${email.trim()}`,
    });
    if (error) {
      setSubmitError(
        /not enough equipment/i.test(error.message)
          ? lang === "th"
            ? "อุปกรณ์บางรายการมีจำนวนไม่พอ กรุณาลดจำนวนแล้วลองใหม่"
            : "Some equipment is no longer available in that quantity."
          : error.message,
      );
    } else {
      setBooking(data?.[0] || null);
      setPage("success");
    }
    setSubmitting(false);
  }
  if (page === "success")
    return (
      <main className="success-page">
        <div className="success-check">
          <Check />
        </div>
        <span className="kicker">BOOKING RECEIVED</span>
        <h1>{lang === "th" ? "ส่งคำขอเช่าแล้ว!" : "Booking received!"}</h1>
        <p>
          {lang === "th"
            ? "รายการอยู่ในหน้าแอดมินแล้ว กรุณารอการอนุมัติก่อนรับอุปกรณ์"
            : "The admin can now review your booking. Wait for approval before pickup."}
        </p>
        <div className="qr-card">
          <QRCodeSVG
            value={bookingCode}
            size={190}
            bgColor="#ffffff"
            fgColor="#101b3f"
            level="H"
          />
          <b>{bookingCode}</b>
          <span>
            <Clock3 size={15} />
            {lang === "th"
              ? `รับอุปกรณ์วันที่ ${formatDate(rentDate, lang)}`
              : `Pickup ${formatDate(rentDate, lang)}`}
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
                      value={fullName}
                      onChange={(event) => setFullName(event.target.value)}
                      placeholder={
                        lang === "th" ? "กรอกชื่อของคุณ" : "Your full name"
                      }
                    />
                  </label>
                  <label>
                    {lang === "th" ? "เบอร์โทรศัพท์" : "Phone"}
                    <input
                      value={phone}
                      onChange={(event) => setPhone(event.target.value)}
                      placeholder="+856 20 xxxx xxxx"
                    />
                  </label>
                  <label className="wide">
                    Email
                    <input
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      type="email"
                      placeholder="example@email.com"
                    />
                  </label>
                </div>
              </div>
            )}
            {page === "checkout" && (
              <div className="checkout-step">
                <b>
                  <span>2</span>
                  {lang === "th" ? "วันรับและวันคืน" : "Rental dates"}
                </b>
                <div className="form-grid rental-date-grid">
                  <label>
                    {lang === "th" ? "วันรับอุปกรณ์" : "Pickup date"}
                    <input
                      type="date"
                      min={today}
                      value={rentDate}
                      onChange={(event) => {
                        const value = event.target.value;
                        setRentDate(value);
                        if (returnDate < value) setReturnDate(value);
                      }}
                    />
                  </label>
                  <label>
                    {lang === "th" ? "วันคืนอุปกรณ์" : "Return date"}
                    <input
                      type="date"
                      min={rentDate}
                      value={returnDate}
                      onChange={(event) => setReturnDate(event.target.value)}
                    />
                  </label>
                </div>
              </div>
            )}
            {page === "checkout" && (
              <div className="checkout-step">
                <b>
                  <span>3</span>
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
                  {i.imageUrl ? (
                    <img
                      src={i.imageUrl}
                      alt={lang === "th" ? i.nameTh : i.nameEn}
                    />
                  ) : (
                    i.icon
                  )}
                </div>
                <div className="cart-main">
                  <small>
                    {i.categoryLabel ||
                      cats.find((c) => c[0] === i.cat)?.[lang === "th" ? 1 : 2]}
                  </small>
                  <h3>{lang === "th" ? i.nameTh : i.nameEn}</h3>
                  <span>
                    <CalendarDays size={14} />
                    {formatDate(rentDate, lang)} —{" "}
                    {formatDate(returnDate, lang)}
                  </span>
                  <div className="qty">
                    <button
                      disabled={i.qty >= i.stock}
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
                            x.id === i.id
                              ? { ...x, qty: Math.min(x.stock, x.qty + 1) }
                              : x,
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
              <span>{lang === "th" ? "ระยะเวลาเช่า" : "Rental period"}</span>
              <b>
                {rentalDays} {lang === "th" ? "วัน" : "days"}
              </b>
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
                ? "การจองจะถูกส่งไปยังแอดมินเพื่อตรวจสอบ"
                : "Your booking will be sent to the admin for review"}
            </small>
            {submitError && <div className="checkout-error">{submitError}</div>}
            <button
              className="btn primary full"
              disabled={submitting}
              onClick={async () => {
                if (page === "cart") {
                  user ? setPage("checkout") : onLogin();
                } else await submitBooking();
              }}
            >
              {submitting
                ? lang === "th"
                  ? "กำลังบันทึกการจอง..."
                  : "Saving booking..."
                : page === "cart"
                  ? user
                    ? lang === "th"
                      ? "ดำเนินการต่อ"
                      : "Continue"
                    : lang === "th"
                      ? "เข้าสู่ระบบเพื่อเช่า"
                      : "Sign in to rent"
                  : lang === "th"
                    ? "ยืนยันการจอง"
                    : "Confirm booking"}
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
    [fullName, setFullName] = useState(""),
    [password, setPassword] = useState(""),
    [confirmPassword, setConfirmPassword] = useState(""),
    [showPassword, setShowPassword] = useState(false),
    [showConfirmPassword, setShowConfirmPassword] = useState(false),
    [termsAccepted, setTermsAccepted] = useState(false),
    [legalView, setLegalView] = useState(null),
    [loading, setLoading] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const friendlyAuthError = (authError) => {
    const code = authError?.code || "";
    const text = authError?.message || "";
    if (
      code === "invalid_credentials" ||
      /invalid login credentials/i.test(text)
    )
      return lang === "th"
        ? "อีเมลหรือรหัสผ่านไม่ถูกต้อง หากจำรหัสไม่ได้ให้กด “ลืมรหัสผ่าน”"
        : "Incorrect email or password. Use “Forgot password” if needed.";
    if (code === "email_not_confirmed" || /email not confirmed/i.test(text))
      return lang === "th"
        ? "ยังไม่ได้ยืนยันอีเมล กรุณาเปิดอีเมลยืนยันบัญชีก่อนเข้าสู่ระบบ"
        : "Email not confirmed. Open the confirmation email before signing in.";
    if (
      code === "email_address_invalid" ||
      /email address.*invalid/i.test(text)
    )
      return lang === "th"
        ? "กรุณาใช้อีเมลจริง เช่น yourname@gmail.com ไม่ใช่อีเมลตัวอย่าง"
        : "Use a real email address, such as yourname@gmail.com.";
    if (
      code === "user_already_exists" ||
      /already registered|already exists/i.test(text)
    )
      return lang === "th"
        ? "อีเมลนี้มีบัญชีแล้ว กรุณาเข้าสู่ระบบหรือกดลืมรหัสผ่าน"
        : "This email already has an account. Sign in or reset your password.";
    if (code === "weak_password" || /password.*weak/i.test(text))
      return lang === "th"
        ? "รหัสผ่านยังไม่ปลอดภัย กรุณาใช้ตามเงื่อนไขที่แสดงด้านล่าง"
        : "This password is too weak. Follow the requirements below.";
    if (
      /rate.?limit|too many requests|email rate limit/i.test(`${code} ${text}`)
    )
      return lang === "th"
        ? "ส่งคำขอบ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่"
        : "Too many attempts. Please wait a moment and try again.";
    if (/signup.*disabled/i.test(`${code} ${text}`))
      return lang === "th"
        ? "ระบบสมัครสมาชิกปิดชั่วคราว กรุณาติดต่อร้าน"
        : "Sign-ups are temporarily disabled. Please contact the shop.";
    if (/fetch|network/i.test(text))
      return lang === "th"
        ? "เชื่อมต่อระบบไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่"
        : "Unable to connect. Check your internet and try again.";
    return text || (lang === "th" ? "เข้าสู่ระบบไม่สำเร็จ" : "Sign in failed");
  };
  const passwordChecks = {
    length: password.length >= 8,
    letter: /[A-Za-z]/.test(password),
    number: /\d/.test(password),
  };
  const passwordIsStrong = Object.values(passwordChecks).every(Boolean);
  const authRedirectUrl = new URL(
    import.meta.env.BASE_URL,
    window.location.origin,
  ).href;
  async function submit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    if (
      (authMode === "signup" || authMode === "recovery") &&
      !passwordIsStrong
    ) {
      setError(
        lang === "th"
          ? "รหัสผ่านต้องมีอย่างน้อย 8 ตัว และมีทั้งตัวอักษรกับตัวเลข"
          : "Use at least 8 characters with both letters and numbers.",
      );
      setLoading(false);
      return;
    }
    if (authMode === "signup") {
      if (!fullName.trim()) {
        setError(
          lang === "th"
            ? "กรุณากรอกชื่อที่ใช้ติดต่อ"
            : "Enter your contact name.",
        );
        setLoading(false);
        return;
      }
      if (password !== confirmPassword) {
        setError(
          lang === "th"
            ? "รหัสผ่านทั้งสองช่องไม่ตรงกัน"
            : "Passwords do not match.",
        );
        setLoading(false);
        return;
      }
      if (!termsAccepted) {
        setError(
          lang === "th"
            ? "กรุณายอมรับข้อกำหนดและนโยบายความเป็นส่วนตัว"
            : "Accept the Terms and Privacy Policy to continue.",
        );
        setLoading(false);
        return;
      }
    }
    if (authMode === "recovery") {
      if (!supabase) {
        setError(
          lang === "th"
            ? "ยังไม่ได้เชื่อมต่อ Supabase"
            : "Supabase is not connected",
        );
        setLoading(false);
        return;
      }
      const { data, error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) {
        setError(friendlyAuthError(updateError));
      } else {
        setUser(data.user);
        setRole(getUserRole(data.user));
        setAuthOpen(false);
      }
      setLoading(false);
      return;
    }
    const isLocalAdminPreview =
      import.meta.env.DEV &&
      authMode === "login" &&
      email.toLowerCase().includes("admin");

    if (isLocalAdminPreview) {
      await new Promise((resolve) => setTimeout(resolve, 300));
      setUser({ email, app_metadata: { role: "admin" } });
      setRole("admin");
      setAuthOpen(false);
      go("admin");
    } else if (isSupabaseConfigured) {
      const { data, error } =
        authMode === "login"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({
              email: email.trim(),
              password,
              options: {
                emailRedirectTo: authRedirectUrl,
                data: { full_name: fullName.trim() },
              },
            });
      if (error) setError(friendlyAuthError(error));
      else {
        setUser(data.user);
        if (authMode === "signup" && !data.session) {
          setMessage(
            lang === "th"
              ? "สมัครสำเร็จแล้ว กรุณาตรวจกล่องจดหมายและกดลิงก์ยืนยันอีเมลก่อนเข้าสู่ระบบ"
              : "Account created. Check your inbox and confirm your email before signing in.",
          );
          setPassword("");
          setConfirmPassword("");
        } else {
          const nextRole = await resolveUserRole(data.user);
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

  async function resetPassword() {
    setError("");
    setMessage("");
    if (!email.trim()) {
      setError(
        lang === "th"
          ? "กรอกอีเมลก่อน แล้วกดลืมรหัสผ่านอีกครั้ง"
          : "Enter your email first, then try again.",
      );
      return;
    }
    setLoading(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: authRedirectUrl,
      },
    );
    if (resetError) {
      setError(friendlyAuthError(resetError));
    } else {
      setMessage(
        lang === "th"
          ? "ส่งลิงก์ตั้งรหัสผ่านใหม่แล้ว กรุณาตรวจอีเมลของคุณ"
          : "Password reset link sent. Check your email.",
      );
    }
    setLoading(false);
  }

  async function resendConfirmation() {
    setError("");
    setMessage("");
    if (!email.trim()) {
      setError(
        lang === "th"
          ? "กรอกอีเมลก่อน แล้วกดส่งอีเมลยืนยันอีกครั้ง"
          : "Enter your email first, then try again.",
      );
      return;
    }
    setLoading(true);
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: {
        emailRedirectTo: authRedirectUrl,
      },
    });
    if (resendError) {
      setError(friendlyAuthError(resendError));
    } else {
      setMessage(
        lang === "th"
          ? "ส่งอีเมลยืนยันใหม่แล้ว กรุณาตรวจกล่องจดหมาย"
          : "Confirmation email sent. Check your inbox.",
      );
    }
    setLoading(false);
  }

  return (
    <div className="modal-back">
      <div className="auth-modal">
        <button className="close" onClick={() => setAuthOpen(false)}>
          <X />
        </button>
        <div className="auth-brand-row">
          <span className="auth-brand-logo" aria-hidden="true" />
          <span className="auth-secure-badge">
            <ShieldCheck />
            {lang === "th" ? "เข้าสู่ระบบอย่างปลอดภัย" : "Secure sign in"}
          </span>
        </div>
        <h2>
          {authMode === "recovery"
            ? lang === "th"
              ? "ตั้งรหัสผ่านใหม่"
              : "Set a new password"
            : authMode === "login"
              ? lang === "th"
                ? "ยินดีต้อนรับกลับ"
                : "Welcome back"
              : lang === "th"
                ? "สร้างบัญชีใหม่"
                : "Create account"}
        </h2>
        <p>
          {authMode === "recovery"
            ? lang === "th"
              ? "กรอกรหัสผ่านใหม่อย่างน้อย 8 ตัว โดยมีทั้งตัวอักษรและตัวเลข"
              : "Use at least 8 characters with both letters and numbers."
            : lang === "th"
              ? "เข้าสู่ระบบเพื่อจองและจัดการรายการเช่า"
              : "Sign in to book and manage your rentals"}
        </p>
        <form onSubmit={submit}>
          {authMode === "signup" && (
            <label>
              {lang === "th" ? "ชื่อสำหรับติดต่อ" : "Contact name"}
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={lang === "th" ? "ชื่อ-นามสกุล" : "Your full name"}
                required
                autoComplete="name"
              />
            </label>
          )}
          {authMode !== "recovery" && (
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@email.com"
                required
                autoComplete="email"
              />
            </label>
          )}
          <label>
            {authMode === "recovery"
              ? lang === "th"
                ? "รหัสผ่านใหม่"
                : "New password"
              : lang === "th"
                ? "รหัสผ่าน"
                : "Password"}
            <span className="auth-password-field">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={authMode === "login" ? 6 : 8}
                autoComplete={
                  authMode === "login" ? "current-password" : "new-password"
                }
              />
              <button
                type="button"
                className="auth-password-toggle"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </button>
            </span>
          </label>
          {(authMode === "signup" || authMode === "recovery") && (
            <div className="auth-password-rules" aria-live="polite">
              <span className={passwordChecks.length ? "valid" : ""}>
                <Check />{" "}
                {lang === "th" ? "อย่างน้อย 8 ตัว" : "At least 8 characters"}
              </span>
              <span className={passwordChecks.letter ? "valid" : ""}>
                <Check /> {lang === "th" ? "มีตัวอักษร" : "Contains a letter"}
              </span>
              <span className={passwordChecks.number ? "valid" : ""}>
                <Check /> {lang === "th" ? "มีตัวเลข" : "Contains a number"}
              </span>
            </div>
          )}
          {authMode === "signup" && (
            <>
              <label>
                {lang === "th" ? "ยืนยันรหัสผ่าน" : "Confirm password"}
                <span className="auth-password-field">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    minLength="8"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="auth-password-toggle"
                    onClick={() =>
                      setShowConfirmPassword((visible) => !visible)
                    }
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? <EyeOff /> : <Eye />}
                  </button>
                </span>
              </label>
              {confirmPassword && (
                <div
                  className={`auth-match ${password === confirmPassword ? "valid" : "invalid"}`}
                >
                  {password === confirmPassword
                    ? lang === "th"
                      ? "รหัสผ่านตรงกัน"
                      : "Passwords match"
                    : lang === "th"
                      ? "รหัสผ่านยังไม่ตรงกัน"
                      : "Passwords do not match"}
                </div>
              )}
              <label className="auth-consent">
                <input
                  type="checkbox"
                  checked={termsAccepted}
                  onChange={(e) => setTermsAccepted(e.target.checked)}
                  required
                />
                <span>
                  {lang === "th" ? "ฉันยอมรับ" : "I accept the"}{" "}
                  <button type="button" onClick={() => setLegalView("terms")}>
                    {lang === "th" ? "ข้อกำหนดการใช้งาน" : "Terms"}
                  </button>{" "}
                  {lang === "th" ? "และ" : "and"}{" "}
                  <button type="button" onClick={() => setLegalView("privacy")}>
                    {lang === "th" ? "นโยบายความเป็นส่วนตัว" : "Privacy Policy"}
                  </button>
                </span>
              </label>
            </>
          )}
          {error && <div className="form-error">{error}</div>}
          {message && <div className="form-success">{message}</div>}
          <button className="btn primary full" disabled={loading}>
            {loading
              ? "..."
              : authMode === "recovery"
                ? lang === "th"
                  ? "บันทึกรหัสผ่านใหม่"
                  : "Save new password"
                : authMode === "login"
                  ? lang === "th"
                    ? "เข้าสู่ระบบ"
                    : "Sign in"
                  : lang === "th"
                    ? "สมัครสมาชิก"
                    : "Create account"}
          </button>
        </form>
        {legalView && (
          <div className="auth-legal" role="dialog" aria-modal="true">
            <button
              className="auth-legal-close"
              type="button"
              onClick={() => setLegalView(null)}
            >
              <X />
            </button>
            <h3>
              {legalView === "terms"
                ? lang === "th"
                  ? "ข้อกำหนดการใช้งาน"
                  : "Terms of Use"
                : lang === "th"
                  ? "นโยบายความเป็นส่วนตัว"
                  : "Privacy Policy"}
            </h3>
            {legalView === "terms" ? (
              <p>
                {lang === "th"
                  ? "ผู้เช่าต้องให้ข้อมูลที่ถูกต้อง ใช้อุปกรณ์อย่างระมัดระวัง ส่งคืนตามกำหนด และรับผิดชอบความเสียหายตามข้อตกลงการเช่าที่แสดงก่อนยืนยันรายการ ร้านอาจยกเลิกรายการที่มีข้อมูลผิดหรือมีความเสี่ยงต่ออุปกรณ์"
                  : "Renters must provide accurate details, handle equipment carefully, return it on time, and accept the rental terms shown before confirmation. The shop may cancel orders with incorrect details or equipment risk."}
              </p>
            ) : (
              <p>
                {lang === "th"
                  ? "BCS Rental เก็บชื่อ อีเมล เบอร์โทร และประวัติการเช่าเท่าที่จำเป็นสำหรับบัญชี การจอง และการช่วยเหลือลูกค้า ข้อมูลเข้าสู่ระบบดูแลโดย Supabase Auth และเราไม่ขายข้อมูลส่วนตัวของคุณ"
                  : "BCS Rental uses your name, email, phone, and rental history only for accounts, bookings, and customer support. Authentication is handled by Supabase Auth, and we do not sell your personal information."}
              </p>
            )}
            <button
              className="btn primary full"
              type="button"
              onClick={() => setLegalView(null)}
            >
              {lang === "th" ? "รับทราบ" : "Got it"}
            </button>
          </div>
        )}
        {authMode === "login" && isSupabaseConfigured && (
          <div className="auth-help-actions">
            <button type="button" onClick={resetPassword} disabled={loading}>
              {lang === "th" ? "ลืมรหัสผ่าน" : "Forgot password"}
            </button>
            <button
              type="button"
              onClick={resendConfirmation}
              disabled={loading}
            >
              {lang === "th" ? "ส่งอีเมลยืนยันอีกครั้ง" : "Resend confirmation"}
            </button>
          </div>
        )}
        {authMode !== "recovery" && (
          <div className="auth-trust">
            <ShieldCheck />
            <div>
              <b>
                {lang === "th"
                  ? "ข้อมูลบัญชีได้รับการปกป้อง"
                  : "Your account is protected"}
              </b>
              <span>
                {lang === "th"
                  ? "การเชื่อมต่อเข้ารหัส และ BCS Rental จะไม่ขอรหัสผ่านจากคุณทางข้อความ"
                  : "Encrypted connection. BCS Rental will never ask for your password by message."}
              </span>
            </div>
          </div>
        )}
        {authMode !== "recovery" && (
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
        )}
      </div>
    </div>
  );
}

function AdminGate({ lang, loading = false, user, go }) {
  return (
    <main className="admin-gate">
      <div className="admin-gate-card">
        <span className="admin-gate-icon">
          <ShieldCheck />
        </span>
        <span className="kicker">BCS RENTAL · ADMIN</span>
        <h1>
          {loading
            ? lang === "th"
              ? "กำลังตรวจสอบสิทธิ์..."
              : "Checking access..."
            : lang === "th"
              ? "หน้านี้สำหรับผู้ดูแลระบบ"
              : "Administrators only"}
        </h1>
        {!loading && (
          <>
            <p>
              {user
                ? lang === "th"
                  ? `บัญชี ${user.email} ไม่มีสิทธิ์เข้าหน้าแอดมิน`
                  : `${user.email} does not have administrator access.`
                : lang === "th"
                  ? "กรุณาเข้าสู่ระบบด้วยบัญชีผู้ดูแลจากหน้าหลัก"
                  : "Sign in with an administrator account from the home page."}
            </p>
            <button className="btn primary" onClick={() => go("home")}>
              {lang === "th" ? "กลับหน้าหลัก" : "Back home"}
            </button>
          </>
        )}
      </div>
    </main>
  );
}

function Admin({ lang, setLang, go, user, onSignOut }) {
  const [tab, setTab] = useState("dashboard"),
    [adminData, setAdminData] = useState({
      equipment: [],
      rentals: [],
      profiles: [],
      customers: [],
    }),
    [dataLoading, setDataLoading] = useState(true),
    [dataError, setDataError] = useState(""),
    [rentalActionId, setRentalActionId] = useState(null);
  const labels = {
    dashboard: ["ภาพรวม", "Overview"],
    orders: ["รายการเช่า", "Rentals"],
    products: ["อุปกรณ์", "Equipment"],
    users: ["ลูกค้า", "Customers"],
  };
  const loadAdminData = async () => {
    if (!supabase) {
      setDataError(
        lang === "th"
          ? "ยังไม่ได้เชื่อมต่อ Supabase"
          : "Supabase is not connected",
      );
      setDataLoading(false);
      return;
    }
    setDataLoading(true);
    setDataError("");
    const [equipmentResult, rentalsResult, profilesResult, customersResult] =
      await Promise.all([
        supabase
          .from("equipment")
          .select("id,name,category,total,available,brand,price,image_url")
          .order("id", { ascending: true }),
        supabase
          .from("rentals")
          .select(
            "id,user_id,equipment_id,status,quantity,total_price,created_at,customer_name,notes,damaged_quantity,damage_notes,damage_fee,returned_at",
          )
          .order("created_at", { ascending: false })
          .limit(100),
        supabase.from("profiles").select("*").limit(500),
        supabase.from("customers").select("*").limit(500),
      ]);
    const fatalErrors = [equipmentResult.error, rentalsResult.error].filter(
      Boolean,
    );
    setAdminData({
      equipment: equipmentResult.data || [],
      rentals: rentalsResult.data || [],
      profiles: profilesResult.error ? [] : profilesResult.data || [],
      customers: customersResult.error ? [] : customersResult.data || [],
    });
    if (fatalErrors.length) {
      setDataError(fatalErrors.map((error) => error.message).join(" · "));
    }
    setDataLoading(false);
  };
  useEffect(() => {
    loadAdminData();
  }, []);

  const handleRentalAction = async (rental, action, details = {}) => {
    const rpcName = {
      approve: "approve_rental",
      cancel: "cancel_rental",
      return: "return_rental",
      damage: "mark_rental_damaged",
    }[action];
    setRentalActionId(rental.id);
    setDataError("");
    const rpcArgs =
      action === "damage"
        ? {
            p_rental_id: rental.id,
            p_damaged_quantity: Number(details.quantity),
            p_damage_notes: details.notes,
            p_damage_fee: Number(details.fee || 0),
          }
        : { p_rental_id: rental.id };
    const { error } = await supabase.rpc(rpcName, rpcArgs);
    if (error) {
      setDataError(error.message);
      setRentalActionId(null);
      return;
    }
    await loadAdminData();
    setRentalActionId(null);
  };

  const equipmentById = useMemo(
    () => new Map(adminData.equipment.map((item) => [item.id, item])),
    [adminData.equipment],
  );
  const totalUnits = adminData.equipment.reduce(
    (sum, item) => sum + Number(item.total || 0),
    0,
  );
  const availableUnits = adminData.equipment.reduce(
    (sum, item) => sum + Number(item.available || 0),
    0,
  );
  const rentedUnits = Math.max(0, totalUnits - availableUnits);
  const damagedUnits = adminData.rentals
    .filter((rental) => rental.status?.toLowerCase() === "damaged")
    .reduce((sum, rental) => sum + Number(rental.damaged_quantity || 0), 0);
  const activelyRentedUnits = Math.max(0, rentedUnits - damagedUnits);
  const availabilityPercent = totalUnits
    ? Math.round((availableUnits / totalUnits) * 100)
    : 0;
  const activeRentals = adminData.rentals.filter((rental) =>
    ["approved", "rented"].includes(rental.status?.toLowerCase()),
  ).length;
  const now = new Date();
  const monthlyRevenue = adminData.rentals
    .filter((rental) => {
      const createdAt = new Date(rental.created_at);
      return (
        createdAt.getMonth() === now.getMonth() &&
        createdAt.getFullYear() === now.getFullYear() &&
        rental.status?.toLowerCase() !== "cancelled"
      );
    })
    .reduce((sum, rental) => sum + Number(rental.total_price || 0), 0);
  const isPreviewAdmin = !user?.id;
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
        <button className="admin-home-btn" onClick={() => go("home")}>
          <ArrowLeft />
          {lang === "th" ? "กลับหน้าหลัก" : "Back to website"}
        </button>
        <button onClick={onSignOut} title={user?.email}>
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
        {isPreviewAdmin && (
          <div className="data-notice admin-notice">
            {lang === "th"
              ? "กำลังใช้ Local Admin Preview — แสดงข้อมูลอุปกรณ์จริงที่เป็นสาธารณะ ส่วนรายการเช่าและผู้ใช้ต้องเข้าสู่ระบบด้วยบัญชีแอดมิน Supabase จริง"
              : "Local Admin Preview — public equipment is live; rentals and users require a real Supabase administrator session."}
          </div>
        )}
        {dataError && (
          <div className="data-notice admin-error">{dataError}</div>
        )}
        {tab === "dashboard" && (
          <>
            <div className="stat-grid">
              {[
                [
                  CircleDollarSign,
                  dataLoading ? "…" : fmt(monthlyRevenue),
                  lang === "th" ? "รายรับเดือนนี้" : "Monthly revenue",
                  lang === "th" ? "ข้อมูลจริง" : "Live",
                ],
                [
                  ClipboardList,
                  dataLoading ? "…" : adminData.rentals.length,
                  lang === "th" ? "รายการเช่าทั้งหมด" : "Total rentals",
                  lang === "th" ? "ข้อมูลจริง" : "Live",
                ],
                [
                  PackageCheck,
                  dataLoading ? "…" : activeRentals,
                  lang === "th" ? "กำลังเช่า" : "Active rentals",
                  lang === "th" ? "ข้อมูลจริง" : "Live",
                ],
                [
                  Users,
                  dataLoading ? "…" : adminData.customers.length,
                  lang === "th" ? "ลูกค้าทั้งหมด" : "Customers",
                  lang === "th" ? "ข้อมูลจริง" : "Live",
                ],
              ].map(([I, n, l, d]) => (
                <div className="stat" key={l}>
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
                  {getLastSevenDaysRevenue(adminData.rentals).map((day) => (
                    <i
                      style={{ height: `${Math.max(day.percent, 3)}%` }}
                      key={day.key}
                      title={`${day.label}: ${fmt(day.total)}`}
                    />
                  ))}
                </div>
                <div className="chart-labels">
                  {getLastSevenDaysRevenue(adminData.rentals).map((day) => (
                    <span key={day.key}>{day.label}</span>
                  ))}
                </div>
              </div>
              <div className="quick-panel">
                <h3>{lang === "th" ? "สถานะอุปกรณ์" : "Equipment status"}</h3>
                <div
                  className="donut"
                  style={{
                    background: `conic-gradient(var(--mint) 0 ${availabilityPercent}%, #edf0f5 ${availabilityPercent}%)`,
                  }}
                >
                  <b>{availabilityPercent}%</b>
                  <span>{lang === "th" ? "พร้อมใช้" : "available"}</span>
                </div>
                {[
                  [
                    "#42c98b",
                    lang === "th" ? "พร้อมให้เช่า" : "Available",
                    availableUnits,
                  ],
                  [
                    "#ffb11b",
                    lang === "th" ? "กำลังเช่า" : "Rented",
                    activelyRentedUnits,
                  ],
                  [
                    "#e24959",
                    lang === "th" ? "รอตรวจ/ซ่อม" : "Damaged",
                    damagedUnits,
                  ],
                  [
                    "#2457e6",
                    lang === "th" ? "รุ่นอุปกรณ์" : "Equipment models",
                    adminData.equipment.length,
                  ],
                ].map((x) => (
                  <div className="legend" key={x[1]}>
                    <i style={{ background: x[0] }} />
                    <span>{x[1]}</span>
                    <b>{x[2]}</b>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
        {tab !== "dashboard" && (
          <AdminTable
            tab={tab}
            lang={lang}
            data={adminData}
            loading={dataLoading}
            equipmentById={equipmentById}
            onRentalAction={handleRentalAction}
            rentalActionId={rentalActionId}
          />
        )}
        <div className="recent">
          <div className="panel-head">
            <h3>{lang === "th" ? "รายการล่าสุด" : "Recent rentals"}</h3>
            <button onClick={loadAdminData} disabled={dataLoading}>
              {dataLoading ? "…" : lang === "th" ? "รีเฟรช" : "Refresh"}
            </button>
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
              {adminData.rentals.slice(0, 8).map((rental) => (
                <tr key={rental.id}>
                  <td>#{String(rental.id).slice(0, 8)}</td>
                  <td>{rental.customer_name || "—"}</td>
                  <td>{equipmentById.get(rental.equipment_id)?.name || "—"}</td>
                  <td>{fmt(Number(rental.total_price || 0))}</td>
                  <td>
                    <span
                      className={`status ${rental.status?.toLowerCase() || ""}`}
                    >
                      {rental.status || "—"}
                    </span>
                  </td>
                  <td>{formatDate(rental.created_at, lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!dataLoading && !adminData.rentals.length && (
            <p className="admin-empty">
              {lang === "th"
                ? "ยังไม่มีรายการเช่าที่บัญชีนี้มีสิทธิ์ดู"
                : "No rentals are visible to this account yet."}
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
function AdminTable({
  tab,
  lang,
  data,
  loading,
  equipmentById,
  onRentalAction,
  rentalActionId,
}) {
  const [search, setSearch] = useState(""),
    [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const rows = data[
    tab === "orders"
      ? "rentals"
      : tab === "products"
        ? "equipment"
        : "customers"
  ].filter((row) => matchesSearch(Object.values(row), search));
  const getRowLabel = (row) =>
    tab === "products"
      ? row.name
      : tab === "orders"
        ? row.customer_name || `#${row.id}`
        : row.company_name || row.contact_name || `#${row.id}`;
  return (
    <div className="admin-placeholder">
      <div className="panel-head">
        <h3>
          {lang === "th"
            ? `จัดการ${tab === "orders" ? "รายการเช่า" : tab === "products" ? "อุปกรณ์" : "ลูกค้า"}`
            : `Manage ${tab}`}
        </h3>
        <span className="live-badge">
          ● {lang === "th" ? "ข้อมูลจริง" : "LIVE"}
        </span>
      </div>
      <div className="fake-search">
        <Search />
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setSuggestionsOpen(true);
          }}
          onFocus={() => setSuggestionsOpen(true)}
          onBlur={() => setTimeout(() => setSuggestionsOpen(false), 120)}
          placeholder={lang === "th" ? "ค้นหา..." : "Search..."}
          aria-label={lang === "th" ? "ค้นหาในตาราง" : "Search table"}
          autoComplete="off"
        />
        {suggestionsOpen && normalizeSearch(search) && (
          <div className="table-search-suggestions">
            <small>
              {lang === "th"
                ? `พบ ${rows.length} รายการ`
                : `${rows.length} results`}
            </small>
            {rows.slice(0, 6).map((row) => (
              <button
                type="button"
                key={row.id}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  setSearch(getRowLabel(row));
                  setSuggestionsOpen(false);
                }}
              >
                {getRowLabel(row)}
              </button>
            ))}
            {!rows.length && (
              <span>{lang === "th" ? "ไม่พบข้อมูล" : "No matches"}</span>
            )}
          </div>
        )}
      </div>
      {loading ? (
        <p className="admin-empty">
          {lang === "th" ? "กำลังโหลด..." : "Loading..."}
        </p>
      ) : (
        <AdminDataTable
          tab={tab}
          lang={lang}
          rows={rows}
          equipmentById={equipmentById}
          onRentalAction={onRentalAction}
          rentalActionId={rentalActionId}
        />
      )}
    </div>
  );
}

function AdminDataTable({
  tab,
  lang,
  rows,
  equipmentById,
  onRentalAction,
  rentalActionId,
}) {
  const columns =
    tab === "products"
      ? [
          "ID",
          lang === "th" ? "อุปกรณ์" : "Equipment",
          lang === "th" ? "หมวดหมู่" : "Category",
          lang === "th" ? "พร้อมใช้" : "Available",
          lang === "th" ? "ทั้งหมด" : "Total",
          lang === "th" ? "ราคา/วัน" : "Daily rate",
        ]
      : tab === "orders"
        ? [
            "ID",
            lang === "th" ? "ลูกค้า" : "Customer",
            lang === "th" ? "อุปกรณ์" : "Equipment",
            lang === "th" ? "จำนวน" : "Qty",
            lang === "th" ? "ยอดรวม" : "Total",
            lang === "th" ? "สถานะ" : "Status",
            lang === "th" ? "จัดการ" : "Actions",
          ]
        : [
            "ID",
            lang === "th" ? "บริษัท" : "Company",
            lang === "th" ? "ผู้ติดต่อ" : "Contact",
            "Email",
            lang === "th" ? "โทรศัพท์" : "Phone",
          ];
  return (
    <div className="admin-data-table">
      <table>
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column}>{column}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {tab === "products" ? (
                <>
                  <td>{row.id}</td>
                  <td>{row.name}</td>
                  <td>{row.category || "—"}</td>
                  <td>{row.available ?? 0}</td>
                  <td>{row.total ?? 0}</td>
                  <td>{fmt(Number(row.price || 0))}</td>
                </>
              ) : tab === "orders" ? (
                <>
                  <td>#{String(row.id).slice(0, 8)}</td>
                  <td>{row.customer_name || "—"}</td>
                  <td>{equipmentById.get(row.equipment_id)?.name || "—"}</td>
                  <td>{row.quantity ?? 1}</td>
                  <td>{fmt(Number(row.total_price || 0))}</td>
                  <td>
                    <span
                      className={`status ${row.status?.toLowerCase() || ""}`}
                    >
                      {row.status || "—"}
                    </span>
                  </td>
                  <td>
                    <RentalActions
                      rental={row}
                      lang={lang}
                      loading={rentalActionId === row.id}
                      onAction={onRentalAction}
                    />
                  </td>
                </>
              ) : (
                <>
                  <td>{row.id}</td>
                  <td>{row.company_name || "—"}</td>
                  <td>{row.contact_name || "—"}</td>
                  <td>{row.email || "—"}</td>
                  <td>{row.phone || "—"}</td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p className="admin-empty">
          {lang === "th" ? "ยังไม่มีข้อมูล" : "No data yet"}
        </p>
      )}
    </div>
  );
}

function RentalActions({ rental, lang, loading, onAction }) {
  const [confirmAction, setConfirmAction] = useState(null);
  const [damageForm, setDamageForm] = useState({
    quantity: 1,
    notes: "",
    fee: "",
  });
  const status = rental.status?.toLowerCase();
  const actionLabel =
    confirmAction === "approve"
      ? lang === "th"
        ? "ยืนยันอนุมัติ?"
        : "Approve rental?"
      : confirmAction === "cancel"
        ? lang === "th"
          ? "ยืนยันยกเลิก?"
          : "Cancel rental?"
        : confirmAction === "return"
          ? lang === "th"
            ? "ยืนยันรับคืน?"
            : "Mark returned?"
          : "";

  if (confirmAction === "damage") {
    const valid = damageForm.notes.trim() && Number(damageForm.quantity) > 0;
    return (
      <div className="damage-form">
        <div className="damage-form-head">
          <span>
            <ShieldCheck />{" "}
            {lang === "th" ? "บันทึกความเสียหาย" : "Record damage"}
          </span>
          <button
            onClick={() => setConfirmAction(null)}
            disabled={loading}
            aria-label="Close"
          >
            <X />
          </button>
        </div>
        <label>
          {lang === "th" ? "จำนวนที่เสีย" : "Damaged qty"}
          <input
            type="number"
            min="1"
            max={rental.quantity}
            value={damageForm.quantity}
            onChange={(event) =>
              setDamageForm({ ...damageForm, quantity: event.target.value })
            }
          />
        </label>
        <label className="damage-notes">
          {lang === "th" ? "รายละเอียดความเสียหาย" : "Damage details"}
          <input
            value={damageForm.notes}
            placeholder={
              lang === "th" ? "เช่น เลนส์มีรอยแตก" : "e.g. cracked lens"
            }
            onChange={(event) =>
              setDamageForm({ ...damageForm, notes: event.target.value })
            }
          />
        </label>
        <label>
          {lang === "th" ? "ค่าปรับ" : "Fee"}
          <input
            type="number"
            min="0"
            value={damageForm.fee}
            placeholder="0"
            onChange={(event) =>
              setDamageForm({ ...damageForm, fee: event.target.value })
            }
          />
        </label>
        <button
          className="save-damage"
          disabled={loading || !valid}
          onClick={() => onAction(rental, "damage", damageForm)}
        >
          {loading
            ? lang === "th"
              ? "กำลังบันทึก…"
              : "Saving…"
            : lang === "th"
              ? "ยืนยันของเสียหาย"
              : "Confirm damage"}
        </button>
      </div>
    );
  }

  if (confirmAction) {
    return (
      <div className={`rental-confirm ${confirmAction}`}>
        <span>
          {loading ? (lang === "th" ? "กำลังบันทึก…" : "Saving…") : actionLabel}
        </span>
        <div>
          <button
            className="confirm"
            disabled={loading}
            onClick={() => onAction(rental, confirmAction)}
          >
            <Check /> {lang === "th" ? "ยืนยัน" : "Confirm"}
          </button>
          <button
            className="back"
            disabled={loading}
            onClick={() => setConfirmAction(null)}
            aria-label={lang === "th" ? "ย้อนกลับ" : "Go back"}
          >
            <X />
          </button>
        </div>
      </div>
    );
  }

  if (status === "pending") {
    return (
      <div className="rental-actions">
        <button className="approve" onClick={() => setConfirmAction("approve")}>
          <Check /> {lang === "th" ? "อนุมัติ" : "Approve"}
        </button>
        <button className="cancel" onClick={() => setConfirmAction("cancel")}>
          <X /> {lang === "th" ? "ยกเลิก" : "Cancel"}
        </button>
      </div>
    );
  }
  if (["approved", "rented"].includes(status)) {
    return (
      <div className="rental-actions">
        <button className="return" onClick={() => setConfirmAction("return")}>
          <PackageCheck /> {lang === "th" ? "รับคืน" : "Return"}
        </button>
        <button className="damage" onClick={() => setConfirmAction("damage")}>
          <ShieldCheck /> {lang === "th" ? "ของเสียหาย" : "Damaged"}
        </button>
      </div>
    );
  }
  if (status === "damaged") {
    return (
      <div className="damage-summary">
        <b>
          {lang === "th" ? "เสีย" : "Damaged"} {rental.damaged_quantity || 0}
          {lang === "th" ? " ชิ้น" : " unit(s)"}
        </b>
        <span>{rental.damage_notes || "—"}</span>
        {Number(rental.damage_fee || 0) > 0 && (
          <em>
            {lang === "th" ? "ค่าปรับ " : "Fee "}
            {fmt(Number(rental.damage_fee))}
          </em>
        )}
      </div>
    );
  }
  return <span className="no-action">—</span>;
}

function formatDate(value, lang) {
  if (!value) return "—";
  return new Intl.DateTimeFormat(lang === "th" ? "th-TH" : "en-GB", {
    dateStyle: "medium",
  }).format(new Date(value));
}

function getLastSevenDaysRevenue(rentals) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    return {
      key: date.toISOString().slice(0, 10),
      label: date.toLocaleDateString("en", { weekday: "short" }),
      total: 0,
    };
  });
  rentals.forEach((rental) => {
    const key = rental.created_at?.slice(0, 10);
    const day = days.find((item) => item.key === key);
    if (day && rental.status?.toLowerCase() !== "cancelled")
      day.total += Number(rental.total_price || 0);
  });
  const maximum = Math.max(...days.map((day) => day.total), 1);
  return days.map((day) => ({
    ...day,
    percent: Math.round((day.total / maximum) * 100),
  }));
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
