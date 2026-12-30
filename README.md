<div align="center">
  <img src="frontend/public/logo.png" alt="UNVAGUE logo" width="92" />
  <h1>UNVAGUE</h1>
  <p><strong>Don't build on assumptions.</strong></p>
  <p>Turn a client message into an evidence-backed, editable project brief.</p>
  <p>
    <img alt="Next.js 15" src="https://img.shields.io/badge/Next.js-15.1.3-111827?logo=next.js" />
    <img alt="React 19" src="https://img.shields.io/badge/React-19-149ECA?logo=react&amp;logoColor=white" />
    <img alt="FastAPI" src="https://img.shields.io/badge/API-FastAPI-009688?logo=fastapi&amp;logoColor=white" />
    <img alt="AI provider" src="https://img.shields.io/badge/AI-Groq-F55036" />
    <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&amp;logoColor=white" />
  </p>
</div>

---

## Contents

[The problem](#the-problem) · [Product tour](#product-tour) · [Workflow](#end-to-end-workflow) · [Architecture](#architecture) · [Technology](#technology) · [Run locally](#run-locally) · [API reference](#api-reference) · [Data boundaries](#state-and-data-boundaries) · [Security and limitations](#reliability-security-and-known-limitations) · [Roadmap](#roadmap-ideas)

## The problem

Project requests often arrive as a short chat or email: *"Build a modern website quickly."* That sentence does not settle the pages, features, deadline, content ownership, integrations, or acceptance criteria. If a team silently fills in those gaps, the client and builder can end up with different definitions of "done."

**UNVAGUE makes the gaps visible before work begins.** It keeps the original wording in view, separates what the client stated from what still needs clarification, and produces a draft that a person can edit and share.

> **Product principle:** AI can organize and question the request; it must not turn an unstated assumption into a confirmed requirement.

## At a glance

- Paste a client request or extract text from a PDF.
- Review **Confirmed**, **Unclear**, and **Missing** items separately.
- Trace confirmed and unclear findings back to source wording.
- Identify decisions that need a client answer and suggest prioritized questions.
- Edit the generated findings, deliverables, and questions; mark checklist items complete.
- Add follow-up information for a progressive re-analysis.
- Copy questions or the draft brief, and export the brief as a branded PDF.
- Save and reopen briefs in the current browser.

## Product tour

Screenshots below were captured from the running local app using the sample candle-store request. They show the responsive workspace UI; no real client material is included.

<table>
  <tr>
    <td width="50%" valign="top">
      <strong>Landing page</strong><br />
      <img src="docs/screenshots/landing.png" alt="UNVAGUE landing page with scope preview" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>Request intake</strong><br />
      <img src="docs/screenshots/request-input.png" alt="Request input workspace with a sample client request" width="100%" />
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <strong>Analysis workspace</strong><br />
      <img src="docs/screenshots/analysis-workspace.png" alt="Analysis workspace showing scope categories and review navigation" width="100%" />
    </td>
    <td width="50%" valign="top">
      <strong>Saved projects</strong><br />
      <img src="docs/screenshots/project-library.png" alt="Project library with a saved candle-store brief" width="100%" />
    </td>
  </tr>
  <tr>
    <td colspan="2" valign="top">
      <strong>Editable brief draft</strong><br />
      <img src="docs/screenshots/brief-editor.png" alt="Structured brief editor with confirmed requirements, deliverables, and pending decisions" width="100%" />
    </td>
  </tr>
</table>

## End-to-end workflow

```mermaid
flowchart LR
    A["Client message<br/>paste text or upload PDF"] --> B["Input workspace<br/>preserve original wording"]
    B --> C["FastAPI validation<br/>10–30,000 characters"]
    C --> D["Groq chat completion<br/>JSON mode + output schema"]
    D --> E["Pydantic validation"]
    E --> F{"Evidence check"}
    F -->|"Quote found in source"| G["Confirmed finding"]
    F -->|"Quote missing"| H["Downgrade to Unclear"]
    E --> I["Unclear phrases"]
    E --> J["Missing decisions"]
    G --> K["Review workspace"]
    H --> K
    I --> K
    J --> K
    K --> L["Edit findings<br/>check deliverables<br/>resolve questions"]
    L --> M{"Next action"}
    M -->|"Client answers"| N["Add follow-up info<br/>re-analyze with prior analysis"]
    N --> C
    M -->|"Share"| O["Copy brief/questions<br/>or export PDF"]
    K --> P["Persist in browser<br/>Zustand + localStorage"]
```

### What the labels mean

| Label | Meaning | Evidence behavior |
| --- | --- | --- |
| **Confirmed** | The request explicitly says this. | The finding carries source evidence; the API checks that the evidence occurs in the request. |
| **Unclear** | The request mentions something, but the wording is subjective, ambiguous, or incomplete. | The finding carries the phrase that needs clarification. |
| **Missing** | A decision needed to scope the work is not stated. | No source quote is fabricated; the item explains why the decision matters and what to ask. |

These are decision-support labels, not a substitute for human review. In particular, "confirmed" means the source supports the quoted phrase; it does not mean the client has approved a final specification.

## Architecture

```mermaid
flowchart TB
    subgraph Browser["Browser · Next.js App Router"]
        UI["Landing / Login / Input / Analysis / Projects"]
        AUTH["Zustand auth store<br/>localStorage"]
        BRIEFS["Zustand brief store<br/>localStorage"]
        THEMES["Theme store<br/>Midnight Blue / Obsidian Dark / Black & Green"]
        UI <--> AUTH
        UI <--> BRIEFS
        UI <--> THEMES
    end

    subgraph API["Backend · FastAPI"]
        ROUTES["/api/v1/auth and /api/v1/brief"]
        SCHEMA["Pydantic request/response models"]
        GUARD["Evidence substring validation"]
        PDF["PDF text extraction<br/>and PDF generation"]
        ROUTES --> SCHEMA
        ROUTES --> PDF
    end

    GROQ["Groq API<br/>async chat completion"]
    MONGO[("MongoDB<br/>user profile records")]
    FIREBASE["Firebase Authentication<br/>Google sign-in / ID token verification"]

    UI -->|"HTTP / JSON or multipart"| ROUTES
    SCHEMA -->|"structured prompt"| GROQ
    GROQ -->|"JSON response"| SCHEMA
    SCHEMA --> GUARD
    GUARD -->|"validated analysis"| UI
    UI -->|"Google ID token"| ROUTES
    ROUTES -->|"verify ID token"| FIREBASE
    ROUTES -->|"create/find user"| MONGO
```

### Technical workflow

1. **Intake:** The client request is kept in the browser as the original source. PDF uploads are sent to the backend's text extraction endpoint; the extracted text is placed into the request editor.
2. **Structured generation:** `POST /api/v1/brief/analyze` trims and validates the request, then asks the asynchronous Groq client for JSON matching the `BriefAnalysisOutput` Pydantic schema.
3. **Evidence guard:** Before returning the response, the API checks each confirmed finding's evidence as a case-insensitive substring of the submitted request. A confirmed item without a matching quote is moved into the unclear list with a request for confirmation.
4. **Human review:** The workspace displays evidence, unresolved decisions, deliverables, and prioritized questions. Findings and checklist/question text can be edited; evidence links can take the reviewer back to the original request.
5. **Revision:** Follow-up text is appended to the source request and the prior analysis is supplied to the model so it can resolve answered questions while retaining context.
6. **Share:** Users can copy the generated brief/questions or export a PDF. Edits and projects are persisted by the browser's Zustand stores.

## Technology

| Layer | Technologies | Responsibility |
| --- | --- | --- |
| Web application | Next.js 15 App Router, React 19, TypeScript 5.7 | Landing page, authentication screens, intake and review workspaces |
| Styling and interaction | Tailwind CSS 3.4, Framer Motion, Lucide | Responsive layout, motion, icons, and theme styling |
| Client state | Zustand 5 with `persist` middleware | Auth state, active analysis, saved projects, manual edits, and selected theme |
| API | Python, FastAPI, Pydantic | HTTP endpoints, validation, structured response models, and OpenAPI docs |
| AI | Groq Python SDK (`AsyncGroq`) | Structured chat-completion analysis in JSON mode |
| Identity | Firebase Authentication + Firebase Admin SDK | Google sign-in and backend ID-token verification |
| Database | MongoDB via Motor / PyMongo | User profile records keyed by Firebase UID |
| Documents | pypdf, ReportLab | PDF text extraction and branded PDF export |

## Repository map

```text
.
├── start.js                         # Starts the local API and web app together
├── backend/
│   ├── main.py                      # FastAPI app, lifecycle, CORS, health endpoint
│   └── app/
│       ├── api/v1/auth.py           # Google session verification and demo login
│       ├── api/v1/brief.py          # Analysis, PDF extraction, PDF export
│       ├── ai/groq_client.py        # Async Groq client and schema parsing
│       ├── core/config.py           # Environment-based settings
│       ├── core/database.py         # MongoDB lifecycle and user database access
│       └── security/firebase_auth.py
├── frontend/
│   ├── src/app/                     # App Router pages
│   ├── src/components/              # Workspace shell, theme selector, shared UI
│   ├── src/stores/                  # Zustand auth, brief, and theme stores
│   └── src/themes/                  # Theme CSS variables
└── docs/screenshots/                # README product screenshots
```

## Run locally

### Prerequisites

- Node.js **18.18 or newer** and npm.
- Python **3.10 or newer** (the current development environment uses Python 3.12).
- A MongoDB instance, local or hosted, for the login/session endpoints.
- A Groq API key for analysis.
- Firebase web and service-account configuration only if you want Google sign-in. Demo login does not use Firebase, but it does use MongoDB.

### 1. Install backend dependencies

The repository currently has no backend lockfile or `requirements.txt`; install the backend packages into the virtual environment expected by `start.js`.

**Windows PowerShell**

```powershell
py -3 -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install --upgrade pip
backend\.venv\Scripts\python.exe -m pip install fastapi "uvicorn[standard]" pydantic pydantic-settings motor pymongo firebase-admin groq pypdf reportlab python-multipart
```

**macOS / Linux**

```bash
python3 -m venv backend/.venv
backend/.venv/bin/python -m pip install --upgrade pip
backend/.venv/bin/python -m pip install fastapi "uvicorn[standard]" pydantic pydantic-settings motor pymongo firebase-admin groq pypdf reportlab python-multipart
```

### 2. Install JavaScript dependencies

From the repository root:

```bash
npm install
cd frontend
npm install
cd ..
```

### 3. Configure environment variables

Copy the safe examples and fill in the values for your own services.

**Windows PowerShell**

```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.local.example frontend\.env.local
```

**macOS / Linux**

```bash
cp backend/.env.example backend/.env
cp frontend/.env.local.example frontend/.env.local
```

| Variable | File | Purpose |
| --- | --- | --- |
| `GROQ_API_KEY` | `backend/.env` | Required to generate analyses |
| `DEFAULT_GROQ_MODEL` | `backend/.env` | Model ID sent to Groq when the API request does not specify `model_id` |
| `MONGODB_URI` | `backend/.env` | MongoDB connection URI used by auth/session endpoints |
| `MONGODB_DB_NAME` | `backend/.env` | Database name |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | `backend/.env` | Firebase Admin service-account settings for Google-token verification |
| `FRONTEND_URL` | `backend/.env` | Allowed frontend origin for CORS |
| `NEXT_PUBLIC_API_URL` | `frontend/.env.local` | API base URL; defaults to `http://localhost:8000/api/v1` |
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID` | `frontend/.env.local` | Firebase Web SDK config for Google sign-in |

`NEXT_PUBLIC_*` values are included in the browser bundle. Do not put private keys or service-account secrets in them. Keep `backend/.env` and `frontend/.env.local` out of version control; never commit a real Groq key, MongoDB credential, or Firebase private key.

For Firebase Admin, use the service account's private key in `FIREBASE_PRIVATE_KEY`; the backend converts escaped `\n` sequences to newlines.

### 4. Start both applications

Run the root script from the repository root:

```bash
npm run dev
```

| Service | Local URL |
| --- | --- |
| Web app | `http://localhost:3000` |
| API health | `http://localhost:8000/health` |
| Interactive API docs | `http://localhost:8000/docs` |

The root `start.js` script launches Uvicorn on port `8000` and Next.js on port `3000`. To build the web application independently, run `npm run build` from `frontend/`.

### Sign-in

- **Google:** Configure Firebase Web SDK values in `frontend/.env.local` and Admin SDK service-account values in `backend/.env`.
- **Demo:** Use the prefilled demo login on `/login`. The demo session is stored in MongoDB, so MongoDB must be reachable. The demo credentials and route are development-only and must be replaced or disabled before a public production deployment.

## API reference

All versioned endpoints use the `/api/v1` prefix.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Reports service status and whether Groq/Firebase settings are configured |
| `POST` | `/api/v1/auth/session` | Verifies a Firebase `Bearer` ID token and creates/restores the MongoDB user profile |
| `POST` | `/api/v1/auth/demo-login` | Creates/restores the configured demo profile |
| `POST` | `/api/v1/brief/analyze` | Generates a structured brief analysis |
| `POST` | `/api/v1/brief/extract-pdf` | Extracts readable text from an uploaded PDF |
| `POST` | `/api/v1/brief/export-pdf` | Converts the submitted Markdown brief into a branded PDF |

The live OpenAPI schema is available at `http://localhost:8000/docs` while the backend is running.

### Analyze request

`request_text` must contain 10–30,000 characters. `model_id` and `previous_analysis` are optional.

```json
{
  "request_text": "We need a small online store with card payments. Please launch quickly.",
  "model_id": "your-enabled-groq-model-id",
  "previous_analysis": null
}
```

### Analysis response shape

```json
{
  "project_title": "Online Store",
  "project_overview": "A short summary derived from the request.",
  "confirmed": [
    {
      "id": "finding-id",
      "title": "Card payments",
      "description": "The store must accept card payments.",
      "evidence": "with card payments",
      "category": "Payments"
    }
  ],
  "unclear": [],
  "missing": [],
  "deliverables": [],
  "questions": []
}
```

Each response list has a typed Pydantic model. Confirmed and unclear items include source evidence; missing decisions instead include a reason and a clarification prompt because the original text has no quote for something it omits.

## State and data boundaries

| Data | Current storage |
| --- | --- |
| Saved briefs, original requests, analyses, manual edits, checklist state, and question state | Browser `localStorage` through the persisted Zustand brief store |
| Signed-in UI profile | Browser `localStorage` through the persisted Zustand auth store |
| Theme selection | Browser `localStorage` through the persisted Zustand theme store |
| Firebase user profile (`firebase_uid`, email, display name, timestamps) | MongoDB `users` collection |
| Analysis prompt and response | Sent through the backend to the configured Groq model; not saved as a project in MongoDB by the current implementation |

This means saved projects are **browser-local**: they do not automatically sync between browsers/devices, and there is no shared team workspace or server-side project history yet. The app sends client request text and, for progressive updates, prior analysis to Groq. Do not submit confidential client information unless your organization permits that processing.

## Themes and accessibility

The workspace provides three dark themes:

- **Midnight Blue** — default navy surfaces with blue accents.
- **Obsidian Dark** — near-black surfaces with a lime accent.
- **Black & Green** — black surfaces with a bright green accent.

Theme preference is persisted locally and legacy saved theme IDs are migrated to a supported theme. Confirmed, unclear, and missing states also use distinct surface colors; labels and text remain visible so status is not communicated by color alone.

## Reliability, security, and known limitations

- The prompt instructs the model not to invent requirements and to return schema-shaped JSON. Pydantic validates the shape, and the API applies an evidence substring check to confirmed findings. This is a useful guard, **not a proof that the model's interpretation is correct**; human review is still required.
- Google sign-in verifies a Firebase ID token on the backend. The demo endpoint is intentionally static and is not production authentication.
- The browser gates workspace routes behind its auth store, but the brief-analysis endpoints currently do not enforce user authentication or project ownership at the API boundary. Add backend authorization before exposing the API publicly.
- Projects are not stored in MongoDB, so the current implementation is a single-browser workflow rather than a multi-user collaboration product.
- The `MAX_UPLOAD_SIZE_MB` setting exists, but the PDF extraction route does not currently enforce it. Add upload-size limits, stricter PDF validation, rate limits, secret management, observability, and data-retention controls before handling untrusted public traffic or sensitive client data.
- A Groq outage, unavailable model, invalid model ID, or missing API key can prevent analysis. Configure a model enabled for your Groq account.
- Progressive re-analysis updates the active browser analysis; the saved project card/list can still hold an earlier analysis snapshot.
- No production deployment URL, automated test suite, or license file is defined in this repository yet.

## Development checks

```bash
# Frontend production build
npm --prefix frontend run build

# Backend and API are launched together in development
npm run dev
```

## Roadmap ideas

- Server-side, user-scoped project storage and team sharing.
- Stronger authorization and account/session lifecycle controls.
- Contract tests for the analysis schema and evidence guard.
- Better support for scanned PDFs through OCR, plus enforced upload limits.
- Explicit acceptance criteria, owners, deadlines, and a completeness score.
- Export and print-quality refinements, including a Markdown download.
- Keyboard navigation and automated accessibility checks across all themes.

---

<div align="center">
  <strong>Make the unknown visible. Confirm scope before the build.</strong><br />
  UNVAGUE — evidence first, assumptions last.
</div>
