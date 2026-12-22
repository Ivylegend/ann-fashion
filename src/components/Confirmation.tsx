"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Copy, MessageCircle, X } from "lucide-react";
import type { Order, PublicSettings } from "@/lib/types";
import { money, orderWhatsappLink, sizeLabel } from "@/lib/format";

export function Confirmation({ order, settings, onClose }: { order: Order | null; settings: PublicSettings; onClose: () => void }) {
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
              Almost done
            </h2>
            <p className="mt-2 text-muted">
              Thank you, {order.name.split(" ")[0]}. Press send in WhatsApp so we get your order, and we&apos;ll confirm
              everything with you there.
            </p>

            {order.code && (
              <div className="mt-6 rounded-2xl bg-denim-deep p-5 text-paper twill">
                <div className="text-xs uppercase tracking-[0.18em] text-paper/60">Order code</div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="font-mono text-3xl font-semibold tracking-wider">{order.code}</span>
                  <CopyButton value={order.code} />
                </div>
              </div>
            )}

            <ul className="mt-5 space-y-1 text-sm text-muted">
              {order.items.map((i) => (
                <li key={`${i.productId}-${i.size}`}>
                  {i.qty} × {i.name}, {sizeLabel(i.size)}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-baseline justify-between border-t border-line pt-4">
              <span className="text-sm text-muted">Total</span>
              <span className="font-display text-2xl">{money(order.total, settings.currency)}</span>
            </div>

            <a
              href={orderWhatsappLink(settings, order)}
              target="_blank"
              rel="noreferrer"
              className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#1f7a4d] font-medium text-paper"
            >
              <MessageCircle className="h-5 w-5" /> Send order on WhatsApp
            </a>
            <p className="mt-3 text-center text-xs text-muted">
              Tap above if WhatsApp didn&apos;t open.
              {order.code && " This order is saved under “My orders” on this device."}
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function CopyButton({ value }: { value: string }) {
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
      className="grid h-8 w-8 place-items-center rounded-full bg-white/10 transition hover:bg-white/20"
    >
      {done ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}
