import { connection } from "next/server";
import { readStore } from "@/lib/store";
import type { PublicStore } from "@/lib/types";

export async function GET() {
  await connection();
  const { settings, products } = await readStore();
  const body: PublicStore = { settings, products: products.filter((p) => p.active) };
  return Response.json(body);
}
