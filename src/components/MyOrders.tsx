"use client";

import { useEffect, useState } from "react";
import type { PublicOrder, PublicSettings } from "@/lib/types";
import { formatDate, money, sizeLabel } from "@/lib/format";
import { Reveal, SectionLabel } from "./ui";

const STATUS = {
  awaiting: { label: "Order received", cls: "bg-thread/15 text-[#8a5a1c]" },
  paid: { label: "Confirmed · in production queue", cls: "bg-emerald-700/10 text-emerald-800" },
  cancelled: { label: "Cancelled", cls: "bg-line text-muted" },
};

export function MyOrders({ codes, settings, refreshKey }: { codes: string[]; settings: PublicSettings; refreshKey?: string }) {
  const [orders, setOrders] = useState<PublicOrder[]>([]);

  useEffect(() => {
    if (codes.length === 0) return;
    fetch(`/api/orders?codes=${codes.join(",")}`)
      .then((r) => r.json())
      .then(setOrders)
      .catch(() => {});
  }, [codes, refreshKey]);

  if (codes.length === 0 || orders.length === 0) return null;

  return (
    <section id="my-orders" className="mx-auto w-full max-w-6xl px-5 py-20">
      <SectionLabel>Saved on this device</SectionLabel>
      <h2 className="mt-3 font-display text-4xl">My orders</h2>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {orders.map((o) => (
          <Reveal key={o.code}>
            <div className="rounded-3xl border border-line bg-paper p-6">
              <div className="flex items-center justify-between gap-3">
                <span className="font-mono text-lg font-semibold tracking-wider">{o.code}</span>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS[o.status].cls}`}>{STATUS[o.status].label}</span>
              </div>
              <ul className="mt-4 space-y-1 text-sm text-muted">
                {o.items.map((i) => (
                  <li key={`${i.productId}-${i.size}`}>
                    {i.qty} × {i.name}, {sizeLabel(i.size)}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm">
                <span className="text-muted">{formatDate(o.createdAt)}</span>
                <span className="font-semibold">{money(o.total, settings.currency)}</span>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
