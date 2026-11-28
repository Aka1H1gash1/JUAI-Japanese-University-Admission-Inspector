<p align="center">
  <a href="README.md">简体中文</a> · <strong>English</strong> · <a href="README.ja.md">日本語</a>
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web-antd/public/juai-logo-dark.png" />
    <img src="apps/web-antd/public/juai-logo.png" alt="JUAI" width="184" />
  </picture>
</p>

<h1 align="center">JUAI · Understand admissions. Pursue research that fits.</h1>

<p align="center">
  <strong>Japan University Admission-Inspector</strong> × <strong>Japan University AI</strong><br />
  A modern, source-grounded workspace for Master’s and Doctoral applications in Japan.<br />
  Decode official guidelines, structure target laboratories, and turn correspondence, materials, and deadlines into a clear trajectory.
</p>

<p align="center">
  <a href="https://gotojuai.online"><strong>Open Online Workspace (gotojuai.online)</strong></a> ·
  <a href="https://github.com/Aka1H1gash1/JUAI-Japanese-University-Admission-Inspector/releases"><strong>Download Local Edition</strong></a> ·
  <a href="#interface-tour">Interface Tour</a> ·
  <a href="#two-ways-to-use-juai">Editions</a> ·
  <a href="#running-from-source">Development</a>
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-18181b?style=flat-square" alt="MIT License" /></a>
  <img src="https://img.shields.io/badge/Frontend-Vue_3_·_TypeScript-2563eb?style=flat-square" alt="Vue 3 / TypeScript" />
  <img src="https://img.shields.io/badge/Storage-MySQL_8.4_·_SQLite-0284c7?style=flat-square" alt="MySQL 8.4 & SQLite" />
  <img src="https://img.shields.io/badge/Catalog-819_Universities-3f3f46?style=flat-square" alt="819 Japanese Universities" />
  <img src="https://img.shields.io/badge/AI-Bring_Your_Own_API-1d4ed8?style=flat-square" alt="Bring Your Own Model API" />
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/juai-readme-hero-dark.svg" />
    <img src="docs/assets/juai-readme-hero-light.svg" alt="JUAI — Japan University Admission-Inspector & Japan University AI" width="100%" />
  </picture>
</p>

---

## One Name, Two Meanings

- **Japan University Admission-Inspector** keeps scattered requirements across university websites, application guideline PDFs, past exam papers, and faculty emails **traceable to their original sources**.
- **Japan University AI** assists you in discovering official pages, reading Japanese/English documents, extracting structured exam schedules, and drafting correspondence — **always reviewed and confirmed by you**.

From your first university of interest to specific graduate schools, programs, laboratories, faculty members, and admission rounds, JUAI unifies **school intelligence, a 7-stage application pipeline, a professor correspondence workbench, in-app PDF annotation, and calendar planning** inside a single **Optical Workspace**.

---

## Interface Tour

The **Optical Workspace** replaces rigid admin box-stacking with an open atmospheric canvas, a collapsible modern left sidebar (`[` shortcut + mobile drawer), a floating frosted-glass command dock, and native light/dark themes (screenshots below adapt automatically to your GitHub color scheme):

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/showcase-overview-dark.jpg" />
    <img src="docs/assets/showcase-overview-light.jpg" alt="JUAI Application Overview and Trajectory" width="100%" />
  </picture>
  <br />
  <sub><strong>Application Overview Trajectory</strong> · Concentric dual SVG progress rings, Horizon exam ruler, and 7-stage target streams</sub>
</p>

<table>
  <tr>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/showcase-universities-dark.jpg" />
        <img src="docs/assets/showcase-universities-light.jpg" alt="JUAI University Spectrum and First-Year Cost Breakdown" width="100%" />
      </picture>
      <p align="center"><sub><strong>University &amp; Fee Spectrum</strong> · Built-in 819-university catalog with local emblems and segmented first-year cost bars</sub></p>
    </td>
    <td width="50%" valign="top">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="docs/assets/showcase-workbench-dark.jpg" />
        <img src="docs/assets/showcase-workbench-light.jpg" alt="JUAI 7-Stage Application and Mail Workbench" width="100%" />
      </picture>
      <p align="center"><sub><strong>7-Stage Application &amp; Mail Workbench</strong> · Stage records, material checklists &amp; ZIP export, mail history, and unsent drafts</sub></p>
    </td>
  </tr>
