const supabase = require("../services/supabase");

class Bot {
  static async create(businessId, telegramToken, botName, description = "") {
    const { data, error } = await supabase
      .from("bots")
      .insert({
        business_id: businessId,
        telegram_token: telegramToken,
        bot_name: botName,
        description,
        status: "inactive",
      })
      .select();

    if (error) throw error;
    return data[0];
  }

  static async findById(id) {
    const { data, error } = await supabase
      .from("bots")
      .select("*")
      .eq("id", id)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return data || null;
  }

  static async findByTelegramToken(token) {
    const { data, error } = await supabase
      .from("bots")
      .select("*")
      .eq("telegram_token", token)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return data || null;
  }

  static async findByBusinessId(businessId) {
    const { data, error } = await supabase
      .from("bots")
      .select("*")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  }

  static async update(id, updates) {
    const { data, error } = await supabase
      .from("bots")
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select();

    if (error) throw error;
    return data[0];
  }

  static async updateStatus(id, status) {
    return this.update(id, { status });
  }

  static async updateSystemPrompt(id, systemPrompt) {
    return this.update(id, { system_prompt: systemPrompt });
  }

  static async delete(id) {
    const { error } = await supabase.from("bots").delete().eq("id", id);

    if (error) throw error;
  }

  static async getFullConfig(botId) {
    const bot = await this.findById(botId);
    if (!bot) return null;

    const actions = await supabase
      .from("bot_actions")
      .select("*")
      .eq("bot_id", botId);

    const integrations = await supabase
      .from("integrations")
      .select("*")
      .eq("bot_id", botId);

    return {
      ...bot,
      actions: actions.data || [],
      integrations: integrations.data || [],
    };
  }
}

module.exports = Bot;
