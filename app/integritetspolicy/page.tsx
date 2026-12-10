import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Integritetspolicy",
  description: "Läs hur BostadsKoll behandlar personuppgifter, e-postadresser och tekniska uppgifter.",
  alternates: { canonical: "/integritetspolicy" }
};
export default function PrivacyPolicy() {
  return <main className="legal-page container">
    <a className="back-link" href="/">← Till startsidan</a>
    <span className="kicker">JURIDISK INFORMATION</span>
    <h1>Integritetspolicy</h1>
    <p className="legal-updated">Senast uppdaterad: 10 december 2026</p>
    <h2>1. Vem ansvarar för uppgifterna?</h2>
    <p>BostadsKoll är i denna demoversion ett koncept. Innan tjänsten lanseras kommersiellt ska ansvarig juridisk person, organisationsnummer och kontaktuppgifter anges här. Den personuppgiftsansvarige ansvarar för att behandlingen följer GDPR.</p>
    <h2>2. Vilka uppgifter behandlar vi?</h2>
    <p>När du använder bostadsanalysen behandlas den adress du skickar in samt uppgifter om utgångspris och boyta för att skapa analysen. Om du väljer att prenumerera behandlas din e-postadress och tidpunkten för ditt samtycke.</p>
    <h2>3. Varför behandlar vi uppgifterna?</h2>
    <p>Adress, pris och boyta används för att leverera den analys du uttryckligen begär. E-postadressen används endast för produktnyheter och information efter att du har lämnat ett aktivt samtycke.</p>
    <h2>4. Rättslig grund och samtycke</h2>
    <p>Analysuppgifter behandlas för att tillhandahålla den funktion du begär. Utskick baseras på ditt samtycke enligt GDPR artikel 6.1 a. Du kan när som helst återkalla samtycket genom att kontakta tjänsten. Återkallandet påverkar inte lagligheten av behandling som skett före återkallandet.</p>
    <h2>5. Mottagare och externa datakällor</h2>
    <p>Adressökning och områdesinformation hämtas från OpenStreetMap via Nominatim och Overpass. Händelsenotiser hämtas från Polismyndighetens öppna API. Om du anmäler dig till e-postutskick skickas din e-postadress och samtyckesinformation till den webhook som tjänsteägaren har konfigurerat, exempelvis Zapier eller Google Sheets. Kontrollera respektive leverantörs villkor och personuppgiftsbiträdesavtal före lansering.</p>
    <h2>6. Lagringstid</h2>
    <p>Adress- och områdesresultat kan cachelagras i upp till sju dagar för att minska belastningen på externa datakällor. Cachelagring innebär inte att uppgifterna sparas i en kundprofil. E-postuppgifter ska sparas tills samtycket återkallas eller ändamålet upphör, med beaktande av tillämpliga lagkrav.</p>
    <h2>7. Dina rättigheter</h2>
    <p>Du kan, enligt GDPR och när förutsättningarna är uppfyllda, begära tillgång, rättelse, radering, begränsning och dataportabilitet samt invända mot behandling. Du har också rätt att lämna klagomål till Integritetsskyddsmyndigheten (IMY).</p>
    <h2>8. Cookies och säkerhet</h2>
    <p>Denna MVP använder inga marknadsföringscookies. Tekniska loggar och IP-baserad hastighetsbegränsning kan användas för säkerhet och skydd mot missbruk. Innan analysverktyg eller annonseringscookies aktiveras ska relevant information och samtyckeslösning införas.</p>
    <h2>9. Kontakt</h2>
    <p>Kontaktuppgifter till personuppgiftsansvarig ska fyllas i före publik lansering. E-post: hej@bostadskoll.se (exempeladress – ersätt med en fungerande adress).</p>
    <p className="legal-warning">Viktigt: denna text är en startmall, inte juridisk rådgivning. Fyll i personuppgiftsansvarig, faktiska leverantörer, lagringstider och kontaktvägar samt låt policyn granskas innan tjänsten publiceras.</p>
  </main>;
}
