import {
  ArrowRight, BadgeCheck, BarChart3, Building2, Check, ChevronRight,
  ClipboardCheck, Compass, Home, MapPinned, ShieldCheck, Sparkles,
  TrendingUp, Wallet, Search, Users
} from "lucide-react";
import AnalysisForm, { EmailSignup } from "@/components/analysis-form";

export default function HomePage() {
  return (
    <>
      <header className="site-header">
        <div className="container nav">
          <a className="brand" href="#" aria-label="BostadsKoll startsida"><span className="brand-mark"><Home size={19} /></span>BostadsKoll</a>
          <nav className="nav-links" aria-label="Huvudmeny">
            <a href="#sa-funkar-det">Så fungerar det</a>
            <a href="#funktioner">Funktioner</a>
            <a href="#betyg">Bostadsbetyg</a>
            <a href="#priser">Priser</a>
            <a href="/guider">Guider</a>
          </nav>
          <div className="nav-actions">
            <a className="text-link" href="#priser" style={{fontSize:13,fontWeight:700}}>Logga in</a>
            <a className="btn btn-dark" href="#analysera">Analysera bostad <ArrowRight size={15}/></a>
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <span className="eyebrow"><span className="dot"/> SMARTARE BOSTADSBESLUT</span>
              <h1>Hitta rätt bostad.<br/><em>Betala rätt pris.</em></h1>
              <p className="hero-copy">Ett bostadsköp är ett av livets största beslut. Få bättre koll på priset, området och bostadens risker – innan du lägger bud.</p>
              <div className="hero-cta">
                <a className="btn btn-dark" href="#analysera">Analysera en bostad <ArrowRight size={16}/></a>
                <a className="btn btn-outline" href="#sa-funkar-det">Upptäck hur det fungerar</a>
              </div>
              <div className="trust-row">
                <div className="trust-avatars"><span className="avatar">A</span><span className="avatar">M</span><span className="avatar">S</span><span className="avatar">J</span></div>
                <span>Mer kunskap inför ditt nästa bostadsköp</span>
              </div>
            </div>
            <div className="hero-visual" aria-label="Exempel på bostadsanalys">
              <div className="dashboard">
                <div className="dash-top"><span className="dash-title">Din bostadsanalys</span><span className="live">EXEMPELrapport</span></div>
                <div className="property-photo"><div className="building"/><span className="photo-label">Exempel · Lägenhet i Stockholm</span></div>
                <div className="dash-price"><div><small>Uppskattat marknadsvärde</small><strong>3 450 000 kr</strong></div><span className="price-tag">−6,5 % mot pris</span></div>
                <div className="dash-metrics">
                  <div className="metric"><small>Utgångspris</small><strong>3,69 M</strong><span>Exempeldata</span></div>
                  <div className="metric"><small>Områdesbetyg</small><strong>84/100</strong><span>Exempeldata</span></div>
                  <div className="metric"><small>Prisnivå</small><strong>Rimlig</strong><span>Exempeldata</span></div>
                </div>
              </div>
              <div className="floating-score"><div className="score-ring">84</div><div><small>PROPERTY SCORE</small><strong>Starkt helhetsintryck</strong></div></div>
            </div>
          </div>
        </section>

        <section className="section" id="analysera">
          <div className="container">
            <div className="section-heading">
              <span className="kicker">BÖRJA HÄR</span>
              <h2>En bättre bostadsaffär börjar med rätt frågor.</h2>
              <p>Ange adressen eller annonsen du är intresserad av. Samla marknadsdata, områdesfakta och riskindikatorer i en tydlig rapport.</p><p style={{marginTop:12}}><a className="text-link" href="/rapport" style={{fontWeight:800}}>Öppna fullständig fastighetsrapport →</a></p>
            </div>
            <div className="analysis-card">
              <div className="form-intro">
                <h3>Analysera en bostad</h3>
                <p>Få en överblick över prisbild, område och viktiga saker att kontrollera innan du går vidare.</p>
                <AnalysisForm />
              </div>
              <div className="result-preview">
                <div className="preview-top"><span>FÖRHANDSVISNING AV RAPPORT</span><ShieldCheck size={18} color="#66866a"/></div>
                <span className="preview-sub">Uppskattat marknadsvärde</span>
                <div className="preview-value">3 450 000 kr</div>
                <span className="preview-sub">Illustrativt exempel – inte en faktisk värdering</span>
                <div className="progress"><span/></div>
                <div className="preview-list">
                  <div className="preview-item"><span>Pris jämfört med marknaden</span><strong>−6,5 %</strong></div>
                  <div className="preview-item"><span>Områdesbetyg</span><strong>84 / 100</strong></div>
                  <div className="preview-item"><span>BRF och ekonomi</span><strong>Att granska</strong></div>
                  <div className="preview-item"><span>Riskindikatorer</span><strong>3 punkter</strong></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="section section-soft" id="funktioner">
          <div className="container">
            <div className="section-heading">
              <span className="kicker">ALLT PÅ ETT STÄLLE</span>
              <h2>Se mer än bara bilderna i annonsen.</h2>
              <p>Vi vill göra bostadsmarknadens information begriplig och användbar – så att du kan fatta beslut med större trygghet.</p>
            </div>
            <div className="features-grid">
              <article className="feature-card"><div className="feature-icon"><BarChart3 size={21}/></div><h3>Prisanalys</h3><p>Jämför utgångspriset med liknande försäljningar och få en indikation på bostadens marknadsvärde.</p></article>
              <article className="feature-card"><div className="feature-icon"><MapPinned size={21}/></div><h3>Områdesanalys</h3><p>Utforska närhet till kollektivtrafik, skolor, service, grönområden och annat som påverkar vardagen.</p></article>
              <article className="feature-card"><div className="feature-icon"><ShieldCheck size={21}/></div><h3>Risker att upptäcka</h3><p>Samla viktiga kontrollpunkter kring byggnaden, föreningen och omgivningen innan du bestämmer dig.</p></article>
              <article className="feature-card"><div className="feature-icon"><Compass size={21}/></div><h3>Hitta rätt område</h3><p>Jämför områden utifrån din budget och det som är viktigt för dig – från pendling till närservice.</p></article>
              <article className="feature-card"><div className="feature-icon"><Building2 size={21}/></div><h3>Förstå din BRF</h3><p>Få hjälp att förstå bostadsrättsföreningens ekonomi, avgifter, skuldsättning och underhållsbehov.</p></article>
              <article className="feature-card"><div className="feature-icon"><TrendingUp size={21}/></div><h3>Marknadens utveckling</h3><p>Följ prisutveckling och lokala trender för att sätta din bostadsaffär i ett större sammanhang.</p></article>
            </div>
          </div>
        </section>

        <section className="section" id="sa-funkar-det">
          <div className="container">
            <div className="section-heading">
              <span className="kicker">ENKELT ATT KOMMA IGÅNG</span>
              <h2>Från bostadsannons till bättre beslutsunderlag.</h2>
              <p>Tre enkla steg för att få en tydligare bild av bostaden du funderar på.</p>
            </div>
            <div className="steps">
              <div className="step"><div className="step-number">01</div><h3>Ange bostaden</h3><p>Klistra in en annonslänk eller skriv in adressen till bostaden du vill undersöka.</p></div>
              <div className="step"><div className="step-number">02</div><h3>Se helhetsbilden</h3><p>Ta del av prisjämförelser, områdesfakta och kontrollpunkter samlade på ett ställe.</p></div>
              <div className="step"><div className="step-number">03</div><h3>Fatta ett tryggare beslut</h3><p>Använd rapporten som stöd när du jämför bostäder och förbereder dig inför budgivningen.</p></div>
            </div>
          </div>
        </section>

        <section className="section section-soft" id="betyg">
          <div className="container score-section">
            <div className="score-copy">
              <span className="kicker">PROPERTY SCORE</span>
              <h2>Ett tydligare betyg på hela bostadsaffären.</h2>
              <p>En bostad är mer än kvadratmeter och utgångspris. Vårt mål är att väga samman flera perspektiv till en begriplig överblick – med tydliga förklaringar bakom varje delbetyg.</p>
              <div className="check-list">
                <div className="check-row"><span className="check"><Check size={13}/></span>Pris i förhållande till jämförbara bostäder</div>
                <div className="check-row"><span className="check"><Check size={13}/></span>Områdets service och kommunikationer</div>
                <div className="check-row"><span className="check"><Check size={13}/></span>Byggnadens och föreningens risker</div>
                <div className="check-row"><span className="check"><Check size={13}/></span>Löpande kostnader och långsiktig ekonomi</div>
              </div>
            </div>
            <div className="score-panel">
              <div className="score-panel-head"><strong>Exempel på bostadsbetyg</strong><span>DEMO</span></div>
              <div className="big-score">84 <small>/ 100</small></div>
              <div style={{color:"#c1d0c4",fontSize:12,marginTop:3}}>Samlat exempelbetyg</div>
              <div className="score-bars">
                <div><div className="score-bar-head"><span>Prisbild</span><strong>88</strong></div><div className="score-track"><span style={{width:"88%"}}/></div></div>
                <div><div className="score-bar-head"><span>Område</span><strong>91</strong></div><div className="score-track"><span style={{width:"91%"}}/></div></div>
                <div><div className="score-bar-head"><span>Byggnad & BRF</span><strong>72</strong></div><div className="score-track"><span style={{width:"72%"}}/></div></div>
                <div><div className="score-bar-head"><span>Boendekostnad</span><strong>83</strong></div><div className="score-track"><span style={{width:"83%"}}/></div></div>
              </div>
            </div>
          </div>
        </section>

        <section className="section" id="priser">
          <div className="container">
            <div className="section-heading">
              <span className="kicker">TYDLIGA PRISER</span>
              <h2>Börja gratis. Gå djupare när du behöver.</h2>
              <p>Exempel på en möjlig prismodell. Funktioner och priser kan justeras innan lansering.</p>
            </div>
            <div className="pricing-grid">
              <article className="price-card"><div className="price-name">Snabbkoll</div><div className="price-amount">0 kr</div><p className="price-desc">För dig som vill få en första överblick.</p><div className="price-features"><span><Check size={15}/>Grundläggande bostadsöversikt</span><span><Check size={15}/>Utvalda områdesfakta</span><span><Check size={15}/>Enkel prisindikation</span></div><a className="btn btn-outline" href="#analysera">Kom igång gratis</a></article>
              <article className="price-card featured"><span className="popular">POPULÄRAST</span><div className="price-name">Fullständig analys</div><div className="price-amount">299 kr <small>/ rapport</small></div><p className="price-desc">För dig som vill undersöka bostaden före budgivning.</p><div className="price-features"><span><Check size={15}/>Fördjupad prisjämförelse</span><span><Check size={15}/>Områdes- och riskanalys</span><span><Check size={15}/>BRF-kontrollpunkter</span><span><Check size={15}/>Samlad rapport</span></div><a className="btn btn-dark" href="#analysera">Analysera en bostad <ArrowRight size={15}/></a></article>
              <article className="price-card"><div className="price-name">Bostadsspanaren</div><div className="price-amount">149 kr <small>/ mån</small></div><p className="price-desc">För dig som jämför flera bostäder under en period.</p><div className="price-features"><span><Check size={15}/>Flera bostadsanalyser</span><span><Check size={15}/>Jämför sparade objekt</span><span><Check size={15}/>Bevaka prisförändringar</span><span><Check size={15}/>Personliga områdesval</span></div><a className="btn btn-outline" href="#analysera">Utforska tjänsten</a></article>
            </div>
          </div>
        </section>


        <section className="section section-soft" id="guider">
          <div className="container">
            <div className="section-heading">
              <span className="kicker">BOSTADSKOLL GUIDER</span>
              <h2>Kunskap som gör dig tryggare som köpare.</h2>
              <p>Läs våra guider om föreningens ekonomi, budgivning och kostnaderna som följer med ett bostadsköp.</p>
            </div>
            <div className="features-grid">
              <article className="feature-card"><div className="feature-icon"><Building2 size={21}/></div><h3>Granska en BRF</h3><p>Förstå skuldsättning, räntor och underhåll innan du köper.</p><a className="guide-inline-link" href="/guider/granska-brf">Läs guiden →</a></article>
              <article className="feature-card"><div className="feature-icon"><Wallet size={21}/></div><h3>Budgivning i Sverige</h3><p>Lär dig hur bud fungerar och vad som faktiskt blir bindande.</p><a className="guide-inline-link" href="/guider/budgivning">Läs guiden →</a></article>
              <article className="feature-card"><div className="feature-icon"><ClipboardCheck size={21}/></div><h3>Kostnader vid köp</h3><p>Planera för lagfart, pantbrev, avgifter och drift.</p><a className="guide-inline-link" href="/guider/kostnader-vid-kop">Läs guiden →</a></article>
            </div>
            <div style={{marginTop:22}}><a className="text-link" href="/guider" style={{fontWeight:800,fontSize:13}}>Alla guider →</a></div>
          </div>
        </section>

        <section className="section">
          <div className="container signup-layout">
            <div><span className="kicker">HÅLL DIG UPPDATERAD</span><h2>Få smartare bostadstips i din inkorg.</h2><p className="signup-description">Anmäl dig för guider, produktnyheter och användbara tips inför bostadsköpet.</p></div>
            <div className="signup-card"><EmailSignup /></div>
          </div>
        </section>

        <section className="section section-soft" id="faq">
          <div className="container faq-wrap">
            <div className="section-heading"><span className="kicker">VANLIGA FRÅGOR</span><h2>Frågor om bostadsanalysen.</h2></div>
            <details className="faq-item"><summary>Varför räcker adressen för att analysera området?</summary><p>Adressen kan ge en geografisk position via OpenStreetMap. Därifrån kan registrerade platser inom en kilometers radie räknas och sammanfattas. Resultatet beror på hur komplett kartinformationen är.</p></details>
            <details className="faq-item"><summary>Är prisjämförelsen en värdering?</summary><p>Nej. Den jämför pris per kvadratmeter med en nationell referensnivå. Den tar inte hänsyn till bostadens skick, läge i byggnaden, föreningens ekonomi eller lokala försäljningar.</p></details>
            <details className="faq-item"><summary>Visar polishändelser exakt var något hänt?</summary><p>Nej. Polismyndighetens API anger ofta koordinater för kommunen eller länet. Händelserna visas därför som kommuninformation och ska inte tolkas som händelser nära den angivna adressen.</p></details>
          </div>
        </section>

        <section className="container" style={{paddingBottom:30}}>
          <div className="cta-band">
            <div><h2>Gör nästa bostadsbeslut lite enklare.</h2><p>Mer kunskap. Färre frågetecken. Ett bättre beslutsunderlag.</p></div>
            <a className="btn btn-lime" href="#analysera">Analysera bostad <ArrowRight size={16}/></a>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container">
          <div className="footer-top">
            <div className="footer-brand"><a className="brand" href="#"><span className="brand-mark"><Home size={19}/></span>BostadsKoll</a><p>Vi gör bostadsinformation enklare att förstå – så att du kan fatta mer genomtänkta beslut på bostadsmarknaden.</p></div>
            <div className="footer-links">
              <div><strong>Utforska</strong><a href="#funktioner">Funktioner</a><a href="#sa-funkar-det">Så fungerar det</a><a href="#priser">Priser</a>
            <a href="/guider">Guider</a></div>
              <div><strong>Information</strong><a href="mailto:hej@bostadskoll.se">Kontakta oss</a><a href="/integritetspolicy">Integritetspolicy</a><a href="/guider">Guider</a><a href="#villkor">Villkor</a></div>
            </div>
          </div>
          <div className="footer-bottom"><span>© {new Date().getFullYear()} BostadsKoll. Alla rättigheter förbehållna.</span><span>Byggt för smartare bostadsbeslut i Sverige.</span></div>
          <p id="integritet" style={{fontSize:10,color:"#9aa39c",lineHeight:1.6,marginTop:18}}>BostadsKoll är en konceptuell demoversion. Uppskattningar och poäng i exemplen är illustrativa och utgör inte finansiell rådgivning, besiktning eller faktisk värdering. Kontrollera alltid uppgifter med relevanta och aktuella källor.</p>
          <span id="villkor"/>
        </div>
      </footer>
    </>
  );
}
