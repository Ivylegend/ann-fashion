import { readStore, updateStore, makeOrderCode, isAdmin } from "@/lib/store";
import type { Order, PaymentStatus, Product, Settings } from "@/lib/types";

const unauthorized = () => Response.json({ error: "Wrong passcode" }, { status: 401 });

export async function GET(req: Request) {
  if (!isAdmin(req)) return unauthorized();
  return Response.json(await readStore());
}

type Action =
  | { action: "setStatus"; code: string; status: PaymentStatus }
  | { action: "deleteOrder"; code: string }
  | { action: "addOrder"; order: Pick<Order, "name" | "phone" | "items" | "status"> & Partial<Order> }
  | { action: "saveSettings"; settings: Settings }
  | { action: "saveProducts"; products: Product[] };

export async function POST(req: Request) {
  if (!isAdmin(req)) return unauthorized();
  const body = (await req.json()) as Action;

  try {
    const data = await updateStore((data) => {
      switch (body.action) {
        case "setStatus": {
          const o = data.orders.find((o) => o.code === body.code);
          if (o) o.status = body.status;
          break;
        }
        case "deleteOrder":
          data.orders = data.orders.filter((o) => o.code !== body.code);
          break;
        case "addOrder": {
          const items = body.order.items.filter((i) => i.qty > 0);
          if (!body.order.name?.trim() || items.length === 0) throw new Error("Name and at least one piece are required.");
          data.orders.unshift({
            code: makeOrderCode(new Set(data.orders.map((o) => o.code)), "MAN"),
            name: body.order.name.trim(),
            phone: body.order.phone?.trim() ?? "",
            city: body.order.city ?? "",
            address: body.order.address ?? "",
            notes: body.order.notes,
            items,
            total: items.reduce((s, i) => s + i.price * i.qty, 0),
            status: body.order.status ?? "awaiting",
            source: "manual",
            createdAt: new Date().toISOString(),
          });
          break;
        }
        case "saveSettings":
          data.settings = body.settings;
          break;
        case "saveProducts":
          data.products = body.products;
          break;
        default:
          throw new Error("Unknown action");
      }
      return data;
    });
    return Response.json(data);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}
