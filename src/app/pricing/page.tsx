"use client";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import DraychainPurchaseFlow from "@/components/DraychainPurchaseFlow";
import { asset } from "@/lib/site";

// Same layout as draychain.com/buy-coins: navy photo hero, then the 3-step purchase flow.
export default function PricingPage() {
  return (
    <div style={{ background: "#08192b", minHeight: "100vh" }}>
      <Nav />

      <main className="dc-buy">
        <section className="relative isolate overflow-hidden bg-[#091631] text-white">
          <img src={asset("/draychain-hero.jpg")} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#091631]/95 via-[#091631]/80 to-[#091631]/45" aria-hidden />
          <div className="absolute inset-x-0 bottom-0 -z-10 h-24 bg-gradient-to-t from-[#091631]/70 to-transparent" aria-hidden />
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
            <p className="text-sm font-bold tracking-wider text-[#fc0b05] uppercase">Buy Credits</p>
            <h1 className="mt-3 max-w-3xl text-4xl leading-tight font-black tracking-tight sm:text-5xl">Top up your Draychain balance</h1>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-white/80">
              Pick a package, check the total, and pay. Credits are added to your organization&apos;s balance once the payment is confirmed, ready for tolls, overweight permits, GPS tracking and Draygo platform tools.
            </p>
            <div className="mt-8">
              <ul className="flex flex-wrap gap-3 text-sm text-white/85">
                {["$1 = 1 credit", "Secure checkout on Stripe", "Credits added after payment is confirmed", "One-time purchase, no subscription"].map((item) => (
                  <li key={item} className="rounded-full border border-white/15 bg-white/5 px-4 py-2">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="mb-10 text-center">
            <div
              className="inline-flex items-center flex-wrap justify-center gap-3 font-semibold rounded-lg"
              style={{ padding: "10px 20px", fontSize: 17, background: "linear-gradient(rgba(252,11,5,0.12), rgba(252,11,5,0.12)), #091631", border: "1px solid rgba(252,11,5,0.4)", color: "#fff", fontFamily: "'Poppins', system-ui, sans-serif" }}
            >
              <img src={asset("/draychain-coin.png")} alt="" style={{ width: 30, height: 30 }} />
              <span>Prices powered by</span>
              <img src={asset("/draychain-wordmark.png")} alt="DrayChain" style={{ height: 22, width: "auto" }} />
              <span>platform</span>
            </div>
          </div>
          <DraychainPurchaseFlow />
        </section>
      </main>

      <Footer />
    </div>
  );
}
