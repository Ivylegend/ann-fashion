"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, AtSign, Scissors, Ruler, MessageCircle, ShoppingBag } from "lucide-react";
import type { Order, OrderItem, Product, PublicSettings } from "@/lib/types";
import { money } from "@/lib/format";
import { Swatch } from "./Swatch";
import { ProductCard } from "./ProductCard";
import { OrderSection } from "./OrderSection";
import { Confirmation } from "./Confirmation";
import { MyOrders } from "./MyOrders";
import { Reveal, SectionLabel, ease } from "./ui";

export interface CartLine {
  productId: string;
  size: string;
  qty: number;
}

const CART_KEY = "alc-cart";
const CODES_KEY = "alc-order-codes";


export function Storefront({ settings, products }: { settings: PublicSettings; products: Product[] }) {
  const [cart, setCart] = useState<CartLine[]>([]);
  const [placed, setPlaced] = useState<Order | null>(null);
  const [codes, setCodes] = useState<string[]>([]);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from localStorage after mount
      setCart(JSON.parse(localStorage.getItem(CART_KEY) || "[]"));
      setCodes(JSON.parse(localStorage.getItem(CODES_KEY) || "[]"));
    } catch {}
  }, []);

  const saveCart = (next: CartLine[]) => {
    setCart(next);
    localStorage.setItem(CART_KEY, JSON.stringify(next));
  };

  const items: OrderItem[] = useMemo(
    () =>
      cart.flatMap((l) => {
        const p = products.find((p) => p.id === l.productId);
        return p ? [{ productId: p.id, name: p.name, size: l.size, qty: l.qty, price: p.price }] : [];
      }),
    [cart, products],
  );
  const count = items.reduce((s, i) => s + i.qty, 0);

  const add = (productId: string, size: string, qty: number) => {
    const existing = cart.find((l) => l.productId === productId && l.size === size);
    saveCart(
      existing
        ? cart.map((l) => (l === existing ? { ...l, qty: Math.min(20, l.qty + qty) } : l))
        : [...cart, { productId, size, qty }],
    );
  };
  const setQty = (index: number, qty: number) =>
    saveCart(qty <= 0 ? cart.filter((_, i) => i !== index) : cart.map((l, i) => (i === index ? { ...l, qty } : l)));

  const onPlaced = (order: Order) => {
    setPlaced(order);
    saveCart([]);
    if (!order.code) return; // sent on WhatsApp only, nothing saved to look up later
    const next = [order.code, ...codes.filter((c) => c !== order.code)].slice(0, 20);
    setCodes(next);
    localStorage.setItem(CODES_KEY, JSON.stringify(next));
  };

  const title = settings.collectionName.split(" ");

  return (
    <div className="flex min-h-screen flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-line/70 bg-cream/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <a href="#top" className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-denim font-display text-sm italic text-paper">AL</span>
            <span className="font-display text-lg leading-none tracking-tight">{settings.brandName}</span>
          </a>
          <nav className="hidden items-center gap-8 text-sm text-muted md:flex">
            <a href="#collection" className="hover:text-ink">Collection</a>
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#my-orders" className="hover:text-ink">My orders</a>
          </nav>
          <a
            href="#order"
            className="relative flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:bg-denim-deep"
          >
            <ShoppingBag className="h-4 w-4" />
            Your order
            <AnimatePresence>
              {count > 0 && (
                <motion.span
                  key={count}
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.4, opacity: 0 }}
                  className="grid h-5 min-w-5 place-items-center rounded-full bg-thread px-1 text-[11px] font-bold text-ink"
                >
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </a>
        </div>
      </header>

      {/* Hero */}
      <section id="top" className="relative mx-auto grid w-full max-w-6xl gap-12 px-5 pb-16 pt-14 md:grid-cols-[1.1fr_1fr] md:pt-20">
        <div>
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease }}
            className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-paper px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em]"
          >
            <span className={`h-2 w-2 rounded-full ${settings.preordersOpen ? "bg-emerald-600 animate-pulse" : "bg-muted"}`} />
            {settings.preordersOpen ? "Pre-orders open" : "Pre-orders closed"}
          </motion.div>

          <h1 className="font-display text-[clamp(3.5rem,11vw,8.5rem)] leading-[0.88] tracking-tight">
            {title.map((word, wi) => (
              <span key={wi} className="-mb-[0.18em] block overflow-hidden pb-[0.18em] pr-[0.05em]">
                <motion.span
                  className={`inline-block ${wi === 0 ? "italic text-denim" : ""}`}
                  initial={{ y: "105%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.9, delay: 0.1 + wi * 0.12, ease }}
                >
                  {word}
                </motion.span>
              </span>
            ))}
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4, ease }}
            className="mt-8 max-w-md text-lg leading-relaxed text-muted"
          >
            {settings.tagline}
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.55, ease }}
            className="mt-10 flex flex-wrap items-center gap-4"
          >
            <a
              href="#collection"
              className="group inline-flex items-center gap-2 rounded-full bg-denim px-6 py-3.5 font-medium text-paper shadow-lg shadow-denim/20 transition hover:bg-denim-deep"
            >
              Shop the collection
              <ArrowDown className="h-4 w-4 transition group-hover:translate-y-0.5" />
            </a>
            <span className="text-sm text-muted">
              From <strong className="text-ink">{money(Math.min(...products.map((p) => p.price)), settings.currency)}</strong>
            </span>
          </motion.div>
        </div>

        {/* Floating swatch stack */}
        <div className="relative hidden h-[460px] md:block">
          {products.slice(0, 3).map((p, i) => (
            <motion.div
              key={p.id}
              className="absolute"
              style={{ left: `${8 + i * 22}%`, top: `${i * 14}%`, zIndex: 3 - i }}
              initial={{ opacity: 0, y: 40, rotate: 0 }}
              animate={{ opacity: 1, y: [0, -10, 0], rotate: [-8, 4, -3][i] }}
              transition={{
                opacity: { duration: 0.8, delay: 0.3 + i * 0.15 },
                rotate: { duration: 1, delay: 0.3 + i * 0.15, ease },
                y: { duration: 6 + i, repeat: Infinity, ease: "easeInOut", delay: i * 0.6 },
              }}
            >
              <Swatch product={p} index={i} className="h-72 w-56 rounded-[1.4rem] shadow-2xl shadow-denim-deep/30" />
            </motion.div>
          ))}
        </div>
      </section>

      {/* Marquee */}
      <div className="overflow-hidden border-y border-line bg-denim-deep py-3 text-paper">
        <div className="marquee flex w-max gap-10 whitespace-nowrap font-display text-lg italic">
          {Array.from({ length: 2 }).flatMap((_, k) =>
            ["Cut & sewn by hand", "Small batches", `UK ${settings.sizes.join(" · ")}`, "Order on WhatsApp", "Made to order"].map((t) => (
              <span key={`${k}-${t}`} className="flex items-center gap-10">
                {t} <Scissors className="h-4 w-4 text-thread" />
              </span>
            )),
          )}
        </div>
      </div>

      {/* How it works */}
      <section id="how" className="mx-auto w-full max-w-6xl px-5 py-20">
        <SectionLabel>How pre-orders work</SectionLabel>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            { icon: Ruler, title: "Choose your size", body: `Pick UK ${listJoin(settings.sizes)}, or choose Other and type your own size or measurements.` },
            { icon: MessageCircle, title: "Order on WhatsApp", body: "Fill in your details and WhatsApp opens with your order written out. Press send and we take it from there." },
            { icon: Scissors, title: "We sew, you wear", body: "Production starts when pre-orders close. We message you when your piece is ready." },
          ].map((s, i) => (
            <Reveal key={s.title} delay={i * 0.1}>
              <div className="h-full rounded-3xl border border-line bg-paper p-7">
                <div className="flex items-center justify-between">
                  <s.icon className="h-6 w-6 text-denim" strokeWidth={1.6} />
                  <span className="font-display text-4xl italic text-line">0{i + 1}</span>
                </div>
                <h3 className="mt-8 font-display text-2xl">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Collection */}
      <section id="collection" className="mx-auto w-full max-w-6xl px-5 pb-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <SectionLabel>The pieces</SectionLabel>
            <h2 className="mt-3 font-display text-4xl md:text-5xl">{settings.collectionName}</h2>
          </div>
          <p className="max-w-xs text-sm text-muted">Prices are per piece. Pick a size and add as many as you like to one order.</p>
        </div>
        {!settings.preordersOpen && <ClosedNotice settings={settings} />}
        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {products.map((p, i) => (
            <Reveal key={p.id} delay={(i % 2) * 0.1}>
              <ProductCard product={p} index={i} settings={settings} onAdd={add} />
            </Reveal>
          ))}
        </div>
      </section>

      <OrderSection settings={settings} items={items} setQty={setQty} onPlaced={onPlaced} />

      <MyOrders codes={codes} settings={settings} refreshKey={placed?.code} />

      <footer className="mt-auto border-t border-line bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-8 text-sm text-muted">
          <span className="font-display text-base text-ink">{settings.brandName}</span>
          <a
            href={`https://instagram.com/${settings.instagram}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 hover:text-ink"
          >
            <AtSign className="h-4 w-4" /> @{settings.instagram}
          </a>
          <span>© {new Date().getFullYear()} · Handmade in Nigeria</span>
        </div>
      </footer>

      <Confirmation order={placed} settings={settings} onClose={() => setPlaced(null)} />
    </div>
  );
}

function ClosedNotice({ settings }: { settings: PublicSettings }) {
  return (
    <div className="mt-8 rounded-2xl border border-thread/40 bg-thread/10 p-5 text-sm leading-relaxed">
      <strong>Pre-orders are closed for now.</strong> Follow{" "}
      <a className="underline" href={`https://instagram.com/${settings.instagram}`} target="_blank" rel="noreferrer">
        @{settings.instagram}
      </a>{" "}
      for the next drop. You can still build an order below and send the summary to us on WhatsApp.
    </div>
  );
}

function listJoin(xs: string[]) {
  return xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;
}
