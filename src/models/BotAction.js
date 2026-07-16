const supabase = require("../services/supabase");

class BotAction {
  static async create(
    botId,
    name,
    description,
    type = "command",
    handlerCode = "",
  ) {
    const { data, error } = await supabase
      .from("bot_actions")
      .insert({
        bot_id: botId,
        name,
        description,
        type,
        handler_code: handlerCode,
        enabled: true,
      })
      .select();

    if (error) throw error;
    return data[0];
  }

  static async findById(id) {
    const { data, error } = await supabase
      .from("bot_actions")
      .select("*")
      .eq("id", id)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return data || null;
  }

  static async findByName(botId, name) {
    const { data, error } = await supabase
      .from("bot_actions")
      .select("*")
      .eq("bot_id", botId)
      .eq("name", name)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return data || null;
  }

  static async getByBot(botId) {
    const { data, error } = await supabase
      .from("bot_actions")
      .select("*")
      .eq("bot_id", botId)
      .eq("enabled", true)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  }

  static async update(id, updates) {
    const { data, error } = await supabase
      .from("bot_actions")
      .update(updates)
      .eq("id", id)
      .select();

    if (error) throw error;
    return data[0];
  }

  static async toggleEnabled(id, enabled) {
    return this.update(id, { enabled });
  }

  static async delete(id) {
    const { error } = await supabase.from("bot_actions").delete().eq("id", id);

    if (error) throw error;
  }

  static async deleteByBot(botId) {
    const { error } = await supabase
      .from("bot_actions")
      .delete()
      .eq("bot_id", botId);

    if (error) throw error;
  }
}

module.exports = BotAction;
