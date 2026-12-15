import { FormEvent, useEffect, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Blocks,
  ChevronDown,
  Download,
  ExternalLink,
  Globe2,
  Layers3,
  Mail,
  Menu,
  MonitorSmartphone,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";

type Language = "sw" | "en";
type RouteName = "home" | "about" | "services" | "projects" | "project" | "docs" | "doc" | "contact";
type Route =
  | { name: "home" | "about" | "services" | "projects" | "docs" | "contact" }
  | { name: "project"; slug: string }
  | { name: "doc"; slug: string };

type Project = {
  slug: string;
  title: string;
  category: string;
  description: string;
  tags: string[];
  year: string;
};

type DocumentItem = {
  slug: string;
  title: string;
  category: string;
  description: string;
  format: "PDF" | "MD";
  updatedAt: string;
  sections: string[];
  fileUrl: string | null;
};

type LoadState = "loading" | "ready" | "error";

const copy = {
  sw: {
    nav: [
      ["Nyumbani", "home"],
      ["Kuhusu", "about"],
      ["Huduma", "services"],
      ["Miradi", "projects"],
      ["Nyaraka", "docs"],
      ["Wasiliana", "contact"],
    ] as [string, RouteName][],
    start: "Anzisha mradi",
    eyebrow: "REMORI TECHNOLOGIES",
    heroTitle: "Teknolojia iliyoundwa",
    heroAccent: "kutatua tatizo halisi.",
    heroBody: "Tunaunda programu za wavuti na rununu, mifumo ya biashara na suluhu za kidijitali zinazoweza kukua.",
    viewServices: "Ona huduma",
    viewProjects: "Fungua miradi",
    aboutEyebrow: "SISI NI NANI",
    aboutTitle: "Tunaboresha mawazo kuwa bidhaa zinazofanya kazi.",
    aboutBody: "Remori Technologies ni kampuni ya teknolojia ya Tanzania. Tunachanganya engineering, product design na uelewa wa biashara ili kujenga bidhaa rahisi, salama na inayoweza kukua.",
    servicesEyebrow: "HUDUMA",
    servicesTitle: "Chuo kimoja, suluhu nyingi.",
    servicesBody: "Tunashughulikia bidhaa kutoka kwenye discovery hadi deployment na maintenance.",
    services: [
      ["Web software", "Mifumo ya wavuti na dashboards zilizoundwa kwa mchakato wa biashara halisi."],
      ["Mobile applications", "Applications za Android na iOS kwa React Native na Expo."],
      ["Backend systems", "APIs, authentication, databases na integrations zinazoweza kukua."],
      ["Product & design", "User research, UX, interface design na design systems."],
    ],
    projectsEyebrow: "PORTFOLIO",
    projectsTitle: "Miradi ya Remori",
    projectsBody: "Hizi ni bidhaa na suluhu zinazochapishwa na timu ya Remori.",
    docsEyebrow: "MAELEZO",
    docsTitle: "Nyaraka",
    docsBody: "Vitabu, mwongozo na taarifa za kitaalamu zilizochapishwa.",
    contactTitle: "Tuambie mradi wako.",
    contactBody: "Tuma maelezo ya bidhaa, muda na bajeti. Tutajibu kwa hatua inayofuata.",
    name: "Jina",
    email: "Barua pepe",
    service: "Aina ya huduma",
    message: "Maelezo ya mradi",
    send: "Tuma",
    sending: "Inatuma...",
    sent: "Ujumbe umetumwa.",
    failed: "Ujumbe haukutumwa.",
    loading: "Inapakia...",
    noProjects: "Hakuna miradi iliyochapishwa.",
    noProjectsBody: "Miradi itaonekana hapa mara tu itakaporekebishwa na kuchapishwa.",
    noDocs: "Hakuna nyaraka zilizochapishwa.",
    noDocsBody: "Nyaraka zitauonekana hapa mara tu zitakaporekebishwa na kuchapishwa.",
    notFound: "Taarifa haijapatikana.",
    error: "Imeshindikana kupakia taarifa.",
    retry: "Jaribu tena",
    open: "Fungua",
    backProjects: "Rudi miradini",
    backDocs: "Rudi nyarakani",
    download: "Download",
    read: "Soma",
  },
  en: {
    nav: [
      ["Home", "home"],
      ["About", "about"],
      ["Services", "services"],
      ["Projects", "projects"],
      ["Documentation", "docs"],
      ["Contact", "contact"],
    ] as [string, RouteName][],
    start: "Start a project",
    eyebrow: "REMORI TECHNOLOGIES",
    heroTitle: "Technology built",
    heroAccent: "to solve real problems.",
    heroBody: "We build web and mobile applications, business systems and digital solutions designed to scale.",
    viewServices: "View services",
    viewProjects: "Explore projects",
    aboutEyebrow: "ABOUT US",
    aboutTitle: "We turn ideas into products that work.",
    aboutBody: "Remori Technologies is a Tanzania technology company combining engineering, product design and business understanding to build simple, secure and scalable products.",
    servicesEyebrow: "SERVICES",
    servicesTitle: "One team, many solutions.",
    servicesBody: "We support products from discovery through deployment and maintenance.",
    services: [
      ["Web software", "Web systems and dashboards designed around real business workflows."],
      ["Mobile applications", "Android and iOS applications built with React Native and Expo."],
      ["Backend systems", "APIs, authentication, databases and integrations designed to scale."],
      ["Product & design", "User research, UX, interface design and reusable design systems."],
    ],
    projectsEyebrow: "PORTFOLIO",
    projectsTitle: "Remori projects",
    projectsBody: "These are products and solutions published by the Remori team.",
    docsEyebrow: "REFERENCE",
    docsTitle: "Documentation",
    docsBody: "Published handbooks, guides and technical references.",
    contactTitle: "Tell us about your project.",
    contactBody: "Share your product idea, timeline and budget. We will reply with the next step.",
    name: "Name",
    email: "Email",
    service: "Service",
    message: "Project details",
    send: "Send",
    sending: "Sending...",
    sent: "Message sent.",
    failed: "Message could not be sent.",
    loading: "Loading...",
    noProjects: "No published projects.",
    noProjectsBody: "Projects will appear here when they are published.",
    noDocs: "No published documentation.",
    noDocsBody: "Documentation will appear here when it is published.",
    notFound: "Information not found.",
    error: "Information could not be loaded.",
    retry: "Try again",
    open: "Open",
    backProjects: "Back to projects",
    backDocs: "Back to documentation",
    download: "Download",
    read: "Read",
  },
};

function readRoute(): Route {
  const segments = window.location.pathname.replace(/\/+$/, "").split("/").filter(Boolean);
  if (segments[0] === "projects") return segments[1] ? { name: "project", slug: segments[1] } : { name: "projects" };
  if (segments[0] === "docs") return segments[1] ? { name: "doc", slug: segments[1] } : { name: "docs" };
  if (segments[0] === "about") return { name: "about" };
  if (segments[0] === "services") return { name: "services" };
  if (segments[0] === "contact") return { name: "contact" };
  return { name: "home" };
}

function navigate(path: string) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function Header({
  language,
  setLanguage,
}: {
  language: Language;
  setLanguage: (language: Language) => void;
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const t = copy[language];

  return (
    <header className="site-header">
      <a className="brand" href="/" onClick={(event) => { event.preventDefault(); navigate("/"); }} aria-label="Remori Technologies">
        <img className="brand-mark" src="/vikoba-mark.png" alt="" />
        <span><strong>REMORI</strong><small>TECHNOLOGIES</small></span>
      </a>
      <nav className={menuOpen ? "nav-links open" : "nav-links"} aria-label="Main navigation">
        {t.nav.map(([label, route]) => (
          <a
            key={route}
            href={route === "home" ? "/" : `/${route}`}
            onClick={(event) => {
              event.preventDefault();
              setMenuOpen(false);
              navigate(route === "home" ? "/" : `/${route}`);
            }}
          >
            {label}
          </a>
        ))}
      </nav>
      <div className="header-actions">
        <button className="language-toggle" type="button" onClick={() => setLanguage(language === "sw" ? "en" : "sw")}>
          <Globe2 size={15} />
          {language === "sw" ? "SW" : "EN"}
          <ChevronDown size={13} />
        </button>
        <a
          className="header-cta"
          href="/contact"
          onClick={(event) => { event.preventDefault(); navigate("/contact"); }}
        >
          {t.start} <ArrowRight size={15} />
        </a>
        <button className="menu-toggle" type="button" aria-label="Toggle navigation" onClick={() => setMenuOpen((open) => !open)}>
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </header>
  );
}

function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <header className="page-header">
      <span className="page-eyebrow"><i /> {eyebrow}</span>
      <h1>{title}</h1>
      <p>{description}</p>
    </header>
  );
}

