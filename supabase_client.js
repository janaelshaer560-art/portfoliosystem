const SUPABASE_URL = "https://pownoanacvolqbtazmis.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBvd25vYW5hY3ZvbHFidGF6bWlzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM5NTE3MDksImV4cCI6MjA5OTUyNzcwOX0.8jszqIQrIE4XbUDUvbVimZv9YHcJO3tuMsOYv0bMrzs";

export const USE_SUPABASE_CONFIGURED = Boolean(
  SUPABASE_URL &&
  SUPABASE_ANON_KEY &&
  !SUPABASE_URL.includes('YOUR_PROJECT') &&
  !SUPABASE_ANON_KEY.includes('YOUR_ANON_KEY')
);

export let supabase = null;

export async function initSupabase() {
  if (!USE_SUPABASE_CONFIGURED) {
    console.warn('Supabase is not configured. The app will use localStorage instead.');
    return null;
  }

  try {
    const module = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/module/supabase.js');
    const { createClient } = module;
    supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    return supabase;
  } catch (error) {
    console.warn('Unable to load Supabase SDK, falling back to localStorage.', error);
    return null;
  }
}
