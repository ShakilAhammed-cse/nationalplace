"use client";

import { useEffect, useRef } from "react";

/**
 * Silent looping hero. The lettering is part of the video and runs to its edges,
 * so every screen gets the whole 16:9 frame, never a crop.
 */
export function HeroVideo({ label }: { label: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    // iPhones only autoplay when the muted property is set before play()
    v.muted = true;
    const update = () => {
      if (calm.matches || saveData) v.pause();
      else v.play().catch(() => {}); // Low power mode: the still picture stays
    };
    update();
    calm.addEventListener("change", update);
    return () => calm.removeEventListener("change", update);
  }, []);

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="none"
      poster="/brand/hero-poster.webp"
      width={1280}
      height={720}
      aria-label={label}
      disablePictureInPicture
      className="block aspect-video w-full bg-ink object-cover lg:rounded-2xl"
    >
      <source src="/brand/hero-lg.mp4" type="video/mp4" media="(min-width: 768px)" />
      <source src="/brand/hero-sm.mp4" type="video/mp4" />
    </video>
  );
}