</table>

---

## Human-in-the-Loop: Driven by You, Assisted by AI

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/juai-workflow-dark.svg" />
    <img src="docs/assets/juai-workflow-light.svg" alt="JUAI Human-in-the-Loop Workflow" width="100%" />
  </picture>
</p>

**You are the driver of every decision.** You set application targets, initiate extraction tasks, verify AI outputs against official documents, revise drafts, choose what enters your archive, and decide the next step:

> [!IMPORTANT] **AI organizes and cites; you verify, confirm, and send.**
>
> - **Official Sources First**: Eligibility rules, required documents, exam subjects, and deadlines retain source links and must always be checked against the university’s latest official guidelines. Unverified student demographics or dates remain explicitly marked as unconfirmed — never guessed or zeroed.
> - **Non-Destructive Imports (`create_only`)**: Re-parsing pages or files never silently overwrites records you have already confirmed.
> - **Zero Automatic Email Sending**: AI-assisted professor emails are saved strictly as unsent drafts within the target workspace for you to review, edit, and send yourself.

---

## Core Capabilities

| Workflow Area | How JUAI Helps |
| :-- | :-- |
| **819-University Catalog & 5-Tier Hierarchy** | Built-in catalog of 819 Japanese universities with local emblems (cleanly isolated from personal edits). Organize **University → Graduate School → Program → Laboratory → Faculty**, compare up to 4 schools side by side, and model first-year tuition & living budgets. |
| **7-Stage Application & Mail Workbench** | Track every target lab across **Preparation → Faculty Contact → Interview → Informal Consent → Application Submission → Entrance Exam → Result & Enrollment**. Manage independent material checklists with one-click ZIP packaging, archive mail threads, and refine unsent drafts. |
| **Source-Grounded Guideline Extraction** | Parse official URLs or uploaded documents with DeepSeek native OCR, Files, and official web search. Review extracted application windows, subjects, exemptions, and required documents item by item before adopting. |
| **In-Workspace PDF Reader & Past Papers** | Organize guidelines, past exam papers, solutions, and research papers by school and year. Read PDFs inline with search, zoom, annotations, notes, and citation-backed Document AI Q&A. |
| **Applicant Experience Archive** | Browse senior applicant reports by university across graduate schools and programs. Side-by-side cards surface years, sources, and key takeaways, with filtering, manual entry, and reviewed search imports. |
| **Calendar, Global Jump & Stage Exports** | Synchronized overview, roadmap, 7-column calendar, and timeline; `⌘K` / `Ctrl+K` instant navigation and 12 / 24 / 48 pagination. Export universities and laboratories to **Excel** or browser-rendered **A4 PDF** (Overview / Stage / Detailed) with embedded CJK fonts — zero third-party upload. |

---

## Two Ways to Use JUAI

Choose between the **Online Cloud Edition** and the **Portable Local Edition** depending on your device workflow and data residency preference:

| Dimension | Online Cloud Edition (`gotojuai.online`) | Portable Local Edition (`GitHub Releases`) |
| :-- | :-- | :-- |
| **Best For** | Seamless multi-device access across desktop and mobile web | Keeping all files and databases strictly on your own computer |
| **Data Storage** | Isolated personal space on MySQL 8.4; personal exports convert cleanly to portable SQLite | Local SQLite workspace in `~/Documents/JapanGradWorkspace`, decoupled from browser cache |
| **Multi-Device** | Sign in from any desktop or phone browser | Optional temporary same-Wi-Fi LAN access while your computer is running |
| **AI & Collection** | Bring Your Own API (BYOK); server fetches public pages, optional Chrome Connector for logged-in sessions | Bring Your Own API, plus local-only Codex / Agent integrations |
| **Setup** | Open in browser, register, and verify email | Extract ZIP and double-click **JUAI** (bundled runtime; no Node.js or DB install needed) |

