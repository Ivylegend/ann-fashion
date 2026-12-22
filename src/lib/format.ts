import type { Order, OrderItem, PublicSettings } from "./types";

export function money(amount: number, currency = "NGN") {
  try {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    // Unknown currency code typed in settings: fall back to a plain number
    return `${currency} ${amount.toLocaleString("en-NG")}`;
  }
}

/** Tidy a size the customer typed: "uk 16 " and "16" are the same size. */
export function normalizeSize(size: string) {
  return size.trim().replace(/\s+/g, " ").replace(/^uk\s*(?=\d)/i, "").slice(0, MAX_SIZE_LENGTH);
}
export const MAX_SIZE_LENGTH = 60;

/** Plain numbers are UK sizes; anything else (e.g. "Bust 38, waist 32") is shown as typed. */
export function sizeLabel(size: string) {
  return /^\d+$/.test(size) ? `UK ${size}` : size;
}

export function orderSummaryText(opts: {
  settings: PublicSettings;
  items: OrderItem[];
  total: number;
  code?: string;
  name?: string;
  phone?: string;
  city?: string;
  address?: string;
  notes?: string;
}) {
  const { settings, items, total } = opts;
  const lines = [
    `Hi ${settings.brandName}! I'd like to pre-order from the ${settings.collectionName}.`,
    "",
    ...(opts.code ? [`Order code: ${opts.code}`] : []),
    ...items.map((i) => `• ${i.qty} × ${i.name} (${sizeLabel(i.size)}) – ${money(i.price * i.qty, settings.currency)}`),
    `Total: ${money(total, settings.currency)}`,
    "",
    ...(opts.name ? [`Name: ${opts.name}`] : []),
    ...(opts.phone ? [`Phone: ${opts.phone}`] : []),
    ...(opts.city ? [`City: ${opts.city}`] : []),
    ...(opts.address ? [`Address: ${opts.address}`] : []),
    ...(opts.notes ? [`Notes: ${opts.notes}`] : []),
  ];
  return lines.join("\n");
}

/** WhatsApp chat with the shop, prefilled with a placed pre-order. */
export function orderWhatsappLink(settings: PublicSettings, order: Order) {
  const { items, total, code, name, phone, city, address, notes } = order;
  return whatsappLink(settings.whatsapp, orderSummaryText({ settings, items, total, code, name, phone, city, address, notes }));
}

export function whatsappLink(number: string, text: string) {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
