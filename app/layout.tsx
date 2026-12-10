import type { Metadata } from "next";
import "./globals.css";

const siteUrl = "https://bostadskoll.se";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "BostadsKoll – fatta smartare bostadsbeslut",
    template: "%s | BostadsKoll"
  },
  description: "Analysera bostäder innan du köper. Jämför utgångspris med marknaden, förstå området och upptäck viktiga risker med BostadsKoll.",
  applicationName: "BostadsKoll",
  keywords: ["bostadsanalys", "värdera bostad", "bostadspriser", "köpa lägenhet", "bostadsrätt", "bostadsområde", "BRF analys"],
  openGraph: {
    type: "website",
    locale: "sv_SE",
    url: siteUrl,
    siteName: "BostadsKoll",
    title: "BostadsKoll – fatta smartare bostadsbeslut",
    description: "Få bättre koll på priset, området och bostadens risker innan du lägger bud."
  },
  twitter: { card: "summary_large_image", title: "BostadsKoll", description: "Fatta smartare bostadsbeslut." },
  robots: { index: true, follow: true }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="sv">
      <body>{children}</body>
    </html>
  );
}
