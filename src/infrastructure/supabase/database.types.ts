
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "blast_logs": {
                  Row: {
                    "error_message": string | null,"guest_id": string | null,"id": string,"invitation_id": string,"provider": string,"provider_message_id": string | null,"sent_at": string,"status": Database["public"]['Enums']["delivery_status"]
                  }
                  ComputedFields: never
                  Insert: {
                    "error_message"?: string | null,"guest_id"?: string | null,"id"?: string,"invitation_id": string,"provider": string,"provider_message_id"?: string | null,"sent_at"?: string,"status": Database["public"]['Enums']["delivery_status"]
                  }
                  Update: {
                    "error_message"?: string | null,"guest_id"?: string | null,"id"?: string,"invitation_id"?: string,"provider"?: string,"provider_message_id"?: string | null,"sent_at"?: string,"status"?: Database["public"]['Enums']["delivery_status"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "blast_logs_guest_fkey"
      columns: ["guest_id","invitation_id"]
isOneToOne: false
      referencedRelation: "guests"
      referencedColumns: ["id","invitation_id"]
    },{
      foreignKeyName: "blast_logs_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"guest_groups": {
                  Row: {
                    "created_at": string,"description": string | null,"event_titles": (string)[] | null,"id": string,"invitation_id": string,"name": string,"primary_event_title": string | null,"rsvp_settings": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"event_titles"?: (string)[] | null,"id"?: string,"invitation_id": string,"name": string,"primary_event_title"?: string | null,"rsvp_settings"?: NonNullable<Json>
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"event_titles"?: (string)[] | null,"id"?: string,"invitation_id"?: string,"name"?: string,"primary_event_title"?: string | null,"rsvp_settings"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "guest_groups_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"guest_wishes": {
                  Row: {
                    "created_at": string,"guest_id": string,"id": string,"invitation_id": string,"is_published": boolean,"message": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"guest_id": string,"id"?: string,"invitation_id": string,"is_published"?: boolean,"message": string
                  }
                  Update: {
                    "created_at"?: string,"guest_id"?: string,"id"?: string,"invitation_id"?: string,"is_published"?: boolean,"message"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guest_wishes_guest_fkey"
      columns: ["guest_id","invitation_id"]
isOneToOne: false
      referencedRelation: "guests"
      referencedColumns: ["id","invitation_id"]
    }
                  ]
                },"guests": {
                  Row: {
                    "access_token": string,"category": Database["public"]['Enums']["guest_category"],"created_at": string,"description": string | null,"email": string | null,"event_titles": (string)[] | null,"first_opened_at": string | null,"group_name": string | null,"id": string,"invitation_id": string,"invitation_sent_at": string | null,"last_opened_at": string | null,"name": string,"open_count": number,"phone_number": string | null,"rsvp_at": string | null,"rsvp_events": (string)[],"rsvp_pax": number | null,"rsvp_status": Database["public"]['Enums']["rsvp_status"] | null,"self_registered": boolean,"sort_code": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "access_token"?: string,"category"?: Database["public"]['Enums']["guest_category"],"created_at"?: string,"description"?: string | null,"email"?: string | null,"event_titles"?: (string)[] | null,"first_opened_at"?: string | null,"group_name"?: string | null,"id"?: string,"invitation_id": string,"invitation_sent_at"?: string | null,"last_opened_at"?: string | null,"name": string,"open_count"?: number,"phone_number"?: string | null,"rsvp_at"?: string | null,"rsvp_events"?: (string)[],"rsvp_pax"?: number | null,"rsvp_status"?: Database["public"]['Enums']["rsvp_status"] | null,"self_registered"?: boolean,"sort_code"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "access_token"?: string,"category"?: Database["public"]['Enums']["guest_category"],"created_at"?: string,"description"?: string | null,"email"?: string | null,"event_titles"?: (string)[] | null,"first_opened_at"?: string | null,"group_name"?: string | null,"id"?: string,"invitation_id"?: string,"invitation_sent_at"?: string | null,"last_opened_at"?: string | null,"name"?: string,"open_count"?: number,"phone_number"?: string | null,"rsvp_at"?: string | null,"rsvp_events"?: (string)[],"rsvp_pax"?: number | null,"rsvp_status"?: Database["public"]['Enums']["rsvp_status"] | null,"self_registered"?: boolean,"sort_code"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guests_group_fkey"
      columns: ["invitation_id","group_name"]
isOneToOne: false
      referencedRelation: "guest_groups"
      referencedColumns: ["invitation_id","name"]
    },{
      foreignKeyName: "guests_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"invitations": {
                  Row: {
                    "active_until": string | null,"approved_at": string | null,"brief": Json | null,"brief_submitted_at": string | null,"countdown_enabled": boolean,"cover_title": string | null,"created_at": string,"draft_layout": NonNullable<Json>,"id": string,"last_edited_by": string | null,"link_mode": Database["public"]['Enums']["link_mode"],"music_path": string | null,"order_id": string,"owner_id": string,"production_status": Database["public"]['Enums']["invitation_production"],"published_at": string | null,"published_layout": Json | null,"review_requested_at": string | null,"revision_note": string | null,"share_message": string | null,"slug": string,"status": Database["public"]['Enums']["invitation_status"],"theme_id": string | null,"updated_at": string,"wishes_moderated": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "active_until"?: string | null,"approved_at"?: string | null,"brief"?: Json | null,"brief_submitted_at"?: string | null,"countdown_enabled"?: boolean,"cover_title"?: never,"created_at"?: string,"draft_layout"?: NonNullable<Json>,"id"?: string,"last_edited_by"?: string | null,"link_mode": Database["public"]['Enums']["link_mode"],"music_path"?: string | null,"order_id": string,"owner_id": string,"production_status"?: Database["public"]['Enums']["invitation_production"],"published_at"?: string | null,"published_layout"?: Json | null,"review_requested_at"?: string | null,"revision_note"?: string | null,"share_message"?: string | null,"slug": string,"status"?: Database["public"]['Enums']["invitation_status"],"theme_id"?: string | null,"updated_at"?: string,"wishes_moderated"?: boolean
                  }
                  Update: {
                    "active_until"?: string | null,"approved_at"?: string | null,"brief"?: Json | null,"brief_submitted_at"?: string | null,"countdown_enabled"?: boolean,"cover_title"?: never,"created_at"?: string,"draft_layout"?: NonNullable<Json>,"id"?: string,"last_edited_by"?: string | null,"link_mode"?: Database["public"]['Enums']["link_mode"],"music_path"?: string | null,"order_id"?: string,"owner_id"?: string,"production_status"?: Database["public"]['Enums']["invitation_production"],"published_at"?: string | null,"published_layout"?: Json | null,"review_requested_at"?: string | null,"revision_note"?: string | null,"share_message"?: string | null,"slug"?: string,"status"?: Database["public"]['Enums']["invitation_status"],"theme_id"?: string | null,"updated_at"?: string,"wishes_moderated"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "invitations_last_edited_by_fkey"
      columns: ["last_edited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "invitations_order_owner_fkey"
      columns: ["order_id","owner_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id","customer_id"]
    },{
      foreignKeyName: "invitations_theme_id_fkey"
      columns: ["theme_id"]
isOneToOne: false
      referencedRelation: "library_items"
      referencedColumns: ["id"]
    }
                  ]
                },"library_items": {
                  Row: {
                    "available_to_customers": boolean,"code": string,"created_at": string,"created_by": string | null,"default_props": NonNullable<Json>,"id": string,"is_active": boolean,"is_advanced_media": boolean,"kind": Database["public"]['Enums']["library_item_kind"],"layout_template": Json | null,"name": string,"props_schema": NonNullable<Json>,"schema_version": number,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "available_to_customers"?: boolean,"code": string,"created_at"?: string,"created_by"?: string | null,"default_props"?: NonNullable<Json>,"id"?: string,"is_active"?: boolean,"is_advanced_media"?: boolean,"kind": Database["public"]['Enums']["library_item_kind"],"layout_template"?: Json | null,"name": string,"props_schema"?: NonNullable<Json>,"schema_version"?: number,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "available_to_customers"?: boolean,"code"?: string,"created_at"?: string,"created_by"?: string | null,"default_props"?: NonNullable<Json>,"id"?: string,"is_active"?: boolean,"is_advanced_media"?: boolean,"kind"?: Database["public"]['Enums']["library_item_kind"],"layout_template"?: Json | null,"name"?: string,"props_schema"?: NonNullable<Json>,"schema_version"?: number,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "library_items_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"message_templates": {
                  Row: {
                    "body": string,"created_at": string,"edit_count": number,"id": string,"invitation_id": string,"kind": Database["public"]['Enums']["message_template_kind"],"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"created_at"?: string,"edit_count"?: number,"id"?: string,"invitation_id": string,"kind": Database["public"]['Enums']["message_template_kind"],"title": string,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"created_at"?: string,"edit_count"?: number,"id"?: string,"invitation_id"?: string,"kind"?: Database["public"]['Enums']["message_template_kind"],"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "message_templates_invitation_id_fkey"
      columns: ["invitation_id"]
isOneToOne: false
      referencedRelation: "invitations"
      referencedColumns: ["id"]
    }
                  ]
                },"order_addons": {
                  Row: {
                    "blast_amount": number | null,"created_at": string,"customization_notes": string | null,"id": string,"order_id": string,"price_idr": number,"type": Database["public"]['Enums']["order_addon_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "blast_amount"?: number | null,"created_at"?: string,"customization_notes"?: string | null,"id"?: string,"order_id": string,"price_idr": number,"type": Database["public"]['Enums']["order_addon_type"]
                  }
                  Update: {
                    "blast_amount"?: number | null,"created_at"?: string,"customization_notes"?: string | null,"id"?: string,"order_id"?: string,"price_idr"?: number,"type"?: Database["public"]['Enums']["order_addon_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_addons_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "created_at": string,"created_by": string,"customer_id": string,"id": string,"package_id": string,"payment_proof_path": string | null,"proof_submitted_at": string | null,"status": Database["public"]['Enums']["order_status"],"theme_code": string | null,"total_blast_quota": number,"total_price_idr": number,"unique_code": number | null,"updated_at": string,"verified_at": string | null,"verified_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"created_by": string,"customer_id": string,"id"?: string,"package_id": string,"payment_proof_path"?: string | null,"proof_submitted_at"?: string | null,"status"?: Database["public"]['Enums']["order_status"],"theme_code"?: string | null,"total_blast_quota": number,"total_price_idr": number,"unique_code"?: number | null,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"created_by"?: string,"customer_id"?: string,"id"?: string,"package_id"?: string,"payment_proof_path"?: string | null,"proof_submitted_at"?: string | null,"status"?: Database["public"]['Enums']["order_status"],"theme_code"?: string | null,"total_blast_quota"?: number,"total_price_idr"?: number,"unique_code"?: number | null,"updated_at"?: string,"verified_at"?: string | null,"verified_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_package_id_fkey"
      columns: ["package_id"]
isOneToOne: false
      referencedRelation: "packages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_verified_by_fkey"
      columns: ["verified_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"packages": {
                  Row: {
                    "active_months": number | null,"blast_quota": number,"code": string,"created_at": string,"feature_keys": (string)[],"id": string,"includes_advanced_media": boolean,"includes_countdown": boolean,"includes_full_editor": boolean,"includes_full_motion": boolean,"includes_photos": boolean,"invitation_kind": Database["public"]['Enums']["invitation_kind"],"is_active": boolean,"link_mode": Database["public"]['Enums']["link_mode"],"max_photos": number | null,"name": string,"note": string | null,"price_from": boolean,"price_idr": number,"price_max_idr": number | null,"self_checkout": boolean,"sort_order": number,"tier": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active_months"?: number | null,"blast_quota": number,"code": string,"created_at"?: string,"feature_keys"?: (string)[],"id"?: string,"includes_advanced_media"?: boolean,"includes_countdown"?: boolean,"includes_full_editor"?: boolean,"includes_full_motion"?: boolean,"includes_photos"?: boolean,"invitation_kind": Database["public"]['Enums']["invitation_kind"],"is_active"?: boolean,"link_mode": Database["public"]['Enums']["link_mode"],"max_photos"?: number | null,"name": string,"note"?: string | null,"price_from"?: boolean,"price_idr": number,"price_max_idr"?: number | null,"self_checkout"?: boolean,"sort_order"?: number,"tier"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "active_months"?: number | null,"blast_quota"?: number,"code"?: string,"created_at"?: string,"feature_keys"?: (string)[],"id"?: string,"includes_advanced_media"?: boolean,"includes_countdown"?: boolean,"includes_full_editor"?: boolean,"includes_full_motion"?: boolean,"includes_photos"?: boolean,"invitation_kind"?: Database["public"]['Enums']["invitation_kind"],"is_active"?: boolean,"link_mode"?: Database["public"]['Enums']["link_mode"],"max_photos"?: number | null,"name"?: string,"note"?: string | null,"price_from"?: boolean,"price_idr"?: number,"price_max_idr"?: number | null,"self_checkout"?: boolean,"sort_order"?: number,"tier"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"email": string,"full_name": string,"id": string,"phone_number": string | null,"role": Database["public"]['Enums']["app_role"],"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"email": string,"full_name"?: string,"id": string,"phone_number"?: string | null,"role"?: Database["public"]['Enums']["app_role"],"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"email"?: string,"full_name"?: string,"id"?: string,"phone_number"?: string | null,"role"?: Database["public"]['Enums']["app_role"],"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"scheduled_messages": {
                  Row: {
                    "created_at": string,"guest_id": string,"id": string,"invitation_id": string,"kind": Database["public"]['Enums']["scheduled_message_kind"],"offset_days": number,"send_time": string,"sent_at": string | null,"template_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"guest_id": string,"id"?: string,"invitation_id": string,"kind": Database["public"]['Enums']["scheduled_message_kind"],"offset_days": number,"send_time": string,"sent_at"?: string | null,"template_key": string
                  }
                  Update: {
                    "created_at"?: string,"guest_id"?: string,"id"?: string,"invitation_id"?: string,"kind"?: Database["public"]['Enums']["scheduled_message_kind"],"offset_days"?: number,"send_time"?: string,"sent_at"?: string | null,"template_key"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "scheduled_messages_guest_fkey"
      columns: ["guest_id","invitation_id"]
isOneToOne: false
      referencedRelation: "guests"
      referencedColumns: ["id","invitation_id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_overview":
{ Args: Record<PropertyKey, never>; Returns: {
              "customers": number,"order_counts": Json,"orders_this_month": number,"production_counts": Json,"published_invitations": number,"revenue_this_month": number
            }[]
                           },
"create_order":
{ Args: { "p_addons"?: Json,"p_customer_id": string,"p_package_id": string,"p_total_blast_quota": number,"p_total_price_idr": number }; Returns: string
                           },
"create_own_order":
{ Args: { "p_package_id": string }; Returns: string
                           },
"custom_access_token_hook":
{ Args: { "event": Json }; Returns: Json
                           },
"get_invitation_guest":
{ Args: { "p_access_token": string,"p_slug": string }; Returns: {
              "event_titles": (string)[],"guest_name": string,"rsvp_events": (string)[],"rsvp_pax": number,"rsvp_status": Database["public"]['Enums']["rsvp_status"]
            }[]
                           },
"get_published_invitation":
{ Args: { "p_slug": string }; Returns: {
              "active_until": string,"countdown_enabled": boolean,"id": string,"link_mode": Database["public"]['Enums']["link_mode"],"music_path": string,"published_at": string,"published_layout": Json,"slug": string
            }[]
                           },
"invitation_rsvp_summary":
{ Args: { "p_invitation_id": string }; Returns: {
              "attending": number,"events": Json,"extra_pax": number,"not_attending": number,"opened": number,"total": number
            }[]
                           },
"list_guest_groups":
{ Args: { "p_invitation_id": string }; Returns: {
              "attending": number,"description": string,"event_titles": (string)[],"group_name": string,"guest_count": number,"id": string,"not_attending": number,"primary_event_title": string,"rsvp_settings": Json
            }[]
                           },
"list_invitation_wishes":
{ Args: { "p_invitation_id": string }; Returns: {
              "created_at": string,"guest_name": string,"message": string
            }[]
                           },
"order_status_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "status": Database["public"]['Enums']["order_status"],"total": number
            }[]
                           },
"production_status_counts":
{ Args: Record<PropertyKey, never>; Returns: {
              "status": Database["public"]['Enums']["invitation_production"],"total": number
            }[]
                           },
"record_guest_open":
{ Args: { "p_access_token": string }; Returns: undefined
                           },
"save_invitation_brief":
{ Args: { "p_brief": Json,"p_invitation_id": string }; Returns: undefined
                           },
"save_my_invitation_brief":
{ Args: { "p_brief": Json,"p_invitation_id": string }; Returns: undefined
                           },
"set_invitation_music":
{ Args: { "p_invitation_id": string,"p_music_path"?: string }; Returns: undefined
                           },
"set_order_status":
{ Args: { "p_order_id": string,"p_status": Database["public"]['Enums']["order_status"] }; Returns: undefined
                           },
"submit_my_payment_proof":
{ Args: { "p_order_id": string,"p_proof_path": string }; Returns: undefined
                           },
"submit_rsvp":
{ Args: { "p_access_token": string,"p_events"?: (string)[],"p_pax": number,"p_status": Database["public"]['Enums']["rsvp_status"] }; Returns: boolean
                           },
"submit_shared_rsvp":
{ Args: { "p_events"?: (string)[],"p_name": string,"p_pax": number,"p_slug": string,"p_status": Database["public"]['Enums']["rsvp_status"] }; Returns: boolean
                           },
"submit_shared_wish":
{ Args: { "p_message": string,"p_name": string,"p_slug": string }; Returns: string
                           },
"submit_wish":
{ Args: { "p_access_token": string,"p_message": string }; Returns: string
                           }
          }
          Enums: {
            "app_role": "customer"|"admin","delivery_status": "pending"|"sent"|"failed","guest_category": "regular"|"vip"|"vvip","invitation_kind": "static"|"photo_web"|"custom","invitation_production": "awaiting_brief"|"in_production"|"awaiting_approval"|"revision_requested"|"approved","invitation_status": "draft"|"active"|"archived","library_item_kind": "component"|"theme","link_mode": "public"|"per_guest","message_template_kind": "invitation"|"reminder"|"thank_you","order_addon_type": "blast_quota"|"customization","order_status": "awaiting_payment"|"awaiting_verification"|"paid"|"in_progress"|"completed","rsvp_status": "attending"|"not_attending","scheduled_message_kind": "reminder"|"thank_you"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "app_role": ["customer", "admin"],"delivery_status": ["pending", "sent", "failed"],"guest_category": ["regular", "vip", "vvip"],"invitation_kind": ["static", "photo_web", "custom"],"invitation_production": ["awaiting_brief", "in_production", "awaiting_approval", "revision_requested", "approved"],"invitation_status": ["draft", "active", "archived"],"library_item_kind": ["component", "theme"],"link_mode": ["public", "per_guest"],"message_template_kind": ["invitation", "reminder", "thank_you"],"order_addon_type": ["blast_quota", "customization"],"order_status": ["awaiting_payment", "awaiting_verification", "paid", "in_progress", "completed"],"rsvp_status": ["attending", "not_attending"],"scheduled_message_kind": ["reminder", "thank_you"]
          }
        }
} as const
