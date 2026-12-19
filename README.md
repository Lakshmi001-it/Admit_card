# School Admit Card Generator

A **zero-storage, 100% client-side** Next.js web application for generating print-ready A4 school admit cards in bulk directly from Excel/CSV uploads.

- **No Backend / No Database / No File Uploads to Any Server:** Every Excel parse, image read, preview render, and PDF export executes strictly in browser memory.
- **Zero Persistent Storage:** Does not use `localStorage`, `sessionStorage`, or cookies. Refreshing or clicking **Clear / Reset All Data** immediately wipes everything from memory.
- **Dual Export Options:** Print directly via `window.print()` with strict A4 `@media print` CSS, or download a multi-page A4 PDF directly via `html2canvas` + `jspdf`.

## Features

- **Excel/CSV Upload & Sample Templates**
  - **Student List** (`.xlsx`, `.xls`, `.csv`): `Roll No`, `Student Name`, `Class`, `Section`
  - **Exam Schedule** (`.xlsx`, `.xls`, `.csv`): `Class`, `Date`, `Subject`, `Time` (auto-computes **Day of the Week** from Excel serial dates, `YYYY-MM-DD`, `DD-MM-YYYY`, etc.)
  - **Combined Workbook Shortcut:** Upload a single `.xlsx` workbook containing `Class` and `schedule` sheets to populate both automatically
  - Dynamic **Sample Template** downloads generated directly in the browser
- **Header, Branding & Layout Controls**
  - Editable School Name, Affiliation Line, Campus Address, Exam Title, and optional multi-line Instructions
  - Optional in-memory School Crest / Logo upload (Data URL via `FileReader`)
  - Optional **Passport Photo Box** toggle (`Affix Passport Size Photo`)
  - **Cards per A4 Page** selector: **2 per page** (spacious) or **3 per page** (compact)
  - Filter by **All Classes** or specific **Class(es) / Section(s)**
- **Validation & Warnings**
  - Case-insensitive, whitespace-trimmed header matching
  - Clear error messages displaying expected vs. found columns
  - Live summary banner showing total students loaded, matched classes, and warnings for unmatched classes
  - Handles empty trailing rows, numeric vs. string class values, and chronological date sorting

## Tech Stack

- [Next.js](https://nextjs.org/) (App Router) + React + TypeScript
- [Tailwind CSS](https://tailwindcss.com/)
- [SheetJS (`xlsx`)](https://sheetjs.com/) for reading/writing Excel files
- [`lucide-react`](https://lucide.dev/) for UI icons
- [`html2canvas`](https://html2canvas.hertzen.com/) + [`jspdf`](https://github.com/parallax/jsPDF) for direct client-side PDF export

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

To verify a production build:

```bash
npm run build
npm run start
```

## Push to GitHub (`Admit_card`)

1. Create a new empty repository named **`Admit_card`** on [GitHub](https://github.com/new) (do **not** initialize it with a README, `.gitignore`, or license).
2. Run the following commands inside this project folder (replace `<YOUR_GITHUB_USERNAME>` with your GitHub username):

```bash
git init
git add .
git commit -m "Initial commit: zero-storage client-side admit card generator"
git branch -M main
git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/Admit_card.git
git push -u origin main
```

## Deploy on Vercel

1. Go to [vercel.com/new](https://vercel.com/new) and sign in with GitHub.
2. Import your **`Admit_card`** repository.
3. Keep all default settings (**Framework Preset:** Next.js, zero environment variables needed).
4. Click **Deploy**.

Every push to `main` will automatically trigger a new production deployment.
