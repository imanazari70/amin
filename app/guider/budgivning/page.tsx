import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Budgivning i Sverige – så fungerar det",
  description: "Så går budgivning till i Sverige, vad mäklaren ska informera om och varför bud normalt inte är bindande.",
  alternates: { canonical: "/guider/budgivning" },
  openGraph: { title: "Budgivning i Sverige – så fungerar det", description: "Så går budgivning till i Sverige, vad mäklaren ska informera om och varför bud normalt inte är bindande.", type: "article" }
};
const articleUrl = "https://bostadskoll.se/guider/budgivning";
const structuredData = {
  "@context": "https://schema.org", "@type": "Article",
  headline: "Budgivning i Sverige – så fungerar det",
  description: "Så går budgivning till i Sverige, vad mäklaren ska informera om och varför bud normalt inte är bindande.",
  inLanguage: "sv-SE", mainEntityOfPage: articleUrl,
  author: { "@type": "Organization", name: "BostadsKoll" },
  publisher: { "@type": "Organization", name: "BostadsKoll" },
  datePublished: "2026-12-10", dateModified: "2026-12-10"
};
export default function GuideArticle() {
  return <main className="container article-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }} />
    <a className="back-link" href="/guider">← Alla guider</a>
    <span className="kicker">BOSTADSKOLL GUIDER</span>
    <article><h1>Budgivning i Sverige – så fungerar det</h1><p className="article-lead">Budgivning vid bostadsköp kan gå snabbt och kännas pressad. Det är viktigt att förstå att processen i Sverige skiljer sig från många andra länder och att ett bud normalt inte innebär att ett bindande avtal har uppstått.</p>
      <section><h2>Säljaren bestämmer</h2><p>Säljaren bestämmer om, när och till vem bostaden ska säljas. Säljaren behöver inte välja det högsta budet och kan avbryta försäljningen eller ändra upplägget innan bindande avtal har ingåtts.</p></section>
      <section><h2>Bud är normalt inte bindande</h2><p>Ett bud på en bostad är normalt inte juridiskt bindande. Budgivare kan ändra eller ta tillbaka bud innan köpekontraktet har undertecknats. För fastigheter krävs ett skriftligt köpekontrakt som uppfyller formkraven för att köpet ska bli bindande.</p></section>
      <section><h2>Mäklarens roll</h2><p>Fastighetsmäklaren ska vidarebefordra bud till säljaren och dokumentera budgivningen. Efter avslutad affär ska budgivningslistan lämnas till köpare och säljare enligt gällande regler.</p></section>
      <section><h2>Sätt en tydlig maxgräns</h2><p>Bestäm din budget innan budgivningen börjar. Räkna på ränta, amortering, månadsavgift, drift och kommande underhåll – inte bara på köpeskillingen. Säkerställ också att finansieringen är förankrad med banken.</p></section>
      <section><h2>Kontrollera villkoren</h2><p>Fråga om tidsfrister, tillträde, besiktning, finansieringsvillkor och vad som ingår i köpet. Skriv inte under förrän du förstår villkoren och har gjort de kontroller som är viktiga för dig.</p></section>
    <p className="article-disclaimer">Regler och förutsättningar kan variera beroende på bostadstyp och avtal. Kontrollera aktuell information hos Fastighetsmäklarinspektionen och ta juridisk rådgivning vid behov.</p>
    <div className="article-cta"><h2>Vill du granska en bostad?</h2><p>Gör en första analys av pris och närområde innan du går vidare.</p><a className="btn btn-lime" href="/#analysera">Analysera bostad →</a></div>
    </article>
  </main>;
}
