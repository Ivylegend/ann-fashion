import type { OrderItem, Settings } from "./types";

export function money(amount: number, currency = "NGN") {
  try {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    // Unknown currency code typed in settings: fall back to a plain number
    return `${currency} ${amount.toLocaleString("en-NG")}`;
  }
}

export function orderSummaryText(opts: {
  settings: Settings;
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
    ...items.map((i) => `• ${i.qty} × ${i.name} (UK ${i.size}) – ${money(i.price * i.qty, settings.currency)}`),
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

export function whatsappLink(number: string, text: string) {
  return `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}
