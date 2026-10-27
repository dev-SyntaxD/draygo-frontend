"use client";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import DraychainPlans from "@/components/DraychainPlans";

export default function PricingPage() {
  return (
    <div style={{ background: "#08192b", minHeight: "100vh", color: "#fff" }}>
      <Nav />

      {/* Header */}
      <section style={{ padding: "80px 24px 56px", textAlign: "center" }}>
        <div style={{ maxWidth: 640, margin: "0 auto" }}>
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 text-[11px] font-semibold mb-5"
            style={{ borderRadius: 4, background: "rgba(252,11,5,0.14)", border: "1px solid rgba(252,11,5,0.35)", color: "#fc0b05" }}
          >
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#fc0b05", display: "inline-block" }} />
            Simple, credit-based pricing
          </div>
          <h1
            className="display text-white"
            style={{ fontSize: "clamp(36px,5vw,60px)", fontWeight: 800, lineHeight: 1.08, margin: "0 0 20px" }}
          >
            Pay for what you use.
            <br />
            <span style={{ color: "#fc0b05" }}>Scale when you grow.</span>
          </h1>
          <p style={{ fontSize: 17, color: "rgba(255,255,255,0.6)", lineHeight: 1.7, margin: 0 }}>
            Buy DrayChain credits once and spend them across DrayGo. No subscriptions, no setup fees, no hidden costs.
          </p>
        </div>
      </section>

      <DraychainPlans />

      <Footer />
    </div>
  );
}
