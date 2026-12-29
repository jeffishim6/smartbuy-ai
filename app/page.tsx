"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { products, stores } from "@/lib/catalog";
import { optimizeBasket } from "@/lib/optimizer";
import { toUSD, type CartItem } from "@/lib/types";
import { languages, productText, translations, type Lang } from "@/lib/i18n";
import { decodeSharedList, encodeSharedList } from "@/lib/share";

const money = (n: number) => `$${n.toFixed(2)}`;
const storeName = (id: string) => stores.find((s) => s.id === id)?.name ?? id;
const storeCurrency = (id: string) => stores.find((s) => s.id === id)?.currency ?? "USD";
const offerUSD = (offer: { storeId: string; price: number }) => toUSD(offer.price, storeCurrency(offer.storeId));
const offerLabel = (offer: { storeId: string; price: number }) =>
  storeCurrency(offer.storeId) === "CNY"
    ? `¥${offer.price.toLocaleString()} ≈ ${money(offerUSD(offer))}`
    : money(offer.price);

/** Deterministic demo price-history sparkline (60 days), seeded by product id. */
function Sparkline({ seed, current }: { seed: string; current: number }) {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 9973;
  const points = Array.from({ length: 24 }, (_, i) => {
    h = (h * 1103515245 + 12345) % 2147483648;
    const drift = 1 + (23 - i) * 0.004;
    return current * drift * (0.94 + (h % 1000) / 1000 * 0.12);
  });
  points[points.length - 1] = current;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const d = points
    .map((v, i) => `${i === 0 ? "M" : "L"}${(i / (points.length - 1)) * 100},${26 - ((v - min) / range) * 22}`)
    .join(" ");
  const down = points[points.length - 1] <= points[0];
  return (
    <svg viewBox="0 0 100 30" className="sparkline h-8 w-full" preserveAspectRatio="none" aria-hidden>
      <path d={d} fill="none" stroke={down ? "#059669" : "#dc2626"} strokeWidth="2" />
    </svg>
  );
}


