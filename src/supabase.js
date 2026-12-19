import { createClient } from '@supabase/supabase-js'
// Cliente único para toda la app. Las variables vienen de .env (o de Cloudflare Pages).
export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
