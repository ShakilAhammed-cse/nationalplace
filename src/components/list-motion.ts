import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

const EASE = "cubic-bezier(0.22, 0.8, 0.3, 1)";
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Spot = { x: number; y: number };
const measure = (ul: HTMLElement) =>
  new Map<Element, Spot>([...ul.children].map((el) => [el, { x: (el as HTMLElement).offsetLeft, y: (el as HTMLElement).offsetTop }]));

/**
 * Cards rise in once as they are scrolled to, and glide to their new place when the list is
 * filtered or sorted. Only cards below the screen are ever hidden, and only by this script,
 * so the list is complete without JavaScript.
 */
export function useListMotion(ref: RefObject<HTMLElement | null>, listKey: string) {
  const spots = useRef<Map<Element, Spot> | null>(null);
  const stopReveal = useRef<() => void>(() => {});

  useIsoLayoutEffect(() => {
    const ul = ref.current;
    const old = spots.current;
    spots.current = ul ? measure(ul) : new Map();
    if (!ul) return;
    if (old) {
      stopReveal.current();
      if (!calm())
        for (const [el, to] of spots.current) {
          const from = old.get(el);
          if (!from) el.animate([{ opacity: 0, transform: "scale(0.96)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: EASE });
          else if (from.x !== to.x || from.y !== to.y)
            el.animate([{ transform: `translate(${from.x - to.x}px, ${from.y - to.y}px)` }, { transform: "none" }], { duration: 420, easing: EASE });
        }
    }
    const ro = new ResizeObserver(() => (spots.current = measure(ul)));
    ro.observe(ul);
    return () => ro.disconnect();
  }, [ref, listKey]);

  useEffect(() => {
    const ul = ref.current;
    if (!ul || calm()) return;
    const waiting = new Set(([...ul.children] as HTMLElement[]).filter((el) => el.getBoundingClientRect().top > window.innerHeight));
    const io = new IntersectionObserver(
      (entries) => {
        entries
          .filter((e) => e.isIntersecting)
          .forEach(({ target }, i) => {
            const el = target as HTMLElement;
            const timing = { delay: i * 80, easing: EASE, fill: "backwards" as const };
            io.unobserve(el);
            waiting.delete(el);
            el.style.opacity = "";
            el.animate([{ opacity: 0, transform: "translateY(36px)" }, { opacity: 1, transform: "none" }], { ...timing, duration: 560 });
            el.querySelector("img")?.animate([{ transform: "scale(1.14)" }, { transform: "none" }], { ...timing, duration: 900 });
          });
      },
      { threshold: 0.12 },
    );
    for (const el of waiting) {
      el.style.opacity = "0";
      io.observe(el);
    }
    const stop = () => {
      io.disconnect();
      for (const el of waiting) el.style.opacity = "";
      waiting.clear();
    };
    stopReveal.current = stop;
    return stop;
  }, [ref]);
}

/** Slides the dark plate from the last chosen button to the new one. */
export function usePlateSlide(tray: RefObject<HTMLElement | null>, chosen: string) {
  const last = useRef<{ x: number; w: number } | null>(null);

  useIsoLayoutEffect(() => {
    const box = tray.current;
    const btn = box?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!box || !btn) return;
    const from = last.current;
    const to = { x: btn.offsetLeft, w: btn.offsetWidth };
    last.current = to;
    const still = calm();
    if (from && !still)
      btn.querySelector("[data-plate]")?.animate(
        [{ transform: `translateX(${from.x - to.x}px) scaleX(${from.w / to.w})` }, { transform: "none" }],
        { duration: 380, easing: EASE },
      );
    box.scrollTo({ left: to.x - (box.clientWidth - to.w) / 2, behavior: from && !still ? "smooth" : "instant" });
  }, [tray, chosen]);
}
