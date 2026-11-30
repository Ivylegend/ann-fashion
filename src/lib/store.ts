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

/* ------------------------------------------------------------------ */
/* Redis backend (Upstash REST). Used when its env vars are present,   */
/* e.g. after adding the Upstash Redis integration on Vercel.          */
/* ------------------------------------------------------------------ */

const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const useRedis = Boolean(REDIS_URL && REDIS_TOKEN);
const DATA_KEY = "alc:store";
const LOCK_KEY = "alc:store:lock";

async function redis<T = unknown>(...command: (string | number)[]): Promise<T> {
  const res = await fetch(REDIS_URL!, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
    cache: "no-store",
  });
  const json = (await res.json()) as { result?: T; error?: string };
  if (!res.ok || json.error) throw new Error(`Database error: ${json.error ?? res.status}`);
  return json.result as T;
}

/** Cross-instance lock so two orders landing at once don't overwrite each other. */
async function withRedisLock<T>(fn: () => Promise<T>): Promise<T> {
  const token = crypto.randomUUID();
  for (let i = 0; i < 50; i++) {
    if ((await redis("SET", LOCK_KEY, token, "NX", "PX", 8000)) === "OK") {
      try {
        return await fn();
      } finally {
        const held = await redis("GET", LOCK_KEY);
        if (held === token) await redis("DEL", LOCK_KEY);
      }
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("The shop is busy, please try again in a moment.");
}

/* ------------------------------------------------------------------ */
/* File backend: local development only.                              */
/* ------------------------------------------------------------------ */

let queue: Promise<unknown> = Promise.resolve();
function withFileLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

async function readFileStore(): Promise<StoreData> {
  try {
    return JSON.parse(await fs.readFile(DATA_FILE, "utf8")) as StoreData;
  } catch {
    try {
      await fs.mkdir(DATA_DIR, { recursive: true });
      await fs.writeFile(DATA_FILE, JSON.stringify(seed, null, 2));
    } catch {
      // Read-only file system (e.g. Vercel without a database): show the catalogue anyway.
    }
    return structuredClone(seed);
  }
}

/* ------------------------------------------------------------------ */

export async function readStore(): Promise<StoreData> {
  if (!useRedis) return readFileStore();
  const raw = await redis<string | null>("GET", DATA_KEY);
  if (raw) return JSON.parse(raw) as StoreData;
  await redis("SET", DATA_KEY, JSON.stringify(seed), "NX");
  return structuredClone(seed);
}

export function updateStore<T>(mutate: (data: StoreData) => T | Promise<T>): Promise<T> {
  if (useRedis) {
    return withRedisLock(async () => {
      const data = await readStore();
      const result = await mutate(data);
      await redis("SET", DATA_KEY, JSON.stringify(data));
      return result;
    });
  }
  return withFileLock(async () => {
    const data = await readFileStore();
    const result = await mutate(data);
    const tmp = DATA_FILE + ".tmp";
    try {
      await fs.writeFile(tmp, JSON.stringify(data, null, 2));
      await fs.rename(tmp, DATA_FILE);
    } catch {
      throw new Error("Orders can't be saved yet: the shop's database isn't connected.");
    }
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
  // The "annlevi" default only applies locally; production must set ADMIN_PASSCODE.
  const key = process.env.ADMIN_PASSCODE || (process.env.NODE_ENV === "production" ? "" : "annlevi");
  return Boolean(key) && req.headers.get("x-admin-key") === key;
}