/** Animated count-up number (savings-first, Price.com style). */
function CountUp({ value }: { value: number }) {
  const [display, setDisplay] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    const from = prev.current;
    prev.current = value;
    if (from === value) return;
    const start = performance.now();
    const dur = 600;
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (value - from) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{money(display)}</>;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([
    { productId: "laptop", quantity: 1 },
    { productId: "mouse", quantity: 1 },
    { productId: "keyboard", quantity: 1 },
  ]);
  const [budget, setBudget] = useState(900);
  const [taxRate, setTaxRate] = useState(8.75);
  const [lang, setLang] = useState<Lang>("en");
  const [copied, setCopied] = useState(false);
  const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<"featured" | "price" | "discount">("featured");
  const [tickerIdx, setTickerIdx] = useState(0);
  const t = translations[lang];

  useEffect(() => {
    const savedLang = localStorage.getItem("smartbuy-lang") as Lang | null;
    if (savedLang && languages.some((l) => l.code === savedLang)) setLang(savedLang);
    // First visit defaults to English; users can switch via the language selector.
    const sharedParam = new URLSearchParams(window.location.search).get("list");
    const shared = sharedParam ? decodeSharedList(sharedParam) : null;
    if (shared) {
      setCart(shared.cart.filter((i) => products.some((p) => p.id === i.productId)));
      setBudget(shared.budget);
      setTaxRate(shared.taxRate);
    } else {
      const saved = localStorage.getItem("smartbuy-cart");
      if (saved) {
        try { setCart(JSON.parse(saved)); } catch { /* keep default cart */ }
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("smartbuy-cart", JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    const id = setInterval(() => setTickerIdx((i) => i + 1), 3200);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const els = document.querySelectorAll(".reveal");
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("revealed")),
      { threshold: 0.12 },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [lang, category, query, sort]);

  useEffect(() => {
    localStorage.setItem("smartbuy-lang", lang);
    document.documentElement.lang = lang === "zh" ? "zh-CN" : lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const categories = [...new Set(products.map((p) => p.category))];
  const discountOf = (p: (typeof products)[number]) => {
    const prices = p.offers.map(offerUSD);
    return 1 - Math.min(...prices) / Math.max(...prices);
  };
  const visible = products
    .filter((p) => !category || p.category === category)
    .filter((p) => {
      const text = productText[p.id];
      const localized = text ? Object.values(text).map((v) => `${v.name} ${v.category}`).join(" ") : "";
      const haystack = `${p.name} ${p.brand} ${p.category} ${p.description} ${localized}`;
      return haystack.toLowerCase().includes(query.trim().toLowerCase());
    })
    .sort((a, b) =>
      sort === "price"
        ? Math.min(...a.offers.map(offerUSD)) - Math.min(...b.offers.map(offerUSD))
        : sort === "discount"
          ? discountOf(b) - discountOf(a)
          : 0,
    );
  const result = useMemo(() => optimizeBasket(cart, products, stores, taxRate / 100), [cart, taxRate]);
  const inCart = (id: string) => cart.find((i) => i.productId === id)?.quantity ?? 0;

  const setQty = (productId: string, quantity: number) =>
    setCart((prev) =>
      quantity <= 0
        ? prev.filter((i) => i.productId !== productId)
        : prev.some((i) => i.productId === productId)
          ? prev.map((i) => (i.productId === productId ? { ...i, quantity } : i))
          : [...prev, { productId, quantity }],
    );

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <header className="header-shimmer anim-fade-up rounded-3xl bg-slate-900 px-6 py-10 text-white shadow-lg sm:px-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold tracking-widest text-emerald-300">SMARTBUY AI · MVP 0.1</p>
          <label className="flex items-center gap-2 rounded-full border border-slate-600 bg-slate-900 py-1.5 pl-4 pr-2 text-sm font-semibold text-white hover:bg-slate-800">
            <span aria-hidden>🌐</span>
            <span className="text-slate-300">{t.language}</span>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
              aria-label={t.language}
              className="cursor-pointer bg-transparent font-semibold text-white outline-none [&>option]:text-slate-900"
            >
              {languages.map((l) => (
                <option key={l.code} value={l.code}>{l.label}</option>
              ))}
            </select>
          </label>
        </div>
        <h1 className="mt-3 text-4xl font-bold sm:text-5xl">{t.headline}</h1>
        <p className="mt-3 max-w-2xl text-slate-300">{t.subheadline}</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <p className="inline-block rounded-full bg-amber-400/15 px-3 py-1 text-sm text-amber-200">
            {t.demoBadge}
          </p>
          {result && result.savingsVsSingleStore > 0 && (
            <p className="savings-badge inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-3.5 py-1 text-sm font-bold text-white">
              <span className="tag-icon" aria-hidden>🏷️</span>
              {t.comboSaves(money(result.savingsVsSingleStore))}
            </p>
          )}
        </div>
        {(() => {
          const deals = [...products]
            .map((p) => ({ p, d: discountOf(p) }))
            .filter((x) => x.d >= 0.05)
            .sort((a, b) => b.d - a.d);
          if (!deals.length) return null;
          const cur = deals[tickerIdx % deals.length];
          return (
            <p key={tickerIdx} className="deal-ticker mt-4 text-sm font-semibold text-emerald-300">
              🔥 {productText[cur.p.id]?.[lang].name ?? cur.p.name} · -{Math.round(cur.d * 100)}% · {money(Math.min(...cur.p.offers.map(offerUSD)))}
            </p>
          );
        })()}
        <div className="store-marquee mt-6" aria-hidden>
          <div className="store-marquee-track">
            {[...stores, ...stores].map((st, i) => (
              <span key={`${st.id}-${i}`} className="store-pill whitespace-nowrap rounded-full border border-slate-600 bg-slate-800/80 px-4 py-1.5 text-sm font-semibold text-slate-200">
                {st.name}
              </span>
            ))}
          </div>
        </div>
      </header>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold">{t.products}</h2>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-emerald-500 sm:w-80"
            />
          </div>


          <div className="reveal mt-6 rounded-3xl border border-emerald-200 bg-emerald-50/60 p-5">
            <h3 className="font-bold">{t.templatesTitle}</h3>
            <p className="mt-1 text-sm text-slate-500">{t.templateHint}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {[
                { label: t.templateDorm, items: [["backpack",1],["headphones",1],["mouse",1],["calculator",1]] as [string,number][], budget: 300 },
                { label: t.templateStudy, items: [["calculator",1],["backpack",1],["keyboard",1],["mouse",1]] as [string,number][], budget: 250 },
                { label: t.templateTech, items: [["laptop",1],["monitor",1],["keyboard",1],["mouse",1],["ssd",1],["headphones",1]] as [string,number][], budget: 1500 },
              ].map((tpl) => (
                <button key={tpl.label} onClick={() => { setCart(tpl.items.map(([productId, quantity]) => ({ productId, quantity }))); setBudget(tpl.budget); }}
                  className="btn-press rounded-full bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700">
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              onClick={() => setCategory(null)}
              className={`chip rounded-full px-3.5 py-1.5 text-sm font-semibold ${category === null ? "bg-slate-900 text-white" : "bg-white text-slate-600 border border-slate-300"}`}
            >
              {t.allCategories}
            </button>
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(category === c ? null : c)}
                className={`chip rounded-full px-3.5 py-1.5 text-sm font-semibold ${category === c ? "bg-slate-900 text-white" : "bg-white text-slate-600 border border-slate-300"}`}
              >
                {productText[products.find((p) => p.category === c)!.id]?.[lang].category ?? c}
              </button>
            ))}
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              aria-label={t.sortFeatured}
              className="ml-auto rounded-full border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-600 outline-none"
            >
              <option value="featured">{t.sortFeatured}</option>
              <option value="price">{t.sortPriceLow}</option>
              <option value="discount">{t.sortDiscount}</option>
            </select>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {visible.map((product, idx) => {
              const best = Math.min(...product.offers.map((o) => offerUSD(o)));
              const qty = inCart(product.id);
              const text = productText[product.id]?.[lang];
              return (
                <article key={product.id} style={{ animationDelay: `${idx * 70}ms` }} className="product-card card-enter rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="product-emoji text-4xl" aria-hidden>{product.emoji}</div>
                    <div className="flex gap-1.5">
                      {discountOf(product) >= 0.05 && (
                        <span className="rounded-full bg-red-600 px-2.5 py-1 text-xs font-bold text-white">
                          -{Math.round(discountOf(product) * 100)}%
                        </span>
                      )}
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">{text?.category ?? product.category}</span>
                    </div>
                  </div>
                  <h3 className="mt-3 font-semibold">{text?.name ?? product.name}</h3>
                  <p className="mt-1 text-sm text-slate-500">{text?.description ?? product.description}</p>
                  <div className="mt-3">
                    <Sparkline seed={product.id} current={best} />
                    <p className="text-[11px] text-slate-400">{t.priceHistory}</p>
                  </div>
                  <ul className="mt-4 space-y-1.5 text-sm">
                    {[...product.offers].sort((a, b) => offerUSD(a) - offerUSD(b)).map((offer) => (
                      <li key={offer.storeId} className="flex justify-between">
                        <span className="text-slate-600">{storeName(offer.storeId)}</span>
                        <span className={offerUSD(offer) === best ? "font-bold text-emerald-600" : ""}>
                          {offerLabel(offer)}{offerUSD(offer) === best ? ` · ${t.lowestPrice}` : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {qty === 0 ? (
                    <button onClick={() => setQty(product.id, 1)} className="btn-press mt-5 w-full rounded-xl bg-emerald-600 py-2.5 font-semibold text-white hover:bg-emerald-700">
                      {t.addToList}
                    </button>
                  ) : (
                    <div className="anim-pop mt-5 flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2">
                      <button aria-label={t.decrease} onClick={() => setQty(product.id, qty - 1)} className="h-9 w-9 rounded-lg bg-white text-lg font-bold shadow-sm">−</button>
                      <span key={qty} className="qty-pop font-semibold">{t.selected(qty)}</span>
                      <button aria-label={t.increase} onClick={() => setQty(product.id, qty + 1)} className="h-9 w-9 rounded-lg bg-white text-lg font-bold shadow-sm">+</button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          {visible.length === 0 && <p className="mt-6 rounded-2xl bg-white p-6 text-slate-500">{t.noResults}</p>}
        </div>

        <aside className="anim-fade-up h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-6">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-2xl font-bold">{t.bestCombo}</h2>
            <button
              onClick={async () => {
                const url = `${window.location.origin}${window.location.pathname}?list=${encodeSharedList({ cart, budget, taxRate })}`;
                if (navigator.share) {
                  try { await navigator.share({ title: "SmartBuy AI", url }); return; } catch { /* fall through to copy */ }
                }
                await navigator.clipboard.writeText(url);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              disabled={cart.length === 0}
              className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-40"
            >
              {copied ? t.linkCopied : t.shareList}
            </button>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <label className="block">
              <span className="text-slate-500">{t.budget}</span>
              <input type="number" min={0} value={budget} onChange={(e) => setBudget(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="block">
              <span className="text-slate-500">{t.taxRate}</span>
              <input type="number" min={0} step={0.25} value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
          </div>

          {!result ? (
            <p className="mt-6 text-slate-500">{t.emptyCart}</p>
          ) : (
            <>
              <div key={result.total} className="total-glow mt-6 rounded-2xl bg-emerald-50 p-4">
                <p className="text-sm text-emerald-700">{t.lowestTotal}</p>
                <p className="mt-1 text-4xl font-bold text-emerald-800"><CountUp value={result.total} /></p>
                <p className="mt-2 text-sm text-emerald-700">
                  {t.items} {money(result.subtotal)} · {t.shipping} {money(result.shipping)} · {t.tax} {money(result.tax)}
                </p>
                {result.bestSingleStoreTotal !== null && (
                  <p className="mt-1 text-sm text-emerald-700">
                    {t.singleStore(money(result.bestSingleStoreTotal))}
                    {result.savingsVsSingleStore > 0 ? t.comboSaves(money(result.savingsVsSingleStore)) : t.singleStoreBest}
                  </p>
                )}
                <p className={`mt-2 text-sm font-semibold ${result.total <= budget ? "text-emerald-700" : "text-red-600"}`}>
                  {result.total <= budget ? t.withinBudget(money(budget - result.total)) : t.overBudget(money(result.total - budget))}
                </p>
              </div>

              <div className="mt-5 space-y-4">
                {result.plans.map((plan) => (
                  <section key={plan.storeId} className="anim-pop rounded-2xl border border-slate-200 p-4">
                    <div className="flex justify-between font-semibold">
                      <span>{plan.storeName}</span><span>{money(plan.total)}</span>
                    </div>
                    <ul className="mt-2 space-y-1 text-sm text-slate-600">
                      {plan.items.map((item) => (
                        <li key={item.productId} className="flex justify-between gap-3">
                          <span>{productText[item.productId]?.[lang].name ?? item.productName} × {item.quantity}</span>
                          <span>{plan.currency === "CNY" ? `¥${(item.originalUnitPrice * item.quantity).toLocaleString()} ≈ ` : ""}{money(item.lineTotal)}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-xs text-slate-500">
                      {t.shipping} {plan.shipping === 0 ? t.freeShipping : money(plan.shipping)} · {t.tax} {money(plan.tax)}
                    </p>
                  </section>
                ))}
              </div>
              <p className="mt-4 text-xs leading-5 text-slate-400">
                {t.algorithmNote(result.combinationsChecked)} {t.chinaNote}
              </p>
            </>
          )}
        </aside>
      </section>

      <footer className="reveal py-10 text-center text-sm text-slate-400">
        SmartBuy AI · Save more with AI · Demo MVP
        <span className="mt-2 block text-xs">
          As an Amazon Associate I earn from qualifying purchases.
        </span>
      </footer>
    </main>
  );
}
