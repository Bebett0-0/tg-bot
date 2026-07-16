const supabase = require("../services/supabase");

class Appointment {
  // Fallback to old 'bookings' table
  static async create(
    organizationId,
    clientTgId,
    clientName,
    clientPhone,
    appointmentTimestamp,
  ) {
    // Try new table first
    try {
      const { data, error } = await supabase
        .from("appointments")
        .insert({
          organization_id: organizationId,
          client_tg_id: clientTgId,
          client_name: clientName,
          client_phone: clientPhone,
          appointment_timestamp: appointmentTimestamp,
          status: "pending",
        })
        .select();

      if (!error && data) {
        return data[0];
      }
    } catch (e) {
      // Fall through to old table
    }

    // Fallback to old 'bookings' table
    const { data, error } = await supabase
      .from("bookings")
      .insert({
        name: clientName,
        phone: clientPhone,
        username: clientName,
      })
      .select();

    if (error) throw error;
    return {
      id: data[0].id,
      organization_id: organizationId,
      client_tg_id: clientTgId,
      client_name: clientName,
      client_phone: clientPhone,
      appointment_timestamp: appointmentTimestamp,
      status: "pending",
    };
  }

  static async findByOrganization(organizationId, limit = 50) {
    // Try new table first
    try {
      const { data, error } = await supabase
        .from("appointments")
        .select("*")
        .eq("organization_id", organizationId)
        .order("created_at", { ascending: false })
        .limit(limit);

      if (!error && data) {
        return data;
      }
    } catch (e) {
      // Fall through to old table
    }

    // Fallback to old 'bookings' table
    const { data, error } = await supabase
      .from("bookings")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) throw error;
    return (data || []).map((b) => ({
      id: b.id,
      organization_id: organizationId,
      client_tg_id: null,
      client_name: b.name,
      client_phone: b.phone,
      appointment_timestamp: b.created_at,
      status: "pending",
    }));
  }
}

module.exports = Appointment;
