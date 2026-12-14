import { FormEvent, useEffect, useState } from "react";
import {
  ArrowRight,
  Blocks,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  Globe2,
  Layers3,
  Mail,
  Menu,
  MessageCircle,
  MonitorSmartphone,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";

type Language = "sw" | "en";
type Route =
  | { name: "home" }
  | { name: "projects" }
  | { name: "project"; slug: string }
  | { name: "docs" }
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
};

const copy = {
  sw: {
    nav: ["Huduma", "Miradi", "Nyaraka", "Wasiliana"],
    start: "Anzisha mradi",
    eyebrow: "TECHNOLOGY WITH PURPOSE",
    heroTitle1: "Tunaunda teknolojia",
    heroTitle2: "inayoleta matokeo.",
    heroBody:
      "Remori Technologies inajenga suluhu za dijitali, mifumo ya biashara na programu za simu zinazofanya kazi kwa watu na mashirika.",
    explore: "Ona huduma",
    work: "Miradi yetu",
    badge1: "Imejengwa kwa Tanzania",
    badge2: "Suluhu za kisasa",
    badge3: "Usalama kwa msingi",
    servicesTitle: "Tunachofanya",
    servicesBody: "Kutoka idea hadi mfumo ulio tayari kwa matumizi.",
    services: [
      ["Huduma za software", "Mifumo maalum ya wavuti, programu za usimamizi na microservices inayoweza kukua."],
      ["App za rununu", "Programu za Android na iOS zilizojengwa kwa Expo/React Native."],
      ["Digital transformation", "Automated workflows, dashboards na miundombinu ya kifedha/digital."],
      ["Ux na brand systems", "Muundo wa bidhaa unaoeleweka, kuonekana kwa upande wa brand na interface zenye nguvu."],
    ],
    projectsTitle: "Miradi iliyojengwa",
    projectsBody: "Bidhaa zetu zinatafsiri changamoto halisi kuwa suluhu rahisi.",
    projectTitle: "Vikoba Kidigitali",
    projectBody: "App ya usimamizi wa vikundi na shughuli za kifedha, ikiwa na akaunti, vikundi, usalama na uthibitishaji.",
    projectTag: "MOBILE + WEB",
    projectLink: "Ona bidhaa",
    docsTitle: "Documentation",
    docsBody: "Nywila za kitaalamu na mikataba ya bidhaa hii zinapatikana hapa.",
    docs: [
      ["Company profile", "Muhtasari wa Remori Technologies na maeneo tunayojihusisha nayo.", "PDF"],
      ["Product handbook", "Mwongozo wa bidhaa, vipengele na matumizi yaliyopendekezwa.", "PDF"],
      ["Developer guide", "Muundo wa API, authentication na mtiririko wa uunganishaji.", "MD"],
    ],
    download: "Download",
    view: "View",
    contactTitle: "Tuanze kutengeneza jambo kubwa.",
    contactBody: "Tuambie mradi wako, muda na bajeti. Tutajibu kwa proposal ya wazi.",
    name: "Jina lako",
    email: "Barua pepe",
    service: "Huduma inayohitajika",
    message: "Eleza mradi wako",
    send: "Tuma ujumbe",
    sending: "Inatuma...",
    sent: "Ujumbe umetumwa. Tutawasiliana nawe.",
    failed: "Imeshindikana kutuma. Tafadhali jaribu tena.",
  },
  en: {
    nav: ["Services", "Projects", "Documentation", "Contact"],
    start: "Start a project",
    eyebrow: "TECHNOLOGY WITH PURPOSE",
    heroTitle1: "We build technology",
    heroTitle2: "that creates outcomes.",
    heroBody:
      "Remori Technologies designs digital products, business systems and mobile applications built for people and organizations.",
    explore: "Explore services",
    work: "View projects",
    badge1: "Built for Tanzania",
    badge2: "Modern solutions",
    badge3: "Security by design",
    servicesTitle: "What we do",
    servicesBody: "From idea to a system ready for real use.",
    services: [
      ["Software services", "Custom web systems, administration platforms and scalable microservices."],
      ["Mobile apps", "Android and iOS apps built with Expo and React Native."],
      ["Digital transformation", "Automated workflows, dashboards and digital financial infrastructure."],
      ["UX and brand systems", "Clear product design, strong brand presence and reliable interfaces."],
    ],
    projectsTitle: "Built projects",
    projectsBody: "Our products turn real challenges into simple solutions.",
    projectTitle: "Vikoba Kidigitali",
    projectBody: "A digital cooperative management app with accounts, groups, security and identity verification.",
    projectTag: "MOBILE + WEB",
    projectLink: "View product",
    docsTitle: "Documentation",
    docsBody: "Professional product information and technical documents are available below.",
    docs: [
      ["Company profile", "An overview of Remori Technologies and our areas of expertise.", "PDF"],
      ["Product handbook", "A guide to product features and recommended usage.", "PDF"],
      ["Developer guide", "API structure, authentication and integration workflows.", "MD"],
    ],
    download: "Download",
    view: "View",
    contactTitle: "Let us build something great.",
    contactBody: "Tell us about your project, timeline and budget. We will reply with a clear proposal.",
    name: "Your name",
    email: "Email address",
    service: "Required service",
    message: "Describe your project",
    send: "Send message",
    sending: "Sending...",
    sent: "Message sent. We will be in touch.",
    failed: "Could not send the message. Please try again.",
  },
};

