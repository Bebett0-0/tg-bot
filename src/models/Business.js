const supabase = require("../services/supabase");
const bcrypt = require("bcryptjs");
const { generateSecureApiKey } = require("../utils/validators");

class Business {
  static async create(email, name, password) {
    const hashedPassword = await bcrypt.hash(password, 10);
    const apiKey = generateSecureApiKey(); // Безопасный API key

    const { data, error } = await supabase
      .from("businesses")
      .insert({
        email,
        name,
        password_hash: hashedPassword,
        api_key: apiKey,
      })
      .select();

    if (error) throw error;
    return data[0];
  }

  static async findByEmail(email) {
    const { data, error } = await supabase
      .from("businesses")
      .select("*")
      .eq("email", email)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return data || null;
  }

  static async findById(id) {
    const { data, error } = await supabase
      .from("businesses")
      .select("*")
      .eq("id", id)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return data || null;
  }

  static async findByApiKey(apiKey) {
    const { data, error } = await supabase
      .from("businesses")
      .select("*")
      .eq("api_key", apiKey)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return data || null;
  }

  static async verifyPassword(plainPassword, hashedPassword) {
    return bcrypt.compare(plainPassword, hashedPassword);
  }

  static async update(id, updates) {
    const { data, error } = await supabase
      .from("businesses")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select();

    if (error) throw error;
    return data[0];
  }

  static async delete(id) {
    const { error } = await supabase.from("businesses").delete().eq("id", id);

    if (error) throw error;
  }
}

module.exports = Business;
