# CNV Vision — Complete Codebase Documentation for Dummies

**A 30-page, plain-English guide to how every piece of this app works, where each feature lives, and how data flows through the system.**

---

## Table of Contents

1. [What Is CNV Vision?](#1-what-is-cnv-vision)
2. [The Big Picture — Architecture Overview](#2-the-big-picture--architecture-overview)
3. [The Tech Stack — What Tools Were Used](#3-the-tech-stack--what-tools-were-used)
4. [File Structure — Where Everything Lives](#4-file-structure--where-everything-lives)
5. [How the App Starts Up — From Blank Page to Working App](#5-how-the-app-starts-up--from-blank-page-to-working-app)
6. [Authentication — How Users Log In and Stay Logged In](#6-authentication--how-users-log-in-and-stay-logged-in)
7. [The Home Page — The Command Center](#7-the-home-page--the-command-center)
8. [The Input Panel — How You Get Data In](#8-the-input-panel--how-you-get-data-in)
9. [File Upload — How Files Are Parsed](#9-file-upload--how-files-are-parsed)
10. [Manual Entry — The Compact Notation System](#10-manual-entry--the-compact-notation-system)
11. [The Parsing Engine — How Text Becomes Data](#11-the-parsing-engine--how-text-becomes-data)
12. [The Generic File Parser — Smart Column Detection](#12-the-generic-file-parser--smart-column-detection)
13. [The Database — How Variants Are Stored](#13-the-database--how-variants-are-stored)
14. [Row-Level Security — How Your Data Stays Private](#14-row-level-security--how-your-data-stays-private)
15. [The Genome Overview — The Bird's Eye View](#15-the-genome-overview--the-birds-eye-view)
16. [Density Plots — How Confluence Is Visualized](#16-density-plots--how-confluence-is-visualized)
17. [The Chromosome Browser — Zooming In](#17-the-chromosome-browser--zooming-in)
18. [The Cytoband Ideogram — The Stained-Glass Chromosome](#18-the-cytoband-ideogram--the-stained-glass-chromosome)
19. [Tracks — What They Are and How They Work](#19-tracks--what-they-are-and-how-they-work)
20. [Official Tracks — The Reference Data](#20-official-tracks--the-reference-data)
21. [Local Data Files — How Static Data Is Loaded](#21-local-data-files--how-static-data-is-loaded)
22. [Live API Mode — Fetching Fresh Data from Ensembl](#22-live-api-mode--fetching-fresh-data-from-ensembl)
23. [The Search System — Finding Variants, Genes, and Regions](#23-the-search-system--finding-variants-genes-and-regions)
24. [Stacked Items — How Overlapping Features Are Displayed](#24-stacked-items--how-overlapping-features-are-displayed)
25. [Variant Details — The Info Panel](#25-variant-details--the-info-panel)
26. [VEP Annotation — Live Variant Effect Prediction](#26-vep-annotation--live-variant-effect-prediction)
27. [Metadata Plots — The Statistical View](#27-metadata-plots--the-statistical-view)
28. [Patient Overview — Comparing Patients](#28-patient-overview--comparing-patients)
29. [Phenotype View — Grouping by Diagnosis](#29-phenotype-view--grouping-by-diagnosis)
30. [The About Page, Header, Hero, and Design](#30-the-about-page-header-hero-and-design)

---

## 1. What Is CNV Vision?

CNV Vision (also called "CNV Explorer" in the app's branding) is a web application for visualizing **Copy Number Variants** — a type of genomic mutation where a section of DNA is either deleted or duplicated.

### What is a Copy Number Variant?

Your DNA is like a long book. Most people have two copies of every chapter (one from each parent). But sometimes:

- **Deletion** — A whole page or chapter is missing (you have 1 copy instead of 2)
- **Duplication** — A chapter appears 3 or more times (you have extra copies)
- **CNV** — A general term for any copy number change

These changes can cause diseases, so scientists need to see where they are on the genome.

### What Does This App Do?

The app lets you:

1. **Upload** CNV data files (VCF, BED, TXT, TSV) or **type** coordinates manually
2. **See** all your variants plotted across the 24 human chromosomes (1-22, X, Y)
3. **Zoom in** to a single chromosome and see genes, exons, regulatory regions, and clinical variants
4. **Annotate** your variants with Ensembl's VEP (Variant Effect Predictor) — a live API call
5. **Compare** patients and phenotypes in a metadata dashboard
6. **Export** your data to CSV

### What Makes It Special?

- It works with **two reference genomes**: GRCh38 (modern, default) and GRCh37 (older)
- It has **local data** bundled in — genes, exons, regulatory regions, ClinVar variants, and structural variants — all stored as static JSON files, so there's no waiting for network calls
- It has a **live mode** that fetches fresh data from the Ensembl REST API
- Every user has a **private space** — their data is isolated via row-level security
- It has **beautiful animations** via Framer Motion

---

## 2. The Big Picture — Architecture Overview

Here's the simplest way to understand the app:

```
┌─────────────────────────────────────────────────────────────┐
│                        USER'S BROWSER                        │
│                                                              │
│  ┌──────────┐  ┌───────────────┐  ┌──────────────────────┐  │
│  │  Input   │  │  Visualization │  │  Reference Data      │  │
│  │  Panel   │  │  (Genome /     │  │  (Genes, Exons,      │  │
│  │ (Upload  │  │   Chromosome / │  │   ClinVar, etc.)     │  │
│  │  or Type)│  │   Metadata)   │  │                      │  │
│  └────┬─────┘  └───────┬───────┘  └──────────┬───────────┘  │
│       │                │                     │              │
│       │   ┌────────────┴──────────────┐      │              │
│       │   │  Base44 SDK (base44Client)│      │              │
│       │   │  - Auth (login, sessions)  │      │              │
│       │   │  - Entities (DB CRUD)     │      │              │
│       │   │  - Integrations (LLM, etc)│      │              │
│       │   └────────────┬──────────────┘      │              │
│       └────────────────┼─────────────────────┘              │
│                        │                                     │
└────────────────────────┼─────────────────────────────────────┘
                         │
          ┌──────────────┴──────────────┐
          │     BASE44 CLOUD BACKEND     │
          │                              │
          │  ┌─────────┐  ┌───────────┐  │
          │  │ Database │  │   Auth    │  │
          │  │ (Variants│  │ (Tokens,  │  │
          │  │  Tracks) │  │  Sessions)│  │
          │  └─────────┘  └───────────┘  │
          └──────────────────────────────┘
                         │
          ┌──────────────┴──────────────┐
          │    EXTERNAL APIs (live mode) │
          │                              │
          │  ┌─────────────────────────┐  │
          │  │ Ensembl REST API        │  │
          │  │ (genes, exons, VEP)     │  │
          │  └─────────────────────────┘  │
          └──────────────────────────────┘
```

### The Three Data Sources

The app has **three** sources of data:

1. **User data** — Variants you upload or type. Stored in the Base44 database. Private to you.
2. **Local static data** — Genes, exons, regulatory regions, ClinVar, dbVar, cytobands. Stored as JSON files bundled inside the app. Available instantly, offline.
3. **Live API data** — When you switch to "Live" mode, the app fetches fresh data from the Ensembl REST API. Slower but always current.

---

## 3. The Tech Stack — What Tools Were Used

| Tool | What It Does | Where It's Used |
|------|-------------|-----------------|
| **React** | Builds the user interface as components | Every `.jsx` file |
| **Tailwind CSS** | Styles the app with utility classes | Every component |
| **Vite** | Bundles and serves the app during development | Config files |
| **Framer Motion** | Adds animations (fade-ins, slide-ins, staggered entries) | Home, Hero, Header, stats cards, rows |
| **Base44 SDK** | Connects to the cloud backend (auth, database, integrations) | `src/api/base44Client.js` |
| **shadcn/ui** | Pre-built UI components (buttons, tooltips, dialogs) | `src/components/ui/` |
| **lucide-react** | Icons (DNA, search, chevrons, trash, etc.) | All components |
| **React Router** | Handles page navigation (`/`, `/about`) | `src/App.jsx` |

### No Backend Code Written by You

The app doesn't have custom backend functions (no files in `base44/functions/`). All backend work is done through the **Base44 SDK** — which provides:
- `base44.auth.me()` — get the current user
- `base44.auth.updateMe()` — save data to the user's profile
- `base44.entities.Variant.list()` — read variants from the database
- `base44.entities.Variant.bulkCreate()` — save new variants
- `base44.entities.Variant.deleteMany()` — delete variants
- `base44.entities.Track.create()` — create a custom track

The only external API called directly (not through the SDK) is the **Ensembl REST API**, used for live track data and VEP annotation.

---

## 4. File Structure — Where Everything Lives

```
src/
├── App.jsx                          ← Router: decides which page shows
├── main.jsx                         ← Entry point: boots up React
├── index.css                        ← Design tokens (colors, fonts, spacing)
├── api/
│   └── base44Client.js              ← Initializes the Base44 SDK
├── lib/
│   ├── cnv.js                       ← Core parsing & genome utilities
│   ├── aiParse.js                   ← Smart generic file parser
│   ├── localGenes.js                ← Loads gene data from local files
│   ├── localTracks.js               ← Loads exons/regulatory/ClinVar/dbVar from local files
│   ├── officialTracks.js            ← Defines the 5 reference tracks
│   ├── vep.js                       ← Calls Ensembl VEP API
│   ├── handle.js                    ← Generates random usernames (e.g. "cosmic-fox-4271")
│   ├── stacking.js                  ← Packs overlapping items into rows
│   ├── AuthContext.jsx              ← Manages login state
│   └── app-params.js                ← App ID, token, and URL config
├── components/
│   ├── cnv/                         ← All CNV-specific components
│   │   ├── AppHeader.jsx            ← Top bar with logo and user handle
│   │   ├── Hero.jsx                 ← Animated headline on the home page
│   │   ├── CoordinatesWord.jsx      ← The stylized "coordinates" word
│   │   ├── InputPanel.jsx           ← Container for upload/manual input
│   │   ├── FileUpload.jsx           ← File upload button and handler
│   │   ├── ManualForm.jsx           ← Text area for typing coordinates
│   │   ├── GenomeOverview.jsx       ← Whole-genome view with density plots
│   │   ├── ChromosomeBrowser.jsx    ← Zoomable chromosome view with tracks
│   │   ├── CytobandIdeogram.jsx     ← Stained chromosome diagram
│   │   ├── StackedItems.jsx         ← Expanded track view with search
│   │   ├── TrackSidebar.jsx         ← Track visibility & data source toggle
│   │   ├── VariantDetails.jsx       ← Info panel for selected variant
│   │   ├── VepAnnotation.jsx        ← VEP results display
│   │   ├── MetadataPlot.jsx         ← Metadata dashboard container
│   │   ├── MetadataStats.jsx        ← Summary stat cards
│   │   ├── PatientOverview.jsx      ← Patient-by-patient comparison
│   │   ├── PhenotypeView.jsx        ← Phenotype grouping view
│   │   └── DataSourcesGuide.jsx     ← About page data source guide
│   └── ui/                          ← shadcn/ui components (buttons, etc.)
├── pages/
│   ├── Home.jsx                     ← Main page (everything happens here)
│   └── About.jsx                    ← About/data sources page
└── data/                            ← Static genomic data (JSON files)
    ├── cytoband_GRCh38.json         ← Chromosome band definitions (hg38)
    ├── cytoband_GRCh37.json         ← Chromosome band definitions (hg19)
    ├── genome_versions.json         ← Version metadata
    ├── genes/                       ← Gene data per chromosome (GRCh38)
    ├── genes_grch37/                ← Gene data per chromosome (GRCh37)
    ├── exons/                       ← Exon data per chromosome
    ├── regulatory/                  ← Regulatory region data
    ├── clinvar/                     ← ClinVar variant data
    └── dbvar/                       ← Structural variant data

base44/
├── entities/
│   ├── Variant.jsonc                ← Database schema for variants
│   ├── Track.jsonc                  ← Database schema for custom tracks
│   └── User.jsonc                   ← User schema (built-in)
└── config.jsonc                     ← App configuration
```

---

## 5. How the App Starts Up — From Blank Page to Working App

When you open the app URL, here's what happens step by step:

### Step 1: The Browser Loads `index.html`
This file contains `<div id="root"></div>` — an empty container where React will render everything. It also loads the Roboto font from Google Fonts.

### Step 2: `main.jsx` Boots React
This file calls `ReactDOM.createRoot()` and renders the `<App />` component.

### Step 3: `App.jsx` Sets Up Wrappers
The `App` component wraps everything in providers:

```jsx
<AuthProvider>              ← Manages login state
  <QueryClientProvider>     ← Manages data fetching cache
    <Router>                ← Enables page navigation
      <ScrollToTop />       ← Scrolls to top on page change
      <AuthenticatedApp />  ← The actual app content
    </Router>
    <Toaster />             ← Toast notifications
  </QueryClientProvider>
</AuthProvider>
```

### Step 4: `AuthenticatedApp` Checks Login
The `AuthenticatedApp` component:
1. Shows a **loading spinner** while checking auth
2. If the user isn't logged in, it redirects to the **login page**
3. If the user is logged in, it shows the **Routes** (Home or About)

### Step 5: Home Page Loads Data
The `Home` component runs an `useEffect` that:
1. Calls `base44.auth.me()` to get the current user
2. If the user doesn't have a "handle" (username), it generates one (e.g. "velvet-lynx-3847") and saves it
3. Loads all the user's **variants** from the database (`base44.entities.Variant.list()`)
4. Loads all the user's **custom tracks** from the database (`base44.entities.Track.list()`)
5. Hides the loading spinner and shows the app

---

## 6. Authentication — How Users Log In and Stay Logged In

### The Auth System

The app uses Base44's built-in authentication. **No custom login code was written.** The platform handles:
- Login forms (email/password, Google, Microsoft, etc.)
- Session tokens
- Password resets
- Email verification

### How It Works in Code

**`src/lib/AuthContext.jsx`** creates a React context that:
1. Checks if the user has a valid token (stored in cookies/localStorage by the SDK)
2. Calls `base44.auth.me()` — this returns the current user or throws an error
3. If the token is expired or missing, it sets `authError` to `'auth_required'`
4. The `AuthenticatedApp` component sees this error and calls `navigateToLogin()`, which redirects to the platform's login page

### The User Handle

Every user gets a random "handle" — a fun username like `cosmic-fox-4271`. This is generated in `src/lib/handle.js`:

```js
const ADJ = ['curious', 'velvet', 'silent', ...];  // 24 adjectives
const NOUN = ['fox', 'otter', 'lynx', ...];         // 20 animals
export function generateHandle() {
  return `${pick(ADJ)}-${pick(NOUN)}-${randomNumber(1000-9999)}`;
}
```

When the Home page loads, if the user doesn't have a handle yet, it generates one and saves it:
```js
await base44.auth.updateMe({ handle: generateHandle() });
```

The handle is displayed in the header and can be copied to clipboard — it's the user's "personal space" identifier.

### Protected Routes

The app uses `<ProtectedRoute>` from `@/components/ProtectedRoute` for routes that require login. If you're not logged in, you get redirected to the login page.

---

## 7. The Home Page — The Command Center

**File: `src/pages/Home.jsx`**

The Home page is where everything happens. It's the single most important file in the app. Here's what it manages:

### State (What It Remembers)

| State Variable | What It Holds | Default |
|---|---|---|
| `genome` | Which reference genome is active | `'GRCh38'` |
| `variants` | All the user's CNV variants | `[]` (empty) |
| `selected` | Which variant is currently selected | `null` |
| `view` | Which view is active: genome, chromosome, or metadata | `'genome'` |
| `tracks` | The user's custom annotation tracks | `[]` |
| `inputOpen` | Whether the input panel is open | `true` |
| `hiddenTracks` | Which official tracks are hidden | All hidden by default |
| `includeNonCoding` | Whether to show non-coding genes | `false` |
| `dataSource` | `'local'` or `'live'` | `'local'` |

### The Layout

```
┌────────────────────────────────────────────────────┐
│                    AppHeader                        │
├──────────────┬─────────────────────────────────────┤
│              │  View Switcher:                      │
│  InputPanel  │  [Whole Genome] [Chromosome] [Meta]  │
│  (upload or  │                                      │
│   type)      │  ┌──────────────────────────────┐   │
│              │  │                                │   │
│  TrackSidebar│  │  GenomeOverview OR             │   │
│  (only in    │  │  ChromosomeBrowser OR          │   │
│   chromosome │  │  MetadataPlot                  │   │
│   view)      │  │                                │   │
│              │  └──────────────────────────────┘   │
│              │                                      │
│              │  VariantDetails (info panel)         │
└──────────────┴─────────────────────────────────────┘
```

### The View Switcher

Three buttons let you switch between:
1. **Whole genome** — shows all 24 chromosomes at once
2. **Chromosome browser** — zoom into a single chromosome with tracks
3. **Metadata plots** — statistical dashboards

### Key Functions

- **`addVariants(rows)`** — Takes parsed variant data, saves it to the database, and updates the screen
- **`clear()`** — Deletes ALL the user's variants from the database
- **`addTrack(name, items)`** — Creates a new custom annotation track
- **`removeTrack(id)`** — Deletes a custom track
- **`exportVariantsToCsv()`** — Downloads all variants as a CSV file

### Data Filtering

The app filters variants by genome:
```js
const viewVariants = variants.filter(v => (v.genome || 'GRCh38') === genome);
```

If you switch from GRCh38 to GRCh37, you only see GRCh37 variants. This prevents mixing variants from different genome builds.

---

## 8. The Input Panel — How You Get Data In

**File: `src/components/cnv/InputPanel.jsx`**

The input panel is a collapsible sidebar on the left. It has two modes:

### Mode 1: Upload (FileUpload)
A drag-and-drop zone where you select a file (VCF, BED, TXT, or TSV). The file is read as text, parsed, and the variants are added to the app.

### Mode 2: Manual (ManualForm)
A text area where you type coordinates in compact notation:
```
chr1:1000000-2500000,deletion,ALK,patientA
```

### Collapsible

When you collapse the panel, it turns into a thin vertical bar with a chevron icon. This gives more room for the visualization.

### Genome Selector

At the top of the panel, there's a dropdown to switch between GRCh38 and GRCh37. Changing this affects:
- Which variants are shown
- Which gene data files are loaded
- Which Ensembl API server is used (for live mode and VEP)

---

## 9. File Upload — How Files Are Parsed

**File: `src/components/cnv/FileUpload.jsx`**

When you upload a file, here's the step-by-step process:

### Step 1: Read the File
```js
const text = await file.text();  // Reads the entire file as a string
```

### Step 2: Determine the File Type
```js
const ext = file.name.toLowerCase().split('.').pop();  // "vcf", "bed", "txt", "tsv"
```

### Step 3: Choose the Parser

The app has **two parsers**:

1. **`parseCnvFile()`** in `src/lib/cnv.js` — handles VCF, BED, and simple tabular files
2. **`parseGenericFile()`** in `src/lib/aiParse.js` — handles generic TXT/TSV files with smart column detection

The logic:
- If the file is `.vcf` or `.bed` → use `parseCnvFile()` only
- If the file is `.txt` or `.tsv` → try `parseCnvFile()` first; if it fails, fall back to `parseGenericFile()`

### Step 4: Add Variants
The parsed rows are passed to `onAdd(rows)`, which calls `addVariants()` in Home.jsx, which saves them to the database and updates the screen.

### Accepted File Formats

**VCF (Variant Call Format):**
```
##fileformat=VCFv4.2
#CHROM  POS     ID      REF  ALT  QUAL  FILTER  INFO
1       100000  var1    A    <DEL> .     .       SVTYPE=DEL;END=200000;GENE=ALK
```

**BED (Browser Extensible Data):**
```
1       100000  250000  ALK_deletion
7       55000000 55800000 EGFR_duplication
```

**Simple tabular:**
```
1       100000  250000  deletion   ALK
7       55000000 55800000 duplication EGFR
```

**Generic TXT/TSV (with headers):**
```
patient_id  variant_id  variant_class  chr  start    end       phenotype
P001        var1        DEL            1    100000   250000    Autism
P002        var2        DUP            7    55000000 55800000  Glioma
```

---

## 10. Manual Entry — The Compact Notation System

**File: `src/components/cnv/ManualForm.jsx`**

The manual entry form accepts a simple text format called **compact notation**:

```
chr:start-end,type,annotation1,annotation2,...
```

### Examples

```
chr1:1000000-2500000,deletion,ALK,patientA
chr7:55000000-55800000,duplication,EGFR,patientB
chr17:75600000-75900000,del,TP53
```

### How It's Parsed

The `parseCompactInput()` function in `src/lib/cnv.js`:

1. Splits the text by newlines or semicolons
2. For each line:
   - Splits at the first `:` — left part is the chromosome
   - Splits the right part by commas
   - First comma-part is the range (`start-end`)
   - Second comma-part is the type (`deletion`, `duplication`, `cnv`)
   - Remaining comma-parts are annotations
3. Validates each line (chromosome must be 1-22/X/Y, start < end, numbers must be valid)
4. Returns an array of variant objects

### Type Inference

If you type `del` or `loss`, it becomes `deletion`. If you type `dup` or `gain`, it becomes `duplication`. Anything else becomes `cnv`.

This is done by `inferType()`:
```js
const inferType = (text) =>
  /dup|gain/i.test(text) ? 'duplication'
  : /del|loss/i.test(text) ? 'deletion'
  : 'cnv';
```

---

## 11. The Parsing Engine — How Text Becomes Data

**File: `src/lib/cnv.js`**

This is the core utility file. It contains:

### `GENOMES` — Chromosome Lengths

A hardcoded array of chromosome lengths for both genome builds:
```js
export const GENOMES = {
  GRCh38: [248956422, 242193529, 198295559, ...],  // chr1, chr2, chr3, ...
  GRCh37: [249250621, 243199373, 198022430, ...],
};
```

These numbers (in base pairs) are used to:
- Scale the genome overview (chromosome 1 is the longest, so its bar is widest)
- Scale the chromosome browser ruler
- Scale the patient overview rows

### `cleanChr()` — Normalize Chromosome Names

Converts `chr1`, `CHR1`, `1`, `Chr1` all to `"1"`. This ensures consistency regardless of how the user typed it.

### `parseCnvFile()` — The Main Parser

This function handles VCF, BED, and simple tabular files:

1. Splits the text into lines
2. Removes comment lines (starting with `##`)
3. Detects if the file uses compact notation (starts with `chr:`)
4. Detects if it's VCF (has `#CHROM` header or `.vcf` extension)
5. For each data line:
   - Splits by tab (or comma/space for .txt files)
   - Extracts chromosome, start, end, label, and annotations
   - For VCF: extracts `SVTYPE` and `END` from the INFO field
6. Validates each variant (chromosome must be valid, start < end, numbers must be valid)
7. Throws an error if no valid variants are found

### `parseCompactInput()` — Compact Notation Parser

(Described in section 10 above)

### `parseTrackInput()` — Custom Track Parser

Similar to compact notation but simpler — just `chr:start-end,label`. Used when creating custom annotation tracks.

### `parsePosition()` — Go-To Position Parser

Parses a position string like `chr7:155799529-155812871` into `{ chromosome: '7', start: 155799529, end: 155812871 }`. Used by the "Go to" box in the chromosome browser.

### `parseCytoband()` — Cytoband Parser

Parses a cytoband specification like `1p36.33` or `7q31.2-q31.3` into genomic coordinates. This uses the cytoband JSON data files to look up the actual start and end positions of each band.

### `formatPosition()` — Number Formatter

Formats large numbers with commas: `155799529` → `155,799,529`. Uses `Intl.NumberFormat`.

### `exportVariantsToCsv()` — CSV Exporter

Takes all variants and creates a downloadable CSV file. Opens a download dialog in the browser.

---

## 12. The Generic File Parser — Smart Column Detection

**File: `src/lib/aiParse.js`**

This parser is the "smart" fallback for generic TXT/TSV files. It can detect columns even if they have unusual names.

### How It Works

#### Step 1: Detect the Delimiter
```js
if (firstLine.includes('\t')) delim = '\t';      // tab
else if (firstLine.includes(',')) delim = ',';   // comma
else if (firstLine.includes(';')) delim = ';';   // semicolon
else delim = /\s+/;                               // whitespace
```

#### Step 2: Read the Header Row
Extracts column names from the first line.

#### Step 3: Match Columns to Canonical Fields

The parser has a dictionary of patterns:

| Canonical Field | Accepted Header Patterns |
|---|---|
| `chr` | chr, chromosome, chrom |
| `start` | start, pos_start, pos_begin, begin, start_pos |
| `end` | end, pos_end, stop, end_pos, pos_stop |
| `patient_id` | patient_id, patient, patientid, sample, sample_id, case_id, subject, subject_id |
| `variant_id` | variant_id, variantid, variant_name, vid, name |
| `variant_class` | variant_class, variant_type, type, class, svtype, cnv_type, event_type |
| `phenotype` | phenotype, pheno, trait, diagnosis, condition, disease |

It tries exact matches first, then substring matches. Any column that doesn't match a known field becomes an **annotation**.

#### Step 4: Validate Required Fields

The parser requires at least `chr`, `start`, and `end`. If any are missing, it throws an error with a helpful message.

#### Step 5: Detect Header vs. Data

It checks if the first data row has a non-numeric chromosome value. If so, it's a header row and gets skipped.

#### Step 6: Convert Each Row

For each data row:
- Extracts chromosome, start, end (required)
- Extracts type, label, patient_id, phenotype (if columns exist)
- Collects all extra columns into an `annotations` object
- Validates the row (chromosome must be 1-22/X/Y, start < end)
- Returns a variant object

### Example

Input file:
```
patient_id  chr  start    end      variant_class  phenotype
P001        1    100000   250000   DEL            Autism
P002        7    55000000 55800000 DUP            Glioma
```

Output:
```js
[
  {
    id: "file-0",
    chromosome: "1",
    start: 100000,
    end: 250000,
    type: "deletion",
    label: "P001",
    source: "P001",
    annotations: { patient_id: "P001", phenotype: "Autism" }
  },
  {
    id: "file-1",
    chromosome: "7",
    start: 55000000,
    end: 55800000,
    type: "duplication",
    label: "P002",
    source: "P002",
    annotations: { patient_id: "P002", phenotype: "Glioma" }
  }
]
```

---

## 13. The Database — How Variants Are Stored

**Entity schema: `base44/entities/Variant.jsonc`**

Variants are stored in the Base44 cloud database. Each variant record has:

| Field | Type | Description |
|---|---|---|
| `chromosome` | string (required) | "1" through "22", "X", or "Y" |
| `start` | integer (required) | Start position in base pairs |
| `end` | integer (required) | End position in base pairs |
| `type` | enum | "deletion", "duplication", or "cnv" (default) |
| `label` | string | Human-readable name (e.g. "ALK deletion") |
| `source` | string | Where it came from (filename or "Manual entry") |
| `genome` | enum | "GRCh38" or "GRCh37" (default: GRCh38) |
| `annotations` | string | JSON string of extra metadata |

### Built-in Fields (Automatic)

Every record also has:
- `id` — unique ID (auto-generated)
- `created_date` — when it was created
- `updated_date` — when it was last updated
- `created_by_id` — which user created it

### How Data Is Saved

When you upload a file or type coordinates, the `addVariants()` function in Home.jsx:

```js
const addVariants = async rows => {
  const withGenome = rows.map(r => ({ ...r, genome }));
  const recs = await base44.entities.Variant.bulkCreate(withGenome.map(toRecord));
  setVariants(cur => [...cur, ...recs.map(toVariant)]);
  setSelected(recs.length ? toVariant(recs[0]) : null);
};
```

1. Adds the current genome to each variant
2. Converts each variant to a database record format
3. Calls `bulkCreate()` — saves all variants to the database in one call
4. Adds the new variants to the React state
5. Selects the first new variant

### How Data Is Loaded

On page load:
```js
const vRecs = await base44.entities.Variant.list('-created_date', 500);
```

This loads up to 500 variants, sorted by creation date (newest first).

### How Data Is Deleted

```js
await base44.entities.Variant.deleteMany({});
```

This deletes ALL the user's variants. The empty query `{}` means "delete everything I'm allowed to see" — and because of row-level security, that's only the current user's variants.

---

## 14. Row-Level Security — How Your Data Stays Private

**Defined in: `base44/entities/Variant.jsonc` and `base44/entities/Track.jsonc`**

Every entity has an `rls` (Row-Level Security) section:

```json
"rls": {
  "read": { "created_by_id": "{{user.id}}" },
  "create": { "created_by_id": "{{user.id}}" },
  "update": { "created_by_id": "{{user.id}}" },
  "delete": { "created_by_id": "{{user.id}}" }
}
```

### What This Means

- **Read**: You can only see variants you created
- **Create**: When you create a variant, it's automatically tagged with your user ID
- **Update**: You can only edit your own variants
- **Delete**: You can only delete your own variants

The `{{user.id}}` is a template variable — the Base44 platform replaces it with the current user's ID at runtime.

### Why This Matters

If Alice and Bob both use the app:
- Alice can only see Alice's variants
- Bob can only see Bob's variants
- Neither can see the other's data
- Even if someone guesses a variant ID, they can't access it unless they created it

The only exception is **admins** — they can see and manage all users' data.

---

## 15. The Genome Overview — The Bird's Eye View

**File: `src/components/cnv/GenomeOverview.jsx`**

This is the default view. It shows all 24 chromosomes as horizontal bars, with variant markers on top.

### How It Works

#### Step 1: Group Variants by Chromosome
```js
const byChr = useMemo(() => {
  const map = new Map();
  chromosomes.forEach(c => map.set(c, []));
  variants.forEach(v => { if (map.has(v.chromosome)) map.get(v.chromosome).push(v); });
  return map;
}, [variants]);
```

This creates a Map where each key is a chromosome ("1", "2", ..., "Y") and each value is an array of variants on that chromosome.

#### Step 2: Render Each Chromosome as a Row

For each chromosome, a `ChrRow` component is rendered. Each row contains:

```
   chr1  ████████████████████████████████████████████████  ← density plot (top: duplications)
   chr1  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  ← chromosome bar with variant markers
   chr1  ████████████████████████████████████████████████  ← density plot (bottom: deletions)
```

#### Step 3: Scale Chromosome Bars

The chromosome bar width is proportional to its length:
```js
const widthPct = size / max * 100;
```

Chromosome 1 is the longest (248 million base pairs), so it gets the widest bar. Chromosome 21 is one of the shortest (46 million), so it gets a narrow bar.

#### Step 4: Position Variant Markers

Each variant is positioned on the bar based on its start and end:
```js
const barW = size / max * 100;           // bar width as percentage
let ml = s / size * barW;                // left margin
let mw = Math.max((e - s) / size * barW, 0.45);  // marker width (min 0.45%)
```

Variant markers are colored:
- **Red** (chart-1) = deletion
- **Green** (chart-2) = duplication
- **Orange** (chart-3) = other CNV

#### Step 5: Clamp to Boundaries

If a variant marker would extend beyond the chromosome bar, it's clamped:
```js
if (ml + mw > barW) ml = Math.max(0, barW - mw);
```

This prevents markers from overflowing into the next chromosome's space.

---

## 16. Density Plots — How Confluence Is Visualized

One of the most visually striking features is the **density plot** above and below each chromosome bar.

### What Is a Density Plot?

A density plot shows where variants are concentrated. If many variants overlap in the same region, the plot peaks higher. This helps you spot "confluences" — regions where many variants cluster together.

### How It Works

#### Step 1: Divide the Chromosome into Bins

The chromosome is divided into 120 equal-sized bins:
```js
const SAMPLES = 120;
const binSize = size / SAMPLES;
```

#### Step 2: Count Variants in Each Bin

For each variant, we find which bins it overlaps and increment their count:
```js
for (const v of filtered) {
  const startBin = Math.floor(s / binSize);
  const endBin = Math.min(SAMPLES - 1, Math.floor(e / binSize));
  for (let b = startBin; b <= endBin; b++) density[b]++;
}
```

#### Step 3: Build an SVG Path

The density array is converted to an SVG area path. For the "up" direction (peaks pointing up), the path starts at the bottom-left, goes up for each bin, and closes at the bottom-right.

#### Step 4: Render as SVG

The path is rendered as an SVG with semi-transparent fill and a stroke outline.

### Top vs. Bottom

- **Top plot** (peaks up) = **duplications** — colored green (chart-2)
- **Bottom plot** (peaks down) = **deletions** — colored red (chart-1)

This separation makes it easy to see if a region has more deletions or duplications at a glance.

### The `typeFilter` Parameter

The `buildDensity()` function accepts a `typeFilter` parameter:
```js
function buildDensity(chrVariants, size, typeFilter) {
  const filtered = typeFilter ? chrVariants.filter(v => v.type === typeFilter) : chrVariants;
  ...
}
```

When called with `'duplication'`, it only counts duplications. When called with `'deletion'`, it only counts deletions.

---

## 17. The Chromosome Browser — Zooming In

**File: `src/components/cnv/ChromosomeBrowser.jsx`**

This is the most complex component in the app. It lets you zoom into a single chromosome and see all the details.

### Key Features

1. **Position bar** — Shows the current view range (e.g., `chr7:155,799,529-155,812,871 · 13,342 bp`)
2. **Go-to box** — Type a position like `chr7:155799529-155812871` to jump there
3. **Chromosome selector** — Switch between chromosomes
4. **Search box** — Search for genes, variants, or cytoband regions
5. **Pan/zoom controls** — Pan left/right, zoom in/out, reset
6. **Cytoband ideogram** — Visual chromosome diagram at the top
7. **Ruler** — Shows position scale with major/minor tick marks
8. **Track lanes** — One row per track, showing features as colored bars
9. **Drag-to-select** — Click and drag on the ruler to zoom into a region
10. **Click to pan** — Click anywhere on the ruler to center there

### How Zooming Works

The browser maintains a "window" — a start and end position:
```js
const [win, setWin] = useState({ start: 0, end: L });
```

When you zoom in, the window shrinks. When you zoom out, it grows. The minimum window size is 200 base pairs.

### Debounced Loading

When you pan or zoom, the app doesn't immediately load new track data. Instead, it waits 350ms (debounce) to avoid making too many requests:
```js
useEffect(() => {
  const id = setTimeout(() => setDebouncedWin(win), 350);
  return () => clearTimeout(id);
}, [win]);
```

This means if you're rapidly panning, the app waits until you stop before loading data.

### Track Visibility

Official tracks are hidden by default. You enable them in the TrackSidebar. When enabled, the browser loads their data for the current view.

### Zoom Limit for Official Tracks

Official tracks (except genes) only load when you're zoomed in to 5 million base pairs or less:
```js
const MAX_REGION = 5_000_000;
export const officialNeedsZoom = span => span > MAX_REGION;
```

If you're zoomed out too far, you see "Zoom in (≤5 Mb) to load" instead of data. This prevents loading millions of features at once.

---

## 18. The Cytoband Ideogram — The Stained-Glass Chromosome

**File: `src/components/cnv/CytobandIdeogram.jsx`**

The ideogram is the stained-glass-looking chromosome diagram at the top of the browser. It shows the cytobands — the light and dark stripes that cytogeneticists use to identify chromosome regions.

### How It Works

#### Data Source

Cytoband data comes from static JSON files:
- `src/data/cytoband_GRCh38.json` (for GRCh38)
- `src/data/cytoband_GRCh37.json` (for GRCh37)

Each file contains, for each chromosome, an array of bands:
```json
{
  "1": [
    [0, 2300000, "p36.33", "gneg"],
    [2300000, 5300000, "p36.32", "gpos25"],
    ...
  ]
}
```

Each band has: `[start, end, name, stain_type]`.

#### Stain Colors

The stain type determines the color:
```js
const STAIN = {
  gneg: '#ffffff',     // white (negative Giemsa band)
  gpos25: '#d9d9d9',  // light gray
  gpos50: '#a6a6a6',  // medium gray
  gpos75: '#595959',  // dark gray
  gpos100: '#262626', // black
  gvar: '#cc0000',    // red (variable region)
  acen: '#cc0000',    // red (centromere)
  stalk: '#a6a6a6',   // gray (stalk)
};
```

#### Rendering

The ideogram is rendered as an SVG with:
1. A chromosome body (rounded rectangle, or dog-bone shape for chromosomes with centromeres)
2. Colored rectangles for each band (clipped to the chromosome shape)
3. Variant markers overlaid on top
4. A highlighted rectangle showing the current view window
5. Band labels below (only for bands wider than 2.4% of the chromosome)

#### Panning

You can click and drag the ideogram to pan the chromosome browser. The drag distance is converted to genomic coordinates and passed to the parent component via `onPan()`.

---

## 19. Tracks — What They Are and How They Work

Tracks are layers of genomic data displayed in the chromosome browser. Each track is a horizontal row showing features (genes, exons, variants, etc.) as colored bars.

### Three Types of Tracks

1. **Variants track** — Your CNV variants. Always present. Colored by type (red=deletion, green=duplication, orange=other).
2. **Official tracks** — Reference data from Ensembl (genes, exons, regulatory, ClinVar, dbVar). Hidden by default. Toggle in the sidebar.
3. **Custom tracks** — Your own annotation tracks. Created in the sidebar.

### How Tracks Are Rendered

Each track is rendered as a row in the chromosome browser. Features within the track are positioned based on their genomic coordinates, scaled to the current view window.

For each feature:
```js
const left = pct(Math.max(it.start, win.start));   // left position (%)
const width = Math.max(pct(Math.min(it.end, win.end)) - left, 0.5);  // width (%)
```

Features wider than 8% of the view show their label inside the bar.

### Track Expansion

Clicking a track's name expands it to show a **stacked view** — features are arranged in multiple rows to avoid overlap. This uses the `StackedItems` component (see section 24).

### Track Limits

You can have at most 5 visible tracks at once (excluding the variants track). This prevents visual clutter. If you try to enable more, you see a warning.

---

## 20. Official Tracks — The Reference Data

**File: `src/lib/officialTracks.js`**

There are 5 official reference tracks:

| Track | Feature Type | Color | Description |
|---|---|---|---|
| GENCODE genes | gene | chart-4 (blue) | All gene annotations from GENCODE |
| Exons & CDS | exon | chart-2 (green) | Exons and coding sequences within genes |
| Regulatory features | regulatory | chart-5 (purple) | Promoters, enhancers, and other regulatory elements |
| ClinVar variants | variation | chart-3 (orange) | Clinically significant sequence variants |
| Structural variants | structural_variation | chart-1 (red) | Structural variants and CNVs from dbVar |

### Data Loading Strategy

The gene track always uses local static files (instant). The other 4 tracks use local files by default, but can switch to live API mode.

### `fetchOfficial()` Function

This function decides where to get the data:

1. If the track is the gene track → always use local files (`queryGenes()`)
2. If data source is "local" → use local files (`queryLocalTrack()`)
3. If data source is "live" → fetch from Ensembl REST API

### Live API Call

```js
const host = genome === 'GRCh37' ? 'https://grch37.rest.ensembl.org' : 'https://rest.ensembl.org';
const url = `${host}/overlap/region/human/${chr}:${start}-${end}?feature=${track.feature}`;
const res = await fetch(url, { headers: { Accept: 'application/json' }, signal: opts.signal });
```

The API returns JSON, which is normalized into the app's feature format.

### AbortController

When you pan or zoom, the app cancels any in-flight API requests using an AbortController:
```js
const ctrl = new AbortController();
// ... start fetch ...
return () => { ctrl.abort(); };  // cleanup cancels pending requests
```

This prevents old requests from overwriting newer data.

---

## 21. Local Data Files — How Static Data Is Loaded

**Files: `src/lib/localGenes.js` and `src/lib/localTracks.js`**

The app bundles genomic data as static JSON files inside the app. This means the data is available instantly, with no network call.

### How It Works — Vite's `import.meta.glob`

Vite (the build tool) has a special feature called `import.meta.glob`. At build time, it scans for all files matching a pattern and creates a map of file paths to lazy-loading functions:

```js
const glob38 = import.meta.glob('/src/data/genes/genes_chr*.json');
// glob38 = {
//   '/src/data/genes/genes_chr1.json': () => import('...'),
//   '/src/data/genes/genes_chr2.json': () => import('...'),
//   ...
// }
```

Each entry is a function that, when called, loads the file's content.

### On-Demand Loading

When you view chromosome 7, the app loads `genes_chr7.json`:
```js
const entry = Object.entries(glob).find(([p]) => chrFromPath(p) === chr);
const mod = await entry[1]();  // loads the file
const genes = mod.default || mod;
```

### Caching

Loaded data is cached in a Map:
```js
const cache = { GRCh38: new Map(), GRCh37: new Map() };
```

Once a chromosome's data is loaded, it stays in memory. Subsequent views of the same chromosome are instant.

### Preloading

When you switch to a chromosome, the app preloads that chromosome's gene data in the background:
```js
useEffect(() => { preloadGenes(chr, genome); }, [chr, genome]);
```

This fires off the load without waiting for it — so by the time you need the data, it's already cached.

### Binary Search for Region Queries

When querying genes that overlap a specific region, the app uses a binary search:
```js
let lo = 0, hi = genes.length;
while (lo < hi) {
  const mid = (lo + hi) >> 1;
  if (genes[mid].end < start) lo = mid + 1;
  else hi = mid;
}
```

This finds the first gene whose end position is at or after the query start. Then it iterates forward, collecting all genes whose start is before the query end. This is very fast — O(log n) for the search plus O(k) for the results, where k is the number of matching genes.

### Data Versions

- **Genes**: Ensembl BioMart (GRCh38 r112 / GRCh37 r87)
- **Other tracks**: Ensembl REST API r112 (bulk-exported)
- **Cytobands**: UCSC Genome Browser cytoBand table

---

## 22. Live API Mode — Fetching Fresh Data from Ensembl

When you switch the data source to "Live" in the TrackSidebar, the app fetches data from the Ensembl REST API instead of using local files.

### The Ensembl REST API

The Ensembl REST API is a free web service that provides genomic data. The app uses the `/overlap/region/human/` endpoint:

```
GET https://rest.ensembl.org/overlap/region/human/7:55000000-56000000?feature=gene
```

This returns all genes that overlap the specified region on chromosome 7.

### GRCh37 vs. GRCh38

Different API servers are used for different genome builds:
- GRCh38: `https://rest.ensembl.org`
- GRCh37: `https://grch37.rest.ensembl.org`

### Response Normalization

The API returns data in Ensembl's format, which is normalized to the app's format:
```js
return json.map(f => ({
  id: String(f.id),
  chromosome: chr,
  start: f.start,
  end: f.end,
  label: f.external_name || f.id,
  biotype: f.biotype,
}));
```

### When to Use Live Mode

- When you need the absolute latest data (e.g., newly discovered genes)
- When you're verifying a finding against the current Ensembl release
- When you don't trust the bundled local data

### Trade-offs

| | Local Mode | Live Mode |
|---|---|---|
| Speed | Instant (cached) | Slow (network call) |
| Offline | Works | Doesn't work |
| Freshness | Frozen at build time | Always current |
| Reliability | Always works | Depends on Ensembl's servers |
| Cost | Free | Uses your network |

---

## 23. The Search System — Finding Variants, Genes, and Regions

The chromosome browser has a powerful search system that can find:

1. **Variants** — by label, type, or coordinates
2. **Genes** — by name (e.g., "EGFR", "TP53")
3. **Cytoband regions** — by name (e.g., "1p36.33", "7q31")

### How Search Works

#### Step 1: Debounce

The search input is debounced by 150ms:
```js
useEffect(() => {
  const id = setTimeout(() => setDQuery(query.trim()), 150);
  return () => clearTimeout(id);
}, [query]);
```

This prevents searching on every keystroke.

#### Step 2: Try Cytoband Parsing

If the query looks like a cytoband (e.g., "1p36"), the app parses it into genomic coordinates and navigates there:
```js
const region = parseCytoband(dQuery, genome);
if (region) {
  setChr(region.chromosome);
  setWin({ start: region.start, end: region.end });
}
```

#### Step 3: Search Genes

If the query isn't a cytoband, the app searches for genes by name:
```js
findGeneByName(dQuery, genome).then(genes => {
  if (genes.length > 0) navigateToItem(genes[0]);
});
```

The `findGeneByName()` function searches through all chromosomes' gene data, looking for genes whose label contains the query string. Results are limited to 50.

#### Step 4: Search Track Items

If no gene matches, the app searches through all visible track items (variants, official track features, custom track features) for any that match the query:
```js
const matches = searchPool.filter(it => matchesQuery(it, q));
```

The `matchesQuery()` function checks if the query appears in any of: label, source, type, biotype, chromosome, id, or coordinate string.

#### Step 5: Navigate to First Match

The app pans/zooms to the first match:
```js
const navigateToItem = useCallback((m) => {
  if (m.chromosome !== chr) { setChr(m.chromosome); }
  const sp = Math.min(Math.max(m.end - m.start + 100000, 500000), targetL);
  let s = (m.start + m.end) / 2 - sp / 2;
  setWin({ start: Math.round(s), end: Math.round(Math.min(targetL, s + sp)) });
}, [chr, genome]);
```

#### Step 6: Match Counter

When there are matches, a badge appears showing the count (e.g., "3 matches"). Clicking it opens a dropdown list of all matches, and clicking any match navigates to it.

### Match Highlighting

Matching items get a yellow ring (`ring-2 ring-amber-400`), while non-matching items become semi-transparent (`opacity-30`). This makes it easy to see where the matches are.

---

## 24. Stacked Items — How Overlapping Features Are Displayed

**File: `src/components/cnv/StackedItems.jsx`**

When you expand a track, its features are displayed in a "stacked" view — multiple rows where overlapping features don't overlap visually.

### The Packing Algorithm

**File: `src/lib/stacking.js`**

The `packRows()` function uses a greedy interval packing algorithm:

1. Sort all items by start position
2. For each item, find the lowest row where it doesn't overlap any existing item in that row
3. If no existing row works, create a new row

```js
for (const it of sorted) {
  let row = rows.findIndex(r => r.end <= it.start);  // find a row where the item fits
  if (row === -1) { row = rows.length; rows.push({ end: it.end }); }  // new row
  else rows[row].end = it.end;  // update the row's furthest end
  result.push({ item: it, row });
}
```

### Row Limiting

To prevent performance issues, only 25 rows are shown:
```js
const MAX_ROWS = 25;
const capped = rowCount > MAX_ROWS;
const visible = capped ? rows.filter(r => r.row < MAX_ROWS) : rows;
```

If there are more than 25 rows, a message says "Showing 25 of N rows to keep things responsive."

### List View

Below the stacked view, there's a searchable list of all items in the track. This list is limited to 6 items, with a "+N more" indicator if there are more.

### Filter

Each expanded track has its own filter input, separate from the main search. This lets you filter within a single track.

---

## 25. Variant Details — The Info Panel

**File: `src/components/cnv/VariantDetails.jsx`**

When you click a variant (in any view), a details panel appears at the bottom of the page.

### What It Shows

1. **Type badge** — colored pill showing "deletion", "duplication", or "cnv"
2. **Label** — the variant's name
3. **Chromosome** — e.g., "chr7"
4. **Length** — e.g., "1,500,001 bp"
5. **Coordinates** — e.g., "1,000,000 – 2,500,000"
6. **Annotations** — all extra metadata (patient_id, phenotype, notes, etc.)
7. **Source** — where the variant came from (filename or "Manual entry")
8. **VEP annotation** — a button to run Ensembl's Variant Effect Predictor

### Empty State

When no variant is selected, the panel shows a placeholder with a map pin icon and the text "Select a variant."

---

## 26. VEP Annotation — Live Variant Effect Prediction

**Files: `src/lib/vep.js` and `src/components/cnv/VepAnnotation.jsx`**

VEP (Variant Effect Predictor) is an Ensembl tool that predicts the biological consequences of a variant. When you click "Run VEP" in the variant details panel, the app calls Ensembl's VEP API.

### How It Works

#### Step 1: Format the Variant as VCF

The CNV is converted to VCF-like format:
```js
const variant = `${cnv.chromosome} ${cnv.start} . T <${svtype}> . . SVTYPE=${svtype};END=${cnv.end}`;
```

For example, a deletion on chr7 at 155799529-155812871 becomes:
```
7 155799529 . T <DEL> . . SVTYPE=DEL;END=155812871
```

#### Step 2: Call the API

```js
const response = await fetch(`${server}/vep/human/region`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  body: JSON.stringify({ variants: [variant] }),
});
```

#### Step 3: Display Results

The API returns a list of transcript consequences — for each gene affected by the variant, it shows:
- **Gene symbol** (e.g., EGFR, TP53)
- **Impact** (HIGH, MODERATE, LOW, MODIFIER) — shown as a colored badge
- **Consequence terms** (e.g., "transcript_ablation", "coding_sequence_variant")
- **Transcript ID**

Results are sorted by impact level (HIGH first).

### Impact Colors

| Impact | Color | Meaning |
|---|---|---|
| HIGH | Red | Severe consequence (e.g., protein truncation) |
| MODERATE | Amber | Protein-changing but less severe |
| LOW | Blue | Synonymous or slight change |
| MODIFIER | Gray | Non-coding, likely benign |

### Error Handling

If the API call fails, an error message is shown in a red box. Common errors include network issues or Ensembl being temporarily unavailable.

---

## 27. Metadata Plots — The Statistical View

**File: `src/components/cnv/MetadataPlot.jsx`**

The metadata plots view is the third tab in the view switcher. It provides statistical analysis of your variants.

### What It Contains

1. **MetadataStats** — summary stat cards
2. **VariantClassMatrix** — variant type × chromosome matrix
3. **PatientOverview** — patient-by-patient comparison
4. **PhenotypeView** — phenotype grouping

### When It Shows

If there are no variants, the view shows an empty state: "Add variants to see metadata plots."

---

## 28. Patient Overview — Comparing Patients

**File: `src/components/cnv/PatientOverview.jsx`**

This view shows all your variants grouped by patient, with each patient getting a slim horizontal row.

### How Patients Are Identified

Variants are grouped by their `patient_id` annotation. If no patient_id exists, the variant's `source` field (filename) is used. If neither exists, the patient is labeled "Unknown."

```js
const pid = ann.patient_id || v.source || 'Unknown';
```

### Layout

```
         1  2  3  4  5  6  7  8  9  10 ... X  Y   ← chromosome axis
Patient1  ●─────●              ●●●              ●  ← variant markers
Patient2       ●●        ●                    ●●
Patient3  ●         ●●●         ●●●
```

- Each patient gets a 7px-tall row
- Variant markers are positioned proportionally across the whole genome
- Colors: red=deletion, green=duplication, orange=other
- A vertical legend on the left shows the color meanings
- Patient labels are shown on the left (truncated if too long)

### How Variants Are Positioned

The entire genome is treated as one continuous line. Each variant's position is calculated as:
```js
const variantX = (v) => {
  let offset = 0;
  const chrIdx = CHRS.indexOf(v.chromosome);
  for (let i = 0; i < chrIdx; i++) offset += sizes[i];  // sum of all previous chromosomes
  const startFrac = offset + (v.start / sizes[chrIdx]) * sizes[chrIdx];
  return (startFrac / totalLen) * 100;
};
```

This gives the variant's position as a percentage of the total genome length.

### Hover Tooltips

Hovering over a variant marker shows a tooltip with the variant's label and coordinates.

### Scrolling

The plot area has a max height of 50vh and scrolls vertically if there are many patients. It also has a minimum width of 600px and scrolls horizontally if the viewport is too narrow.

---

## 29. Phenotype View — Grouping by Diagnosis

**File: `src/components/cnv/PhenotypeView.jsx`**

This view groups variants by phenotype (diagnosis/condition).

### How Phenotypes Are Identified

Variants are grouped by their `phenotype` annotation:
```js
const pheno = ann.phenotype || ann.pheno || 'Unknown';
```

### Layout

A table with one row per phenotype:

| Phenotype | Count | Distribution | Variants |
|---|---|---|---|
| Autism | 45 | ████████░░░░░░ | ●●●●●●●● +37 |
| Glioma | 23 | ███░░░░░░░░░░░ | ●●●●●●●● +15 |
| Unknown | 12 | ████░░░░░░░░░░ | ●●●●●● +6 |

- **Count** — total number of variants for this phenotype
- **Distribution** — a stacked bar showing the proportion of deletions vs. duplications vs. other
- **Variants** — up to 12 clickable variant dots, with "+N" if there are more

Phenotypes are sorted by count (most variants first).

### Stacked Distribution Bar

The distribution bar shows the proportion of each variant type:
```js
{byType.deletion > 0 && (
  <div className="..." style={{ width: `${(byType.deletion / total) * 100}%` }} />
)}
```

Red segment = deletions, green segment = duplications, orange segment = other.

### Selection

Clicking any variant dot selects it, which updates the variant details panel.

---

## 30. The About Page, Header, Hero, and Design

### The About Page

**File: `src/pages/About.jsx`**

The About page is a simple page that shows the `DataSourcesGuide` component — a detailed breakdown of every data source used in the app, with:
- Source name
- Where it comes from (Ensembl, UCSC, etc.)
- Version/release information
- How it's stored (local file or API)
- External documentation links

### The Data Sources Guide

**File: `src/components/cnv/DataSourcesGuide.jsx`**

This component renders cards for each data source, grouped into:
1. **Static local data** — bundled with the app, instant, offline-ready
2. **Your private data** — stored in your account, private to you

Each card shows the data source icon, title, source name, version info, how it works, and a link to the original documentation.

### The App Header

**File: `src/components/cnv/AppHeader.jsx`**

The header is a sticky bar at the top with:
- The CNV Explorer logo (a DNA icon in a gradient circle)
- The app name and tagline ("Copy number variation, made visual")
- An "About" link
- The user's handle (e.g., "@cosmic-fox-4271") — click to copy

The header animates in from the top with a fade-and-slide effect. The logo has a rotation animation.

### The Hero Section

**File: `src/components/cnv/Hero.jsx`**

The hero is the animated headline on the home page. It says "From **coordinates** to **clarity.**" with:
- The word "coordinates" rendered with special styling (see below)
- "clarity." in a gradient text
- A subtitle explaining the app's purpose
- Decorative blurred circles in the background

Everything animates in with staggered timing — each element appears 40ms after the previous one.

### The Coordinates Word

**File: `src/components/cnv/CoordinatesWord.jsx`**

The word "coordinates" is rendered with special visual effects that represent genomic concepts:

- The first **"o"** has a chunk missing — representing a **deletion**
- The missing chunk appears on the second **"o"** — representing a **translocation**
- The **"t"** is upside down — representing an **inversion**

These visual metaphors are subtle but meaningful — they tie the app's branding to its scientific purpose.

### The Design System

**File: `src/index.css`**

The app uses a custom design system based on CSS variables (design tokens):

- **Primary color**: teal/green (#13766b in the email theme) — represents the genomic/biological nature
- **Chart colors**: 5 distinct colors for visualizations:
  - chart-1: red/coral (deletions)
  - chart-2: teal/green (duplications)
  - chart-3: orange (other CNVs)
  - chart-4: blue (genes)
  - chart-5: purple (regulatory)
- **Font**: Roboto (primary) and Roboto Mono (code/coordinates)
- **Border radius**: 0.75rem (12px) — rounded corners everywhere
- **Dark mode**: fully supported with separate color values

### The Tailwind Config

**File: `tailwind.config.js`**

Maps the CSS variables to Tailwind classes. For example:
- `bg-primary` → `hsl(var(--primary))`
- `text-chart-1` → `hsl(var(--chart-1))`
- `font-mono` → `var(--font-mono)` → `Roboto Mono`

This means you write `bg-chart-2` in JSX, and Tailwind generates `background-color: hsl(var(--chart-2))` in CSS.

### Framer Motion Animations

The app uses Framer Motion for:
- **Page load** — panels fade and slide in with staggered timing
- **Header** — slides down from the top
- **Hero** — staggered text appearance
- **Stat cards** — fade and slide up
- **Patient/phenotype rows** — fade in with slight horizontal movement
- **Variant selection hint** — a bouncing "Mira abajo" (Look below) tooltip

The animation timing uses a custom easing curve: `[0.22, 1, 0.36, 1]` — a smooth ease-out that feels natural.

---

## Summary — How Everything Connects

Here's the complete data flow, from upload to visualization:

1. **User uploads a file** (VCF/BED/TXT/TSV) or **types coordinates**
2. The **parser** converts the text into variant objects
3. The variants are **saved to the database** via `base44.entities.Variant.bulkCreate()`
4. The variants are added to **React state** in Home.jsx
5. The **Genome Overview** renders all variants across 24 chromosomes
6. **Density plots** show where duplications (top) and deletions (bottom) cluster
7. User clicks a variant → **Variant Details** panel appears
8. User switches to **Chromosome Browser** → can zoom into a single chromosome
9. The browser loads **official tracks** (genes, exons, etc.) from local files or the Ensembl API
10. User can **search** for genes, variants, or cytoband regions
11. User can run **VEP annotation** → calls Ensembl's VEP API → shows transcript consequences
12. User switches to **Metadata Plots** → sees stats, patient overview, and phenotype view
13. User can **export** all variants to CSV
14. User can **clear** all data → deletes from database

Every step of the way, **row-level security** ensures only the user's own data is visible.

---

## Glossary

| Term | Meaning |
|---|---|
| **CNV** | Copy Number Variant — a deletion or duplication of a DNA segment |
| **VCF** | Variant Call Format — a standard file format for genomic variants |
| **BED** | Browser Extensible Data — a simple tab-separated format for genomic regions |
| **GRCh38** | The current standard human reference genome (also called hg38) |
| **GRCh37** | The previous human reference genome (also called hg19) |
| **VEP** | Variant Effect Predictor — Ensembl's tool for predicting variant consequences |
| **Cytoband** | A visible band on a chromosome, used for cytogenetic location (e.g., 1p36.33) |
| **Ideogram** | A diagram of a chromosome showing its banding pattern |
| **Ensembl** | A genome browser and bioinformatics resource |
| **GENCODE** | A comprehensive gene annotation set |
| **ClinVar** | NCBI's database of clinically significant variants |
| **dbVar** | NCBI's database of structural variants |
| **Base pair (bp)** | A unit of DNA length (one "letter" of the genetic code) |
| **Chromosome** | A structure of DNA — humans have 24 (1-22, X, Y) |
| **Exon** | A part of a gene that codes for protein |
| **Regulatory feature** | A DNA region that controls gene expression (promoter, enhancer) |
| **Transcript** | An RNA copy of a gene |
| **Impact** | VEP's assessment of how severe a variant's effect is (HIGH/MODERATE/LOW/MODIFIER) |

---

*This document covers every file, function, and feature in the CNV Vision codebase. If you can read this, you understand the entire app.*