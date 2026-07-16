const supabase = require("../services/supabase");

class Conversation {
  static async getOrCreate(botId, userId, chatId) {
    // Ищем существующую
    const { data: existing, error: searchError } = await supabase
      .from("conversations")
      .select("*")
      .eq("bot_id", botId)
      .eq("user_id", userId)
      .eq("chat_id", chatId)
      .single();

    if (existing) return existing;

    // Создаём новую
    const { data, error } = await supabase
      .from("conversations")
      .insert({
        bot_id: botId,
        user_id: userId,
        chat_id: chatId,
      })
      .select();

    if (error) throw error;
    return data[0];
  }

  static async findById(id) {
    const { data, error } = await supabase
      .from("conversations")
      .select("*")
      .eq("id", id)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return data || null;
  }

  static async findByBotAndUser(botId, userId, chatId) {
    const { data, error } = await supabase
      .from("conversations")
      .select("*")
      .eq("bot_id", botId)
      .eq("user_id", userId)
      .eq("chat_id", chatId)
      .single();

    if (error && error.code !== "PGRST116") throw error;
    return data || null;
  }

  static async getConversationsByBot(botId) {
    const { data, error } = await supabase
      .from("conversations")
      .select("*")
      .eq("bot_id", botId)
      .order("created_at", { ascending: false });

    if (error) throw error;
    return data || [];
  }

  static async addMessage(conversationId, role, content) {
    const { data, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        role,
        content,
      })
      .select();

    if (error) throw error;
    return data[0];
  }

  static async getMessages(conversationId, limit = 50) {
    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })
      .limit(limit);

    if (error) throw error;
    return data || [];
  }

  static async getHistory(conversationId) {
    const messages = await this.getMessages(conversationId);
    return messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));
  }

  static async deleteConversation(id) {
    const { error } = await supabase
      .from("conversations")
      .delete()
      .eq("id", id);

    if (error) throw error;
  }
}

module.exports = Conversation;
