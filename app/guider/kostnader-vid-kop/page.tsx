import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Alla kostnader när du köper bostad",
  description: "Planera för kontantinsats, lagfart, pantbrev, månadsavgift, drift och andra kostnader vid bostadsköp i Sverige.",
  alternates: { canonical: "/guider/kostnader-vid-kop" },
  openGraph: { title: "Alla kostnader när du köper bostad", description: "Planera för kontantinsats, lagfart, pantbrev, månadsavgift, drift och andra kostnader vid bostadsköp i Sverige.", type: "article" }
};
const articleUrl = "https://bostadskoll.se/guider/kostnader-vid-kop";
const structuredData = {
  "@context": "https://schema.org", "@type": "Article",
  headline: "Alla kostnader när du köper bostad",
  description: "Planera för kontantinsats, lagfart, pantbrev, månadsavgift, drift och andra kostnader vid bostadsköp i Sverige.",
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
    <article><h1>Alla kostnader när du köper bostad</h1><p className="article-lead">Utgångspriset är bara en del av kostnaden för att köpa och äga en bostad. Vilka avgifter som tillkommer beror bland annat på om du köper en bostadsrätt eller en fastighet.</p>
      <section><h2>Kontantinsats och bolån</h2><p>Planera för kontantinsatsen och lånekostnaderna. Banken gör en kreditprövning och bedömer hur mycket du kan låna. Räkna på olika räntenivåer och ta med amortering i din månadsbudget.</p></section>
      <section><h2>Lagfart vid köp av fastighet</h2><p>När du köper en fastighet behöver du normalt ansöka om lagfart. Stämpelskatten beror på vem som köper och beräknas utifrån relevanta värden enligt Lantmäteriets regler. Kontrollera alltid aktuella procentsatser och expeditionsavgifter hos Lantmäteriet.</p></section>
      <section><h2>Pantbrev vid nya inteckningar</h2><p>Om det saknas tillräckliga pantbrev kan nya behöva tas ut när fastigheten belånas. Kostnaden beror på det nya inteckningsbeloppet och gällande stämpelskatt samt avgift. Befintliga pantbrev kan ofta användas.</p></section>
      <section><h2>Bostadsrättens månadsavgift</h2><p>För en bostadsrätt betalar du normalt en månadsavgift till föreningen. Kontrollera vad som ingår, föreningens ekonomi och om det finns beslutade eller planerade avgiftshöjningar.</p></section>
      <section><h2>Drift, försäkring och underhåll</h2><p>För villa tillkommer ofta kostnader för el, uppvärmning, vatten, sophämtning, försäkring och löpande underhåll. Även lägenhetsägare behöver budgetera för hemförsäkring, eventuellt bostadsrättstillägg och andra privata kostnader.</p></section>
      <section><h2>Gör en realistisk boendekalkyl</h2><p>Summera ränta, amortering, avgift eller drift, försäkring och en buffert för reparationer. Be banken om en personlig kalkyl och kontrollera aktuella avgifter innan du skriver kontrakt.</p></section>
    <p className="article-disclaimer">Skatter, avgifter och regler kan ändras. Kontrollera aktuella belopp och beräkningsregler direkt hos Lantmäteriet, banken och relevanta myndigheter.</p>
    <div className="article-cta"><h2>Vill du granska en bostad?</h2><p>Gör en första analys av pris och närområde innan du går vidare.</p><a className="btn btn-lime" href="/#analysera">Analysera bostad →</a></div>
    </article>
  </main>;
}
