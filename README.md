# Codebase Visualizer — Frontend

> Interactive dependency graph explorer with architecture health scoring, circular dependency detection, and syntax-highlighted code previews. Deployed on Vercel.

![React](https://img.shields.io/badge/React-18-blue?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-blue?style=flat-square&logo=typescript)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-black?style=flat-square&logo=vercel)

---

## 01 — Deploy to Vercel

1. Push the `frontend/` folder to a GitHub repository
2. Go to [vercel.com](https://vercel.com) → **New Project** → Import your repo
3. Set **Root Directory** to `frontend`
4. Add environment variable:
   ```
   VITE_API_URL=https://your-backend.vercel.app
   ```
5. Framework preset: **Vite** (auto-detected) → click **Deploy**

---

## 02 — Local Development

```powershell
cd frontend

# Install dependencies (Node 18 recommended)
npm install

# Copy env file and fill in your backend URL
copy .env.example .env.local
# Edit .env.local → VITE_API_URL=http://localhost:3001

# Start dev server → localhost:5173
npm run dev
```

> **Note:** Make sure the backend is running on port `3001` before starting the dev server.

---

## 03 — Production Build

```powershell
npm run build
# Output in dist/
```

---

## 04 — Features

| Feature | Description |
|---|---|
| **Force-directed graph** | Interactive WebGL dependency graph — click any node to inspect it |
| **Circular dependency detection** | Problematic nodes highlighted in red automatically |
| **Node inspector** | View imports, exports, functions, classes, and syntax-highlighted source |
| **Architecture health score** | 0–100 score with language breakdown charts |
| **Auth + caching** | Secure login / signup; analysis results cached for instant file switching |

---

## 05 — Tech Stack

| Package | Role |
|---|---|
| **React 18** + **TypeScript** | Core UI framework with full type safety |
| **Vite** | Lightning-fast build tool and dev server |
| **Tailwind CSS v4** | Utility-first styling |
| **Wouter** | Lightweight client-side routing |
| **Zustand** | State management with localStorage persistence |
| **TanStack Query** | Async data fetching and caching |
| **react-force-graph-2d** | WebGL-accelerated dependency graph rendering |
| **react-syntax-highlighter** | Syntax-highlighted code previews |
| **Recharts** | Language breakdown and analytics charts |
| **Framer Motion** | UI animations and transitions |
| **Zod** + **React Hook Form** | Schema validation and form management |