> [!NOTE]
>
> - **Separate Editions (No Auto-Sync)**: The online platform and portable local edition operate independently and do not synchronize automatically.
> - **Chrome Connector Notes**: Public pages can be fetched directly by the online server. Pages requiring your everyday Chrome login session use the paired desktop Connector (currently verified on **macOS Apple Silicon + Chrome 144+**; ad-hoc signed without Apple notarization, so first launch may require manual approval under _System Settings → Privacy & Security_; Windows and Intel Mac connectors have not completed delivery validation).
> - **Portable Local Releases**: Download packages for Windows x64, macOS Apple Silicon, or macOS Intel from [GitHub Releases](https://github.com/Aka1H1gash1/JUAI-Japanese-University-Admission-Inspector/releases). See the Chinese [User Guide](local-server/USER_GUIDE.md) and [Local Release Notes](browser/RELEASE_NOTES.md) for backup and restoration details.

---

## AI & Source Boundaries

- **Connected Evidence Chain**: Official search, page fetching, PDF reading, and draft review work together; search snippets are treated strictly as discovery leads rather than direct field values.
- **Scanned PDF Caveats**: Scanned guidelines rely on OCR / vision models and may contain character recognition errors. Always verify subject tables, score validity windows, and exemption rules against the original PDF.
- **Provider Validation**: DeepSeek official web search, OCR, and file APIs are verified with live calls. OpenAI native web search is covered by contract tests (live availability depends on account tier and model support).
- **Strict Privilege Isolation**: On-device Codex, STDIO MCP, and local CLI integrations exist only in the local edition and are never exposed as arbitrary execution endpoints on the public cloud server.

---

## Running from Source

Requires **Node.js 24** and the workspace-pinned **pnpm** version:

```sh
git clone https://github.com/Aka1H1gash1/JUAI-Japanese-University-Admission-Inspector.git
cd JUAI-Japanese-University-Admission-Inspector
pnpm install
pnpm setup:japangrad-server
```

Start development in two terminals:

```sh
# Terminal 1: local data & extraction server
pnpm dev:japangrad

# Terminal 2: Vite frontend dev server
pnpm --filter @vben/web-antd dev --host 127.0.0.1 --port 5666
```

Then open `http://127.0.0.1:5666/japan-grad/overview`.

Build and launch the standalone local browser edition:

```sh
pnpm build:japangrad
pnpm start:browser
```

> This public repository contains the complete local product and shared core. Multi-tenant accounts, administration, and cloud deployment orchestration live in a separate private server repository pinning this core as a submodule.

<details>
<summary><strong>Project Structure &amp; Further Documentation</strong></summary>

```text
apps/web-antd/       Vue 3 frontend, Optical Workspace views, and public university catalog
browser/            Portable browser launcher, packaging scripts, and release verification
local-server/       Node.js local APIs, SQLite persistence, file storage, and AI extraction
packages/           Shared UI primitives, icons, preferences, and workspace utilities
internal/           Build configuration, TypeScript presets, and lint tooling
docs/               Design guidelines, progress records, and README assets (docs/assets/)
design/             UI evolution archive and design previews
LICENSES/           Third-party open-source license notices
```

Reference documents (in Chinese):

- [User & Backup Guide](local-server/USER_GUIDE.md)
- [Module & Data Notes](apps/web-antd/src/views/japan-grad/README.md)
- [Local Browser Release Notes](browser/RELEASE_NOTES.md)
- [Product Requirements Archive](docs/japangrad/PRD.md)
- [Redesign Notes](design/REDESIGN.md)

</details>

---

## Tech Stack & Open Source

- **Stack**: Vue 3 · TypeScript · Ant Design Vue · Vite · Node.js 24 · SQLite (Local Edition) / MySQL 8.4 (Online Platform).
- **License**: Built upon [Vue Vben Admin](https://github.com/vbenjs/vue-vben-admin) and released under the [MIT License](LICENSE). Third-party notices for the shared framework are preserved in [LICENSES/Vue-Vben-Admin.txt](LICENSES/Vue-Vben-Admin.txt).
- **Font Notice**: Client-side A4 PDF exports embed a static 400-weight TrueType instance derived from [Google Fonts Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) under the [SIL Open Font License 1.1](apps/web-antd/public/fonts/OFL.txt), loaded on demand and embedded in full (~6 MB+ per PDF) for reliable CJK rendering across PDF viewers.

<p align="center">
  <br />
  <strong>JUAI · Japan University Admission-Inspector</strong><br />
  <sub>Bring every application closer to the research you truly want to pursue.</sub>
</p>
