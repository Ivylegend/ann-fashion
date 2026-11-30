"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, ExternalLink, Loader2, Lock, LogOut, Plus, Search, Trash2 } from "lucide-react";
import type { Order, OrderItem, PaymentStatus, Product, Settings, StoreData } from "@/lib/types";
import { formatDate, money } from "@/lib/format";

const KEY = "alc-admin-key";
const TABS = ["Production", "Orders", "Add order", "Prices & settings"] as const;
type Tab = (typeof TABS)[number];

const STATUS_STYLE: Record<PaymentStatus, string> = {
  awaiting: "bg-thread/15 text-[#8a5a1c]",
  paid: "bg-emerald-700/10 text-emerald-800",
  cancelled: "bg-line text-muted",
};
const STATUS_LABEL: Record<PaymentStatus, string> = { awaiting: "Awaiting", paid: "Paid", cancelled: "Cancelled" };

export function AdminDashboard() {
  const [key, setKey] = useState<string | null>(null);
  const [data, setData] = useState<StoreData | null>(null);
  const [tab, setTab] = useState<Tab>("Production");
  const [toast, setToast] = useState("");

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  };

  const load = useCallback(async (k: string) => {
    const res = await fetch("/api/admin", { headers: { "x-admin-key": k } });
    if (!res.ok) throw new Error("Wrong passcode");
    setData(await res.json());
    setKey(k);
    sessionStorage.setItem(KEY, k);
  }, []);

  useEffect(() => {
    const saved = sessionStorage.getItem(KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- restore session after mount
    if (saved) load(saved).catch(() => sessionStorage.removeItem(KEY));
  }, [load]);

  const act = async (body: object, msg?: string) => {
    const res = await fetch("/api/admin", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-admin-key": key! },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) {
      flash(json.error || "Something went wrong");
      return false;
    }
    setData(json);
    if (msg) flash(msg);
    return true;
  };

  if (!key || !data) return <Login onLogin={load} />;

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-muted">Owner view</div>
            <h1 className="font-display text-2xl">Orders and production</h1>
          </div>
          <div className="flex items-center gap-2">
            <a href="/" target="_blank" className="flex items-center gap-1.5 rounded-full border border-line px-3 py-2 text-sm hover:bg-cream">
              <ExternalLink className="h-4 w-4" /> View shop
            </a>
            <button
              onClick={() => {
                sessionStorage.removeItem(KEY);
                setKey(null);
                setData(null);
              }}
              className="flex items-center gap-1.5 rounded-full border border-line px-3 py-2 text-sm hover:bg-cream"
            >
              <LogOut className="h-4 w-4" /> Lock
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-5">
          {TABS.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`relative whitespace-nowrap px-4 py-3 text-sm font-medium ${tab === t ? "text-ink" : "text-muted hover:text-ink"}`}>
              {t}
              {tab === t && <motion.span layoutId="tab" className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-denim" />}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10">
        <AnimatePresence mode="wait">
          <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
            {tab === "Production" && <Production data={data} />}
            {tab === "Orders" && <Orders data={data} act={act} />}
            {tab === "Add order" && <AddOrder data={data} act={act} onDone={() => setTab("Orders")} />}
            {tab === "Prices & settings" && <SettingsPanel data={data} act={act} />}
          </motion.div>
        </AnimatePresence>
      </main>

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-ink px-5 py-3 text-sm text-paper shadow-xl"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------------- Login ---------------- */

function Login({ onLogin }: { onLogin: (k: string) => Promise<void> }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex min-h-screen items-center justify-center px-5">
      <motion.form
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError(false);
          await onLogin(value).catch(() => setError(true));
          setBusy(false);
        }}
        className="w-full max-w-sm rounded-3xl border border-line bg-paper p-8"
      >
        <div className="grid h-12 w-12 place-items-center rounded-full bg-denim text-paper">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="mt-5 font-display text-3xl">Owner view</h1>
        <p className="mt-1 text-sm text-muted">Enter your passcode to see orders.</p>
        <input type="password" autoFocus className="field mt-6" placeholder="Passcode" value={value} onChange={(e) => setValue(e.target.value)} />
        {error && <p className="mt-2 text-sm text-red-700">That passcode didn&apos;t work.</p>}
        <button disabled={busy} className="mt-5 flex h-12 w-full items-center justify-center rounded-full bg-ink font-medium text-paper disabled:opacity-60">
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : "Unlock"}
        </button>
      </motion.form>
    </div>
  );
}

