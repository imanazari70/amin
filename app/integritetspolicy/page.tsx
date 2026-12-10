import type { Metadata } from "next";
export const metadata: Metadata = { title: "Integritetspolicy", alternates: { canonical: "/integritetspolicy" } };
export default function Page() {
  return (
    <main className="legal">
      <h1>Integritetspolicy</h1>
      <p>Vi sparar din e-postadress och den adress du analyserat för att skicka din rapport och information om tjänsten. Den rättsliga grunden är ditt samtycke enligt GDPR.</p>
      <p>Vi säljer aldrig dina uppgifter. Du kan när som helst begära att få dina uppgifter raderade genom att mejla oss.</p>
      <p>Adresser skickas till OpenStreetMap (Nominatim och Overpass) för att hämta kartdata.</p>
      <p><a href="/">Tillbaka till startsidan</a></p>
    </main>
  );
}
