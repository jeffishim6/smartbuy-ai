"use client";

import { useEffect, useMemo, useState } from "react";
import { products, stores } from "@/lib/catalog";
import { optimizeBasket } from "@/lib/optimizer";
import type { CartItem } from "@/lib/types";

const money = (n: number) => `$${n.toFixed(2)}`;
const storeName = (id: string) => stores.find((s) => s.id === id)?.name ?? id;

export default function Home() {
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([
    { productId: "laptop", quantity: 1 },
    { productId: "mouse", quantity: 1 },
    { productId: "keyboard", quantity: 1 },
  ]);
  const [budget, setBudget] = useState(900);
  const [taxRate, setTaxRate] = useState(8.75);

  useEffect(() => {
    const saved = localStorage.getItem("smartbuy-cart");
    if (saved) {
      try { setCart(JSON.parse(saved)); } catch { /* keep default cart */ }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("smartbuy-cart", JSON.stringify(cart));
  }, [cart]);

  const visible = products.filter((p) =>
    `${p.name} ${p.brand} ${p.category} ${p.description}`.toLowerCase().includes(query.trim().toLowerCase()),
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
      <header className="rounded-3xl bg-slate-900 px-6 py-10 text-white shadow-lg sm:px-10">
        <p className="text-sm font-semibold tracking-widest text-emerald-300">SMARTBUY AI · MVP 0.1</p>
        <h1 className="mt-3 text-4xl font-bold sm:text-5xl">Find the smartest way to shop.</h1>
        <p className="mt-3 max-w-2xl text-slate-300">
          不只比较单件价格。SmartBuy AI 把整张购物清单、运费门槛和税费一起计算，
          找出真正最低的总成本购买组合。
        </p>
        <p className="mt-5 inline-block rounded-full bg-amber-400/15 px-3 py-1 text-sm text-amber-200">
          当前为演示数据，价格不是实时报价
        </p>
      </header>

      <section className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px]">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-2xl font-bold">商品</h2>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索商品，例如 laptop、耳机、键盘"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 outline-none focus:border-emerald-500 sm:w-80"
            />
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {visible.map((product) => {
              const best = Math.min(...product.offers.map((o) => o.price));
              const qty = inCart(product.id);
              return (
                <article key={product.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-4xl" aria-hidden>{product.emoji}</div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">{product.category}</span>
                  </div>
                  <h3 className="mt-3 font-semibold">{product.name}</h3>
                  <p className="mt-1 text-sm text-slate-500">{product.description}</p>
                  <ul className="mt-4 space-y-1.5 text-sm">
                    {[...product.offers].sort((a, b) => a.price - b.price).map((offer) => (
                      <li key={offer.storeId} className="flex justify-between">
                        <span className="text-slate-600">{storeName(offer.storeId)}</span>
                        <span className={offer.price === best ? "font-bold text-emerald-600" : ""}>
                          {money(offer.price)}{offer.price === best ? " · 最低标价" : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {qty === 0 ? (
                    <button onClick={() => setQty(product.id, 1)} className="mt-5 w-full rounded-xl bg-emerald-600 py-2.5 font-semibold text-white hover:bg-emerald-700">
                      加入购物清单
                    </button>
                  ) : (
                    <div className="mt-5 flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2">
                      <button aria-label="减少数量" onClick={() => setQty(product.id, qty - 1)} className="h-9 w-9 rounded-lg bg-white text-lg font-bold shadow-sm">−</button>
                      <span className="font-semibold">已选 {qty} 件</span>
                      <button aria-label="增加数量" onClick={() => setQty(product.id, qty + 1)} className="h-9 w-9 rounded-lg bg-white text-lg font-bold shadow-sm">+</button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          {visible.length === 0 && <p className="mt-6 rounded-2xl bg-white p-6 text-slate-500">没有找到匹配的演示商品，换个关键词试试。</p>}
        </div>

        <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-6">
          <h2 className="text-2xl font-bold">最优购买组合</h2>
          <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
            <label className="block">
              <span className="text-slate-500">预算（美元）</span>
              <input type="number" min={0} value={budget} onChange={(e) => setBudget(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="block">
              <span className="text-slate-500">税率 %</span>
              <input type="number" min={0} step={0.25} value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
          </div>

          {!result ? (
            <p className="mt-6 text-slate-500">先从左边加入至少一件商品，我来帮你计算最便宜的组合。</p>
          ) : (
            <>
              <div className="mt-6 rounded-2xl bg-emerald-50 p-4">
                <p className="text-sm text-emerald-700">最低总成本（含运费和税）</p>
                <p className="mt-1 text-4xl font-bold text-emerald-800">{money(result.total)}</p>
                <p className="mt-2 text-sm text-emerald-700">
                  商品 {money(result.subtotal)} · 运费 {money(result.shipping)} · 税 {money(result.tax)}
                </p>
                {result.bestSingleStoreTotal !== null && (
                  <p className="mt-1 text-sm text-emerald-700">
                    全部在一家店最少 {money(result.bestSingleStoreTotal)}
                    {result.savingsVsSingleStore > 0 ? `，组合购买省 ${money(result.savingsVsSingleStore)}` : "，这次一家店买最划算"}
                  </p>
                )}
                <p className={`mt-2 text-sm font-semibold ${result.total <= budget ? "text-emerald-700" : "text-red-600"}`}>
                  {result.total <= budget ? `在预算内，还剩 ${money(budget - result.total)}` : `超出预算 ${money(result.total - budget)}`}
                </p>
              </div>

              <div className="mt-5 space-y-4">
                {result.plans.map((plan) => (
                  <section key={plan.storeId} className="rounded-2xl border border-slate-200 p-4">
                    <div className="flex justify-between font-semibold">
                      <span>{plan.storeName}</span><span>{money(plan.total)}</span>
                    </div>
                    <ul className="mt-2 space-y-1 text-sm text-slate-600">
                      {plan.items.map((item) => (
                        <li key={item.productId} className="flex justify-between gap-3">
                          <span>{item.productName} × {item.quantity}</span><span>{money(item.lineTotal)}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 text-xs text-slate-500">
                      运费 {plan.shipping === 0 ? "免费（达到免运费门槛）" : money(plan.shipping)} · 税 {money(plan.tax)}
                    </p>
                  </section>
                ))}
              </div>
              <p className="mt-4 text-xs leading-5 text-slate-400">
                算法检查了 {result.combinationsChecked} 种商店组合。真实版本会通过官方或授权 API
                接入 Best Buy、eBay 等平台，并显示价格更新时间。
              </p>
            </>
          )}
        </aside>
      </section>

      <footer className="py-10 text-center text-sm text-slate-400">
        SmartBuy AI · Save more with AI · Demo MVP
      </footer>
    </main>
  );
}
