# 🌾 E-Farm: Direct-to-Consumer Agriculture Marketplace

An agricultural e-commerce and direct-to-consumer marketplace connecting local farmers directly with consumers. Built with **React 18, TypeScript, Vite, Tailwind CSS, Shadcn UI, and Supabase**.

---

## ✨ Features

- **Direct Farmer-to-Consumer Marketplace**: Eliminates middlemen; consumers get field-fresh produce at wholesale-fair prices.
- **Rich Product Catalog**: Multi-category support across **Vegetables, Fruits, Grains, Dairy, Poultry, and Organic Specialties**.
- **Interactive Product Details (`/products/:id`)**:
  - High-resolution imagery with fallback protection
  - Direct farmer provenance and geographical origin
  - Certified organic and freshness badges
  - Real-time quantity selectors
  - "Add to Cart" and express "Buy Now" checkout workflows
- **Cart & Order Management (`/cart` & `/checkout`)**:
  - Persistent shopping cart backed by localStorage
  - Instant quantity updates, removals, and price calculations
  - Complete checkout flow with shipping address, phone validation, Cash on Delivery (COD), UPI, and Card options
- **Authentication & Roles (`/login` & `/register`)**:
  - Role-based account creation for **Buyers** and **Farmers**
  - Supabase Auth integration with local session persistence
  - Password recovery and reset flows
- **Farmer & Admin Dashboards (`/farmer-dashboard` & `/admin`)**:
  - Farmer dashboard to list produce, set pricing, and monitor active orders
  - Admin dashboard for product approval and vendor verification

---

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS, Shadcn UI components, Lucide Icons, Sonner notifications
- **State Management**: React Context (`CartContext`, `AuthContext`), TanStack React Query
- **Backend & Database**: Supabase (PostgreSQL, Auth, Storage)
- **Deployment**: Zero-config deployment for **Vercel** (`vercel.json`) and **Render** (`render.yaml`)

---

## 🚀 Quick Start (Local Development)

```bash
# Clone the repository
git clone https://github.com/sathwiktumma18/e-farm.git
cd e-farm

# Install dependencies
npm install

# Start Vite development server
npm run dev
```

---

## 🌐 Production Deployment

### Option A: Deploy on Vercel (Recommended for Vite/React)
1. Go to [vercel.com](https://vercel.com/new).
2. Click **Import** next to `sathwiktumma18/e-farm`.
3. Framework Preset: **Vite** (auto-detected).
4. Click **Deploy**. The included `vercel.json` automatically handles SPA routing rewrites.

### Option B: Deploy on Render (Static Site)
1. Go to [dashboard.render.com](https://dashboard.render.com).
2. Click **New +** -> **Static Site**.
3. Connect repository `sathwiktumma18/e-farm`.
4. Build Command: `npm run build`
5. Publish Directory: `dist`
6. Click **Create Static Site**.
