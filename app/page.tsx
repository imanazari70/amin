import Analyzer from "@/components/Analyzer";
import { SITE } from "@/lib/site";
import Link from "next/link";
import { articles } from "@/lib/articles";

const steps = [
  { t: "Skriv adressen", d: "Lägg gärna till utropspris och boarea från annonsen." },
  { t: "Vi hämtar data", d: "Skolor, kollektivtrafik, service och polisens händelser runt adressen." },
  { t: "Du får ett svar", d: "Marknadsvärde, risker och en bostadspoäng innan du lägger bud." },
];

const faq = [
  { q: "Hur räknar ni fram marknadsvärdet?", a: "Vi jämför med sålda bostäder i närheten, justerat för storlek, våning, avgift och prisutveckling i området." },
  { q: "Är analysen gratis?", a: "Ja, områdesanalysen är gratis. Den fullständiga rapporten med jämförbara slutpriser och föreningsgranskning lanseras snart." },
  { q: "Varför räcker adressen?", a: "En gatuadress med ort pekar ut en unik byggnad. Vi använder den för att hämta öppen data om området. Vi hämtar ingenting från annonssajter." },
  { q: "Ersätter ni en mäklarvärdering?", a: "Nej. Analysen är en oberoende uppskattning som hjälper dig att budgivningen börjar på rätt nivå." },
];

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", name: SITE.name, url: SITE.url, inLanguage: "sv-SE" },
      { "@type": "FAQPage", mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
  };

  return (
    <>
      <header className="top">
        <Link href="/" className="logo">Bostadskoll</Link>
        <nav aria-label="Huvudmeny">
          <a href="#sa-funkar-det">Så funkar det</a>
          <a href="/guider">Guider</a>
          <a href="#fragor">Frågor</a>
        </nav>
      </header>

      <main>
        <section className="hero" id="analys">
          <div className="pitch">
            <h1>Vet vad bostaden är värd innan du lägger bud.</h1>
            <p>Jämför utropspriset med verkliga slutpriser, granska området och föreningen. Gratis grundanalys på under en minut.</p>
          </div>
          <Analyzer />
        </section>

        <section id="sa-funkar-det" className="steps">
          <h2>Så funkar det</h2>
          <ol>
            {steps.map((s, i) => (
              <li key={s.t}><span>{i + 1}</span><h3>{s.t}</h3><p>{s.d}</p></li>
            ))}
          </ol>
        </section>

        <section id="rapport" className="report">
          <div>
            <h2>Hela rapporten</h2>
            <p>Det kostar mindre än en visning med taxi – och kan spara dig hundratusentals kronor.</p>
          </div>
          <ul>
            <li>Föreningens ekonomi: belåning per kvm, avgiftshöjningar, kommande stambyte</li>
            <li>Jämförelse med upp till tre andra bostäder</li>
            <li>Prisutveckling i området de senaste fem åren</li>
            <li>Bullernivå, översvämningsrisk och planerade byggprojekt</li>
          </ul>
        </section>

        <section className="guides">
          <h2>Guider innan du köper</h2>
          <ul>{articles.map((a) => <li key={a.slug}><Link href={`/guider/${a.slug}`}>{a.title}</Link></li>)}</ul>
        </section>

        <section id="fragor" className="faq">
          <h2>Vanliga frågor</h2>
          {faq.map((f) => (
            <details key={f.q}><summary>{f.q}</summary><p>{f.a}</p></details>
          ))}
        </section>
      </main>

      <footer className="foot">
        <p>© {new Date().getFullYear()} Bostadskoll · <a href="/integritetspolicy">Integritetspolicy</a> · Kartdata © OpenStreetMap-bidragsgivare</p>
      </footer>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </>
  );
}