function EmptyState({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="empty-state">
      <span className="empty-mark"><span /><span /></span>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

function HomePage({ language }: { language: Language }) {
  const t = copy[language];
  const serviceIcons = [MonitorSmartphone, Smartphone, Blocks, Layers3];

  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <span className="page-eyebrow"><i /> {t.eyebrow}</span>
          <h1>{t.heroTitle}<br /><em>{t.heroAccent}</em></h1>
          <p>{t.heroBody}</p>
          <div className="hero-actions">
            <a className="button button-dark" href="/services" onClick={(event) => { event.preventDefault(); navigate("/services"); }}>
              {t.viewServices} <ArrowRight size={16} />
            </a>
            <a className="text-link" href="/projects" onClick={(event) => { event.preventDefault(); navigate("/projects"); }}>
              {t.viewProjects} <ArrowRight size={16} />
            </a>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-grid" />
          <div className="hero-console">
            <div className="console-top">
              <span className="console-logo">R</span>
              <span className="console-menu">•••</span>
            </div>
            <div className="console-layout">
              <div className="console-side"><i /><i /><i /><i /></div>
              <div className="console-main">
                <div className="console-metrics">
                  <span /><span /><span />
                </div>
                <div className="console-chart">
                  {[30, 48, 38, 64, 52, 76, 61, 88, 70, 92].map((height, index) => (
                    <i key={index} style={{ height: `${height}%` }} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="trust-row">
        <span><ShieldCheck size={17} /> {language === "sw" ? "Imejengwa kwa Tanzania" : "Built for Tanzania"}</span>
        <span><Layers3 size={17} /> {language === "sw" ? "Suluhu zinazoweza kukua" : "Solutions that scale"}</span>
        <span><ShieldCheck size={17} /> {language === "sw" ? "Usalama kwa msingi" : "Security by design"}</span>
      </section>

      <section className="home-section">
        <div className="section-heading">
          <PageHeader eyebrow={t.aboutEyebrow} title={t.aboutTitle} description={t.aboutBody} />
          <a className="text-link" href="/about" onClick={(event) => { event.preventDefault(); navigate("/about"); }}>
            {language === "sw" ? "Soma kuhusu Remori" : "About Remori"} <ArrowRight size={16} />
          </a>
        </div>
      </section>

      <section className="home-services">
        <div className="section-heading compact">
          <PageHeader eyebrow={t.servicesEyebrow} title={t.servicesTitle} description={t.servicesBody} />
        </div>
        <div className="service-grid">
          {t.services.map((service, index) => {
            const Icon = serviceIcons[index];
            return (
              <article key={service[0]} className="service-card">
                <span className="card-index">0{index + 1}</span>
                <span className="service-icon"><Icon size={20} /></span>
                <h2>{service[0]}</h2>
                <p>{service[1]}</p>
              </article>
            );
          })}
        </div>
        <a className="button button-outline" href="/services" onClick={(event) => { event.preventDefault(); navigate("/services"); }}>
          {language === "sw" ? "Angalia huduma zote" : "View all services"} <ArrowRight size={16} />
        </a>
      </section>
    </main>
  );
}

function AboutPage({ language }: { language: Language }) {
  const t = copy[language];
  return (
    <main className="inner-page">
      <PageHeader eyebrow={t.aboutEyebrow} title={t.aboutTitle} description={t.aboutBody} />
      <div className="about-grid">
        <article>
          <span>{language === "sw" ? "DHAMIRA" : "MISSION"}</span>
          <h2>{language === "sw" ? "Teknolojia ya thamani, sio teknolojia kwa ajili yake." : "Technology with value, not technology for its own sake."}</h2>
        </article>
        <article>
          <span>{language === "sw" ? "NAMNA YA KAZI" : "HOW WE WORK"}</span>
          <h2>{language === "sw" ? "Discovery, design, engineering na delivery." : "Discovery, design, engineering and delivery."}</h2>
        </article>
      </div>
    </main>
  );
}

function ServicesPage({ language }: { language: Language }) {
  const t = copy[language];
  const serviceIcons = [MonitorSmartphone, Smartphone, Blocks, Layers3];
  return (
    <main className="inner-page">
      <PageHeader eyebrow={t.servicesEyebrow} title={t.servicesTitle} description={t.servicesBody} />
      <div className="service-grid service-grid-large">
        {t.services.map((service, index) => {
          const Icon = serviceIcons[index];
          return (
            <article key={service[0]} className="service-card">
              <span className="card-index">0{index + 1}</span>
              <span className="service-icon"><Icon size={22} /></span>
              <h2>{service[0]}</h2>
              <p>{service[1]}</p>
              <a href="/contact" onClick={(event) => { event.preventDefault(); navigate("/contact"); }}>
                <ArrowRight size={17} />
              </a>
            </article>
          );
        })}
      </div>
    </main>
  );
}

function ProjectsPage({
  projects,
  loadState,
  language,
  retry,
}: {
  projects: Project[];
  loadState: LoadState;
  language: Language;
  retry: () => void;
}) {
  const t = copy[language];
  return (
    <main className="inner-page">
      <PageHeader eyebrow={t.projectsEyebrow} title={t.projectsTitle} description={t.projectsBody} />
      {loadState === "loading" ? (
        <div className="loading-grid" aria-live="polite">
          <span /><span /><span />
        </div>
      ) : loadState === "error" ? (
        <div className="error-state">
          <h2>{t.error}</h2>
          <button type="button" className="button button-outline" onClick={retry}>{t.retry}</button>
        </div>
      ) : projects.length === 0 ? (
        <EmptyState title={t.noProjects} description={t.noProjectsBody} />
      ) : (
        <div className="projects-grid">
          {projects.map((project, index) => (
            <article className="project-card" key={project.slug}>
              <div className="project-card-top">
                <span>0{index + 1}</span>
                <span>{project.year}</span>
              </div>
              <div className="project-card-body">
                <span className="item-category">{project.category}</span>
                <h2>{project.title}</h2>
                <p>{project.description}</p>
                {project.tags.length > 0 ? (
                  <div className="tag-row">
                    {project.tags.map((tag) => <span key={tag}>{tag}</span>)}
                  </div>
                ) : null}
              </div>
              <a
                className="card-link"
                href={`/projects/${project.slug}`}
                onClick={(event) => { event.preventDefault(); navigate(`/projects/${project.slug}`); }}
                aria-label={`${t.open} ${project.title}`}
              >
                <ArrowRight size={18} />
              </a>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

function ProjectDetailPage({
  project,
  projects,
  loadState,
  language,
}: {
  project?: Project;
  projects: Project[];
  loadState: LoadState;
  language: Language;
}) {
  const t = copy[language];
  if (loadState === "loading") return <main className="inner-page"><div className="loading-line" /></main>;
  if (!project) return (
    <main className="inner-page">
      <EmptyState title={t.notFound} description={language === "sw" ? "Mradi huu haujapatikana au haujachapishwa." : "This project was not found or is not published."} />
    </main>
  );
  const nextProject = projects.find((item) => item.slug !== project.slug);

  return (
    <main className="inner-page project-detail">
      <a className="back-link" href="/projects" onClick={(event) => { event.preventDefault(); navigate("/projects"); }}>
        <ArrowRight size={15} /> {t.backProjects}
      </a>
      <PageHeader eyebrow={`${project.category} / ${project.year}`} title={project.title} description={project.description} />
      {project.tags.length > 0 ? (
        <div className="tag-row project-detail-tags">
          {project.tags.map((tag) => <span key={tag}>{tag}</span>)}
        </div>
      ) : null}
      {nextProject ? (
        <a
          className="next-project"
          href={`/projects/${nextProject.slug}`}
          onClick={(event) => { event.preventDefault(); navigate(`/projects/${nextProject.slug}`); }}
        >
          <span>{language === "sw" ? "Mradi unaofuata" : "Next project"} · {nextProject.category}</span>
          <strong>{nextProject.title}</strong>
          <ArrowRight size={20} />
        </a>
      ) : null}
    </main>
  );
}

function DocsPage({
  documents,
  loadState,
  language,
  retry,
}: {
  documents: DocumentItem[];
  loadState: LoadState;
  language: Language;
  retry: () => void;
}) {
  const t = copy[language];
  return (
    <main className="inner-page">
      <PageHeader eyebrow={t.docsEyebrow} title={t.docsTitle} description={t.docsBody} />
      {loadState === "loading" ? (
        <div className="loading-grid" aria-live="polite"><span /><span /><span /></div>
      ) : loadState === "error" ? (
        <div className="error-state">
          <h2>{t.error}</h2>
          <button type="button" className="button button-outline" onClick={retry}>{t.retry}</button>
        </div>
      ) : documents.length === 0 ? (
        <EmptyState title={t.noDocs} description={t.noDocsBody} />
      ) : (
        <div className="docs-list">
          {documents.map((documentItem) => (
            <article className="doc-row" key={documentItem.slug}>
              <span className="doc-format">{documentItem.format}</span>
              <div className="doc-copy">
                <span className="item-category">{documentItem.category}</span>
                <h2>{documentItem.title}</h2>
                <p>{documentItem.description}</p>
                {documentItem.updatedAt ? (
                  <small>{language === "sw" ? "Ilisasishwa" : "Updated"} {documentItem.updatedAt}</small>
                ) : null}
              </div>
              <div className="doc-actions">
                <a
                  href={`/docs/${documentItem.slug}`}
                  onClick={(event) => { event.preventDefault(); navigate(`/docs/${documentItem.slug}`); }}
                >
                  {t.read} <ArrowRight size={15} />
                </a>
                {documentItem.fileUrl ? (
                  <a href={documentItem.fileUrl} target="_blank" rel="noreferrer">
                    {t.download} <ExternalLink size={15} />
                  </a>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}

function DocDetailPage({
  documentItem,
  documents,
  loadState,
  language,
}: {
  documentItem?: DocumentItem;
  documents: DocumentItem[];
  loadState: LoadState;
  language: Language;
}) {
  const t = copy[language];
  if (loadState === "loading") return <main className="inner-page"><div className="loading-line" /></main>;
  if (!documentItem) return (
    <main className="inner-page">
      <EmptyState title={t.notFound} description={language === "sw" ? "Nyaraka hii haijapatikana au haijachapishwa." : "This document was not found or is not published."} />
    </main>
  );

  return (
    <main className="inner-page doc-detail">
      <a className="back-link" href="/docs" onClick={(event) => { event.preventDefault(); navigate("/docs"); }}>
        <ArrowRight size={15} /> {t.backDocs}
      </a>
      <div className="doc-detail-layout">
        <aside>
          <span>{language === "sw" ? "MAUDHUI" : "CONTENTS"}</span>
          {documentItem.sections.map((section, index) => (
            <a key={section} href={`#section-${index}`}>{String(index + 1).padStart(2, "0")} {section}</a>
          ))}
        </aside>
        <article>
          <header className="doc-article-header">
            <span className="item-category">{documentItem.category} · {documentItem.format}</span>
            <h1>{documentItem.title}</h1>
            <p>{documentItem.description}</p>
            {documentItem.fileUrl ? (
              <a className="button button-dark" href={documentItem.fileUrl} target="_blank" rel="noreferrer">
                {t.download} <Download size={16} />
              </a>
            ) : null}
          </header>
          {documentItem.sections.map((section, index) => (
            <section id={`section-${index}`} key={section}>
              <span>0{index + 1}</span>
              <h2>{section}</h2>
            </section>
          ))}
        </article>
      </div>
      {documents.length > 1 ? (
        <a className="next-project" href="/docs" onClick={(event) => { event.preventDefault(); navigate("/docs"); }}>
          <span>{language === "sw" ? "Nyaraka zote" : "All documentation"}</span>
          <strong>{documents.length}</strong>
          <ArrowRight size={20} />
        </a>
      ) : null}
    </main>
  );
}

function ContactPage({ language }: { language: Language }) {
  const t = copy[language];
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("sending");
    const form = event.currentTarget;
    const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY as string | undefined;
    if (!accessKey) {
      setStatus("error");
      return;
    }
    const body = new FormData(form);
    body.append("access_key", accessKey);
    body.append("subject", "New Remori Technologies enquiry");
    try {
      const response = await fetch("https://api.web3forms.com/submit", { method: "POST", body });
      const payload = await response.json();
      if (!payload.success) throw new Error("Submission rejected");
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  return (
    <main className="inner-page contact-page">
      <PageHeader eyebrow="CONTACT" title={t.contactTitle} description={t.contactBody} />
      <div className="contact-layout">
        <aside>
          <span>{language === "sw" ? "MAWASILIANO" : "CONTACT"}</span>
          <a href="mailto:hello@remori.tech"><Mail size={17} /> hello@remori.tech</a>
          <a href="/projects" onClick={(event) => { event.preventDefault(); navigate("/projects"); }}>
            {language === "sw" ? "Ona miradi" : "View projects"} <ArrowRight size={16} />
          </a>
        </aside>
        <form className="contact-form" onSubmit={submit}>
          <div className="form-grid">
            <label>{t.name}<input name="name" required /></label>
            <label>{t.email}<input name="email" type="email" required /></label>
          </div>
          <label>{t.service}
            <select name="service" defaultValue="">
              <option value="" disabled>—</option>
              {t.services.map((service) => <option key={service[0]} value={service[0]}>{service[0]}</option>)}
            </select>
          </label>
          <label>{t.message}<textarea name="message" required rows={7} /></label>
          <button className="button button-dark" type="submit" disabled={status === "sending"}>
            {status === "sending" ? t.sending : t.send} <ArrowRight size={16} />
          </button>
          {status === "sent" ? <p className="form-status">{t.sent}</p> : null}
          {status === "error" ? <p className="form-status">{t.failed}</p> : null}
        </form>
      </div>
    </main>
  );
}

function Footer({ language }: { language: Language }) {
  return (
    <footer className="site-footer">
      <a className="brand" href="/" onClick={(event) => { event.preventDefault(); navigate("/"); }}>
        <img className="brand-mark" src="/vikoba-mark.png" alt="" />
        <span><strong>REMORI</strong><small>TECHNOLOGIES</small></span>
      </a>
      <nav aria-label="Footer navigation">
        <a href="/about" onClick={(event) => { event.preventDefault(); navigate("/about"); }}>{language === "sw" ? "Kuhusu" : "About"}</a>
        <a href="/projects" onClick={(event) => { event.preventDefault(); navigate("/projects"); }}>{language === "sw" ? "Miradi" : "Projects"}</a>
        <a href="/docs" onClick={(event) => { event.preventDefault(); navigate("/docs"); }}>{language === "sw" ? "Nyaraka" : "Documentation"}</a>
        <a href="/contact" onClick={(event) => { event.preventDefault(); navigate("/contact"); }}>{language === "sw" ? "Mawasiliano" : "Contact"}</a>
      </nav>
      <span>© {new Date().getFullYear()} Remori Technologies</span>
    </footer>
  );
}

export default function App() {
  const [language, setLanguage] = useState<Language>("sw");
  const [route, setRoute] = useState<Route>(readRoute);
  const [projects, setProjects] = useState<Project[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [projectState, setProjectState] = useState<LoadState>("loading");
  const [documentState, setDocumentState] = useState<LoadState>("loading");
  const [projectRequest, setProjectRequest] = useState(0);
  const [documentRequest, setDocumentRequest] = useState(0);

  useEffect(() => {
    const handleRoute = () => setRoute(readRoute());
    window.addEventListener("popstate", handleRoute);
    return () => window.removeEventListener("popstate", handleRoute);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const apiUrl = import.meta.env.VITE_API_URL as string | undefined;
    if (!apiUrl) {
      setProjects([]);
      setProjectState("error");
      return () => controller.abort();
    }
    setProjectState("loading");
    fetch(`${apiUrl.replace(/\/+$/, "")}/api/v1/website/projects`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Projects request failed");
        return response.json();
      })
      .then((payload: { data?: Project[] }) => {
        setProjects(Array.isArray(payload.data) ? payload.data : []);
        setProjectState("ready");
      })
      .catch((error) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setProjects([]);
        setProjectState("error");
      });
    return () => controller.abort();
  }, [projectRequest]);

  useEffect(() => {
    const controller = new AbortController();
    const apiUrl = import.meta.env.VITE_API_URL as string | undefined;
    if (!apiUrl) {
      setDocuments([]);
      setDocumentState("error");
      return () => controller.abort();
    }
    setDocumentState("loading");
    fetch(`${apiUrl.replace(/\/+$/, "")}/api/v1/website/documents`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Documents request failed");
        return response.json();
      })
      .then((payload: { data?: DocumentItem[] }) => {
        setDocuments(Array.isArray(payload.data) ? payload.data : []);
        setDocumentState("ready");
      })
      .catch((error) => {
        if (error instanceof Error && error.name === "AbortError") return;
        setDocuments([]);
        setDocumentState("error");
      });
    return () => controller.abort();
  }, [documentRequest]);

  let page: ReactNode;
  if (route.name === "home") page = <HomePage language={language} />;
  else if (route.name === "about") page = <AboutPage language={language} />;
  else if (route.name === "services") page = <ServicesPage language={language} />;
  else if (route.name === "contact") page = <ContactPage language={language} />;
  else if (route.name === "projects") page = (
    <ProjectsPage projects={projects} loadState={projectState} language={language} retry={() => setProjectRequest((value) => value + 1)} />
  );
  else if (route.name === "project") page = (
    <ProjectDetailPage project={projects.find((item) => item.slug === route.slug)} projects={projects} loadState={projectState} language={language} />
  );
  else if (route.name === "docs") page = (
    <DocsPage documents={documents} loadState={documentState} language={language} retry={() => setDocumentRequest((value) => value + 1)} />
  );
  else if (route.name === "doc") page = (
    <DocDetailPage documentItem={documents.find((item) => item.slug === route.slug)} documents={documents} loadState={documentState} language={language} />
  );
  else page = <HomePage language={language} />;

  return (
    <div className="site-shell">
      <Header language={language} setLanguage={setLanguage} />
      {page}
      <Footer language={language} />
    </div>
  );
}
