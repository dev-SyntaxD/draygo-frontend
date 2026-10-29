"use client";
import Link from "next/link";
import { asset } from "@/lib/site";
import { serviceHref, type MarketplaceService } from "@/content/marketplace";
import Icon from "@/components/marketing/Icon";
import { SoonBadge } from "@/components/marketing/Sections";

export function ServiceMark({ s, size = 48 }: { s: MarketplaceService; size?: number }) {
  return (
    <span className="rounded-xl flex items-center justify-center shrink-0" style={{ width: size, height: size, background: `${s.color}18`, color: s.color, border: `1px solid ${s.color}35` }}>
      <Icon name={s.icon} size={Math.round(size * 0.5)} />
    </span>
  );
}

export function AvailableBadge() {
  return <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#16a34a] bg-[#16a34a]/10 border border-[#16a34a]/30"><span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" />Available</span>;
}

export default function ServiceCard({ s }: { s: MarketplaceService }) {
  return (
    <Link href={serviceHref(s.slug)} className="mk-reveal mk-zoom group flex flex-col rounded-2xl overflow-hidden transition hover:-translate-y-1"
      style={{ background: "var(--mk-card)", border: "1px solid var(--mk-line)" }}>
      <div className="relative h-36 overflow-hidden">
        <img src={asset(s.image)} alt="" loading="lazy" className="h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, rgba(8,25,43,0.1), rgba(8,25,43,0.7))` }} />
        <span className="absolute top-0 left-0 right-0 h-[3px]" style={{ background: s.color }} />
        <div className="absolute top-3 right-3">{s.status === "available" ? <AvailableBadge /> : <SoonBadge />}</div>
        <span className="absolute left-4 bottom-4 h-11 w-11 rounded-xl flex items-center justify-center text-white" style={{ background: s.color }}><Icon name={s.icon} size={22} /></span>
      </div>
      <div className="flex flex-col flex-1 p-6">
        <h3 className="text-[21px] font-black tracking-tight">{s.name}</h3>
        <div className="text-[12.5px] font-bold uppercase tracking-[0.1em]" style={{ color: s.color }}>{s.label}</div>
        <p className="mt-3 text-[14.5px] leading-relaxed" style={{ color: "var(--mk-muted)" }}>{s.summary}</p>
        <span className="mt-auto pt-5 inline-flex items-center gap-1.5 text-[14px] font-semibold">
          Learn more <span className="transition group-hover:translate-x-1"><Icon name="arrow" size={15} strokeWidth={2.5} /></span>
        </span>
      </div>
    </Link>
  );
}
