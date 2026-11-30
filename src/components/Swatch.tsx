import Image from "next/image";
import type { Product } from "@/lib/types";

/** Product visual: the real photo if one is set, otherwise a stitched denim swatch. */
export function Swatch({ product, index, className = "" }: { product: Product; index: number; className?: string }) {
  if (product.image) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <Image src={product.image} alt={product.name} fill className="object-cover object-[center_18%]" sizes="(max-width: 768px) 100vw, 50vw" />
        <div className="absolute bottom-4 left-4 rounded-md bg-[#b98a5a] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#3a2614] shadow-sm">
          ALC · No. {String(index + 1).padStart(2, "0")}
        </div>
      </div>
    );
  }
  const word = product.name.replace(/^Jael\s+/i, "").split(" ")[0];
  return (
    <div className={`twill relative overflow-hidden ${className}`} style={{ backgroundColor: product.tone }} aria-hidden>
      <div className="stitch absolute inset-3 rounded-[1.1rem]" />
      {/* back-pocket arc */}
      <svg className="absolute -right-6 -bottom-6 h-40 w-40 opacity-30" viewBox="0 0 100 100" fill="none">
        <path d="M10 10 H90 V60 L50 90 L10 60 Z" stroke="#e7b778" strokeWidth="1.5" strokeDasharray="4 3" />
        <path d="M22 30 Q50 48 78 30" stroke="#e7b778" strokeWidth="1.5" strokeDasharray="4 3" />
      </svg>
      <div className="absolute left-6 top-6 rounded-md bg-[#b98a5a] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-[#3a2614] shadow-sm">
        ALC · No. {String(index + 1).padStart(2, "0")}
      </div>
      <div className="absolute bottom-6 left-6 font-display text-4xl italic text-white/90 sm:text-5xl">{word}</div>
    </div>
  );
}
