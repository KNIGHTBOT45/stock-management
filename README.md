# StockFlow — Stock Management System

A full-stack business inventory and stock management web application built with **React**, **Node.js**, **Express**, and **MongoDB**. Containerized with Docker & Nginx and ready for deployment on **AWS** (EC2 or ECS/ECR).

## Features

- **Dashboard**: KPI summary cards (active products, total units, cost/retail inventory valuation, low & out-of-stock alerts), 14-day stock movement bar chart, units-by-category chart, reorder alert list with quick restock, and recent audit activity.
- **Product Management**: Create, view details, edit, archive/restore products with unique SKU enforcement, pricing/margin calculation, reorder thresholds, search, multi-facet filtering, sorting, pagination, and CSV export.
- **Atomic Inventory Management**: Record `in`, `out`, `return`, `damaged`, `transfer`, and `adjustment` movements with conditional MongoDB atomic guards (`quantity >= deduction`) preventing negative stock, compensating rollback on log failure, user attribution, and instant reorder-level warnings.
- **Categories & Suppliers**: Organize SKUs by category, manage supplier contact info, view linked product counts, and safely block deleting records that are still referenced.
- **Users & Role-Based Access**: JWT authentication, `bcryptjs` password hashing, `admin` vs `staff` permissions, rate-limited auth endpoints, and admin account management.

## Project Structure

```text
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── api/                # Fetch client with auth header handling
│   │   ├── components/         # Layout, modals, badges
│   │   ├── context/            # Auth & Toast providers
│   │   ├── hooks/              # Debounce hook
│   │   ├── pages/              # Dashboard, Products, Movements, Categories, Suppliers, Users, Login
│   │   ├── styles/             # Responsive design system CSS
│   │   ├── utils/              # Formatting & CSV export helpers
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   └── .dockerignore
├── server/                     # Node.js + Express REST API
│   ├── src/
│   │   ├── config/             # Environment & MongoDB connection
│   │   ├── controllers/        # Route handlers
│   │   ├── middleware/         # JWT auth, role checks, Zod validation, error handler
│   │   ├── models/             # User, Product, Category, Supplier, StockMovement
│   │   ├── routes/             # REST endpoints
│   │   ├── services/           # Atomic stock movement service
│   │   ├── utils/              # Error helpers & Zod schemas
│   │   ├── app.js              # Express app & server entry point
│   │   └── seed.js             # Idempotent sample data loader
│   ├── tests/                  # Unit tests (node:test)
│   ├── Dockerfile
│   └── .dockerignore
├── .env.example
├── .dockerignore
├── .gitignore
├── compose.yaml
└── README.md
```

## Quick Start with Docker

1. Copy `.env.example` to `.env` and set a strong `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```
2. Build and start MongoDB, the API server, and the Nginx frontend:
   ```bash
   docker compose up --build -d
   ```
3. (Optional) Load realistic demo data into MongoDB:
   ```bash
   docker compose exec server node src/seed.js
   ```
   Demo credentials:
   - **Admin**: `admin@stockflow.local` / `Admin123!`
   - **Staff**: `staff@stockflow.local` / `Staff123!`
4. Open `http://localhost` in your browser.
5. Stop containers:
   ```bash
   docker compose down
   ```

> **Note:** `server/Dockerfile` uses `npm ci --omit=dev` and `client/Dockerfile` uses `npm ci`. Run `npm install` in both `server/` and `client/` once to generate `package-lock.json` before building Docker images.

## Local Development (Without Docker)

Make sure MongoDB is running locally (e.g., `mongodb://127.0.0.1:27017/stock_management`), then:

```bash
# Terminal 1 — API
cd server
npm install
npm run seed   # optional demo data
npm run dev

# Terminal 2 — React client
cd client
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` and proxies `/api` requests to `http://localhost:5000`.

## Running Tests & Production Build

```bash
# Backend unit tests
cd server
npm test

# Frontend production build
cd client
npm run build
```

## REST API Summary

| Method | Endpoint | Access | Description |
| ------ | -------- | ------ | ----------- |
| `GET` | `/api/health` | Public | Health & database status |
| `GET` | `/api/auth/config` | Public | Registration flag & bootstrap status |
| `POST` | `/api/auth/register` | Public* | Register user (first user gets `admin`) |
| `POST` | `/api/auth/login` | Public | Sign in and receive JWT |
| `GET` | `/api/auth/me` | Auth | Current authenticated user |
| `GET` / `PATCH` | `/api/users` / `/api/users/:id` | Admin | Manage user roles & active status |
| `GET` | `/api/dashboard/summary` | Auth | KPIs, charts, low-stock & recent movements |
| `GET` / `POST` | `/api/products` | Auth | List (search/filter/sort/paginate) & create products |
| `GET` / `PATCH` | `/api/products/:id` | Auth | Product details + history, update metadata |
| `DELETE` | `/api/products/:id` | Admin | Archive product (`?permanent=true` if no movements) |
| `GET` / `POST` | `/api/stock-movements` | Auth | Movement audit log & atomic stock update |
| `GET` / `POST` | `/api/categories` | Auth | List & create categories (`DELETE` admin only) |
| `GET` / `POST` | `/api/suppliers` | Auth | List & create suppliers (`DELETE` admin only) |

\*Controlled by `ALLOW_REGISTRATION` in `.env`.

## AWS Deployment Notes

- **EC2 + Docker Compose**: Provision a Linux instance, restrict inbound ports to HTTP/HTTPS (and SSH from your IP), never expose port `27017`, configure production secrets securely, and prefer **MongoDB Atlas** with TLS for managed backups and reliability.
- **ECS + ECR**: Build and push `server/` and `client/` images to Amazon ECR, store `MONGO_URI` and `JWT_SECRET` in AWS Secrets Manager / SSM Parameter Store, deploy behind an Application Load Balancer, and route logs to CloudWatch.
