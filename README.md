# BillPro – MERN Billing System

A full-stack billing / invoicing application with GST calculation, stock control,
customer & payment tracking, role-based access and a sales dashboard.

**Stack:** MongoDB · Express.js · React (Vite) · Node.js · JWT auth · Recharts

## Features
- JWT login, two roles: **admin** (everything) and **staff** (billing, customers, view products)
- Products with SKU, category, GST slab (0/5/12/18/28 %), stock and low-stock alerts
- Customers (optional GSTIN) and walk-in sales
- Invoice builder with live totals, % discount, CGST + SGST split, auto numbering (`INV-00001`)
- Atomic stock deduction with rollback; cancelling an invoice restores stock
- Part-payments and balance tracking (paid / partial / unpaid / cancelled)
- Printable invoice (browser **Print → Save as PDF**)
- Dashboard: today / month sales, outstanding dues, 7-day chart, top products, low stock
- Invoice search, status & date filters, pagination
- User management (admin)

## Prerequisites
- Node.js 18+ (20/22 recommended)
- MongoDB 6+ running locally (`mongodb://127.0.0.1:27017`) **or** a free MongoDB Atlas connection string

## Setup

```bash
# 1. Backend
cd server
npm install
cp .env.example .env        # then edit MONGO_URI / JWT_SECRET if needed
npm run seed                # optional: demo users, products, customers, invoices
npm run dev                 # API on http://localhost:5000

# 2. Frontend (new terminal)
cd client
npm install
npm run dev                 # App on http://localhost:5173  (proxies /api to :5000)
```

Demo logins created by the seed script:

| Role  | Email               | Password  |
|-------|---------------------|-----------|
| Admin | admin@billing.com   | Admin@123 |
| Staff | staff@billing.com   | Staff@123 |

> **No users?** If you skip the seed, create the first admin with
> `cd server && node -e "import('dotenv/config').then(async()=>{const m=(await import('mongoose')).default;const U=(await import('./models/User.js')).default;await m.connect(process.env.MONGO_URI);await U.create({name:'Admin',email:'admin@billing.com',password:'Admin@123',role:'admin'});process.exit()})"`

## Production build
```bash
cd client && npm run build          # creates client/dist
cd ../server && NODE_ENV=production npm start   # Express serves API + built UI on :5000
```

## Customise your shop details
Edit `client/src/config.js` (name, address, GSTIN printed on invoices).

## Project structure
```
billing-system/
├── server/
│   ├── server.js            # app entry, routes, static serving
│   ├── seed.js              # demo data
│   ├── config/db.js
│   ├── models/              # User, Product, Customer, Invoice, Counter
│   ├── routes/              # auth, users, products, customers, invoices, dashboard
│   ├── middleware/          # auth (JWT + roles), error handling
│   └── utils/calc.js        # GST / discount / total calculation
└── client/
    └── src/
        ├── App.jsx, AuthContext.jsx, api.js, config.js, styles.css
        ├── components/      # Layout, Modal, CrudPage (reusable CRUD table)
        └── pages/           # Login, Dashboard, Products, Customers, Invoices,
                             # NewInvoice, InvoiceView, Users
```

## API summary
| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| POST | /api/auth/login | public | Login, returns JWT |
| GET | /api/auth/me | auth | Current user |
| GET/POST/PUT/DELETE | /api/users | admin | Manage users |
| GET | /api/products | auth | List / search |
| POST/PUT/DELETE | /api/products | admin | Manage products |
| GET/POST/PUT | /api/customers | auth | Manage customers |
| DELETE | /api/customers/:id | admin | Delete (blocked if invoices exist) |
| GET | /api/invoices | auth | List with filters & pagination |
| GET | /api/invoices/:id | auth | Single invoice |
| POST | /api/invoices | auth | Create invoice (deducts stock) |
| POST | /api/invoices/:id/payments | auth | Record a payment |
| PATCH | /api/invoices/:id/cancel | admin | Cancel & restock |
| GET | /api/dashboard | auth | Dashboard statistics |

## Troubleshooting
- **`MongoDB connection failed`** – start `mongod`, or put your Atlas URI in `server/.env`.
- **Login fails after fresh install** – run `npm run seed` in `server/`.
- **Blank page / 401 loops** – clear browser storage (token may be from an old database).
