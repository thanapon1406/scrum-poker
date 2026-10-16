import '@testing-library/jest-dom'

// lib/supabase.ts throws at import time when these are missing, and several
// modules import it (directly or transitively). Dummy values are enough — the
// supabase client never makes network calls unless a query is actually awaited.
process.env.NEXT_PUBLIC_SUPABASE_URL ??= 'https://mock.supabase.co'
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??= 'mock-anon-key'
