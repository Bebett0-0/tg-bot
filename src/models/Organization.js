const supabase = require("../services/supabase");

class Organization {
  static async create(name) {
    const { data, error } = await supabase
      .from("organizations")
      .insert({ name })
      .select();

    if (error) throw error;
    return data[0];
  }

  static async findById(id) {
    const { data, error } = await supabase
      .from("organizations")
      .select("*")
      .eq("id", id)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return data || null;
  }

  static async findAll() {
    const { data, error } = await supabase.from("organizations").select("*");

    if (error) throw error;
    return data || [];
  }
}

module.exports = Organization;
