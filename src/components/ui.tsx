import type { ProductImage } from "@/db/schema";

export function Photo({
  image,
  alt,
  sizes,
  eager,
  className = "",
}: {
  image?: ProductImage | null;
  alt: string;
  sizes: string;
  eager?: boolean;
  className?: string;
}) {
  if (!image)
    return (
      <div className={`grid place-items-center bg-mist text-sm text-faint ${className}`}>
        ছবি আসছে
      </div>
    );
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image.sm}
      srcSet={`${image.sm} 600w, ${image.lg} 1200w`}
      sizes={sizes}
      alt={alt}
      width={1200}
      height={900}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      decoding="async"
      className={`bg-mist object-cover ${className}`}
    />
  );
}

/**
 * Fuel gauge, E to F. The shop's one recurring detail: it reads stock on a
 * product and progress on an order.
 */
export function Gauge({
  value,
  label,
  className = "",
}: {
  /** 0 to 1 */
  value: number;
  label: string;
  className?: string;
}) {
  const v = Math.min(1, Math.max(0, value));
  const at = (t: number, r: number) => {
    const a = Math.PI * (1 - t) * 0.82 + Math.PI * 0.09;
    return [60 + Math.cos(a) * r, 60 - Math.sin(a) * r];
  };
  const arc = (a: number, b: number) => {
    const [x1, y1] = at(a, 48);
    const [x2, y2] = at(b, 48);
    return `M${x1.toFixed(2)} ${y1.toFixed(2)}A48 48 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  };
  const [nx, ny] = at(v, 40);
  return (
    <svg viewBox="0 0 120 70" role="img" aria-label={label} className={className}>
      <path d={arc(0, 1)} fill="none" stroke="currentColor" strokeOpacity=".18" strokeWidth="5" />
      <path d={arc(0, 0.2)} fill="none" stroke="var(--color-red)" strokeWidth="5" />
      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const [a, b] = at(t, 44);
        const [c, d] = at(t, t % 0.5 ? 38 : 34);
        return (
          <line key={t} x1={a.toFixed(2)} y1={b.toFixed(2)} x2={c.toFixed(2)} y2={d.toFixed(2)} stroke="currentColor" strokeWidth="2" />
        );
      })}
      <text style={{ fontFamily: "var(--font-sans)" }} x="22" y="67" fontSize="12" fontWeight="600" fill="currentColor" textAnchor="middle">E</text>
      <text style={{ fontFamily: "var(--font-sans)" }} x="98" y="67" fontSize="12" fontWeight="600" fill="currentColor" textAnchor="middle">F</text>
      <line x1="60" y1="60" x2={nx.toFixed(2)} y2={ny.toFixed(2)} stroke="var(--color-red)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="60" cy="60" r="6" fill="currentColor" />
    </svg>
  );
}

export function WhatsAppIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.200Zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1-1.400-.7-2.400-1.300-3.300-2.900-.3-.4.2-.4.7-1.300.1-.2 0-.3 0-.4l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.7.3-.8.800-1 1.700-.8 2.600.3 1.300 1.200 2.500 2.300 3.600 1.900 1.800 3.700 2.300 4.700 2.200.700 0 1.900-.7 2.100-1.400.2-.6.2-1.200.1-1.300l-.6-.3Z" />
    </svg>
  );
}
