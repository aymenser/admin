# Moodly Admin React Integrated

This version pins Tailwind CSS to v3 to avoid the Tailwind v4 PostCSS plugin error.

## Run

```bash
npm install
npm run dev
```

If you already ran another version, clean the cache first:

```bash
rmdir /s /q node_modules
rmdir /s /q .next
del package-lock.json
npm install
npm run dev
```

## Environment

Create `.env.local`:

```env
NEXT_PUBLIC_API_BASE=http://localhost:8080/api
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```
