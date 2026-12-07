import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJycW1mbWt1b3phYXh3eXl4d3ZoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYxMDI1NzMsImV4cCI6MjExMTY3ODU3M30.QnVZ2T8eL_pwSwWDTv-qUg9bgqDWSFyhAuTvcZZ9sD4'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