/* ---------------- Production ---------------- */

function Production({ data }: { data: StoreData }) {
  const [mode, setMode] = useState<"paid" | "all">("all");
  const { settings, products, orders } = data;
  const counted = orders.filter((o) => (mode === "paid" ? o.status === "paid" : o.status !== "cancelled"));

  const matrix = useMemo(() => {
    const m: Record<string, Record<string, number>> = {};
    for (const o of counted) for (const i of o.items) {
      m[i.productId] ??= {};
      m[i.productId][i.size] = (m[i.productId][i.size] ?? 0) + i.qty;
    }
    return m;
  }, [counted]);

  // Include products that were ordered but later removed from the catalogue
  const rows: { id: string; name: string }[] = [
    ...products.map((p) => ({ id: p.id, name: p.name })),
    ...Object.keys(matrix)
      .filter((id) => !products.some((p) => p.id === id))
      .map((id) => ({ id, name: orders.flatMap((o) => o.items).find((i) => i.productId === id)?.name ?? id })),
  ];
  const sizes = [...new Set([...settings.sizes, ...Object.values(matrix).flatMap((r) => Object.keys(r))])];
  const totalPieces = Object.values(matrix).reduce((s, r) => s + Object.values(r).reduce((a, b) => a + b, 0), 0);
  const max = Math.max(1, ...Object.values(matrix).flatMap((r) => Object.values(r)));

  const live = orders.filter((o) => o.status !== "cancelled");
  const paid = orders.filter((o) => o.status === "paid");
  const sum = (os: Order[]) => os.reduce((s, o) => s + o.total, 0);

  return (
    <div className="space-y-10">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Orders" value={String(live.length)} sub={`${paid.length} paid`} />
        <Stat label="Pieces to make" value={String(totalPieces)} sub={mode === "paid" ? "paid orders only" : "all active orders"} />
        <Stat label="Paid" value={money(sum(paid), settings.currency)} />
        <Stat label="Still to collect" value={money(sum(live) - sum(paid), settings.currency)} />
      </div>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-3xl">What to produce</h2>
          <div className="flex rounded-full border border-line bg-paper p-1 text-sm">
            {(["all", "paid"] as const).map((m) => (
              <button key={m} onClick={() => setMode(m)} className={`relative rounded-full px-4 py-1.5 ${mode === m ? "text-paper" : "text-muted"}`}>
                {mode === m && <motion.span layoutId="mode" className="absolute inset-0 rounded-full bg-denim" />}
                <span className="relative">{m === "all" ? "All active orders" : "Paid only"}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6 overflow-x-auto rounded-3xl border border-line bg-paper">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-[0.14em] text-muted">
                <th className="px-5 py-4 font-semibold">Piece</th>
                {sizes.map((s) => (
                  <th key={s} className="px-4 py-4 text-center font-semibold">UK {s}</th>
                ))}
                <th className="px-5 py-4 text-right font-semibold">Count</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const row = matrix[r.id] ?? {};
                const total = Object.values(row).reduce((a, b) => a + b, 0);
                return (
                  <tr key={r.id} className="border-b border-line/60 last:border-0">
                    <td className="px-5 py-4 font-medium">{r.name}</td>
                    {sizes.map((s) => {
                      const n = row[s] ?? 0;
                      return (
                        <td key={s} className="px-4 py-3 text-center">
                          <div className="relative mx-auto grid h-10 w-14 place-items-center overflow-hidden rounded-lg bg-cream">
                            <motion.div
                              className="absolute inset-x-0 bottom-0 bg-denim/30"
                              initial={{ height: 0 }}
                              animate={{ height: `${(n / max) * 100}%` }}
                              transition={{ duration: 0.6 }}
                            />
                            <span className={`relative tabular-nums ${n ? "font-semibold" : "text-muted/50"}`}>{n}</span>
                          </div>
                        </td>
                      );
                    })}
                    <td className="px-5 py-4 text-right font-display text-xl tabular-nums">{total}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-line bg-cream/60 font-semibold">
                <td className="px-5 py-4">Total</td>
                {sizes.map((s) => (
                  <td key={s} className="px-4 py-4 text-center tabular-nums">
                    {Object.values(matrix).reduce((a, r) => a + (r[s] ?? 0), 0)}
                  </td>
                ))}
                <td className="px-5 py-4 text-right font-display text-xl tabular-nums">{totalPieces}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-3xl border border-line bg-paper p-5">
      <div className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">{label}</div>
      <div className="mt-2 font-display text-3xl">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted">{sub}</div>}
    </div>
  );
}

/* ---------------- Orders ---------------- */

type Act = (body: object, msg?: string) => Promise<boolean>;

function Orders({ data, act }: { data: StoreData; act: Act }) {
  const [filter, setFilter] = useState<PaymentStatus | "all">("all");
  const [q, setQ] = useState("");
  const list = data.orders.filter(
    (o) =>
      (filter === "all" || o.status === filter) &&
      (!q || `${o.code} ${o.name} ${o.phone} ${o.city}`.toLowerCase().includes(q.toLowerCase())),
  );

  const exportCsv = () => {
    const rows = [
      ["Code", "Date", "Name", "Phone", "Email", "City", "Address", "Items", "Total", "Status", "Source", "Notes"],
      ...data.orders.map((o) => [
        o.code,
        formatDate(o.createdAt),
        o.name,
        o.phone,
        o.email ?? "",
        o.city,
        o.address,
        o.items.map((i) => `${i.qty}x ${i.name} UK${i.size}`).join("; "),
        String(o.total),
        o.status,
        o.source,
        o.notes ?? "",
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-3xl">Orders</h2>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input className="field !rounded-full !py-2 pl-9 text-sm" placeholder="Search code, name, phone" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <button onClick={exportCsv} className="flex items-center gap-1.5 rounded-full border border-line bg-paper px-4 py-2 text-sm hover:bg-cream">
            <Download className="h-4 w-4" /> CSV
          </button>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {(["all", "awaiting", "paid", "cancelled"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-4 py-1.5 text-sm ${filter === f ? "border-ink bg-ink text-paper" : "border-line bg-paper text-muted hover:text-ink"}`}
          >
            {f === "all" ? "All" : STATUS_LABEL[f]} ({f === "all" ? data.orders.length : data.orders.filter((o) => o.status === f).length})
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {list.length === 0 && <p className="rounded-3xl border border-dashed border-line p-10 text-center text-muted">No orders here yet.</p>}
        <AnimatePresence initial={false}>
          {list.map((o) => (
            <motion.div key={o.code} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, x: -20 }} className="rounded-2xl border border-line bg-paper p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-semibold tracking-wider">{o.code}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[o.status]}`}>{STATUS_LABEL[o.status]}</span>
                    {o.source === "manual" && <span className="rounded-full bg-cream px-2.5 py-0.5 text-xs text-muted">Manual</span>}
                  </div>
                  <div className="mt-1.5 font-medium">{o.name}</div>
                  <div className="text-sm text-muted">
                    {o.phone && (
                      <a className="underline-offset-2 hover:underline" href={`https://wa.me/${o.phone.replace(/\D/g, "").replace(/^0/, "234")}`} target="_blank" rel="noreferrer">
                        {o.phone}
                      </a>
                    )}
                    {o.city && ` · ${o.city}`} · {formatDate(o.createdAt)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-display text-2xl">{money(o.total, data.settings.currency)}</div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {o.items.map((i) => (
                  <span key={`${i.productId}-${i.size}`} className="rounded-full bg-cream px-3 py-1 text-xs">
                    {i.qty} × {i.name} · UK {i.size}
                  </span>
                ))}
              </div>
              {(o.address || o.notes) && (
                <p className="mt-3 text-sm text-muted">
                  {o.address}
                  {o.notes && <span className="block italic">“{o.notes}”</span>}
                </p>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                {(["awaiting", "paid", "cancelled"] as const).map((s) => (
                  <button
                    key={s}
                    disabled={o.status === s}
                    onClick={() => act({ action: "setStatus", code: o.code, status: s }, `${o.code} marked ${STATUS_LABEL[s].toLowerCase()}`)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${o.status === s ? STATUS_STYLE[s] : "border border-line hover:bg-cream"}`}
                  >
                    {s === "paid" ? "Mark paid" : s === "awaiting" ? "Awaiting" : "Cancel"}
                  </button>
                ))}
                <button
                  onClick={() => confirm(`Delete order ${o.code}? This can't be undone.`) && act({ action: "deleteOrder", code: o.code }, "Order deleted")}
                  className="ml-auto grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-red-50 hover:text-red-700"
                  aria-label="Delete order"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ---------------- Add order ---------------- */

function AddOrder({ data, act, onDone }: { data: StoreData; act: Act; onDone: () => void }) {
  const { products, settings } = data;
  const blankLine = () => ({ productId: products[0]?.id ?? "", size: settings.sizes[0] ?? "", qty: 1 });
  const [form, setForm] = useState({ name: "", phone: "", city: "", address: "", notes: "", status: "paid" as PaymentStatus });
  const [lines, setLines] = useState([blankLine()]);
  const items: OrderItem[] = lines.flatMap((l) => {
    const p = products.find((p) => p.id === l.productId);
    return p ? [{ productId: p.id, name: p.name, size: l.size, qty: l.qty, price: p.price }] : [];
  });
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (await act({ action: "addOrder", order: { ...form, items } }, "Order added")) onDone();
      }}
      className="max-w-3xl"
    >
      <h2 className="font-display text-3xl">Add an order manually</h2>
      <p className="mt-1 text-muted">For orders that come in by WhatsApp, DM or in person, so they count towards production.</p>

      <div className="mt-8 grid gap-5 rounded-3xl border border-line bg-paper p-6 sm:grid-cols-2">
        <label>
          <span className="label">Customer name</span>
          <input required className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label>
          <span className="label">Phone</span>
          <input className="field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </label>
        <label>
          <span className="label">City</span>
          <input className="field" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
        </label>
        <label>
          <span className="label">Payment</span>
          <select className="field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as PaymentStatus })}>
            <option value="paid">Paid</option>
            <option value="awaiting">Awaiting payment</option>
          </select>
        </label>
        <label className="sm:col-span-2">
          <span className="label">Address / notes</span>
          <input className="field" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        </label>

        <div className="sm:col-span-2">
          <span className="label">Pieces</span>
          <div className="space-y-3">
            {lines.map((l, idx) => (
              <div key={idx} className="grid grid-cols-[1fr_90px_80px_36px] gap-2">
                <select className="field" value={l.productId} onChange={(e) => setLines(lines.map((x, i) => (i === idx ? { ...x, productId: e.target.value } : x)))}>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <select className="field" value={l.size} onChange={(e) => setLines(lines.map((x, i) => (i === idx ? { ...x, size: e.target.value } : x)))}>
                  {settings.sizes.map((s) => (
                    <option key={s} value={s}>UK {s}</option>
                  ))}
                </select>
                <input type="number" min={1} max={50} className="field" value={l.qty} onChange={(e) => setLines(lines.map((x, i) => (i === idx ? { ...x, qty: Math.max(1, Number(e.target.value)) } : x)))} />
                <button type="button" aria-label="Remove line" disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, i) => i !== idx))} className="grid place-items-center text-muted hover:text-red-700 disabled:opacity-30">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setLines([...lines, blankLine()])} className="mt-3 flex items-center gap-1.5 text-sm font-medium text-denim">
            <Plus className="h-4 w-4" /> Add another piece
          </button>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between">
        <span className="text-muted">
          Total <strong className="ml-2 font-display text-2xl text-ink">{money(total, settings.currency)}</strong>
        </span>
        <button className="rounded-full bg-denim px-6 py-3 font-medium text-paper hover:bg-denim-deep">Add order</button>
      </div>
    </form>
  );
}

/* ---------------- Settings ---------------- */

function SettingsPanel({ data, act }: { data: StoreData; act: Act }) {
  const [s, setS] = useState<Settings>(data.settings);
  const [products, setProducts] = useState<Product[]>(data.products);
  const [sizesText, setSizesText] = useState(data.settings.sizes.join(", "));
  const upd = (i: number, patch: Partial<Product>) => setProducts(products.map((p, j) => (j === i ? { ...p, ...patch } : p)));

  return (
    <div className="space-y-12">
      {/* Products */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-3xl">Pieces &amp; prices</h2>
          <button
            onClick={() => act({ action: "saveProducts", products }, "Pieces saved")}
            className="rounded-full bg-denim px-5 py-2.5 text-sm font-medium text-paper hover:bg-denim-deep"
          >
            Save pieces
          </button>
        </div>
        <div className="mt-6 space-y-3">
          {products.map((p, i) => (
            <div key={p.id} className="grid gap-3 rounded-2xl border border-line bg-paper p-4 md:grid-cols-[auto_1.2fr_140px_1.6fr_auto] md:items-center">
              <input type="color" aria-label="Swatch colour" value={p.tone} onChange={(e) => upd(i, { tone: e.target.value })} className="h-11 w-11 cursor-pointer rounded-lg border border-line" />
              <input className="field" value={p.name} onChange={(e) => upd(i, { name: e.target.value })} placeholder="Name" />
              <input className="field" type="number" min={0} value={p.price} onChange={(e) => upd(i, { price: Number(e.target.value) })} placeholder="Price" />
              <input className="field" value={p.description} onChange={(e) => upd(i, { description: e.target.value })} placeholder="Description" />
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={p.active} onChange={(e) => upd(i, { active: e.target.checked })} className="h-4 w-4 accent-[var(--denim)]" />
                  Live
                </label>
                <button onClick={() => setProducts(products.filter((_, j) => j !== i))} aria-label="Remove piece" className="text-muted hover:text-red-700">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <input className="field md:col-span-5 text-sm" value={p.image ?? ""} onChange={(e) => upd(i, { image: e.target.value || undefined })} placeholder="Photo path, e.g. /products/jacket.jpg (optional)" />
            </div>
          ))}
          <button
            onClick={() =>
              setProducts([...products, { id: `piece-${Date.now().toString(36)}`, name: "New piece", description: "", price: 0, tone: "#3b5a80", active: false }])
            }
            className="flex items-center gap-1.5 text-sm font-medium text-denim"
          >
            <Plus className="h-4 w-4" /> Add a piece
          </button>
        </div>
      </section>

      {/* Settings */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-3xl">Shop settings</h2>
          <button
            onClick={() =>
              act({ action: "saveSettings", settings: { ...s, sizes: sizesText.split(",").map((x) => x.trim()).filter(Boolean) } }, "Settings saved")
            }
            className="rounded-full bg-denim px-5 py-2.5 text-sm font-medium text-paper hover:bg-denim-deep"
          >
            Save settings
          </button>
        </div>

        <div className="mt-6 grid gap-5 rounded-3xl border border-line bg-paper p-6 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-2xl bg-cream p-4 sm:col-span-2">
            <div>
              <div className="font-medium">Pre-orders {s.preordersOpen ? "open" : "closed"}</div>
              <div className="text-sm text-muted">When closed, customers can only send their order summary on WhatsApp.</div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={s.preordersOpen}
              onClick={() => setS({ ...s, preordersOpen: !s.preordersOpen })}
              className={`relative h-8 w-14 shrink-0 rounded-full transition ${s.preordersOpen ? "bg-emerald-700" : "bg-line"}`}
            >
              <motion.span layout className={`absolute top-1 h-6 w-6 rounded-full bg-paper shadow ${s.preordersOpen ? "right-1" : "left-1"}`} />
            </button>
          </div>
          <TextField label="Collection name" value={s.collectionName} onChange={(v) => setS({ ...s, collectionName: v })} />
          <TextField label="Sizes (comma separated)" value={sizesText} onChange={setSizesText} />
          <TextField label="Tagline" className="sm:col-span-2" value={s.tagline} onChange={(v) => setS({ ...s, tagline: v })} />
          <TextField label="Bank" value={s.bank.bankName} onChange={(v) => setS({ ...s, bank: { ...s.bank, bankName: v } })} />
          <TextField label="Account name" value={s.bank.accountName} onChange={(v) => setS({ ...s, bank: { ...s.bank, accountName: v } })} />
          <TextField label="Account number" value={s.bank.accountNumber} onChange={(v) => setS({ ...s, bank: { ...s.bank, accountNumber: v } })} />
          <TextField label="WhatsApp number (with country code)" value={s.whatsapp} onChange={(v) => setS({ ...s, whatsapp: v })} />
          <TextField label="Instagram handle" value={s.instagram} onChange={(v) => setS({ ...s, instagram: v.replace(/^@/, "") })} />
          <TextField label="Currency code" value={s.currency} onChange={(v) => setS({ ...s, currency: v.toUpperCase() })} />
          <TextField label="Delivery note" className="sm:col-span-2" value={s.deliveryNote} onChange={(v) => setS({ ...s, deliveryNote: v })} />
        </div>
      </section>
    </div>
  );
}

function TextField({ label, value, onChange, className = "" }: { label: string; value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <label className={className}>
      <span className="label">{label}</span>
      <input className="field" value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
