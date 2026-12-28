"use client";

import { useRef, useState } from "react";
import type { ProductImage } from "@/db/schema";
import { bn } from "@/lib/shop";
import { Photo } from "./ui";

export function Gallery({ images, alt }: { images: ProductImage[]; alt: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const go = (i: number) => {
    const el = track.current;
    el?.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
  };
  return (
    <div className="md:sticky md:top-24 md:self-start">
      <div className="relative -mx-4 md:mx-0">
        <div
          ref={track}
          tabIndex={images.length > 1 ? 0 : undefined}
          aria-label="পণ্যের ছবি"
          role="group"
          className="no-bar flex snap-x snap-mandatory overflow-x-auto md:rounded-2xl"
          onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        >
          {(images.length ? images : [null]).map((im, i) => (
            <Photo key={im?.lg ?? i} image={im} alt={images.length > 1 ? `${alt}, ছবি ${bn(i + 1)}` : alt} sizes="(min-width: 768px) 660px, 100vw" eager={i === 0} className="aspect-4/3 w-full shrink-0 snap-center" />
          ))}
        </div>
        {images.length > 1 && (
          <span className="num absolute right-3 bottom-3 rounded-md bg-ink px-2 py-0.5 text-sm text-white md:hidden" aria-hidden>
            {bn(at + 1)}/{bn(images.length)}
          </span>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-2 flex gap-2 md:mt-3">
          {images.map((im, i) => (
            <button key={im.sm} onClick={() => go(i)} aria-label={`ছবি ${bn(i + 1)}`} aria-current={at === i} className={`w-20 overflow-hidden rounded-lg border-2 transition-colors md:w-24 ${at === i ? "border-ink" : "border-transparent"}`}>
              <Photo image={{ lg: im.sm, sm: im.sm }} alt="" sizes="96px" className="aspect-4/3 w-full" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
