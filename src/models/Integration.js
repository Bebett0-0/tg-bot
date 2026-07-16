const supabase = require("../services/supabase");

class Integration {
  static async create(botId, serviceName, apiKey, apiUrl, config = {}) {
    const { data, error } = await supabase
      .from("integrations")
      .insert({
        bot_id: botId,
        service_name: serviceName,
        api_key: apiKey,
        api_url: apiUrl,
        config,
      })
      .select();

    if (error) throw error;
    return data[0];
  }

  static async findById(id) {
    const { data, error } = await supabase
      .from("integrations")
      .select("*")
      .eq("id", id)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return data || null;
  }

  static async findByService(botId, serviceName) {
    const { data, error } = await supabase
      .from("integrations")
      .select("*")
      .eq("bot_id", botId)
      .eq("service_name", serviceName)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return data || null;
  }

  static async getByBot(botId) {
    const { data, error } = await supabase
      .from("integrations")
      .select("*")
      .eq("bot_id", botId);

    if (error) throw error;
    return data || [];
  }

  static async update(id, updates) {
    const { data, error } = await supabase
      .from("integrations")
      .update(updates)
      .eq("id", id)
      .select();

    if (error) throw error;
    return data[0];
  }

  static async delete(id) {
    const { error } = await supabase.from("integrations").delete().eq("id", id);

    if (error) throw error;
  }

  static async deleteByBot(botId) {
    const { error } = await supabase
      .from("integrations")
      .delete()
      .eq("bot_id", botId);

    if (error) throw error;
  }
}

module.exports = Integration;
