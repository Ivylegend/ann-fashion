import { readStore, updateStore, makeOrderCode } from "@/lib/store";
import { MAX_SIZE_LENGTH, normalizeSize } from "@/lib/format";
import type { Order, OrderItem, PublicOrder } from "@/lib/types";

/** A problem with the order itself, as opposed to one with saving it. */
class OrderError extends Error {}

const clean = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Look up a customer's own orders by the codes saved on their device. */
export async function GET(req: Request) {
  const codes = new URL(req.url).searchParams.get("codes")?.split(",").filter(Boolean).slice(0, 20) ?? [];
  const { orders } = await readStore();
  const out: PublicOrder[] = orders
    .filter((o) => codes.includes(o.code))
    .map(({ code, name, items, total, status, createdAt }) => ({ code, name, items, total, status, createdAt }));
  return Response.json(out);
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }

  const name = clean(body.name, 120);
  const phone = clean(body.phone, 40);
  const city = clean(body.city, 80);
  const address = clean(body.address, 400);
  if (!name || !phone || !city || !address) {
    return Response.json({ error: "Please fill in your name, phone, city and address." }, { status: 400 });
  }
  const rawItems = Array.isArray(body.items) ? body.items : [];

  try {
    const order = await updateStore((data) => {
      if (!data.settings.preordersOpen) throw new OrderError("Pre-orders are closed right now.");
      const items: OrderItem[] = [];
      for (const raw of rawItems.slice(0, 30)) {
        const r = raw as Record<string, unknown>;
        const product = data.products.find((p) => p.id === r.productId && p.active);
        // Any size is allowed: customers can type their own.
        const size = normalizeSize(clean(r.size, MAX_SIZE_LENGTH));
        const qty = Math.floor(Number(r.qty));
        if (!product || !size || !(qty >= 1 && qty <= 20)) continue;
        // Price always comes from the server, never the browser.
        items.push({ productId: product.id, name: product.name, size, qty, price: product.price });
      }
      if (items.length === 0) throw new OrderError("Your order is empty.");

      const order: Order = {
        code: makeOrderCode(new Set(data.orders.map((o) => o.code))),
        name,
        phone,
        email: clean(body.email, 120) || undefined,
        city,
        address,
        notes: clean(body.notes, 600) || undefined,
        items,
        total: items.reduce((s, i) => s + i.price * i.qty, 0),
        status: "awaiting",
        source: "web",
        createdAt: new Date().toISOString(),
      };
      data.orders.unshift(order);
      return order;
    });
    return Response.json(order, { status: 201 });
  } catch (e) {
    if (e instanceof OrderError) return Response.json({ error: e.message }, { status: 400 });
    // 503 tells the storefront to carry on over WhatsApp without an order code.
    console.error("Could not save order:", e);
    return Response.json({ error: (e as Error).message }, { status: 503 });
  }
}
