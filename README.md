# ShelfLife — Smart Pantry & Food Expiry Tracker

ShelfLife is a full-stack pantry management and food expiration tracking web application built to help households reduce food waste by surfacing items that are expired or expiring soon.

## Live Deployments

- **Live Frontend (Vercel):** [https://shelflife-indol.vercel.app](https://shelflife-indol.vercel.app)
- **Live Backend (Render):** [https://shelflife-b5c5.onrender.com](https://shelflife-b5c5.onrender.com)

## Features

- **Automatic Expiry Countdown**: Computes remaining days based on the user's local calendar date.
- **Color-Coded Freshness Indicators**:
  - **Red (`Expired`)**: `days < 0`
  - **Amber (`Expiring Soon`)**: `0 <= days <= 3`
  - **Green (`Fresh`)**: `days > 3`
- **Summary Banner & KPI Cards**: Highlights total items, expired count, expiring-within-3-days count, and fresh items at a glance.
- **Category Tabs, Status Filters & Search**: Filter across Dairy, Produce, Meat & Protein, Bakery, Pantry Staples, Beverages, Frozen, and Other.
- **Quick Add & Fast Actions**: Add new groceries with `name`, `category`, `quantity`, and `expiryDate`, and mark items as **Consume** or **Delete** in one click.
- **Zero-Database Local Persistence**: Stores all pantry data cleanly in `backend/data.json` via Node's `fs` module, pre-populated with 5 sample items.

## Tech Stack

- **Frontend**: React 18, Vite 6, Tailwind CSS 3, Lucide React (`lucide-react`)
- **Backend**: Node.js, Express, CORS, File System (`fs`) persistence (`data.json`)

## Folder Structure

```text
shelflife/
├── backend/
│   ├── data.json          # Pre-populated local JSON pantry store
│   ├── index.js           # Express API server (PORT || 5000)
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── utils/
│   │   │   └── pantry.js  # Date calculations, status badges, API config
│   │   ├── App.jsx        # Main pantry dashboard
│   │   ├── index.css      # Tailwind directives
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── .gitignore
└── README.md
```

## API Endpoints

- `GET /api/health` — Returns `{ "status": "ok" }`
- `GET /api/items` — Returns all pantry items sorted by expiry date
- `POST /api/items` — Creates a pantry item (`name`, `category`, `quantity`, `expiryDate`)
- `DELETE /api/items/:id` — Removes a pantry item by `id`

## Local Setup

### 1. Start the Backend

```bash
cd backend
npm install
npm start
```

The API server runs on `http://localhost:5000` (or `process.env.PORT`).

### 2. Start the Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173` and connects to `http://localhost:5000` by default (override via `VITE_API_URL`).

## Deployment

### Backend on Render

1. Create a new **Web Service** on Render pointing to your repository.
2. Configure:
   - **Root Directory**: `backend`
   - **Build Command**: `npm install`
   - **Start Command**: `node index.js`
3. Note your deployed Render URL (e.g., `https://shelflife-api.onrender.com`).

### Frontend on Vercel

1. Import the repository into Vercel.
2. Configure:
   - **Root Directory**: `frontend`
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add Environment Variable:
   - `VITE_API_URL` = your Render backend URL (e.g., `https://shelflife-api.onrender.com`, without trailing slash)
4. Deploy.
