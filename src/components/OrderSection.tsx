"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, MessageCircle, Minus, Plus, X } from "lucide-react";
import type { Order, OrderItem, PublicSettings } from "@/lib/types";
import { money, orderSummaryText, orderWhatsappLink, sizeLabel, whatsappLink } from "@/lib/format";
import { SectionLabel } from "./ui";

const empty = { name: "", phone: "", email: "", city: "", address: "", notes: "" };

export function OrderSection({
  settings,
  items,
  setQty,
  onPlaced,
}: {
  settings: PublicSettings;
  items: OrderItem[];
  setQty: (index: number, qty: number) => void;
  onPlaced: (o: Order) => void;
}) {
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [failed, setFailed] = useState(false);
  const total = items.reduce((s, i) => s + i.price * i.qty, 0);
  const open = settings.preordersOpen;

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setFailed(false);
    if (items.length === 0) return setError("Add at least one piece to your order first.");
    if (!open) return;
    setBusy(true);
    // Open the tab during the click: browsers block pop-ups opened after the request finishes.
    const chat = window.open("", "_blank");
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, items: items.map(({ productId, size, qty }) => ({ productId, size, qty })) }),
      });
      let order: Order;
      if (res.status >= 500) {
        // Couldn't be saved, but the order can still reach the shop on WhatsApp.
        order = { ...form, code: "", items, total, status: "awaiting", source: "web", createdAt: new Date().toISOString() };
      } else {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Something went wrong");
        order = data as Order;
      }
      if (chat) {
        chat.opener = null;
        chat.location.href = orderWhatsappLink(settings, order);
      }
      onPlaced(order);
      setForm(empty);
    } catch (err) {
      chat?.close();
      setError((err as Error).message);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const waText = orderSummaryText({ settings, items, total, ...form });

  return (
    <section id="order" className="border-t border-line bg-paper/60">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-20 lg:grid-cols-[1fr_1.15fr]">
        {/* Summary */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <SectionLabel>Your order</SectionLabel>
          <h2 className="mt-3 font-display text-4xl md:text-5xl">Review &amp; reserve</h2>

          <div className="mt-8 rounded-3xl bg-denim-deep p-6 text-paper twill">
            {items.length === 0 ? (
              <p className="py-10 text-center text-paper/70">
                Nothing here yet.{" "}
                <a href="#collection" className="underline underline-offset-4">
                  Browse the pieces
                </a>
              </p>
            ) : (
              <ul className="divide-y divide-white/10">
                <AnimatePresence initial={false}>
                  {items.map((it, i) => (
                    <motion.li
                      key={`${it.productId}-${it.size}`}
                      layout
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="flex items-center gap-4 py-4">
                        <div className="flex-1">
                          <div className="font-medium">{it.name}</div>
                          <div className="text-sm text-paper/60">
                            {sizeLabel(it.size)} · {money(it.price, settings.currency)}
                          </div>
                        </div>
                        <div className="flex items-center rounded-full border border-white/20">
                          <button type="button" aria-label="Decrease" onClick={() => setQty(i, it.qty - 1)} className="grid h-8 w-8 place-items-center">
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center text-sm tabular-nums">{it.qty}</span>
                          <button type="button" aria-label="Increase" onClick={() => setQty(i, Math.min(20, it.qty + 1))} className="grid h-8 w-8 place-items-center">
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <button type="button" aria-label="Remove" onClick={() => setQty(i, 0)} className="text-paper/50 hover:text-paper">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
            <div className="mt-2 flex items-baseline justify-between border-t border-dashed border-thread/60 pt-5">
              <span className="text-sm uppercase tracking-[0.16em] text-paper/70">Total</span>
              <motion.span key={total} initial={{ opacity: 0.4, y: 4 }} animate={{ opacity: 1, y: 0 }} className="font-display text-3xl">
                {money(total, settings.currency)}
              </motion.span>
            </div>
          </div>
          <p className="mt-4 text-sm text-muted">{settings.deliveryNote}</p>
        </div>

        {/* Form */}
        <form onSubmit={submit} className="rounded-3xl border border-line bg-paper p-6 md:p-8">
          {!open && (
            <div className="mb-6 rounded-2xl bg-thread/10 p-4 text-sm leading-relaxed">
              Pre-orders are closed, so we can&apos;t take new orders right now. Fill this in and send the summary to us on WhatsApp
              and we&apos;ll keep you first in line.
            </div>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Full name" className="sm:col-span-2">
              <input required className="field" value={form.name} onChange={set("name")} autoComplete="name" />
            </Field>
            <Field label="Phone / WhatsApp">
              <input required className="field" type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" />
            </Field>
            <Field label="Email (optional)">
              <input className="field" type="email" value={form.email} onChange={set("email")} autoComplete="email" />
            </Field>
            <Field label="City" className="sm:col-span-2">
              <input required className="field" value={form.city} onChange={set("city")} autoComplete="address-level2" />
            </Field>
            <Field label="Delivery address" className="sm:col-span-2">
              <textarea required rows={2} className="field resize-none" value={form.address} onChange={set("address")} autoComplete="street-address" />
            </Field>
            <Field label="Notes (optional)" className="sm:col-span-2">
              <textarea rows={2} className="field resize-none" placeholder="Height, fit preferences, anything we should know" value={form.notes} onChange={set("notes")} />
            </Field>
          </div>

          <AnimatePresence>
            {error && (
              <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-5 text-sm text-red-700">
                {error}
                {failed && (
                  <>
                    {" "}
                    <a href={whatsappLink(settings.whatsapp, waText)} target="_blank" rel="noreferrer" className="font-medium underline">
                      Send your order on WhatsApp instead
                    </a>
                  </>
                )}
              </motion.p>
            )}
          </AnimatePresence>

          {open ? (
            <button
              type="submit"
              disabled={busy}
              className="mt-7 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-denim text-base font-medium text-paper shadow-lg shadow-denim/20 transition hover:bg-denim-deep disabled:opacity-60"
            >
              {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <>Place pre-order · {money(total, settings.currency)}</>}
            </button>
          ) : (
            <a
              href={whatsappLink(settings.whatsapp, waText)}
              target="_blank"
              rel="noreferrer"
              aria-disabled={items.length === 0}
              className={`mt-7 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-[#1f7a4d] font-medium text-paper ${
                items.length === 0 ? "pointer-events-none opacity-50" : ""
              }`}
            >
              <MessageCircle className="h-5 w-5" /> Send summary on WhatsApp
            </a>
          )}
          <p className="mt-4 text-center text-xs text-muted">
            WhatsApp opens with your order written out. Just press send.
          </p>
        </form>
      </div>
    </section>
  );
}

function Field({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <label className={className}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}
