const { createClient } = require("@supabase/supabase-js");

// Use service_role key if available (bypasses RLS), otherwise use anon key
const supabaseKey =
  process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY;

const supabase = createClient(process.env.SUPABASE_URL, supabaseKey);

const saveBooking = async (name, phone, username) => {
  const { error } = await supabase
    .from("bookings")
    .insert({ name, phone, username });

  if (error) console.error("Ошибка сохранения:", error);
};

const getBookings = async () => {
  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) console.error("Ошибка получения:", error);
  return data;
};

module.exports = supabase;
