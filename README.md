# OpsPortal — Mini ERP + CRM Operations Portal

A production-grade, full-stack **Mini ERP + CRM** web application built to demonstrate enterprise-level engineering skills — featuring **atomic transactional inventory management**, a **decoupled React/Express architecture**, and a premium **Airbnb-inspired design system**.

> 🔗 **Frontend Repository:** [github.com/KAnurag17780/ERP-CRP-FE](https://github.com/KAnurag17780/ERP-CRP-FE)

> **Postman API Collections:** [https://www.postman.com/maintenance-participant-69565776-8122724/workspace/crm/collection/47604710-aeaa1fbf-d133-4910-8eb5-fe9f644e96f1?action=share&creator=47604710)

---

## 🔑 Demo Credentials

```
Email:    demo@opsportal.com
Password: demo123456
```

---

## ⚡ What Makes This Project Stand Out

### 1. Atomic Inventory Transactions (Not Just CRUD)
Most portfolio CRMs do basic CRUD. This project implements **real transactional integrity**:

```sql
-- Row-level locking prevents race conditions under concurrent requests
BEGIN;
  SELECT current_stock FROM products WHERE id = $1 FOR UPDATE;
  -- Service validates: if (current_stock - quantity < 0) → ROLLBACK
  UPDATE products SET current_stock = current_stock - $2;
  INSERT INTO inventory_movements (...);
COMMIT;
```

The database also has a **double-safety net** — a `CHECK (current_stock >= 0)` constraint at the schema level. Even if the application logic fails, PostgreSQL itself will reject negative stock values.

**Why this matters:** This is how real inventory systems at companies like Shopify and Amazon prevent overselling. It demonstrates understanding of database isolation levels, row locking, and transaction boundaries — not just `UPDATE SET stock = stock - 1`.

---

### 2. Zero Hardcoded Configuration
Not a single `localhost`, API URL, or secret exists in source code:

```javascript
// Frontend — reads from Vite env at build time
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,  // never hardcoded
});

// Backend — all config validated on startup
const config = Object.freeze({
  databaseUrl: process.env.DATABASE_URL,   // crashes if missing
  jwtSecret: process.env.JWT_SECRET,       // crashes if missing
  allowedOrigins: process.env.ALLOWED_ORIGINS.split(','),
});
```

**Verified:** `grep -r "localhost" client/src/ server/src/` returns **zero matches**.

---

### 3. Design System Engineering (Not Random CSS)
Every component follows the **Airbnb Design System** specification — this isn't ad-hoc styling, it's a tokenized design system:

| Token | Value | Applied To |
|---|---|---|
| `--color-primary` | `#ff385c` (Rausch) | CTAs, active states, accent moments |
| `--color-canvas` | `#ffffff` | All page backgrounds |
| `--color-ink` | `#222222` | Primary text (never pure black) |
| `--rounded-sm` | `8px` | Buttons, inputs |
| `--rounded-md` | `14px` | Cards, modals |
| `--shadow-card` | Single shadow tier | All elevated surfaces |
| `--space-base` | `16px` | 8px grid system |

The entire UI is built from **9 reusable components** (`Button`, `Input`, `Card`, `Modal`, `Table`, `Badge`, `Dropdown`, `Spinner`, `StatCard`) — all consuming the same CSS custom properties. Change one token, and the entire app updates consistently.

---

### 4. Order Lifecycle State Machine
Orders follow a strict status pipeline with **enforced transitions**:

```
draft → confirmed → shipped → delivered
  ↓         ↓
cancelled  cancelled (restores inventory)
```

- **Draft → Confirmed:** Atomically deducts inventory for all line items (SELECT...FOR UPDATE)
- **Confirmed → Cancelled:** Atomically restores all deducted inventory
- **Invalid transitions blocked:** Can't ship a draft, can't cancel a delivered order

---

### 5. Decoupled Architecture (Deploy Anywhere)
Frontend and backend are **completely independent codebases** — zero shared dependencies, zero coupled deployment:

```
┌─────────────────────┐         ┌─────────────────────┐         ┌──────────────┐
│   React + Vite      │  HTTPS  │  Express + Node.js   │   SSL   │  PostgreSQL  │
│   (Port 5173)       │────────▶│  (Port 5000)         │────────▶│  (Neon Cloud) │
│                     │         │                      │         │              │
│   Static SPA        │         │   RESTful JSON API   │         │  7 tables    │
│   Axios client      │         │   JWT auth           │         │  CHECK       │
│   React Router v7   │         │   Zod validation     │         │  constraints │
└─────────────────────┘         └─────────────────────┘         └──────────────┘
```

---

## 🧩 Features

### CRM — Contact Management
- Full CRUD (Create, Read, Update, Delete)
- Pipeline stages: **Lead → Prospect → Customer → Churned**
- Search by name, email, or company
- Filter by pipeline status
- Color-coded status badges

### Product Catalog
- Product management with SKU, pricing, categories
- Real-time stock indicators: ✅ In Stock · ⚠️ Low Stock · 🔴 Out of Stock
- Configurable low-stock threshold per product

### Inventory Management
- **Stock In** — Record goods received from suppliers
- **Stock Out** — Record goods dispatched (fails gracefully if stock would go negative)
- **Adjustment** — Correct stock after physical inventory counts
- Full audit trail: who changed what, when, before/after values
- **Atomic PostgreSQL transactions** with row-level locking

### Order Management
- Multi-line-item orders with product picker
- Contact association (optional walk-in support)
- Status pipeline: `draft` → `confirmed` → `shipped` → `delivered` / `cancelled`
- Auto-deduct inventory on confirmation
- Auto-restore inventory on cancellation

### Dashboard
- 4 KPI stat cards (Revenue, Orders, Contacts, Low Stock Items)
- Revenue trend line chart (Recharts)
- Recent orders table with clickable rows

### Company Settings
- Company name, email, phone, address
- Currency and timezone
- Tax rate configuration

### Authentication
- JWT-based login/register with Bearer tokens
- Password hashing with bcrypt (12 salt rounds)
- Token persistence in localStorage with auto-refresh
- Protected routes — 401 auto-redirect to login

---

## 📁 Project Structure

```
CRM project/
│
├── client/                              # ── FRONTEND (React + Vite) ──
│   ├── src/
│   │   ├── api/
│   │   │   └── client.js               # Axios instance with interceptors
│   │   ├── components/
│   │   │   ├── ui/                     # Design system components
│   │   │   │   ├── Button.jsx + .css   # Primary/secondary/tertiary/pill/danger
│   │   │   │   ├── Input.jsx + .css    # 56px, hairline border, ink focus
│   │   │   │   ├── Card.jsx + .css     # 14px radius, single shadow tier
│   │   │   │   ├── Modal.jsx + .css    # Scrim overlay, escape to close
│   │   │   │   ├── Table.jsx + .css    # Hairline rows, skeleton loading
│   │   │   │   ├── Badge.jsx + .css    # Rounded-full semantic pills
│   │   │   │   ├── Dropdown.jsx + .css # Shadow menu, slide-down anim
│   │   │   │   ├── Spinner.jsx + .css  # SVG arc spinner
│   │   │   │   ├── StatCard.jsx + .css # KPI display with trend indicator
│   │   │   │   └── index.js           # Barrel exports
│   │   │   ├── Sidebar.jsx + .css      # Fixed nav, Rausch active state
│   │   │   ├── Topbar.jsx + .css       # Search pill, notification bell
│   │   │   └── ProtectedRoute.jsx      # Auth guard with spinner fallback
│   │   ├── context/
│   │   │   └── AuthContext.jsx         # JWT state, login/register/logout
│   │   ├── hooks/
│   │   │   ├── useAuth.js             # Auth context consumer
│   │   │   └── useApi.js              # API request helper
│   │   ├── layouts/
│   │   │   ├── AppLayout.jsx + .css   # Sidebar + content (authenticated)
│   │   │   └── AuthLayout.jsx + .css  # Centered card (login/register)
│   │   ├── pages/
│   │   │   ├── Login.jsx              # Email/password form
│   │   │   ├── Register.jsx           # Name/email/password form
│   │   │   ├── Dashboard.jsx + .css   # KPI grid + chart + recent orders
│   │   │   ├── Contacts.jsx           # CRUD table + modal + filter
│   │   │   ├── Products.jsx           # CRUD table + stock badges
│   │   │   ├── Inventory.jsx          # Movement log + record modal
│   │   │   ├── Orders.jsx             # Order table + line item builder
│   │   │   ├── Settings.jsx           # Company profile form
│   │   │   ├── Auth.css               # Shared auth page styles
│   │   │   └── PageCommon.css         # Shared toolbar/form styles
│   │   ├── App.jsx                    # React Router v7 routing
│   │   ├── main.jsx                   # Entry point with providers
│   │   └── index.css                  # 🎨 Design tokens (ALL CSS vars)
│   ├── .env.example                   # VITE_API_URL template
│   ├── package.json
│   ├── vite.config.js
│   └── vercel.json                    # SPA rewrite rules
│
├── server/                              # ── BACKEND (Node.js + Express) ──
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.js                 # Validates required env vars on boot
│   │   │   ├── db.js                  # PostgreSQL pool + SSL + query helper
│   │   │   └── cors.js               # Dynamic CORS from ALLOWED_ORIGINS
│   │   ├── middleware/
│   │   │   ├── auth.js               # JWT Bearer token verification
│   │   │   ├── errorHandler.js       # Catches Zod, CORS, PG errors
│   │   │   └── validate.js           # Zod schema validation factory
│   │   ├── routes/                    # Express route definitions
│   │   ├── controllers/              # Request → response handlers
│   │   ├── services/                 # Business logic layer
│   │   │   ├── inventory.service.js  # ⚡ Atomic TX with FOR UPDATE
│   │   │   └── orders.service.js     # Status pipeline + inventory ops
│   │   ├── models/
│   │   │   └── schema.sql            # 7 tables, CHECK, indexes, triggers
│   │   ├── utils/
│   │   │   ├── logger.js             # Timestamped console logger
│   │   │   └── response.js           # Standardized { success, data, message }
│   │   └── index.js                  # Express bootstrap + health check
│   ├── migrations/
│   │   └── 001_initial_schema.sql    # Same as schema.sql (migration copy)
│   ├── .env.example                  # All env var templates
│   └── package.json
│
├── ERP_CRM_API.postman_collection.json  # 25 API requests with test scripts
├── SETUP_GUIDE.md                       # Detailed local setup instructions
├── DEPLOYMENT_GUIDE.md                  # Production deployment guide
├── design.md                            # Airbnb Design System reference
└── README.md                            # ← You are here
```

---

## 🛠️ Tech Stack

| Layer | Technology | Why This Choice |
|---|---|---|
| **Frontend** | React 18 | Component-based UI, massive ecosystem |
| **Build** | Vite 6 | Sub-second HMR, native ESM, fast builds |
| **Routing** | React Router v7 | File-system-like routing, nested layouts |
| **HTTP** | Axios | Interceptors for JWT injection + 401 redirect |
| **Charts** | Recharts | Composable, responsive, React-native charts |
| **Icons** | Lucide React | 1000+ clean SVG icons, tree-shakeable |
| **Toasts** | React Hot Toast | Minimal, beautiful notifications |
| **Backend** | Express 4 | Industry standard, minimal, flexible |
| **Database** | PostgreSQL (Neon) | ACID transactions, CHECK constraints, robust |
| **DB Client** | node-postgres (pg) | Raw SQL control, transaction support |
| **Auth** | jsonwebtoken | Stateless JWT with configurable expiry |
| **Hashing** | bcryptjs | Constant-time password comparison, 12 rounds |
| **Validation** | Zod | TypeScript-first schemas, excellent errors |
| **Security** | Helmet | HTTP security headers (CSP, HSTS, etc.) |
| **Logging** | Morgan + custom | HTTP request logging + structured app logging |
| **Styling** | Vanilla CSS | Full control, no utility-class bloat, design tokens |

---

## 🚀 Local Setup (5 Minutes)

### Prerequisites
- **Node.js 18+** — `node -v` to check
- **npm 9+** — `npm -v` to check
- A free PostgreSQL database — get one at [neon.tech](https://neon.tech) (30 seconds, no credit card)

### Step 1: Clone and Install

```bash
git clone https://github.com/YOUR_USERNAME/erp-crm-portal.git
cd erp-crm-portal

# Install backend
cd server && npm install

# Install frontend
cd ../client && npm install
```

### Step 2: Configure Environment

**Backend** — create `server/.env`:
```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require
JWT_SECRET=paste_your_generated_secret_here
JWT_EXPIRES_IN=7d
ALLOWED_ORIGINS=http://localhost:5173
```

Generate a JWT secret (run in terminal):
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

**Frontend** — create `client/.env`:
```env
VITE_API_URL=http://localhost:5000
```

### Step 3: Run Database Migration

```bash
cd server
node -e "
  require('dotenv').config();
  const { Pool } = require('pg');
  const fs = require('fs');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    ssl: { rejectUnauthorized: false }
  });
  pool.query(fs.readFileSync('src/models/schema.sql', 'utf8'))
    .then(() => { console.log('✅ All 7 tables created!'); process.exit(0); })
    .catch(err => { console.error('❌', err.message); process.exit(1); });
"
```

### Step 4: Start Both Servers

```bash
# Terminal 1 — Backend (port 5000)
cd server
npm run dev

# Terminal 2 — Frontend (port 5173)
cd client
npm run dev
```

### Step 5: Open and Register

1. Open **http://localhost:5173**
2. Click **"Create one"** to register
3. Enter any name, email, and password (min 6 chars)
4. You're in! Start creating contacts, products, and orders

---

## 📬 API Documentation

### Postman Collection

A ready-to-import Postman collection is included: `ERP_CRM_API.postman_collection.json`

**Smart features built into the collection:**
- 🔐 **Auto-saves JWT** — Register or Login, and the token auto-populates for all requests
- 🔗 **Variable chaining** — Creating a contact auto-saves `contact_id` for GET/PUT/DELETE
- ✅ **Test scripts** — Each request includes assertions (status codes, response shape)
- ❌ **Negative test** — Includes a "Stock Out below zero" test that **expects** a 400 failure

**Import:** Postman → Import → drag `ERP_CRM_API.postman_collection.json`

### Endpoints (25 total)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | ✗ | Server health check |
| `POST` | `/api/auth/register` | ✗ | Register → returns JWT |
| `POST` | `/api/auth/login` | ✗ | Login → returns JWT |
| `GET` | `/api/auth/me` | ✓ | Current user profile |
| `GET` | `/api/contacts` | ✓ | List (search, filter, paginate) |
| `POST` | `/api/contacts` | ✓ | Create contact |
| `GET` | `/api/contacts/:id` | ✓ | Get by ID |
| `PUT` | `/api/contacts/:id` | ✓ | Update contact |
| `DELETE` | `/api/contacts/:id` | ✓ | Delete contact |
| `GET` | `/api/products` | ✓ | List products |
| `POST` | `/api/products` | ✓ | Create product |
| `GET` | `/api/products/:id` | ✓ | Get by ID |
| `PUT` | `/api/products/:id` | ✓ | Update product |
| `DELETE` | `/api/products/:id` | ✓ | Delete product |
| `GET` | `/api/products/low-stock` | ✓ | Low stock alerts |
| `POST` | `/api/inventory/movements` | ✓ | Record movement (atomic TX) |
| `GET` | `/api/inventory/movements` | ✓ | Movement history |
| `GET` | `/api/orders` | ✓ | List orders |
| `POST` | `/api/orders` | ✓ | Create order (draft) |
| `GET` | `/api/orders/:id` | ✓ | Order with line items |
| `PUT` | `/api/orders/:id/status` | ✓ | Status transition |
| `GET` | `/api/orders/dashboard-stats` | ✓ | Dashboard KPIs |
| `GET` | `/api/settings` | ✓ | Company settings |
| `PUT` | `/api/settings` | ✓ | Update settings |

### Response Format

```json
// Success
{ "success": true, "message": "Contact created", "data": { ... } }

// Error
{ "success": false, "message": "Insufficient stock", "errors": [...] }
```

---

## 🔒 Security Implementation

| Layer | What | How |
|---|---|---|
| **Auth** | Stateless JWT | `Authorization: Bearer <token>` on every request |
| **Passwords** | Hashed at rest | bcryptjs, 12 salt rounds, constant-time comparison |
| **Input** | Schema validation | Zod schemas on every POST/PUT body |
| **SQL** | Injection prevention | Parameterized queries via `pg` — zero string concatenation |
| **CORS** | Origin whitelist | Dynamic from `ALLOWED_ORIGINS` env var |
| **Headers** | Security headers | Helmet.js (CSP, X-Frame-Options, HSTS, etc.) |
| **Secrets** | Zero in code | All via `process.env` — `grep localhost` returns empty |
| **DB** | Constraint safety | `CHECK`, `UNIQUE`, `NOT NULL`, `FOREIGN KEY` at schema level |

---

## 🏛️ Architecture Deep Dive

### Backend Pattern: Route → Controller → Service

```
Request → Express Router → Controller → Service → PostgreSQL → Response
                              ↑              ↑
                         Validates        Business logic
                         HTTP layer       + transactions
```

- **Routes** define endpoints and attach middleware (auth, validation)
- **Controllers** parse request params/body, call services, format HTTP responses
- **Services** contain all business logic and database queries — the only layer that touches `pg`

### Frontend Pattern: Context + Hooks + Pages

```
App.jsx (Router)
  ├── AuthLayout (login/register)
  │     └── Login / Register pages
  └── AppLayout (sidebar + content)
        └── ProtectedRoute (auth guard)
              ├── Dashboard
              ├── Contacts
              ├── Products
              ├── Inventory
              ├── Orders
              └── Settings
```

- **AuthContext** manages JWT lifecycle (login, register, logout, token refresh)
- **useAuth hook** exposes auth state to any component
- **API client** (Axios) auto-attaches JWT to every request and redirects on 401

### Database Schema (7 Tables)

```
users ─────────────────────────────────────────────┐
  │                                                 │
  ├── contacts (user_id FK)                         │
  │                                                 │
  ├── products (user_id FK)                         │
  │     │                                           │
  │     └── inventory_movements (product_id FK) ◄───┤
  │           • type: in/out/adjustment             │
  │           • previous_stock, new_stock           │
  │           • SELECT...FOR UPDATE locking         │
  │                                                 │
  ├── orders (user_id FK, contact_id FK)            │
  │     │                                           │
  │     └── order_items (order_id FK, product_id FK)│
  │           • quantity, unit_price, line_total     │
  │                                                 │
  └── settings (user_id FK, singleton per user)     │
```

---

## ⚠️ Known Limitations

### Current Scope

| # | Limitation | Reason |
|---|---|---|
| 1 | **Single role** — no RBAC | Scope limited to portfolio demo; multi-role (admin/manager/viewer) is a natural extension |
| 2 | **No pagination UI** | Backend supports `page` + `limit` query params, but frontend doesn't render page controls |
| 3 | **No file uploads** | Product images, contact avatars, invoice PDFs not supported (would need S3/Cloudinary) |
| 4 | **No email notifications** | Order confirmations, low-stock alerts don't send emails (would need SendGrid/Resend) |
| 5 | **Dashboard chart uses placeholder data** | Revenue aggregation by date not yet wired to a backend endpoint |
| 6 | **No real-time updates** | Dashboard loads data on mount only; no WebSocket/SSE live updates |
| 7 | **No dark mode** | Following Airbnb's public web pattern (no dark mode on airbnb.com) |
| 8 | **Mobile sidebar** | CSS breakpoints defined, but hamburger toggle not implemented |
| 9 | **No CSV/Excel export** | Contact, product, and order lists can't be exported yet |
| 10 | **No global search** | Top bar search input is UI-only; full-text search not wired |

### Potential Enhancements
- Role-based access control (admin / manager / viewer)
- Pagination component with page numbers
- Product image uploads via Cloudinary
- Invoice PDF generation (PDFKit / Puppeteer)
- Email integration (SendGrid for order confirmations)
- WebSocket real-time dashboard
- Audit log viewer
- Bulk CSV import/export
- Advanced reporting & analytics

---

## 📄 Additional Documentation

| Document | Contents |
|---|---|
| [SETUP_GUIDE.md](./SETUP_GUIDE.md) | Detailed env var explanation (DATABASE_URL, JWT, CORS) |
| [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) | Production deployment (Railway + Vercel + Neon) |
| [ERP_CRM_API.postman_collection.json](./ERP_CRM_API.postman_collection.json) | 25 API requests with test scripts |
| [design.md](./design.md) | Airbnb Design System token reference |

---

## 👤 Author

Built as a full-stack engineering portfolio project demonstrating:

- ✅ **Transactional database operations** with row-level locking (not just CRUD)
- ✅ **Decoupled architecture** with independent frontend/backend deployment
- ✅ **Environment-agnostic configuration** — zero hardcoded secrets or URLs
- ✅ **Design system engineering** — tokenized, component-driven UI
- ✅ **RESTful API design** with validation, error handling, and standardized responses
- ✅ **State machine logic** — order lifecycle with enforced transitions
- ✅ **Security best practices** — bcrypt, Helmet, parameterized queries, JWT