const serviceIcons = [MonitorSmartphone, Smartphone, Blocks, Layers3];

const fallbackProjects: Project[] = [
  {
    slug: "vikoba-kidigitali",
    title: "Vikoba Kidigitali",
    category: "Mobile + Web",
    description:
      "Mfumo wa kidijitali wa usimamizi wa vikundi, michango, akaunti, taarifa za fedha na uthibitishaji wa wanachama.",
    tags: ["React Native", "Expo", "Node.js", "PostgreSQL"],
    year: "2026",
  },
  {
    slug: "remori-command",
    title: "Remori Command",
    category: "Business Platform",
    description:
      "Dashibodi ya operesheni kwa timu, miradi, ripoti na ufuatiliaji wa kazi kwa wakati halisi.",
    tags: ["React", "TypeScript", "PostgreSQL"],
    year: "2026",
  },
  {
    slug: "remori-commerce",
    title: "Remori Commerce",
    category: "Digital Commerce",
    description:
      "Mfumo wa biashara ya kidijitali unaounganisha bidhaa, mawasiliano, malipo na usimamizi wa wateja.",
    tags: ["Next.js", "Payments", "API"],
    year: "2026",
  },
];

const fallbackDocuments: DocumentItem[] = [
  {
    slug: "company-profile",
    title: "Company Profile",
    category: "Company",
    description: "Historia, dhamira, maono na maeneo ya utaalamu ya Remori Technologies.",
    format: "PDF",
    updatedAt: "2026-12-14",
    sections: ["Muhtasari", "Dhamira", "Huduma", "Utaratibu wa kazi", "Mawasiliano"],
  },
  {
    slug: "vikoba-product-handbook",
    title: "Vikoba Product Handbook",
    category: "Product",
    description: "Mwongozo kamili wa vipengele, watumiaji na mifumo ya Vikoba Kidigitali.",
    format: "PDF",
    updatedAt: "2026-12-14",
    sections: ["Uanzishaji", "Usajili", "Vikundi", "Michango", "Usalama", "Ripoti"],
  },
  {
    slug: "developer-api-guide",
    title: "Developer API Guide",
    category: "Technical",
    description: "Kanuni za API, authentication, error handling na uunganishaji wa backend.",
    format: "MD",
    updatedAt: "2026-12-14",
    sections: ["Authentication", "API Base URL", "Requests", "Responses", "Errors", "Webhooks"],
  },
  {
    slug: "security-whitepaper",
    title: "Security & Privacy",
    category: "Security",
    description: "Ngazi za usalama, usimamizi wa viti, encryption na usajili wa tukio.",
    format: "PDF",
    updatedAt: "2026-12-14",
    sections: ["Threat model", "Identity", "Session security", "Data protection", "Audit logs"],
  },
  {
    slug: "brand-guidelines",
    title: "Brand Guidelines",
    category: "Brand",
    description: "Sarufi ya nembo, typography, rangi na matumizi ya visual identity ya Remori.",
    format: "PDF",
    updatedAt: "2026-12-14",
    sections: ["Logo", "Monochrome palette", "Typography", "Photography", "Digital usage"],
  },
  {
    slug: "delivery-process",
    title: "Project Delivery Process",
    category: "Operations",
    description: "Mtiririko wa discovery, design, development, QA, launch na support.",
    format: "MD",
    updatedAt: "2026-12-14",
    sections: ["Discovery", "Wireframes", "Development", "Testing", "Deployment", "Support"],
  },
];

