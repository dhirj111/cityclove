# CityClove (cityclove.com)

> Real-Time Hyperlocal Civic Network & Local Commerce Platform for Madhya Pradesh Cities (Indore, Bhopal, Ujjain, Dewas).

CityClove connects citizens with municipal ward updates, breaking local alerts, community discussions, and verified neighborhood commerce — including fresh milk supply, farmer-direct produce, vegetable farms, MSME industries, and local kirana shops.

---

## 🌟 Key Features

* **Satellite 2D/3D Civic Map**:
  * Real IMC Indore 85 Municipal Ward boundaries with hover states and labels (`W1`..`W85`).
  * 24h GPS citizen post pins with breaking news alert halos.
  * Local store pins color-coded by category with instant visit cards.
  * Indore Nagar Nigam boundary and 25km Regional Metro Belt.
  * Interactive ward boundary editor (TerraDraw).
* **Local Commerce & Verified Storefronts (`cityclove.com/shop/:slug`)**:
  * 5 Core local categories: Milk Supply, Farmer Goods, Vegetable Farms, MSME Industries, Kirana & Retail.
  * Verified Vyapari Sangh Registration & MSME Certificate badges.
  * Ward delivery coverage selector or "All Areas Covered" toggle.
  * Live product catalog management (add/delete items, live pricing & stock status).
  * Customer reviews & 1–5 star ratings (self-reviews disabled for owners).
* **Direct Messaging & Business Inquiries**:
  * P2P citizen chat and customer-to-shop messaging.
  * Automatic `isBusinessInquiry` tag for store messages with dedicated inbox filtering.
* **Civic Feed & City Hall**:
  * City-filtered discussions, breaking news, voice and discussion rooms.
* **1-Click Demo Login**:
  * Instant demo login for `@pulse_indore` and user `dhanush`.

---



## 🔑 Environment Variables

Set the following variables in Voroa's **Environment Variables** settings:

```env
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/cityclove?retryWrites=true&w=majority
JWT_ACCESS_SECRET=your_jwt_access_secret_key_here_min_32_chars
JWT_REFRESH_SECRET=your_jwt_refresh_secret_key_here_min_32_chars
CORS_ORIGIN=https://cityclove.com
```

## 💻 Local Development

```bash
# 1. Install all dependencies
npm run postinstall

# 2. Run backend (Port 5000)
npm run dev:backend

# 3. Run frontend (Port 5173)
npm run dev:frontend
```

---

## 📄 License

MIT © 2026 CityClove
