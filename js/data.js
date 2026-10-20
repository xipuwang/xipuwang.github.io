/*
 * Site content: the single source of truth.
 * Every page renders from this object, so copy edits happen here only.
 *
 * Repo links: each project has repo: { url, visibility }.
 *   "public"  -> a normal "Source" link to url
 *   "private" -> a lock badge "Private repo · public soon"; keep url null (this file is public)
 *   "none"    -> nothing
 * To publish a link, set visibility to "public" and fill in url.
 *
 * Dates are "YYYY-MM". end: null means "present".
 *
 * Static copies that do NOT update from this file (edit them by hand when the copy they hold changes):
 *   - the <noscript data-gen="..."> blocks in index.html, projects.html and cv.html: the page
 *     for readers and crawlers without JavaScript. They link public repos only and never say
 *     "private", so nothing there turns false when a repo goes public; changes to titles,
 *     taglines, summaries, highlights, roles or dates do need copying over.
 *   - the fallback numbers inside [data-count] / [data-project-count] (projects.html, index.html)
 *     and the pre-rendered [data-bind] text (overwritten at runtime when it differs).
 *   - the <lastmod> dates in sitemap.xml, and updatedLabel below for the footer.
 */
window.SITE_DATA = {
  updatedLabel: "Oct 2026",
  site: "https://xipuwang.github.io/",

  profile: {
    name: "XiPu Wang",
    location: "Chicago, IL",
    // Assembled at runtime so the address is not sitting in the HTML for scrapers.
    email: { user: "philipwang", domain: "uchicago.edu" },
    lede: "I build *data and ML pipelines* and *full-stack products*.",
    positioning: "MS CS student (AI track) at the University of Chicago, with a BS in Data Science & Computer Science from Emory.",
    seeking: "Open to software-engineering and AI-engineering internships and new-grad roles.",
    now: "MS in Computer Science (AI track), University of Chicago",
    about: [
      "I started the MS in Computer Science (AI track) at the University of Chicago in September 2026, after finishing a BS in Data Science and Computer Science at Emory in May 2026.",
      "I am most interested in applied AI, urban and clinical data, and developer tools. So far I have worked with two decades of affordable-housing applications in Atlanta, EHR records in MIMIC-IV and Chicago vehicle-theft records. Lately I have been building local-first apps and tools for my own workflow."
    ],
    howIWork: "Most of my recent projects are built spec-first with AI coding assistants. I write the spec, make the design decisions, set the test strategy and review the changes.",
    outside: "Away from the keyboard: basketball, Formula 1, and following the markets.",
    languages: [
      { name: "Mandarin", level: "native" },
      { name: "English", level: "advanced" },
      { name: "Cantonese", level: "advanced" },
      { name: "Spanish", level: "intermediate" },
      { name: "Japanese", level: "intermediate" }
    ]
  },

  links: {
    github: "https://github.com/emoryPW",
    linkedin: "https://www.linkedin.com/in/xipu-wang/",
    resume: "resume.pdf"
  },

  education: [
    {
      school: "University of Chicago",
      degree: "M.S. Computer Science (Artificial Intelligence Track)",
      location: "Chicago, IL",
      start: "2026-09",
      end: "2028-01",
      expected: true,
      notes: []
    },
    {
      school: "Emory University",
      degree: "B.S. Data Science & Computer Science",
      location: "Atlanta, GA",
      start: "2022-08",
      end: "2026-05",
      notes: ["Dean's List", "Teaching Assistant, DATASCI 185: Introduction to AI Applications"]
    }
  ],

  courses: [
    "Machine Learning", "Natural Language Processing", "Regression Analysis", "Causal Inference",
    "Data Mining", "Probability", "Linear Algebra", "Calculus", "Data Structures",
    "Computer Architecture", "Database Systems"
  ],

  // kind: "research" | "internship". Newest first.
  experience: [
    {
      id: "lihtc",
      kind: "research",
      role: "Research Assistant & Project Lead",
      org: "Invest Atlanta",
      project: "Low-Income Housing Tax Credit (LIHTC) Analysis",
      location: "Atlanta, GA",
      start: "2024-09",
      end: "2026-05",
      with: "Prof. Kevin McAlister",
      bullets: [
        "Built a data pipeline over 20+ years of Atlanta LIHTC applications and census data to analyze affordable-housing trends and scoring patterns (OpenPyXL, Google Maps API).",
        "Automated extraction and analysis of 1,500+ Excel files with a local AI agent (DeepSeek R1-32B), reducing manual processing time by ~70% and improving data accuracy by 11%.",
        "Led a five-person team building a site-scoring prototype and presented it to Invest Atlanta."
      ],
      projects: ["lihtc-prototype", "lihtc-pipeline"]
    },
    {
      id: "offlabel",
      kind: "research",
      role: "Research Assistant",
      org: "Emory University",
      project: "AI for Off-Label Drug Use",
      location: "Atlanta, GA",
      start: "2025-08",
      end: "2026-06",
      with: "Prof. Ruoxuan Xiong",
      bullets: [
        "Built a reproducible MIMIC-IV pipeline combining structured EHR data with transformer-based text features for off-label drug-use classification (~365k patients in the dataset).",
        "Developed self-supervised embeddings across EHR tables and trained Random Forest and XGBoost models.",
        "Applied inverse propensity weighting to study treatment outcomes and contributed to manuscript preparation."
      ],
      projects: ["mimic-offlabel"]
    },
    {
      id: "qax",
      kind: "internship",
      role: "AI Engineer Intern",
      org: "Qi'An Xin (QAX) Technology Group Inc.",
      location: "Shanghai, China",
      start: "2025-06",
      end: "2025-08",
      bullets: [
        "Prepared de-identified evaluation and regression-testing datasets from client interaction logs and model outputs (Python, SQL).",
        "Instrumented retrieval latency and recall; implemented caching and request deduplication.",
        "Integrated OpenMemory into a client application to persist and retrieve conversation context across sessions."
      ]
    },
    {
      id: "emory-ai",
      kind: "internship",
      role: "Data Analyst Intern",
      org: "Center of AI, Emory University",
      location: "Atlanta, GA",
      start: "2024-06",
      end: "2024-08",
      bullets: [
        "Analyzed traffic volume, lane design and geographic factors to assess crash risk; mapped crash distributions with GeoPandas.",
        "Built an AI chatbot for traffic-regulation questions and presented the work at the Emory AI Research Fair; it was also featured in the Emory Woodruff Library exhibition."
      ],
      projects: ["traffic-safety"]
    },
    {
      id: "datathink",
      kind: "research",
      role: "Research Assistant",
      org: "DataThink Program, Emory University",
      project: "Atlanta Displacement Indicators",
      location: "Atlanta, GA",
      start: "2024-02",
      end: "2024-05",
      bullets: [
        "Scraped 30,000+ property records with BeautifulSoup and integrated transit and socioeconomic data for neighborhood-level analysis.",
        "Developed logistic regression and tree-based models to assess gentrification risk; presented the findings to an audience of 200+."
      ],
      projects: ["atlanta-displacement"]
    },
    {
      id: "spic",
      kind: "internship",
      role: "Data Analyst Intern",
      org: "State Power Investment Corporation Limited",
      location: "Shenyang, China",
      start: "2023-12",
      end: "2024-01",
      bullets: [
        "Built a PostgreSQL database covering 6,000+ wind turbines and implemented R-based anomaly detection that flagged 94 anomalies for maintenance analysis.",
        "Trained XGBoost models on sensor data from 900+ photovoltaic systems to analyze performance losses."
      ]
    }
  ],

  skills: {
    languages: ["Python", "TypeScript", "JavaScript", "SQL", "Java", "R", "Ruby"],
    tools: ["React", "Node.js", "Express", "PostgreSQL", "SQLite", "MongoDB", "Supabase", "Git", "PyTorch"],
    alsoUsed: [
      "FastAPI", "Pydantic", "Vite", "Tailwind", "Leaflet", "Playwright", "Vitest", "pytest", "Docker",
      "HTMX", "IndexedDB", "WXT", "Streamlit", "GeoPandas", "Folium", "XGBoost", "scikit-learn",
      "pandas", "tidyverse", "ggplot2"
    ]
  },

  projectGroups: [
    { id: "featured", label: "Featured" },
    { id: "research", label: "Research & team work" },
    { id: "more", label: "More" }
  ],

  /*
   * Project fields
   *   group: "featured" | "research" | "more"
   *   period: { start, end } ("YYYY-MM", end null = present); omit when undated
   *   experience: id of the related experience entry, shown as context ("Part of" a role).
   *     The role's dates count as the project's own only with datesFromRole: true, i.e. when
   *     the project is that role's work. Supervisors stay on the experience entry.
   *   numbers + numbersNote: figures shown with their "as of" note
   *   aliases: old URL hashes that should open this project
   *   cv: true -> listed in the Projects section of the HTML CV
   */
  projects: [
    {
      slug: "job-helper",
      group: "featured",
      cv: true,
      title: "Job Application Helper",
      tagline: "Privacy-first Chrome extension that autofills Workday, Greenhouse and Lever applications and never submits for you.",
      tags: ["Browser extension", "Full-stack", "Privacy", "AI-assisted drafting"],
      status: "Active",
      period: { start: "2026-08", end: null },
      stack: ["TypeScript (strict)", "React 19", "WXT (Manifest V3)", "Tailwind CSS 4", "Dexie / IndexedDB", "zod", "pdfjs-dist", "mammoth (DOCX)", "Vitest", "Playwright smoke scripts"],
      summary: "A Manifest V3 extension that fills job applications on ATS sites and helps draft long answers from the user's own resume. Autofill runs through per-ATS adapters plus a generic heuristic engine, and every field write is read back and reported as filled, skipped or failed with a reason. Resumes (text PDF or DOCX) are parsed locally into reviewable evidence snippets, with optional bring-your-own-key AI whose output is validated against the source text. Data is stored locally in the browser; text goes to an AI provider only when the user adds their own key.",
      highlights: [
        "Adapters for Greenhouse, Lever and Workday, with selectors kept in data files, plus a generic heuristic engine.",
        "Every field write is verified by reading the value back and reported as filled, skipped or failed.",
        "Never submits an application: a smoke test fails if any submit is attempted.",
        "Demographic and EEO fields are excluded from autofill.",
        "Layout-aware PDF text extraction (two-column layouts, rotation) plus DOCX; AI extraction is checked against the source text and numbers.",
        "Bring-your-own-key provider layer for OpenAI-compatible, Anthropic and Gemini APIs, with a local heuristic fallback when no key is set.",
        "Typed cross-context messaging with zod schemas, and architecture tests that enforce module boundaries.",
        "A companion offline web app, Job Helper Lite, edits and merges the extension's JSON backup under a no-network content-security policy."
      ],
      numbers: [
        { value: "2,600+", label: "automated tests" },
        { value: "177", label: "test files" },
        { value: "~31k", label: "lines of TypeScript source" }
      ],
      numbersNote: "Last recorded run, Oct 2026",
      repo: { url: null, visibility: "private" }
    },
    {
      slug: "chicago-atlas",
      group: "featured",
      cv: true,
      title: "Chicago Vehicle Atlas",
      tagline: "Map explorer for 690k Chicago vehicle-theft and tow records, with data-coverage limits shown in the UI.",
      tags: ["Full-stack", "Data engineering", "Geospatial"],
      status: "Active",
      period: { start: "2026-09", end: null },
      stack: ["TypeScript", "React 18", "Vite", "Leaflet", "Express", "SQLite (node:sqlite)", "Python 3 (stdlib)", "Vitest", "Playwright", "GitHub Actions"],
      summary: "An independent atlas of Chicago vehicle-theft reports and tow records with Leaflet maps, date and type filters, and a paginated Express API. Python ingestion is resumable (SQLite checkpoints, idempotent upserts, block-level geocoding). The UI is explicit about what the data can and cannot say: source coverage and limits are documented.",
      highlights: [
        "Leaflet maps with date and type filters over a paginated Express API.",
        "Resumable Python ingestion with SQLite checkpoints, idempotent upserts and block-level geocoding.",
        "Source coverage and limits are documented and surfaced in the UI.",
        "Combines official theft reports with tow (\"Find My Car\") records."
      ],
      numbers: [
        { value: "447k+", label: "official theft reports, 2001 – Sep 2026" },
        { value: "~242k", label: "tow (\"Find My Car\") records" },
        { value: "~690k", label: "records in total" }
      ],
      numbersNote: "As of Oct 2026",
      repo: { url: null, visibility: "private" }
    },
    {
      slug: "learning-os",
      group: "featured",
      cv: true,
      title: "Learning OS",
      tagline: "Local-first learning and job-search planner with effort tracking and a human-in-the-loop AI proposal protocol.",
      tags: ["Full-stack", "Productivity", "Local-first"],
      status: "Active",
      period: { start: "2026-09", end: null },
      stack: ["Python 3.12", "FastAPI", "Pydantic v2", "SQLite (raw SQL, no ORM)", "uv", "React 19", "TypeScript", "Vite", "TanStack Query", "React Router", "Playwright"],
      summary: "A single-user planner that runs entirely on the user's machine. AI never writes directly: it proposes changes that the user reviews and accepts. The product UI is in Chinese; the code, API and tests are in English.",
      highlights: [
        "Runs entirely on the user's machine.",
        "Human-in-the-loop AI proposal protocol: AI never writes directly; it proposes changes that the user reviews and accepts.",
        "FastAPI and Pydantic v2 over SQLite with raw SQL, no ORM.",
        "End-to-end tests run on desktop and at 375px mobile width.",
        "Product UI in Chinese; code, API and tests in English."
      ],
      numbers: [
        { value: "~2,000", label: "backend tests" },
        { value: "~320", label: "frontend unit tests" },
        { value: "40", label: "end-to-end tests (desktop and 375px mobile)" },
        { value: "~14k", label: "lines of Python backend" }
      ],
      numbersNote: "Last recorded run",
      repo: { url: null, visibility: "private" }
    },
    {
      slug: "pointer",
      group: "featured",
      cv: true,
      title: "pointer",
      tagline: "Combines separately booked award flights across loyalty programs under shared point balances.",
      tags: ["Algorithms", "Backend", "Full-stack"],
      status: "Early stage, personal use",
      period: { start: "2026-09", end: "2026-09" },
      stack: ["Python 3.12", "FastAPI", "Pydantic v2", "Jinja2", "HTMX", "SQLite", "httpx", "Playwright", "pytest / Hypothesis", "Docker", "uv"],
      summary: "A rules-based search engine that combines separately booked award legs under shared point balances. The core is a depth-first search with backtracking that deducts shared balances and enforces minimum connection times as UTC instants. Per-leg greedy choice is demonstrably wrong, and the tests encode that.",
      highlights: [
        "Depth-first search with backtracking over shared point balances; minimum connection times enforced as UTC instants.",
        "Explicit compute budget (step counter, time limit, cancel signal) that raises instead of returning a partial list as complete.",
        "Hypothesis property tests and time-zone cases.",
        "Production profile keeps balances out of URLs and redacts logs.",
        "Hardened local container: read-only, non-root, capabilities dropped, loopback only.",
        "Real data enters only through the user's own network-capture import, with a sanitizer and a leak check."
      ],
      numbers: [
        { value: "3,400+", label: "tests passing" },
        { value: "~21k", label: "lines of Python" }
      ],
      numbersNote: "Last recorded test gate",
      repo: { url: null, visibility: "private" }
    },

    {
      slug: "lihtc-prototype",
      group: "research",
      title: "LIHTC Site-Scoring Prototype",
      tagline: "Streamlit tool that scores a Georgia site against Qualified Allocation Plan (QAP) location criteria.",
      tags: ["Geospatial", "Machine learning", "Urban data", "Team project"],
      experience: "lihtc",
      credit: "Team of about five students. I led the team.",
      stack: ["Python", "Streamlit", "GeoPandas", "Folium", "Shapely", "OSMnx", "XGBoost", "scikit-learn", "PostGIS"],
      summary: "A Streamlit app that scores a Georgia site against the location criteria of the Qualified Allocation Plan. It has four scoring criteria, a prediction-model page (XGBoost) and a chatbot that answers questions about the QAP document. I led the team, and we presented the prototype to Invest Atlanta.",
      highlights: [
        "My part: the hub-first transit scoring. Transit hubs within 1 mile score 4–5 points by distance band, with a stop-based fallback.",
        "Moved the transit calculation toward a server-side PostGIS distance query.",
        "Four scoring criteria, a prediction-model page (XGBoost) and a QAP document-assistant chatbot."
      ],
      repo: { url: null, visibility: "none" }
    },
    {
      slug: "lihtc-pipeline",
      group: "research",
      aliases: ["lihtc"],
      title: "LIHTC Scoring Replication & Mapping",
      tagline: "Python pipeline replicating Georgia's 2024 QAP site scoring, with Folium heatmaps of the results.",
      tags: ["Data engineering", "Geospatial", "Urban data", "Team project"],
      experience: "lihtc",
      credit: "Team project, four contributors. My part: the application-data extraction.",
      stack: ["Python", "pandas", "openpyxl", "Folium"],
      summary: "A team pipeline that replicates Georgia's 2024 QAP site scoring and maps the results. My contribution is the application-data extraction: pandas and openpyxl parsing of the yearly 9% LIHTC application workbooks into analysis tables. The scoring modules were written by the team.",
      highlights: [
        "My part: parsing yearly 9% LIHTC application workbooks (2005–2023, ~1,270 application worksheets) into analysis tables.",
        "The repo's scoring modules cover Stable Communities, Desirable/Undesirable Activities, Quality Education Area, Housing Needs, transit options and Economic Development Proximity.",
        "Exports about 18 Folium heatmaps."
      ],
      numbers: [
        { value: "2005–2023", label: "application years" },
        { value: "~1,270", label: "application worksheets" },
        { value: "~18", label: "Folium heatmaps" }
      ],
      repo: { url: "https://github.com/emoryPW/LIHTC-Project", visibility: "public" }
    },
    {
      slug: "mimic-offlabel",
      group: "research",
      aliases: ["mimic"],
      title: "Off-label drug-use classification (MIMIC-IV)",
      tagline: "Reproducible MIMIC-IV pipeline that combines structured EHR data with transformer-based text features to classify off-label drug use.",
      tags: ["Machine learning", "Clinical data"],
      experience: "offlabel",
      datesFromRole: true,
      credit: "Research assistant, with Prof. Ruoxuan Xiong.",
      stack: ["Python", "PyTorch", "Transformers", "XGBoost", "scikit-learn", "Inverse propensity weighting"],
      summary: "Research on off-label drug use in MIMIC-IV. The pipeline combines structured EHR data with transformer-based text features, learns self-supervised embeddings across EHR tables, and trains Random Forest and XGBoost classifiers. Inverse propensity weighting is used to study treatment outcomes. I contributed to manuscript preparation.",
      highlights: [
        "Reproducible pipeline over structured EHR tables and transformer-based text features.",
        "Self-supervised embeddings across EHR tables; Random Forest and XGBoost models.",
        "Inverse propensity weighting to study treatment outcomes.",
        "Contributed to manuscript preparation."
      ],
      numbers: [{ value: "~365k", label: "patients in the dataset" }],
      repo: { url: null, visibility: "none" }
    },
    {
      slug: "atlanta-displacement",
      group: "research",
      aliases: ["displacement"],
      title: "Atlanta Displacement Risk",
      tagline: "Neighborhood-level gentrification-risk models built on 30,000+ scraped property records plus transit and socioeconomic data.",
      tags: ["Machine learning", "Urban data"],
      experience: "datathink",
      datesFromRole: true,
      credit: "Research assistant, DataThink Program, Emory University.",
      stack: ["Python", "BeautifulSoup", "Logistic regression", "Tree-based models"],
      summary: "Research on displacement risk in Atlanta. I scraped 30,000+ property records with BeautifulSoup, integrated transit and socioeconomic data for neighborhood-level analysis, and developed logistic regression and tree-based models to assess gentrification risk. We presented the findings to an audience of 200+.",
      highlights: [
        "Scraped 30,000+ property records with BeautifulSoup.",
        "Integrated transit and socioeconomic data at the neighborhood level.",
        "Logistic regression and tree-based models for gentrification risk.",
        "Presented to an audience of 200+."
      ],
      numbers: [
        { value: "30,000+", label: "property records" },
        { value: "200+", label: "audience" }
      ],
      repo: { url: null, visibility: "none" }
    },
    {
      slug: "traffic-safety",
      group: "research",
      aliases: ["traffic"],
      title: "Statewide Traffic Safety & Chatbot",
      tagline: "Crash-risk analysis of traffic volume, lane design and geography, plus a chatbot for traffic-regulation questions.",
      tags: ["Geospatial", "Urban data"],
      experience: "emory-ai",
      datesFromRole: true,
      credit: "Data analyst intern, Center of AI, Emory University.",
      stack: ["Python", "GeoPandas"],
      summary: "I analyzed how traffic volume, lane design and geographic factors relate to crash risk, and mapped crash distributions with GeoPandas. I also built an AI chatbot for traffic-regulation questions. The work was presented at the Emory AI Research Fair and featured in the Emory Woodruff Library exhibition.",
      highlights: [
        "Crash-risk analysis across traffic volume, lane design and geographic factors.",
        "Crash distributions mapped with GeoPandas.",
        "AI chatbot for traffic-regulation questions.",
        "Presented at the Emory AI Research Fair; featured in the Emory Woodruff Library exhibition."
      ],
      repo: { url: null, visibility: "none" }
    },

    {
      slug: "barra-risk-model",
      group: "more",
      title: "Barra-style risk model for China A-shares (reproduction)",
      tagline: "AI-assisted reproduction of a five-stage equity risk model with 29 factors. Not production, not a trading strategy.",
      tags: ["Finance", "Statistics"],
      status: "Local project",
      period: { start: "2026-08", end: "2026-08" },
      stack: ["Python", "pandas", "NumPy", "Parquet", "WLS regression"],
      summary: "An AI-assisted reproduction of a Barra-style risk model for China A-shares. It is not a production model and not a trading strategy. The five-stage pipeline runs from factor exposures through cross-sectional regression, factor covariance and specific risk to a bias test.",
      highlights: [
        "Five stages: exposure → cross-sectional regression → factor covariance → specific risk → bias test.",
        "29 third-level factors: 13 price/volume and 16 financial.",
        "Documented design choices: market-cap-weighted standardization, sequential orthogonalization, industry-neutral financial factors.",
        "Validation scripts and a written limitations report that records a failed tuning attempt that was rolled back."
      ],
      numbers: [
        { value: "29", label: "third-level factors" },
        { value: "5", label: "pipeline stages" },
        { value: "~4k", label: "lines of Python" }
      ],
      repo: { url: null, visibility: "none" }
    },
    {
      slug: "remote-control",
      group: "more",
      title: "Remote Control",
      subtitle: "Phone approvals for CLI agents",
      tagline: "Forwards permission prompts from terminal coding agents to a Telegram bot, so they can be approved from a phone.",
      tags: ["Developer tools"],
      status: "Personal tool",
      period: { start: "2026-08", end: "2026-08" },
      stack: ["Python", "Telegram Bot API", "tmux", "launchd", "Bash", "JavaScript plugin"],
      summary: "A small Python daemon (standard library only) plus a hook/plugin that forwards permission prompts from terminal coding agents to a Telegram bot, so they can be approved from a phone. It comes with install and uninstall scripts and runs as a launchd service.",
      highlights: [
        "Standard-library-only Python daemon.",
        "Hook/plugin that forwards agent permission prompts to a Telegram bot.",
        "Install and uninstall scripts; runs as a launchd service."
      ],
      repo: { url: null, visibility: "none" }
    },
    {
      slug: "unemployment-eda",
      group: "more",
      title: "US Unemployment 2021: exploratory analysis (QTM 302W)",
      tagline: "Course team analysis of IPUMS USA microdata, broken down by state, race, sex, age and education.",
      tags: ["Statistics", "Team project"],
      status: "Course project",
      credit: "Four-person course team; I am a co-author.",
      stack: ["R", "R Markdown", "tidyverse", "ggplot2", "IPUMS USA", "renv"],
      summary: "An exploratory analysis of 2021 US unemployment for QTM 302W, using IPUMS USA microdata broken down by state, race, sex, age and education. Written in R Markdown with the tidyverse and ggplot2, and reproducible with renv.",
      highlights: [],
      repo: { url: "https://github.com/emoryPW/project_302", visibility: "public" }
    },
    {
      slug: "musica",
      group: "more",
      title: "Project Musica",
      tagline: "Team-built music-recommendation app; I built the YouTube Data API integration.",
      tags: ["Backend", "Team project"],
      status: "Team project",
      credit: "My part: the YouTube Data API integration.",
      stack: ["Node.js", "Express", "googleapis (YouTube Data API v3)", "JWT"],
      summary: "A team-built music-recommendation app. I contributed the YouTube Data API integration: the Google OAuth flow, token storage and JWT-protected playlist endpoints. Teammates built the UI, the audio-spectrogram similarity and the collaborative filtering.",
      highlights: [],
      repo: { url: null, visibility: "none" }
    }
  ]
};
