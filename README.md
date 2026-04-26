# UNMAPPED (app)

## Local setup

### Prerequisites
- Node.js 20+
- A MySQL-compatible database (PlanetScale/MySQL)

### Environment variables
Create a `.env` file at repo root:

```bash
DATABASE_URL="mysql://USER:PASSWORD@HOST:PORT/DB_NAME"
APP_SECRET="dev-secret-change-me"
APP_ID="local-app"

# Optional: make a specific email an admin on signup/login.
OWNER_EMAIL="you@example.com"

# Google Sign-In (recommended for login/signup buttons)
GOOGLE_CLIENT_ID="your-google-oauth-client-id.apps.googleusercontent.com"
VITE_GOOGLE_CLIENT_ID="your-google-oauth-client-id.apps.googleusercontent.com"

# Optional: only needed if you enable Kimi OAuth endpoints.
# KIMI_AUTH_URL="https://<kimi-auth-host>"
# KIMI_OPEN_URL="https://<kimi-open-host>"
```

### Install + run

```bash
npm install
npm run db:generate
npm run db:push
npm run dev
```

The app runs on Vite (default `http://localhost:5173`). Backend tRPC is served from the same dev server at `/api/trpc`.

## Auth

Auth is **cookie-based**. The tRPC procedures are:
- `auth.signup({ email, password, name? })`
- `auth.login({ email, password })`
- `auth.googleLogin({ idToken })`
- `auth.logout()`
- `auth.me()`

The existing “demo/admin login” input shape is still supported to avoid breaking the current login page.

## Real-data endpoints (tRPC procedures)

- **Finance**
  - `finance.rates({ base? })`
  - `finance.convert({ amount, from, to })`
- **Weather** (Open‑Meteo)
  - `weather.geocode({ query, limit? })`
  - `weather.current({ lat, lon })`
  - `weather.forecast({ lat, lon, days? })`
- **News** (GDELT)
  - `news.search({ q, maxRecords?, from?, to? })`
- **Jobs** (Remotive)
  - `jobs.search({ query?, category?, limit? })`
- **Country/Education/Labor** (existing)
  - `resources.countryProfile({ country })`
  - `resources.educationSignals({ country })`
  - `resources.laborSignals({ country })`

## Operational notes

- **Caching**: in-memory TTL cache is used to avoid hammering free providers.
- **Rate limiting**: basic per-IP, per-path limiter is applied to `/api/trpc/*` (default 120 req/min).
- **Logging**: provider calls and request timing are logged as JSON.

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```
