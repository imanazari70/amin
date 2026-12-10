export type Article = { slug: string; title: string; description: string; updated: string; sections: { h: string; p: string[] }[] };

export const articles: Article[] = [
  {
    slug: "granska-brf-arsredovisning",
    title: "Så granskar du en BRF:s årsredovisning innan du köper",
    description: "Fem nyckeltal i föreningens årsredovisning som avslöjar om avgiften riskerar att höjas.",
    updated: "2026-12-10",
    sections: [
      { h: "Varför föreningen är halva köpet", p: ["När du köper en bostadsrätt köper du en andel i en ekonomisk förening. Föreningens lån, underhåll och avgiftsnivå påverkar din månadskostnad lika mycket som ditt eget bolån."] },
      { h: "Skuld per kvadratmeter", p: ["Dela föreningens lån med den totala bostadsrättsytan. Ju högre skuld per kvm, desto känsligare är föreningen för stigande räntor. Jämför med andra föreningar i samma område och byggår."] },
      { h: "Sparande och underhållsplan", p: ["Leta efter föreningens årliga sparande per kvm och en aktuell underhållsplan. Saknas plan för stambyte, tak eller fasad i ett äldre hus kan stora kostnader komma, ofta via avgiftshöjning eller nya lån."] },
      { h: "Avgiftshistorik och räntebindning", p: ["Har avgiften höjts flera gånger de senaste åren? Hur stor del av lånen förfaller inom ett år? Kort bindningstid betyder att räntehöjningar slår igenom snabbt."] },
      { h: "Äkta eller oäkta förening", p: ["En äkta förening får huvuddelen av sina intäkter från bostäderna. En oäkta förening, med mycket lokaler, kan ge skattekonsekvenser för dig som ägare. Det står i årsredovisningen."] },
    ],
  },
  {
    slug: "sa-fungerar-budgivning",
    title: "Så fungerar budgivning på bostäder i Sverige",
    description: "Utropspris, lockpriser och varför ett bud inte är bindande – det här behöver du veta innan du budar.",
    updated: "2026-12-10",
    sections: [
      { h: "Bud är inte bindande", p: ["I Sverige är ett bud inte juridiskt bindande, varken för dig eller säljaren. Först när köpekontraktet är undertecknat är affären bindande. Det betyder att säljaren kan välja en annan köpare, och att du kan dra dig ur innan du skrivit på."] },
      { h: "Utropspriset är inte marknadsvärdet", p: ["Utropspriset är mäklarens startpunkt, inte en värdering. Jämför alltid med slutpriser för liknande bostäder i närheten innan du bestämmer din maxgräns."] },
      { h: "Sätt ditt tak innan visningen", p: ["Räkna fram vad du har råd med inklusive avgift, ränta och amortering. Bestäm sedan ett maxbud och håll fast vid det. Budgivning går snabbt och känslor driver priset."] },
      { h: "Gör hemläxan före kontraktet", p: ["Läs föreningens årsredovisning, stadgar och protokoll. För villor bör du göra en överlåtelsebesiktning, eftersom köparen har en långtgående undersökningsplikt."] },
    ],
  },
  {
    slug: "kostnader-kopa-bostad",
    title: "Alla kostnader när du köper bostad – mer än priset",
    description: "Lagfart, pantbrev, avgift och driftkostnad: så räknar du ut vad bostaden faktiskt kostar.",
    updated: "2026-12-10",
    sections: [
      { h: "Villa och radhus med äganderätt", p: ["Vid köp av fastighet betalar du lagfart till Lantmäteriet: 1,5 procent av köpeskillingen plus en expeditionsavgift. Behöver du nya pantbrev för lånet kostar de 2 procent av pantbrevsbeloppet."] },
      { h: "Bostadsrätt", p: ["Bostadsrätter har ingen lagfart eller pantbrev. I stället kan föreningen ta ut en avgift vid överlåtelse och pantsättning, enligt stadgarna. Den största löpande kostnaden är månadsavgiften."] },
      { h: "Löpande kostnader", p: ["Räkna med ränta, amortering, avgift eller driftkostnad, hemförsäkring och el. Fråga efter faktiska driftkostnader för villan och kontrollera vad som ingår i föreningens avgift."] },
      { h: "Glöm inte buffert", p: ["Sätt undan pengar för oförutsett underhåll och flytt. Ett dyrt första år är vanligt, särskilt i äldre hus."] },
    ],
  },
];

export const getArticle = (slug: string) => articles.find((a) => a.slug === slug);
