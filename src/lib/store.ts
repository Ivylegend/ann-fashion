import "server-only";
import { promises as fs } from "fs";
import path from "path";
import type { StoreData } from "./types";

/**
 * Simple JSON-file store. Fine for local use and a single small server.
 * Swap this module for a real database (Supabase, Postgres, etc.) before
 * deploying to a serverless host, where the file system is not persistent.
 */
const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

const seed: StoreData = {
  settings: {
    brandName: "Ann Levi Creations",
    collectionName: "Jael Collection",
    tagline:
      "Denim pieces cut and sewn by hand in small batches. Pick your size, pay by transfer, and we start sewing once pre-orders close.",
    preordersOpen: true,
    closesAt: "",
    sizes: ["10", "12", "14"],
    currency: "NGN",
    bank: {
      bankName: "Opay",
      accountName: "Ann Levi Creations",
      accountNumber: "0000000000",
    },
    whatsapp: "2340000000000",
    instagram: "annlevicreations",
    deliveryNote: "Delivery fee is confirmed on WhatsApp once your piece is ready.",
  },
  products: [
    {
      id: "jael-jacket",
      image: "/products/jacket.jpg",
      name: "Jael Cropped Jacket",
      description: "Boxy cropped denim jacket with raw hem and tonal stitching.",
      price: 45000,
      tone: "#3b5a80",
      active: true,
    },
    {
      id: "jael-wide-leg",
      image: "/products/wide-leg.jpg",
      name: "Jael Wide-Leg Jeans",
      description: "High-rise, full-length wide leg with a clean front seam.",
      price: 38000,
      tone: "#24364f",
      active: true,
    },
    {
      id: "jael-maxi-skirt",
      image: "/products/maxi-skirt.jpg",
      name: "Jael Maxi Skirt",
      description: "Floor-length denim skirt with a back slit and patch pockets.",
      price: 32000,
      tone: "#5b7ca3",
      active: true,
    },
    {
      id: "jael-corset",
      image: "/products/corset.jpg",
      name: "Jael Corset Top",
      description: "Structured denim corset with boning and a lace-up back.",
      price: 28000,
      tone: "#7f9bbd",
      active: true,
    },
  ],
  orders: [],
};

let queue: Promise<unknown> = Promise.resolve();

/** Serialise writes so two orders landing at once don't clobber each other. */
function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

export async function readStore(): Promise<StoreData> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(raw) as StoreData;
  } catch {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(seed, null, 2));
    return structuredClone(seed);
  }
}

export function updateStore<T>(mutate: (data: StoreData) => T | Promise<T>): Promise<T> {
  return withLock(async () => {
    const data = await readStore();
    const result = await mutate(data);
    const tmp = DATA_FILE + ".tmp";
    await fs.writeFile(tmp, JSON.stringify(data, null, 2));
    await fs.rename(tmp, DATA_FILE);
    return result;
  });
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function makeOrderCode(existing: Set<string>, prefix = "JAEL"): string {
  for (;;) {
    let s = "";
    for (let i = 0; i < 4; i++) s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
    const code = `${prefix}-${s}`;
    if (!existing.has(code)) return code;
  }
}

export function isAdmin(req: Request): boolean {
  const key = process.env.ADMIN_PASSCODE || "annlevi";
  return req.headers.get("x-admin-key") === key;
}
