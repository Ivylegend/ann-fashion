import { Suspense } from "react";
import { connection } from "next/server";
import { readStore } from "@/lib/store";
import { Storefront } from "@/components/Storefront";

async function StoreLoader() {
  await connection();
  const { settings, products } = await readStore();
  return <Storefront settings={settings} products={products.filter((p) => p.active)} />;
}

function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="font-display text-2xl italic text-muted animate-pulse">Ann Levi Creations</div>
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<Loading />}>
      <StoreLoader />
    </Suspense>
  );
}
