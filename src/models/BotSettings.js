const supabase = require("../services/supabase");

class BotSettings {
  // Fallback to old 'bots' table if 'bot_settings' doesn't exist
  static async findByToken(token) {
    // Try new table first
    try {
      const { data, error } = await supabase
        .from("bot_settings")
        .select("*")
        .eq("tg_bot_token", token)
        .single();

      if (!error && data) {
        return data;
      }
    } catch (e) {
      // Fall through to old table
    }

    // Fallback to old 'bots' table - select only existing columns
    const { data, error } = await supabase
      .from("bots")
      .select("id, business_id, telegram_token, system_prompt, status")
      .eq("telegram_token", token)
      .single();

    if (error && error.code !== "PGRST116") throw error;

    // Map old structure to new structure
    if (data) {
      return {
        id: data.id,
        organization_id: data.business_id,
        tg_bot_token: data.telegram_token,
        admin_tg_id: null, // Will use OWNER_ID from .env
        system_prompt: data.system_prompt,
        is_active: data.status === "active",
      };
    }
    return null;
  }

  static async findActive() {
    // Try new table first
    try {
      const { data, error } = await supabase
        .from("bot_settings")
        .select("*")
        .eq("is_active", true);

      if (!error && data) {
        return data;
      }
    } catch (e) {
      // Fall through to old table
    }

    // Fallback to old 'bots' table - select only existing columns
    const { data, error } = await supabase
      .from("bots")
      .select("id, business_id, telegram_token, system_prompt, status")
      .eq("status", "active");

    if (error) throw error;

    // Map old structure to new structure
    return (data || []).map((bot) => ({
      id: bot.id,
      organization_id: bot.business_id,
      tg_bot_token: bot.telegram_token,
      admin_tg_id: null, // Will use OWNER_ID from .env
      system_prompt: bot.system_prompt,
      is_active: true,
    }));
  }

  static async updateSystemPrompt(id, prompt) {
    // Try new table first
    try {
      const { data, error } = await supabase
        .from("bot_settings")
        .update({ system_prompt: prompt })
        .eq("id", id)
        .select();

      if (!error && data) {
        return data[0];
      }
    } catch (e) {
      // Fall through to old table
    }

    // Fallback to old 'bots' table
    const { data, error } = await supabase
      .from("bots")
      .update({ system_prompt: prompt })
      .eq("id", id)
      .select();

    if (error) throw error;
    return data[0];
  }
}

module.exports = BotSettings;
