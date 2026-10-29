"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";

// /services moved to /features; kept so old links and bookmarks still work.
export default function ServicesRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace("/features"); }, [router]);
  return (
    <main className="min-h-screen flex items-center justify-center text-white" style={{ background: "#060f1e" }}>
      <meta httpEquiv="refresh" content="0; url=/features/" />
      <p className="text-[15px] text-white/70">This page has moved to <Link href="/features" className="underline text-white">All features</Link>.</p>
    </main>
  );
}
