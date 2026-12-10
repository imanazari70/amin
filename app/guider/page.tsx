import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Guider för bostadsköpare",
  description: "Praktiska guider om BRF-ekonomi, budgivning och kostnader när du köper bostad i Sverige.",
  alternates: { canonical: "/guider" }
};
const guides = [
  { href: "/guider/granska-brf", title: "Så granskar du en BRF:s årsredovisning", desc: "Lär dig läsa skuldsättning, räntekänslighet, avgifter och underhållsplan innan du köper en bostadsrätt.", time: "7 min läsning" },
  { href: "/guider/budgivning", title: "Budgivning i Sverige – så fungerar det", desc: "Förstå budprocessen, mäklarens roll och varför bud normalt inte är bindande innan kontraktet är undertecknat.", time: "6 min läsning" },
  { href: "/guider/kostnader-vid-kop", title: "Alla kostnader när du köper bostad", desc: "En genomgång av kontantinsats, lagfart, pantbrev, månadsavgift och andra kostnader att budgetera för.", time: "8 min läsning" }
];
export default function GuidesPage() {
  return <main className="container guides-page"><a className="back-link" href="/">← Till startsidan</a><span className="kicker">KUNSKAPSBANK</span><h1>Guider för ett tryggare bostadsköp.</h1><p className="guides-intro">Viktiga saker att förstå innan du går på visning, lägger bud eller skriver kontrakt.</p><div className="guide-grid">{guides.map((g,i)=><article className="guide-card" key={g.href}><span className="guide-index">0{i+1} / GUIDE</span><h2><a href={g.href}>{g.title}</a></h2><p>{g.desc}</p><div className="guide-card-bottom"><small>{g.time}</small><a href={g.href}>Läs guiden →</a></div></article>)}</div></main>;
}
