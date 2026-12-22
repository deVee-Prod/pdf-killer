import type { Metadata } from "next";
import { Inter, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ToolHeader } from "./components/ToolHeader";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-editorial",
  display: "swap",
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

const SITE_URL = "https://pdf-killer.devee-music.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "PDF Killer — Free Online PDF Form Filler & Contract Signer | deVee",
  description:
    "Fill out PDF forms, type text, stamp dates, and add freehand signatures to contracts instantly in your browser. Zero uploads, zero watermarks, 100% private.",
  keywords: [
    "free pdf signer online",
    "fill pdf form online free",
    "sign pdf contract no signup",
    "add text to pdf browser",
    "private pdf editor",
    "deVee tools",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "PDF Killer by deVee",
    title: "PDF Killer — Free Private PDF Form Filler & Signer",
    description:
      "Add text, dates, checkmarks, and signatures to any PDF directly in your browser with zero server uploads.",
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "PDF Killer by deVee" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "PDF Killer — Free Online PDF Form Filler & Signer",
    description: "Fill & sign PDF contracts privately in your browser — no sign-up, no watermarks.",
    images: ["/twitter-image.png"],
  },
  manifest: "/site.webmanifest",
  appleWebApp: {
    capable: true,
    title: "PDF Killer",
    statusBarStyle: "black-translucent",
  },
  icons: [
    { rel: "icon", url: "/favicon-32-v4.png", sizes: "32x32", type: "image/png" },
    { rel: "icon", url: "/favicon-16-v4.png", sizes: "16x16", type: "image/png" },
    { rel: "icon", url: "/favicon-v4.ico", sizes: "32x32" },
    { rel: "icon", url: "/favicon-48-v4.png", sizes: "48x48", type: "image/png" },
    { rel: "icon", url: "/favicon-96-v4.png", sizes: "96x96", type: "image/png" },
    { rel: "icon", url: "/favicon-144-v4.png", sizes: "144x144", type: "image/png" },
    { rel: "icon", url: "/favicon-192-v4.png", sizes: "192x192", type: "image/png" },
    { rel: "icon", url: "/favicon-512-v4.png", sizes: "512x512", type: "image/png" },
    { rel: "apple-touch-icon", url: "/apple-touch-icon-v3.png", sizes: "180x180", type: "image/png" },
  ],
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "SoftwareApplication",
      name: "PDF Killer",
      url: SITE_URL,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Any (Web Browser)",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      description:
        "Free browser-based PDF form filler and contract signature tool — add text, dates, checkmarks, and freehand signatures locally with zero uploads.",
      creator: { "@type": "Organization", name: "deVee Studio", url: "https://www.devee-music.com" },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`h-full ${inter.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`}
    >
      <body className="relative min-h-full flex flex-col bg-black text-white antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <div className="relative z-10 flex flex-col min-h-full">
          <ToolHeader />
          {children}
        </div>
      </body>
    </html>
  );
}
