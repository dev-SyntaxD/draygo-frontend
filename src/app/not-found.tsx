import Link from "next/link";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="text-white" style={{ background: "#060f1e" }}>
      <Nav />
      <main className="px-4 sm:px-6 py-28 md:py-40 text-center">
        <div className="text-[13px] font-extrabold uppercase tracking-[0.2em] text-[#fc0b05]">404</div>
        <h1 className="mt-4 font-black tracking-[-0.03em] text-[40px] sm:text-[56px] leading-[1.05]">This container went off the map.</h1>
        <p className="mt-5 text-[17px] text-white/60 max-w-lg mx-auto">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/" className="rounded-lg px-6 py-3.5 text-[15px] font-bold bg-[#fc0b05] hover:brightness-110 transition">Back to home</Link>
          <Link href="/features" className="rounded-lg px-6 py-3.5 text-[15px] font-bold border border-white/25 hover:bg-white/10 transition">Explore the platform</Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