function readRoute(): Route {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  const segments = path.split("/").filter(Boolean);
  if (segments[0] === "projects") {
    return segments[1] ? { name: "project", slug: segments[1] } : { name: "projects" };
  }
  if (segments[0] === "docs") {
    return segments[1] ? { name: "doc", slug: segments[1] } : { name: "docs" };
  }
  return { name: "home" };
}

function navigate(path: string) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
  window.scrollTo({ top: 0, behavior: "smooth" });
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
      <div className="eyebrow"><span /> {eyebrow}</div>
      <h1>{title}</h1>
      <p>{description}</p>
    </header>
  );
}

function ProjectsPage({ projects, language }: { projects: Project[]; language: Language }) {
  return (
    <div className="inner-page">
      <PageHeader
        eyebrow="SELECTED WORK"
        title={language === "sw" ? "Miradi yetu" : "Our projects"}
        description={
          language === "sw"
            ? "Suluhu zetu zinajengwa kwa changamoto halisi, kutoka kwenye idea hadi mfumo unaoweza kukua."
            : "Our solutions are built for real challenges, from idea to a system ready to scale."
        }
      />
      <div className="projects-index">
        {projects.map((project, index) => (
          <article className="project-index-card" key={project.slug}>
            <div className="project-index-number">0{index + 1}</div>
            <div className="project-index-preview" aria-hidden="true">
              <div className="preview-grid">
                <span />
                <span />
                <span />
                <span />
              </div>
              <div className="preview-console">
                <div />
                <div />
                <div />
              </div>
            </div>
            <div className="project-index-copy">
              <span className="project-category">{project.category}</span>
              <h2>{project.title}</h2>
              <p>{project.description}</p>
              <div className="project-chips">
                {project.tags.map((tag) => <span key={tag}>{tag}</span>)}
              </div>
              <a
                className="button button-dark"
                href={`/projects/${project.slug}`}
                onClick={(event) => {
                  event.preventDefault();
                  navigate(`/projects/${project.slug}`);
                }}
              >
                {language === "sw" ? "Fungua mradi" : "Open project"} <ArrowRight size={16} />
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function ProjectDetailPage({ project, language }: { project: Project; language: Language }) {
  return (
    <div className="inner-page project-detail">
      <a className="back-link" href="/projects" onClick={(event) => { event.preventDefault(); navigate("/projects"); }}>
        <ArrowRight size={15} /> {language === "sw" ? "Rudi miradini" : "Back to projects"}
      </a>
      <PageHeader
        eyebrow={`${project.category} / ${project.year}`}
        title={project.title}
        description={project.description}
      />
      <div className="project-detail-grid">
        <section>
          <span className="detail-label">{language === "sw" ? "Jukumu" : "Challenge"}</span>
          <h2>{language === "sw" ? "Kurahisisha operesheni" : "Simplifying operations"}</h2>
          <p>
            {language === "sw"
              ? "Remori ilichambua workflow, watumiaji na mahitaji ya uendeshaji halisi kabla ya kujenga interface na mifumo ya backend."
              : "Remori analyzed workflows, users and operational requirements before building the interface and backend systems."}
          </p>
        </section>
        <section>
          <span className="detail-label">{language === "sw" ? "Suluhu" : "Solution"}</span>
          <h2>{language === "sw" ? "Mfumo uliounganishwa" : "An integrated system"}</h2>
          <p>
            {language === "sw"
              ? "Produkt inaunganisha dashboards, authentication, uthibitishaji na mawasiliano katika experience moja kwa watumiaji."
              : "The product combines dashboards, authentication, verification and communications in one usable experience."}
          </p>
        </section>
      </div>
      <div className="project-detail-tags">
        {project.tags.map((tag) => <span key={tag}>{tag}</span>)}
      </div>
      <a className="button button-dark" href="#contact" onClick={(event) => { event.preventDefault(); navigate("/"); setTimeout(() => document.querySelector("#contact")?.scrollIntoView({ behavior: "smooth" }), 100); }}>
        {language === "sw" ? "Tengeneza kitu kama hiki" : "Build something like this"} <ArrowRight size={16} />
      </a>
    </div>
  );
}

function downloadDocument(documentItem: DocumentItem) {
  const content = [
    documentItem.title,
    documentItem.category,
    `Updated: ${documentItem.updatedAt}`,
    "",
    documentItem.description,
    "",
    ...documentItem.sections.map((section) => `- ${section}`),
    "",
    "Remori Technologies",
  ].join("\n");
  const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `${documentItem.slug}.${documentItem.format === "MD" ? "md" : "txt"}`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function DocsPage({ documents, language }: { documents: DocumentItem[]; language: Language }) {
  return (
    <div className="inner-page">
      <PageHeader
        eyebrow="DOCUMENTATION"
        title={language === "sw" ? "Kituo cha nyaraka" : "Documentation center"}
        description={
          language === "sw"
            ? "Nywila za kampuni, bidhaa, API na brand kwa usimamizi wa kisasa."
            : "Company, product, API and brand documents for clear reference."
        }
      />
      <div className="docs-searchbar">
        <span>{documents.length} {language === "sw" ? "nyaraka" : "documents"}</span>
        <span>Remori Knowledge Base</span>
      </div>
      <div className="docs-index">
        {documents.map((documentItem) => (
          <article className="docs-index-card" key={documentItem.slug}>
            <div className="doc-format">{documentItem.format}</div>
            <div>
              <span className="project-category">{documentItem.category}</span>
              <h2>{documentItem.title}</h2>
              <p>{documentItem.description}</p>
              <span className="doc-updated">{language === "sw" ? "Ilisasishwa" : "Updated"} {documentItem.updatedAt}</span>
            </div>
            <div className="doc-card-actions">
              <a
                href={`/docs/${documentItem.slug}`}
                onClick={(event) => {
                  event.preventDefault();
                  navigate(`/docs/${documentItem.slug}`);
                }}
              >
                {language === "sw" ? "Soma" : "Read"} <ArrowRight size={15} />
              </a>
              <button onClick={() => downloadDocument(documentItem)}>
                <Download size={15} /> {language === "sw" ? "Download" : "Download"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

function DocDetailPage({ documentItem, language }: { documentItem: DocumentItem; language: Language }) {
  return (
    <div className="inner-page doc-detail">
      <a className="back-link" href="/docs" onClick={(event) => { event.preventDefault(); navigate("/docs"); }}>
        <ArrowRight size={15} /> {language === "sw" ? "Rudi kwenye nyaraka" : "Back to documentation"}
      </a>
      <div className="doc-detail-layout">
        <aside>
          <strong>{language === "sw" ? "Jirani ndani" : "On this page"}</strong>
          {documentItem.sections.map((section, index) => (
            <a href={`#section-${index}`} key={section}>{index + 1}. {section}</a>
          ))}
        </aside>
        <article>
          <div className="doc-article-header">
            <div>
              <span className="project-category">{documentItem.category}</span>
              <h1>{documentItem.title}</h1>
              <p>{documentItem.description}</p>
            </div>
            <button className="button button-dark" onClick={() => downloadDocument(documentItem)}>
              <Download size={16} /> Download
            </button>
          </div>
          {documentItem.sections.map((section, index) => (
            <section id={`section-${index}`} key={section}>
              <span>0{index + 1}</span>
              <h2>{section}</h2>
              <p>
                {language === "sw"
                  ? `${documentItem.title} inaelezea sehemu ya ${section.toLowerCase()} kwa namna inayoweza kutumika na timu za biashara, design na engineering.`
                  : `${documentItem.title} documents ${section.toLowerCase()} in a clear format for business, design and engineering teams.`}
              </p>
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}

export default function App() {
  const [language, setLanguage] = useState<Language>("sw");
  const [menuOpen, setMenuOpen] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [route, setRoute] = useState<Route>(readRoute);
  const [projects, setProjects] = useState<Project[]>(fallbackProjects);
  const [documents, setDocuments] = useState<DocumentItem[]>(fallbackDocuments);
  const t = copy[language];

  useEffect(() => {
    const handleRoute = () => setRoute(readRoute());
    window.addEventListener("popstate", handleRoute);
    return () => window.removeEventListener("popstate", handleRoute);
  }, []);

  useEffect(() => {
    const apiUrl = import.meta.env.VITE_API_URL as string | undefined;
    if (!apiUrl) return;
    const controller = new AbortController();
    fetch(`${apiUrl.replace(/\/+$/, "")}/api/v1/website/projects`, {
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (Array.isArray(payload?.data)) setProjects(payload.data);
      })
      .catch(() => undefined);
    fetch(`${apiUrl.replace(/\/+$/, "")}/api/v1/website/documents`, {
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((payload) => {
        if (Array.isArray(payload?.data)) setDocuments(payload.data);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("sending");
    const form = event.currentTarget;
    const accessKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY as string | undefined;
    if (!accessKey || accessKey.includes("weka-")) {
      setStatus("error");
      return;
    }
    const body = new FormData(form);
    body.append("access_key", accessKey);
    body.append("subject", "New Remori Technologies enquiry");
    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body,
      });
      const result = await response.json();
      if (!result.success) throw new Error("Web3Forms rejected the submission");
      form.reset();
      setStatus("sent");
    } catch {
      setStatus("error");
    }
  };

  const downloadDocument = (title: string, description: string) => {
    const content = `${title}\n\n${description}\n\nRemori Technologies\n${new Date().getFullYear()}`;
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${title.toLowerCase().replaceAll(" ", "-")}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="site-shell">
      <header className="nav-wrap">
        <a className="brand" href="#top" aria-label="Remori Technologies">
          <img className="brand-mark" src="/vikoba-mark.png" alt="" />
          <span>
            <strong>REMORI</strong>
            <small>TECHNOLOGIES</small>
          </span>
        </a>
        <nav className={menuOpen ? "nav-links open" : "nav-links"}>
          {t.nav.map((item, index) => (
            <a
              key={item}
              href={["#services", "/projects", "/docs", "#contact"][index]}
              onClick={(event) => {
                setMenuOpen(false);
                if (index === 1 || index === 2) {
                  event.preventDefault();
                  navigate(index === 1 ? "/projects" : "/docs");
                }
              }}
            >
              {item}
            </a>
          ))}
        </nav>
        <div className="nav-actions">
          <button
            className="language-toggle"
            onClick={() => setLanguage(language === "sw" ? "en" : "sw")}
            aria-label="Change language"
          >
            <Globe2 size={16} />
            {language === "sw" ? "SW" : "EN"}
            <ChevronDown size={14} />
          </button>
          <a className="button button-dark nav-cta" href="#contact">
            {t.start} <ArrowRight size={16} />
          </a>
          <button
            className="menu-button"
            aria-label="Open navigation"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <main id="top">
        {route.name === "home" ? (
          <>
        <section className="hero">
          <div className="hero-glow" />
          <div className="hero-copy">
            <div className="eyebrow"><span /> {t.eyebrow}</div>
            <h1>{t.heroTitle1}<br /><em>{t.heroTitle2}</em></h1>
            <p>{t.heroBody}</p>
            <div className="hero-actions">
              <a className="button button-accent" href="#services">{t.explore} <ArrowRight size={17} /></a>
              <a
                className="text-link"
                href="/projects"
                onClick={(event) => {
                  event.preventDefault();
                  navigate("/projects");
                }}
              >
                {t.work} <ArrowRight size={16} />
              </a>
            </div>
          </div>
          <div className="hero-visual" aria-label="Remori product interface">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="product-window">
              <div className="window-top">
                <div className="window-dots"><span /><span /><span /></div>
                <div className="window-name">REMORI / SYSTEM</div>
              </div>
              <div className="window-grid">
                <div className="window-sidebar">
                  <span className="side-logo">R</span>
                  {[1, 2, 3, 4].map((item) => <i key={item} />)}
                </div>
                <div className="window-content">
                  <div className="metric-row">
                    <div><small>PROJECTS</small><strong>24</strong><b>+18%</b></div>
                    <div><small>PRODUCTS</small><strong>08</strong><b>ACTIVE</b></div>
                    <div><small>QUALITY</small><strong>99</strong><b>100</b></div>
                  </div>
                  <div className="chart-card">
                    <div className="chart-head"><span>Growth overview</span><small>2026</small></div>
                    <div className="chart-bars">
                      {[38, 52, 44, 72, 58, 84, 68, 92, 78, 96].map((height, index) => (
                        <i key={index} style={{ height: `${height}%` }} />
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="trust-strip">
          {[t.badge1, t.badge2, t.badge3].map((item) => (
            <div key={item}><ShieldCheck size={18} /> {item}</div>
          ))}
        </section>

        <section className="section" id="services">
          <div className="section-heading">
            <div><div className="eyebrow"><span /> {t.servicesTitle}</div><h2>{t.servicesTitle}</h2></div>
            <p>{t.servicesBody}</p>
          </div>
          <div className="service-grid">
            {t.services.map((service, index) => {
              const Icon = serviceIcons[index];
              return (
                <article className="service-card" key={service[0]}>
                  <div className="card-number">0{index + 1}</div>
                  <div className="service-icon"><Icon size={22} /></div>
                  <h3>{service[0]}</h3>
                  <p>{service[1]}</p>
                  <a href="#contact" aria-label={service[0]}><ArrowRight size={18} /></a>
                </article>
              );
            })}
          </div>
        </section>

        <section className="section projects-section" id="projects">
          <div className="section-heading">
            <div><div className="eyebrow"><span /> {t.projectsTitle}</div><h2>{t.projectsTitle}</h2></div>
            <p>{t.projectsBody}</p>
          </div>
          <article className="project-card">
            <div className="project-copy">
              <div className="project-tag">{t.projectTag}</div>
              <h3>{t.projectTitle}</h3>
              <p>{t.projectBody}</p>
              <div className="project-chips"><span>React Native</span><span>TypeScript</span><span>PostgreSQL</span></div>
              <a
                className="button button-outline"
                href="/projects/vikoba-kidigitali"
                onClick={(event) => {
                  event.preventDefault();
                  navigate("/projects/vikoba-kidigitali");
                }}
              >
                {t.projectLink} <ExternalLink size={16} />
              </a>
            </div>
            <div className="project-phone">
              <div className="phone-frame">
                <div className="phone-speaker" />
                <div className="phone-screen">
                  <div className="phone-brand">vikoba<span>.</span></div>
                  <div className="phone-balance"><small>JUMLA YA FEDHA</small><strong>TSh 2.8M</strong></div>
                  <div className="phone-actions"><span><Check /></span><span><ArrowRight /></span><span><Globe2 /></span></div>
                  <div className="phone-list"><b /><div><i /><i /></div><strong>•••</strong></div>
                  <div className="phone-list"><b /><div><i /><i /></div><strong>•••</strong></div>
                </div>
              </div>
            </div>
          </article>
        </section>

        <section className="contact-section" id="contact">
          <div className="contact-copy">
            <div className="eyebrow light"><span /> REMORI TECHNOLOGIES</div>
            <h2>{t.contactTitle}</h2>
            <p>{t.contactBody}</p>
            <div className="contact-detail"><Mail size={18} /><span>hello@remori.tech</span></div>
            <div className="contact-detail"><MessageCircle size={18} /><span>WhatsApp</span></div>
          </div>
          <form className="contact-form" onSubmit={submit}>
            <div className="form-row">
              <label>{t.name}<input name="name" required /></label>
              <label>{t.email}<input name="email" type="email" required /></label>
            </div>
            <label>{t.service}
              <select name="service" defaultValue="">
                <option value="" disabled>-</option>
                {t.services.map((service) => <option key={service[0]}>{service[0]}</option>)}
              </select>
            </label>
            <label>{t.message}<textarea name="message" rows={5} required /></label>
            <button className="button button-accent form-button" type="submit" disabled={status === "sending"}>
              {status === "sending" ? t.sending : t.send} <ArrowRight size={17} />
            </button>
            {status === "sent" && <p className="form-status success">{t.sent}</p>}
            {status === "error" && <p className="form-status error">{t.failed}</p>}
          </form>
        </section>
          </>
        ) : route.name === "projects" ? (
          <ProjectsPage projects={projects} language={language} />
        ) : route.name === "project" ? (
          <ProjectDetailPage
            project={projects.find((item) => item.slug === route.slug) ?? projects[0]}
            language={language}
          />
        ) : route.name === "docs" ? (
          <DocsPage documents={documents} language={language} />
        ) : (
          <DocDetailPage
            documentItem={documents.find((item) => item.slug === route.slug) ?? documents[0]}
            language={language}
          />
        )}
      </main>

      <footer>
        <a className="brand footer-brand" href="#top">
          <img className="brand-mark" src="/vikoba-mark.png" alt="" />
          <span><strong>REMORI</strong><small>TECHNOLOGIES</small></span>
        </a>
        <p>© {new Date().getFullYear()} Remori Technologies</p>
        <a href="#top">Back to top <ArrowRight size={14} /></a>
      </footer>
    </div>
  );
}
