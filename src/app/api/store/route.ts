import { connection } from "next/server";
import { readPublicStore } from "@/lib/store";

export async function GET() {
  await connection();
  return Response.json(await readPublicStore());
}
