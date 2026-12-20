import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

const supabaseUrl = 'https://kalzqjiyussfrpcihkhj.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImthbHpxaml5dXNzZnJwY2loa2hqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3NTU4MjUsImV4cCI6MjExMzMzMTgyNX0.Ri6-Pmxd-6HM-DzSCDA_70n0nri9dkH1fLlRDCQtoTE';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
