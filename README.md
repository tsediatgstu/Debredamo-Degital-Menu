# Debredamo Hotel — Digital Menu, Room Service & Admin Platform

A full-stack digital hospitality platform for **Debredamo Hotel**, featuring a luxury guest-facing QR menu (**VIP Bar**, **Restaurant**, and **Room Service** across **115 rooms**), an executive **Admin Command Center**, staff portals (**Cashier**, **Waiter**, **Reception**, **Kitchen**), and live order tracking backed by **Neon PostgreSQL**.

---

## Key Features

### Guest Portal (`client/`)
- **QR-Ready Landing Page (`/`):** Highlights the matching venue automatically from query parameters (`?venue=vip-bar&vip=...`, `?venue=room-service&room=304`, `?venue=restaurant&table=Table%2004`).
- **Three Service Experiences:**
  - **VIP Bar:** Cocktails, mocktails, coffee, spirits, and lounge items.
  - **Restaurant:** Full dining catalog with category tabs, search, availability badges, and ETB pricing.
  - **Room Service:** Directory of **115 rooms** (Floors 1–5) with room photography, floor filters, and guest delivery notes.
- **Real-Time Order Tracking:** Live status stepper (`Pending` → `Accepted` → `Preparing` → `Served` → `Paid` or `Rejected`) synced via Server-Sent Events (`/api/events`) with polling fallback.

### Admin Dashboard (`Admin/`)
- **KPI Overview & Analytics:** Live revenue, active orders, available dishes, and staff counts with Recharts visualizations.
- **Menu & Category Management:** Create/delete categories, view items grouped by category or in table view, toggle **Available / Sold Out**, quick-edit **ETB** prices, and assign items to `restaurant`, `room`, or `vip-bar`.
- **Live Order Decisions:** Receive QR scan notifications, accept/reject orders with reasons, update prep/payment status, and export sales to CSV.
- **Staff & User Management:** Role-based accounts (`Admin`, `Cashier`, `Waiter`, `Reception`, `Kitchen`) with shift assignments, active/disabled toggles, and secure password/PIN reset workflows (hashed server-side).

---

## Tech Stack

- **Frontend:** React, Vite, Tailwind CSS, React Router, Lucide Icons, Recharts
- **Backend:** Node.js, Express, Server-Sent Events (SSE)
- **Database:** Neon PostgreSQL (`UUID` keys, `NUMERIC(12,2)` ETB currency, `bcrypt`/`argon2` credential hashing)

---

## Project Structure

```text
Debredamo Degital Menu/
├── Admin/                 # Admin Dashboard & Staff Portals (default: localhost:5174)
├── client/                # Guest QR Landing & Menu Portal (default: localhost:5173)
├── server/                # Express API & PostgreSQL schema (default: localhost:5000)
│   └── db/schema.sql      # Normalized Neon PostgreSQL schema
└── .gitignore
