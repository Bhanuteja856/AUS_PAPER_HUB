# AU PaperHub

A fast, mobile-first **Exam Paper Finder** built for **Aditya University (Surampalem)** students to search, filter, preview, and download **Model Question Papers** and **Previous Year Question Papers (PYQs)**.

---

## Features

- **Search-First UI**: Instant fuzzy search by subject name, short name (e.g., `DBMS`, `LAC`, `ML`), or subject code (e.g., `23CS201T`).
- **Quick Filter Chips**: Filter by Program (`B.Tech`, `M.Tech`, `MCA`, `MBA`), Branch (`DS`, `CSE`, `ECE`, `EEE`, `ME`, `CE`, `AI&ML`), Semester (`1-1` to `4-2`), Regulation (`AR23`, `AR20`, `AR19`, `AR18`), and Exam Type (`Model Paper`, `PYQ - Regular`, `PYQ - Supplementary`) with active filter count and one-click **Reset Filters**.
- **Dark / Light Mode**: High-contrast, modern dashboard with persistent theme toggle.
- **In-App PDF Preview**: Embedded `<iframe>` PDF viewer modal with a one-click **Open in New Tab** fallback and **Download PDF** button.
- **My Exam Tray (LocalStorage Bookmarks)**: Save papers for upcoming exams without any login required. Accessible anytime from the **My Saved Papers** drawer.
- **Community Contributions & Broken Link Reporting**: Students can submit new paper links (`POST /api/papers`) and flag broken PDF URLs (`POST /api/papers/report`).
- **Zero-Config Local Fallback**: Runs immediately using `server/data/papers.json` if `MONGO_URI` is not configured, and seamlessly switches to MongoDB + Mongoose when `MONGO_URI` is provided.

---

## Tech Stack

- **Frontend**: React (Vite), Tailwind CSS, Lucide Icons
- **Backend**: Node.js, Express.js (REST API)
- **Database**: MongoDB with Mongoose (plus automatic `papers.json` local fallback)

---

## Folder Structure

```text
.
├── client/                     # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── api/                # API client helpers
│   │   ├── components/         # Navbar, SearchAndFilters, PaperCard, Modals & Tray
│   │   ├── constants/          # Filter options and badge styles
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
└── server/                     # Node.js + Express REST API
    ├── data/                   # Generated papers.json fallback seed data
    ├── models/                 # Mongoose Paper schema
    ├── routes/                 # /api/papers routes
    ├── scripts/
    │   └── scrape_sample.js    # Ethical starter scraper for aec.edu.in
    ├── utils/
    │   └── paperStore.js       # MongoDB + local JSON abstraction
    ├── .env.example
    ├── index.js
    ├── package.json
    └── seed.js                 # Seeds 28 sample Aditya University papers
```

---

## Getting Started

### 1. Install Backend Dependencies & Seed Data

```bash
cd server
npm install
npm run seed
```

*(Optional)* To use MongoDB instead of the local `papers.json` fallback, create `server/.env` from `server/.env.example` and set `MONGO_URI`:

```bash
cp .env.example .env
# Edit .env to set MONGO_URI=mongodb://localhost:27017/au_paperhub
npm run seed
```

### 2. Start the Backend Server

```bash
cd server
npm run dev
```

The API will run on `http://localhost:5000`.

### 3. Install Frontend Dependencies & Start Dev Server

Open a new terminal:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health & active storage mode (`mongodb` or `local-json`) |
| `GET` | `/api/papers` | List papers with query params: `q`, `program`, `branch`, `semester`, `regulation`, `type`, `page`, `limit` |
| `GET` | `/api/papers/:id` | Fetch single paper details |
| `POST` | `/api/papers` | Add a new question paper record |
| `POST` | `/api/papers/report` | Flag a broken PDF link (`{ "paperId": "...", "reason": "..." }`) |

---

## Starter Scraper Script

To test the ethical starter scraper for public PDF links on `aec.edu.in`:

```bash
cd server
npm run scrape
```

This fetches public links politely with a custom `User-Agent`, rate-limiting delay, and error handling, saving normalized JSON output to `server/data/scraped_sample.json`.
