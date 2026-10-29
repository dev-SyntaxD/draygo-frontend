import { APP_STORE_URL, PLAY_STORE_URL, asset } from "@/lib/site";

// Store badges. Until the listing URLs are set (NEXT_PUBLIC_APP_STORE_URL / NEXT_PUBLIC_PLAY_STORE_URL)
// they render as non-links with a "coming soon" note instead of dead "#" links.
function StoreLink({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  const cls = "inline-flex items-center gap-2.5 rounded-md h-[52px] pl-3 pr-4 border transition";
  // Theme-aware: light on white sections, translucent on dark heroes and the footer.
  const style = { background: "var(--mk-card-2)", borderColor: "var(--mk-line-2)", color: "var(--mk-fg)" };
  return href
    ? <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className={`${cls} hover:opacity-80`} style={style}>{children}</a>
    : <span aria-label={`${label} (coming soon)`} title="Coming soon" className={`${cls} opacity-60 cursor-default`} style={style}>{children}</span>;
}

export default function AppBadges() {
  return (
    <div>
    <div className="grid w-fit grid-cols-2 gap-3">
      <StoreLink href={APP_STORE_URL} label="Download on the App Store">
        <svg width="28" height="28" viewBox="0 0 384 512" fill="currentColor" aria-hidden="true"><path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 20.7-88.5 20.7-15 0-49.4-19.7-76.4-19.7C63.3 141.2 4 184.8 4 273.5q0 39.3 14.4 81.2c12.8 36.7 59 126.7 107.2 125.2 25.2-.6 43-17.9 75.8-17.9 31.8 0 48.3 17.9 76.4 17.9 48.6-.7 90.4-82.5 102.6-119.3-65.2-30.7-61.7-90-61.7-91.9zm-56.6-164.2c27.3-32.4 24.8-61.9 24-72.5-24.1 1.4-52 16.4-67.9 34.9-17.5 19.8-27.8 44.3-25.6 71.9 26.1 2 49.9-11.4 69.5-34.3z" /></svg>
        <span className="leading-none text-left whitespace-nowrap"><span className="block text-[8.5px] opacity-90">Download on the</span><span className="block text-[14px] font-semibold tracking-tight">App Store</span></span>
      </StoreLink>
      <StoreLink href={PLAY_STORE_URL} label="Get it on Google Play">
        <img src={asset("/google-play.png")} alt="" className="h-7 w-auto" />
        <span className="leading-none text-left whitespace-nowrap"><span className="block text-[8.5px] uppercase tracking-[0.14em] opacity-90">Get it on</span><span className="block text-[14px] font-semibold tracking-tight">Google Play</span></span>
      </StoreLink>
    </div>
    {!(APP_STORE_URL && PLAY_STORE_URL) && <p className="mt-2 text-[12px] text-white/50">Mobile apps coming soon to the stores.</p>}
    </div>
  );
}
