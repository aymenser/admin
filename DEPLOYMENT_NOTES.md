# Moodly Admin deployment notes

Do not deploy `.env.local`, `.next`, or `node_modules`.

On Vercel, add these environment variables:

- `NEXT_PUBLIC_API_BASE`
- `NEXT_PUBLIC_STOREFRONT_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
- `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`

Then deploy normally with Vercel's Next.js preset.
