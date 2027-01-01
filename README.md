# qalib-engine

A **Multi-Tenant Server-Driven UI (SDUI) App Builder** monorepo built exclusively on **100% free-tier** technologies:

- **Mobile App (`/app`)**: Flutter (Android `arm64-v8a`, iOS, Web)
- **Admin Dashboard (`/dashboard`)**: React + TypeScript + Vite + Tailwind CSS (deployed via Netlify)
- **Backend (`/supabase`)**: Supabase (PostgreSQL, Row Level Security, Auth, Realtime)

---

## Directory Layout

```text
qalib-engine/
├── app/                   # Flutter multi-tenant SDUI client app
├── dashboard/             # React + Vite + Tailwind CSS admin & screen builder
│   ├── netlify.toml       # Netlify build & SPA redirect configuration
│   └── public/_redirects  # SPA fallback redirect rule
├── supabase/
│   ├── schema.sql         # Tables, indexes, triggers, RLS policies, RPC & Realtime
│   └── seed.sql           # Demo tenants (clinic-noor, institute-tech) & SDUI screens
├── .github/
│   └── workflows/
│       └── build-apk.yml  # GitHub Actions CI/CD for Android arm64-v8a Release APK
└── README.md
```

---

## Step-by-Step Setup & Deployment

### 1. Supabase Setup (Database, Auth & Realtime)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste and run [`supabase/schema.sql`](./supabase/schema.sql). This creates all tables, enables strict Row Level Security (RLS), adds the `create_tenant_with_owner` RPC, and enables Realtime on `tenant_configs` and `screens`.
3. Open another query and run [`supabase/seed.sql`](./supabase/seed.sql) to seed the two demo tenants:
   - **`clinic-noor`** (عيادة النور) — Arabic RTL medical theme (`home` and `booking` screens).
   - **`institute-tech`** (معهد التقنية) — Tech institute theme (`home` and `courses` screens).
4. *(Optional — Access Seeded Demo Tenants in Dashboard)* Create a user in **Authentication → Users**, copy their UUID, and link them to a tenant:
   ```sql
   INSERT INTO public.tenant_members (tenant_id, user_id, role)
   VALUES ('11111111-1111-4111-8111-111111111111', '<AUTH_USER_UUID>', 'owner');
   ```
5. Copy your **Project URL** and **Anon Key** from **Project Settings → API**.

---

### 2. Deploy the Dashboard Automatically via Netlify (Free Tier)

1. Push this repository to GitHub.
2. In [Netlify](https://app.netlify.com), click **Add new site → Import an existing project → GitHub** and select your repository.
3. Confirm the build settings (pre-configured in [`dashboard/netlify.toml`](./dashboard/netlify.toml) with SPA fallback in [`dashboard/public/_redirects`](./dashboard/public/_redirects)):
   - **Base directory**: `dashboard`
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
4. Open **Site Configuration → Environment Variables** and add the two variables from [`dashboard/.env.example`](./dashboard/.env.example):
   - `VITE_SUPABASE_URL` — your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` — your Supabase public Anon Key
5. Click **Deploy site**. Every subsequent push to `main` deploys the dashboard automatically.

#### Local Dashboard Development

```bash
cd dashboard
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env
npm install
npm run dev
```

---

### 3. Build Android APK Automatically via GitHub Actions

The workflow [`.github/workflows/build-apk.yml`](./.github/workflows/build-apk.yml) runs `flutter pub get`, `flutter analyze`, `flutter test`, and builds a release `arm64-v8a` APK (`flutter build apk --release --target-platform android-arm64`).

#### Configure Required GitHub Secrets

In your GitHub repository, go to **Settings → Secrets and variables → Actions → New repository secret** and add:

- `SUPABASE_URL` — your Supabase Project URL
- `SUPABASE_ANON_KEY` — your Supabase public Anon Key

*(The workflow fails fast with a clear error message if either secret is missing.)*

#### Trigger & Download Your First APK

1. Open the **Actions** tab in your GitHub repository.
2. Select **Build Android APK (arm64-v8a)** in the left sidebar.
3. Click **Run workflow → Run workflow** (or push a change under `app/**` to `main`).
4. Once the run completes, scroll to the **Artifacts** section at the bottom of the run summary and download **`qalib-engine-arm64-release`** (`app-release.apk`).

#### Local Flutter App Development

```bash
cd app
cp .env.example .env
flutter pub get
flutter run \
  --dart-define=SUPABASE_URL=https://your-project-id.supabase.co \
  --dart-define=SUPABASE_ANON_KEY=your-public-anon-key \
  --dart-define=DEFAULT_TENANT_SLUG=clinic-noor
```

---

## SDUI Block Catalog

Supported block types in both the Flutter renderer and Dashboard Visual Builder:

- `hero_banner` — Editorial banner with badge, title, subtitle, optional HTTPS image, and CTA
- `grid_actions` — Responsive multi-column action cards
- `info_card` — Highlighted status, schedule, or notice card
- `list_items` — Grouped list rows with icons, subtitles, and trailing metadata
- `dynamic_form` — Configurable form submitting directly to `screen_submissions`
- `button` — Primary, secondary, or text action button (`navigate:/route_key`, `tel:...`, `https://...`)
- `spacer` — Vertical layout spacing

---

## Security Notes

- Never commit `.env` files or Supabase service-role keys.
- Public (`anon`) access is restricted by RLS to `SELECT` on active `tenants`, their `tenant_configs`, and published `screens` (`is_published = true`), plus `INSERT` on `screen_submissions` for published screens.
- Authenticated `tenant_members` can manage only their own tenant's configs and screens, and read their own tenant's submissions.
