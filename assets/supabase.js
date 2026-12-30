/* TheraNah: gemeinsamer Supabase-Client.
   Einbinden in Seiten mit <script type="module">:
     import { supabase } from '../assets/supabase.js';
   URL und öffentlicher Schlüssel kommen aus .env (siehe .env.example).
   Der service_role-Schlüssel darf nie im Frontend oder im Repository landen. */
import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  throw new Error('Supabase ist nicht konfiguriert: .env mit VITE_SUPABASE_URL und VITE_SUPABASE_ANON_KEY anlegen.');
}

export const supabase = createClient(url, key);
