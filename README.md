# Kopi Kita

Full-stack Indonesian specialty coffee ordering web application built with **PostgreSQL**, **FastAPI**, and **React (Vite + TypeScript + Tailwind CSS)**.

## Features

- **Dynamic Menu (PostgreSQL + FastAPI):** Categories, single-origin Indonesian coffee drinks, bakery items, and server-driven modifier groups (Size, Temperature, Ice Level, Sugar Level, Milk Choice, Add-ons) with authoritative server-side Rupiah pricing.
- **Guest or Member Flow:** Order immediately as a guest or sign in / register (`raka@kopikita.id` / `kopikita123` demo member) to earn loyalty points and view recent barista tickets.
- **Dine In & Take Away:** Switch between table-service Dine In (with table number) and counter Take Away (with pickup time slot).
- **Indonesian Local Payments:** Supports **QRIS**, **GoPay**, **OVO**, **DANA**, **ShopeePay**, and **BCA Virtual Account** with live payment session countdowns and webhook confirmation.
- **Crafted UI & Motion:** Follows the `unslop` design system (warm paper/ceramic palette, quiet chrome, `Newsreader` + `Instrument Sans` + `JetBrains Mono` tabular figures) with purposeful **Squash & Stretch**, **Pose to Pose**, **Secondary Action** (animated layered cup & falling ice cubes), and **Skeleton Shimmer** loading states.

## Quick Start

### 1. Start PostgreSQL

```bash
docker compose up -d
```

This starts PostgreSQL 16 and applies `database/schema.sql`.

### 2. Run the FastAPI Backend

```bash
cd backend
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000
```

> If you want to test locally without Docker/PostgreSQL running, set `ALLOW_SQLITE_FALLBACK=true` in `.env`.

### 3. Run the React Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.
