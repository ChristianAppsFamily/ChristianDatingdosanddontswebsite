# Christian Dating Do's & Don'ts: website

Static React site (React 18 UMD + Babel in the browser) deployed on Vercel from `project/`.
Backend: Supabase (auth, Postgres, Edge Functions) and Stripe.

- `project/`: the site (entry: `index.html`, then `config.jsx`, `data.jsx`, `v2/*.jsx`, `pages*.jsx`, `app.jsx`)
- `supabase/`: migrations, seed (Daily Words only), Edge Functions
- `BACKEND.md`: setup, secrets, Stripe, and deploy steps
- Local preview: `cd project && python3 -m http.server 8765`
