import { createClient } from '@supabase/supabase-js';

// Só a chave publicável/anon fica aqui. NUNCA coloque a service_role no frontend.
const env = (import.meta as any).env || {};
const url: string | undefined = env.VITE_SUPABASE_URL;
const key: string | undefined = env.VITE_SUPABASE_ANON_KEY;

export const supabase = url && key && !url.includes('SEU-PROJETO') ? createClient(url, key) : null;
