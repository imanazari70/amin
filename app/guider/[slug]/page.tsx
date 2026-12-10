import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { articles, getArticle } from "@/lib/articles";
import { SITE } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => articles.map((a) => ({ slug: a.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const a = getArticle((await params).slug);
  if (!a) return {};
  return { title: a.title, description: a.description, alternates: { canonical: `/guider/${a.slug}` }, openGraph: { type: "article", title: a.title, description: a.description } };
}

export default async function Guide({ params }: Props) {
  const a = getArticle((await params).slug);
  if (!a) notFound();
  const ld = { "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.description, dateModified: a.updated, inLanguage: "sv-SE", publisher: { "@type": "Organization", name: SITE.name, url: SITE.url } };
  return (
    <main className="legal article">
      <p><Link href="/guider">Alla guider</Link></p>
      <h1>{a.title}</h1>
      <p className="lede">{a.description}</p>
      {a.sections.map((s) => (<section key={s.h}><h2>{s.h}</h2>{s.p.map((t, i) => <p key={i}>{t}</p>)}</section>))}
      <aside className="cta-box"><p>Ska du lägga bud? Se vad som finns runt adressen först.</p><Link className="cta" href="/#analys">Analysera en adress</Link></aside>
      <p className="note">Uppdaterad {a.updated}. Allmän information, inte juridisk eller finansiell rådgivning.</p>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
    </main>
  );
}
