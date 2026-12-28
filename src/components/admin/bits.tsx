import { STATUSES, type Status } from "@/lib/shop";

const TONE: Record<Status, string> = {
  pending: "bg-red text-white",
  confirmed: "bg-ink text-white",
  shipped: "bg-[#fdf1d8] text-warn",
  delivered: "bg-[#e0f2e7] text-ok",
  returned: "bg-[#e6e8eb] text-soft",
  cancelled: "bg-[#e6e8eb] text-soft",
};

export const StatusTag = ({ status }: { status: string }) => (
  <span className={`inline-block shrink-0 rounded-md px-2 py-0.5 text-sm font-medium ${TONE[status as Status]}`}>
    {STATUSES[status as Status]}
  </span>
);

export const Card = ({ title, children, className = "" }: { title?: string; children: React.ReactNode; className?: string }) => (
  <section className={`rounded-xl bg-white p-4 md:p-6 ${className}`}>
    {title && <h2 className="mb-3 text-lg font-semibold">{title}</h2>}
    {children}
  </section>
);
