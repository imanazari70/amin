import type { Metadata } from "next";
import Link from "next/link";
import { articles } from "@/lib/articles";

export const metadata: Metadata = { title: "Guider för bostadsköpare", description: "Praktiska guider om budgivning, bostadsrättsföreningar och kostnader när du köper bostad.", alternates: { canonical: "/guider" } };

export default function Guides() {
  return (
    <main className="legal">
      <h1>Guider för bostadsköpare</h1>
      {articles.map((a) => (
        <article key={a.slug} className="card">
          <h2><Link href={`/guider/${a.slug}`}>{a.title}</Link></h2>
          <p>{a.description}</p>
        </article>
      ))}
    </main>
  );
}
