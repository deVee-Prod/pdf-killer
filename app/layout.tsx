import type { Metadata } from "next";
import { Inter, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ToolHeader } from "./components/ToolHeader";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap", preload: false });
const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-editorial",
  display: "swap",
  preload: false,
});
const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  preload: false,
});

const SITE_URL = "https://pdf-killer.devee-music.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "PDF Killer — Free Online PDF Form Filler & Signer",
  description:
    "Fill out PDF forms, type text, stamp dates, and draw signatures on music contracts directly in your browser. Zero uploads, zero watermarks, 100% private.",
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
    siteName: "PDF Killer",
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
      "@type": "WebSite",
      "@id": "https://pdf-killer.devee-music.com/#website",
      "name": "deVee Music",
      "alternateName": "PDF Killer by deVee",
      "url": "https://pdf-killer.devee-music.com/"
    },
    {
      "@type": "SoftwareApplication",
      "@id": "https://pdf-killer.devee-music.com/#app",
      "name": "PDF Killer",
      "url": "https://pdf-killer.devee-music.com/",
      "applicationCategory": "BusinessApplication",
      "operatingSystem": "Any (Web Browser)",
      "browserRequirements": "Requires modern HTML5 browser",
      "isAccessibleForFree": true,
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "USD"
      },
      "description": "Fill out PDF forms, type text, stamp dates, and draw signatures on music contracts directly in your browser. Zero uploads, zero watermarks, 100% private.",
      "featureList": [
        "Type text, add dates, and place checkmarks anywhere on any PDF",
        "Draw smooth freehand signatures directly on contracts and release forms",
        "Export clean flattened PDF documents with zero watermarks",
        "No account, no subscription, and no page limits",
        "100% private client-side editing — contracts never touch a server"
      ],
      "isPartOf": {
        "@type": "WebSite",
        "name": "deVee Music",
        "url": "https://www.devee-music.com/"
      },
      "creator": {
        "@type": "Organization",
        "name": "deVee Studio",
        "url": "https://www.devee-music.com"
      }
    },
    {
      "@type": "FAQPage",
      "@id": "https://pdf-killer.devee-music.com/#faq",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "Can I sign a PDF contract online without creating an account?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Yes. Drop any PDF into PDF Killer, type text or draw your signature directly on the page, and download the signed PDF instantly with zero sign-up and zero watermarks."
          }
        },
        {
          "@type": "Question",
          "name": "Are my contracts or sensitive PDFs uploaded to a cloud server?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "No. PDF Killer renders and exports your signed PDF 100% locally inside your browser, keeping private legal and music contracts completely on your device."
          }
        }
      ]
    }
  ]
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
