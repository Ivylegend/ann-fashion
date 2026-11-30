"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Minus, Plus } from "lucide-react";
import type { Product, Settings } from "@/lib/types";
import { money } from "@/lib/format";
import { Swatch } from "./Swatch";

export function ProductCard({
  product,
  index,
  settings,
  onAdd,
}: {
  product: Product;
  index: number;
  settings: Settings;
  onAdd: (productId: string, size: string, qty: number) => void;
}) {
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [nudge, setNudge] = useState(false);

  const add = () => {
    if (!size) {
      setNudge(true);
      setTimeout(() => setNudge(false), 600);
      return;
    }
    onAdd(product.id, size, qty);
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  };

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[1.75rem] border border-line bg-paper">
      <div className="overflow-hidden p-2.5">
        <motion.div whileHover={{ scale: 1.02 }} transition={{ duration: 0.5 }}>
          <Swatch product={product} index={index} className="aspect-[4/3.4] w-full rounded-[1.3rem]" />
        </motion.div>
      </div>
      <div className="flex flex-1 flex-col p-6 pt-4">
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-display text-2xl leading-tight">{product.name}</h3>
          <span className="shrink-0 pt-1 font-semibold">{money(product.price, settings.currency)}</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted">{product.description}</p>

        <div className="mt-6 flex flex-wrap items-end gap-x-6 gap-y-4">
          <div>
            <span className="label">Size (UK)</span>
            <motion.div
              className="flex gap-2"
              animate={nudge ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
              transition={{ duration: 0.45 }}
            >
              {settings.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSize(s)}
                  aria-pressed={size === s}
                  className={`h-11 w-11 rounded-full border text-sm font-semibold transition ${
                    size === s
                      ? "border-denim bg-denim text-paper"
                      : nudge
                        ? "border-thread text-ink"
                        : "border-line hover:border-ink"
                  }`}
                >
                  {s}
                </button>
              ))}
            </motion.div>
          </div>
          <div>
            <span className="label">Qty</span>
            <div className="flex h-11 items-center rounded-full border border-line">
              <button type="button" aria-label="Decrease" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-11 w-10 place-items-center text-muted hover:text-ink">
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="w-6 text-center text-sm font-semibold tabular-nums">{qty}</span>
              <button type="button" aria-label="Increase" onClick={() => setQty((q) => Math.min(20, q + 1))} className="grid h-11 w-10 place-items-center text-muted hover:text-ink">
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={add}
          className={`relative mt-6 h-12 overflow-hidden rounded-full font-medium transition ${
            added ? "bg-emerald-700 text-paper" : "bg-ink text-paper hover:bg-denim-deep"
          }`}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={added ? "added" : nudge ? "pick" : "add"}
              initial={{ y: 18, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -18, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="flex items-center justify-center gap-2"
            >
              {added ? (
                <>
                  <Check className="h-4 w-4" /> Added to your order
                </>
              ) : nudge ? (
                "Pick a size first"
              ) : (
                `Add to order${size ? ` · UK ${size}` : ""}`
              )}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
    </article>
  );
}
