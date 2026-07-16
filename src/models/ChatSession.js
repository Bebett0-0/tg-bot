const supabase = require("../services/supabase");

class ChatSession {
  // Fallback to old 'conversations' table
  static async getOrCreate(organizationId, clientTgId) {
    // Try new table first
    try {
      const { data: existing } = await supabase
        .from("chat_sessions")
        .select("*")
        .eq("organization_id", organizationId)
        .eq("client_tg_id", clientTgId)
        .single();

      if (existing) return existing;

      const { data, error } = await supabase
        .from("chat_sessions")
        .insert({
          organization_id: organizationId,
          client_tg_id: clientTgId,
          status: "ai_handling",
        })
        .select();

      if (!error && data) {
        return data[0];
      }
    } catch (e) {
      // Fall through to old table
    }

    // Fallback to old 'conversations' table
    const { data: existing } = await supabase
      .from("conversations")
      .select("*")
      .eq("bot_id", organizationId)
      .eq("user_id", clientTgId)
      .single();

    if (existing) {
      return {
        id: existing.id,
        organization_id: existing.bot_id,
        client_tg_id: existing.user_id,
        status: "ai_handling",
      };
    }

    const { data, error } = await supabase
      .from("conversations")
      .insert({
        bot_id: organizationId,
        user_id: clientTgId,
        chat_id: clientTgId,
      })
      .select();

    if (error) throw error;
    return {
      id: data[0].id,
      organization_id: data[0].bot_id,
      client_tg_id: data[0].user_id,
      status: "ai_handling",
    };
  }

  static async findByStatus(organizationId, status) {
    // Try new table first
    try {
      const { data, error } = await supabase
        .from("chat_sessions")
        .select("*")
        .eq("organization_id", organizationId)
        .eq("status", status);

      if (!error && data) {
        return data;
      }
    } catch (e) {
      // Fall through to old table
    }

    // Fallback: return empty array (old table doesn't have status)
    return [];
  }
}

module.exports = ChatSession;
