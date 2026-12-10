import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Så granskar du en BRF:s årsredovisning",
  description: "En praktisk guide till skuldsättning, räntekänslighet, avgifter och underhållsplan i en svensk bostadsrättsförening.",
  alternates: { canonical: "/guider/granska-brf" },
  openGraph: { title: "Så granskar du en BRF:s årsredovisning", description: "En praktisk guide till skuldsättning, räntekänslighet, avgifter och underhållsplan i en svensk bostadsrättsförening.", type: "article" }
};
const articleUrl = "https://bostadskoll.se/guider/granska-brf";
const structuredData = {
  "@context": "https://schema.org", "@type": "Article",
  headline: "Så granskar du en BRF:s årsredovisning",
  description: "En praktisk guide till skuldsättning, räntekänslighet, avgifter och underhållsplan i en svensk bostadsrättsförening.",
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
    <article><h1>Så granskar du en BRF:s årsredovisning</h1><p className="article-lead">När du köper en bostadsrätt köper du inte bara rätten att bo i en lägenhet. Du blir också medlem i en bostadsrättsförening (BRF), vars ekonomi påverkar din boendekostnad och föreningens långsiktiga förutsättningar.</p>
      <section><h2>Börja med skuldsättningen</h2><p>Titta på föreningens lån och skuldsättning per kvadratmeter. Jämför med liknande föreningar, men dra inte slutsatser från en enda siffra. Byggnadens ålder, skick, markförhållanden och vad som ingår i avgiften spelar också roll.</p></section>
      <section><h2>Förstå räntekänsligheten</h2><p>Kontrollera när lånen ska omförhandlas och om föreningen har lån med rörlig eller bunden ränta. En hög andel lån som snart ska läggas om kan innebära att räntekostnaderna förändras snabbt.</p></section>
      <section><h2>Granska avgifter och kassaflöde</h2><p>Läs hur årsavgifterna har förändrats och om intäkterna täcker löpande drift, räntor och planerat underhåll. En låg avgift är inte automatiskt positiv om den bygger på att nödvändigt underhåll skjuts upp.</p></section>
      <section><h2>Leta efter underhållsbehov</h2><p>Gå igenom underhållsplanen och fråga när tak, fasad, stammar, hissar och fönster senast åtgärdades eller planeras att åtgärdas. Större projekt kan påverka framtida avgifter eller lånebehov.</p></section>
      <section><h2>Frågor att ställa</h2><p>Be mäklaren eller föreningen förklara större lån, kommande renoveringar, tomträtt eller ägd mark, eventuella avgiftsförändringar och större avvikelser i resultatet. Läs alltid den senaste årsredovisningen och gärna budgeten.</p></section>
    <p className="article-disclaimer">Den här guiden är generell information. Den ersätter inte en genomgång av föreningens aktuella årsredovisning eller professionell ekonomisk rådgivning.</p>
    <div className="article-cta"><h2>Vill du granska en bostad?</h2><p>Gör en första analys av pris och närområde innan du går vidare.</p><a className="btn btn-lime" href="/#analysera">Analysera bostad →</a></div>
    </article>
  </main>;
}
