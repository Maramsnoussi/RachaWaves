import { createClient } from '@supabase/supabase-js'

// REMPLACEZ PAR VOS VRAIES CLÉS (à garder secrètes)
const SUPABASE_URL = 'https://taupbpkxhpuqpuvdjrsh.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_aNcwsGmQqBpnCvtRRyvCwA_9LbvVPYC'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// Table à créer dans Supabase SQL Editor :
/*
CREATE TABLE bookings (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  date TEXT NOT NULL,
  service TEXT NOT NULL,
  boat TEXT,
  persons TEXT,
  message TEXT,
  status TEXT DEFAULT 'new',
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE gallery (
  id SERIAL PRIMARY KEY,
  url TEXT NOT NULL,
  caption TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE services (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  desc TEXT,
  price TEXT,
  icon TEXT,
  active BOOLEAN DEFAULT true
);
*/