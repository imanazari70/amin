import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import { SITE } from "@/lib/site";
import "./globals.css";

const font = Schibsted_Grotesk({ subsets: ["latin"], display: "swap", variable: "--font" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "Bostadskoll – analysera bostaden innan du budar", template: "%s | Bostadskoll" },
  description: SITE.description,
  keywords: ["värdera bostad", "bostadsanalys", "vad är min bostad värd", "är bostaden överprisad", "jämföra bostadsområden"],
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "sv_SE", url: SITE.url, siteName: SITE.name, title: "Bostadskoll", description: SITE.description },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sv" className={font.variable}>
      <body>{children}</body>
    </html>
  );
}
