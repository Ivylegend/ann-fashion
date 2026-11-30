"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, MessageCircle, X } from "lucide-react";
import type { Order, Settings } from "@/lib/types";
import { money, orderSummaryText, whatsappLink } from "@/lib/format";

export function Confirmation({ order, settings, onClose }: { order: Order | null; settings: Settings; onClose: () => void }) {
  return (
    <AnimatePresence>
      {order && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-3 backdrop-blur-sm sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal
            aria-labelledby="confirm-title"
            onClick={(e) => e.stopPropagation()}
            initial={{ y: 60, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", damping: 26, stiffness: 260 }}
            className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[2rem] bg-paper p-7 shadow-2xl"
          >
            <button onClick={onClose} aria-label="Close" className="absolute right-5 top-5 text-muted hover:text-ink">
              <X className="h-5 w-5" />
            </button>

            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", delay: 0.15, damping: 12 }}
              className="grid h-14 w-14 place-items-center rounded-full bg-emerald-700 text-paper"
            >
              <Check className="h-7 w-7" />
            </motion.div>
            <h2 id="confirm-title" className="mt-5 font-display text-3xl">
              Order received
            </h2>
            <p className="mt-2 text-muted">
              Thank you, {order.name.split(" ")[0]}. Send the total to the account below and put your order code as the
              transfer narration so we can match it.
            </p>

            <div className="mt-6 rounded-2xl bg-denim-deep p-5 text-paper twill">
              <div className="text-xs uppercase tracking-[0.18em] text-paper/60">Order code · use as narration</div>
              <div className="mt-1 flex items-center justify-between">
                <span className="font-mono text-3xl font-semibold tracking-wider">{order.code}</span>
                <CopyButton value={order.code} dark />
              </div>
            </div>

            <dl className="mt-4 divide-y divide-line rounded-2xl border border-line">
              <Row label="Amount" value={money(order.total, settings.currency)} copy={String(order.total)} strong />
              <Row label="Bank" value={settings.bank.bankName} />
              <Row label="Account name" value={settings.bank.accountName} />
              <Row label="Account number" value={settings.bank.accountNumber} copy={settings.bank.accountNumber} mono />
            </dl>

            <ul className="mt-5 space-y-1 text-sm text-muted">
              {order.items.map((i) => (
                <li key={`${i.productId}-${i.size}`}>
                  {i.qty} × {i.name}, UK {i.size}
                </li>
              ))}
            </ul>

            <a
              href={whatsappLink(
                settings.whatsapp,
                orderSummaryText({ settings, items: order.items, total: order.total, code: order.code, name: order.name }) +
                  "\n\nI've made the transfer.",
              )}
              target="_blank"
              rel="noreferrer"
              className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1f7a4d] font-medium text-paper"
            >
              <MessageCircle className="h-5 w-5" /> Send payment proof on WhatsApp
            </a>
            <p className="mt-3 text-center text-xs text-muted">This order is saved under “My orders” on this device.</p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Row({ label, value, copy, mono, strong }: { label: string; value: string; copy?: string; mono?: boolean; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`flex items-center gap-2 text-right ${mono ? "font-mono tracking-wide" : ""} ${strong ? "font-semibold" : ""}`}>
        {value}
        {copy && <CopyButton value={copy} />}
      </dd>
    </div>
  );
}

function CopyButton({ value, dark }: { value: string; dark?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      aria-label="Copy"
      onClick={() => {
        navigator.clipboard?.writeText(value);
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
      className={`grid h-8 w-8 place-items-center rounded-full transition ${dark ? "bg-white/10 hover:bg-white/20" : "bg-cream hover:bg-line"}`}
    >
      {done ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}
