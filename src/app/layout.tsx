/* eslint-disable @next/next/no-page-custom-font */
import type { Metadata } from "next";
import "./globals.css";
import CookieConsent from "@/components/CookieConsent";
import { AuthProvider } from "@/components/auth/AuthProvider";
import { CONTACT_EMAIL, SITE_URL } from "@/lib/site";

const DESCRIPTION = "Quote, book and track every container on one platform. Instant itemised drayage quotes, a load board of verified carriers, and live GPS tracking for shippers, brokers, carriers and drivers. Free to sign up.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Draygo · The drayage platform for North America", template: "%s · Draygo" },
  description: DESCRIPTION,
  alternates: { canonical: `${SITE_URL}/` },
  icons: {
    icon: "/favicon.png",
    shortcut: "/favicon.png",
    apple: "/favicon.png",
  },
  openGraph: {
    title: "Draygo · The drayage platform for North America",
    description: DESCRIPTION,
    url: SITE_URL,
    siteName: "Draygo",
    images: [{ url: `${SITE_URL}/og-image.png`, width: 1200, height: 630, alt: "Draygo" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Draygo · The drayage platform for North America",
    description: DESCRIPTION,
    images: [`${SITE_URL}/og-image.png`],
  },
};

const ORG_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Draygo",
  url: SITE_URL,
  logo: `${SITE_URL}/logo-draygo.png`,
  email: CONTACT_EMAIL,
  description: DESCRIPTION,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet" />
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js" defer></script>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ORG_JSON_LD) }} />
        {/* Enables scroll-reveal styles before first paint; content still shows after 3s without JS. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('mk-js')" }} />
      </head>
      <body className="overflow-x-clip">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[10000] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-[#08192b] focus:font-semibold">Skip to content</a>
        {/* Common Draygo sign-in for every page (useAuth / RequireAuth in src/components/auth). */}
        <AuthProvider>{children}</AuthProvider>
        <CookieConsent />
      </body>
    </html>
  );
}
