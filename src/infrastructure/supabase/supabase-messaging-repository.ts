import type {
  MessageTemplate,
  MessagingRepository,
  ScheduledMessage,
  ScheduleFields,
  ScheduleKind,
} from "@/application/messaging/messaging-repository";
import { failure } from "./failure";
import type { AppSupabaseClient } from "./server-client";

export class SupabaseMessagingRepository implements MessagingRepository {
  constructor(private readonly supabase: AppSupabaseClient) {}

  async listTemplates(
    invitationId: string,
  ): Promise<readonly MessageTemplate[]> {
    const { data, error } = await this.supabase
      .from("message_templates")
      .select("id, kind, title, body, updated_at, edit_count")
      .eq("invitation_id", invitationId)
      .order("created_at");
    if (error) {
      throw failure("memuat template pesan", error.message, error);
    }
    return data.map((row) => ({
      id: row.id,
      kind: row.kind,
      title: row.title,
      body: row.body,
      updatedAt: row.updated_at,
      editCount: row.edit_count,
    }));
  }

  async createTemplate(
    invitationId: string,
    template: Pick<MessageTemplate, "kind" | "title" | "body">,
  ): Promise<void> {
    const { error } = await this.supabase
      .from("message_templates")
      .insert({ ...template, invitation_id: invitationId });
    if (error) {
      throw failure("menyimpan template pesan", error.message, error);
    }
  }

  async updateTemplate(
    invitationId: string,
    templateId: string,
    template: Pick<MessageTemplate, "title" | "body">,
  ): Promise<boolean> {
    const { data, error } = await this.supabase
      .from("message_templates")
      .update(template)
      .eq("id", templateId)
      .eq("invitation_id", invitationId)
      .select("id");
    if (error) {
      throw failure("mengubah template pesan", error.message, error);
    }
    return data.length > 0;
  }

  async deleteTemplate(
    invitationId: string,
    templateId: string,
  ): Promise<boolean> {
    const { data, error } = await this.supabase
      .from("message_templates")
      .delete()
      .eq("id", templateId)
      .eq("invitation_id", invitationId)
      .select("id");
    if (error) {
      throw failure("menghapus template pesan", error.message, error);
    }
    return data.length > 0;
  }

  async listSchedules(
    invitationId: string,
    kind: ScheduleKind,
  ): Promise<readonly ScheduledMessage[]> {
    const { data, error } = await this.supabase
      .from("scheduled_messages")
      .select("guest_id, kind, offset_days, send_time, template_key, sent_at")
      .eq("invitation_id", invitationId)
      .eq("kind", kind);
    if (error) {
      throw failure("memuat jadwal pesan", error.message, error);
    }
    return data.map((row) => ({
      guestId: row.guest_id,
      kind: row.kind,
      offsetDays: row.offset_days,
      sendTime: row.send_time.slice(0, 5),
      templateKey: row.template_key,
      sentAt: row.sent_at,
    }));
  }

  async saveSchedules(
    invitationId: string,
    kind: ScheduleKind,
    guestIds: readonly string[],
    fields: ScheduleFields,
  ): Promise<number> {
    const { data, error } = await this.supabase
      .from("scheduled_messages")
      .upsert(
        guestIds.map((guestId) => ({
          invitation_id: invitationId,
          guest_id: guestId,
          kind,
          offset_days: fields.offsetDays,
          send_time: fields.sendTime,
          template_key: fields.templateKey,
        })),
        { onConflict: "guest_id,kind" },
      )
      .select("id");
    if (error) {
      throw failure("menyimpan jadwal pesan", error.message, error);
    }
    return data.length;
  }

  async deleteSchedules(
    invitationId: string,
    kind: ScheduleKind,
    guestIds: readonly string[],
  ): Promise<number> {
    const { data, error } = await this.supabase
      .from("scheduled_messages")
      .delete()
      .eq("invitation_id", invitationId)
      .eq("kind", kind)
      .in("guest_id", [...guestIds])
      .select("id");
    if (error) {
      throw failure("menghapus jadwal pesan", error.message, error);
    }
    return data.length;
  }

  async markSent(
    invitationId: string,
    kind: ScheduleKind,
    guestId: string,
  ): Promise<boolean> {
    const { data, error } = await this.supabase
      .from("scheduled_messages")
      .update({ sent_at: new Date().toISOString() })
      .eq("invitation_id", invitationId)
      .eq("kind", kind)
      .eq("guest_id", guestId)
      .select("id");
    if (error) {
      throw failure("menandai pesan terkirim", error.message, error);
    }
    return data.length > 0;
  }
}
