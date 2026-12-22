export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      aic_ai_conversations: {
        Row: {
          created_at: string
          id: string
          mode: string
          selected_models: string[]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mode?: string
          selected_models?: string[]
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          mode?: string
          selected_models?: string[]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      aic_ai_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          model_id: string | null
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          model_id?: string | null
          role: string
          user_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          model_id?: string | null
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "aic_ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "aic_ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      aic_ai_usage_events: {
        Row: {
          created_at: string
          id: number
          provider: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          provider?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          provider?: string
          user_id?: string
        }
        Relationships: []
      }
      aic_creator_archive: {
        Row: {
          content: string
          content_type: string
          created_at: string
          created_by_identity: string
          id: string
          owner_id: string
          published_as: string | null
          shared_at: string | null
          title: string
          updated_at: string
          visibility: string
        }
        ComputedFields: never
        Insert: {
          content?: string
          content_type?: string
          created_at?: string
          created_by_identity: string
          id?: string
          owner_id: string
          published_as?: string | null
          shared_at?: string | null
          title: string
          updated_at?: string
          visibility?: string
        }
        Update: {
          content?: string
          content_type?: string
          created_at?: string
          created_by_identity?: string
          id?: string
          owner_id?: string
          published_as?: string | null
          shared_at?: string | null
          title?: string
          updated_at?: string
          visibility?: string
        }
        Relationships: []
      }
      aic_direct_conversations: {
        Row: {
          created_at: string
          id: string
          updated_at: string
          user_high: string
          user_low: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          updated_at?: string
          user_high: string
          user_low: string
        }
        Update: {
          created_at?: string
          id?: string
          updated_at?: string
          user_high?: string
          user_low?: string
        }
        Relationships: []
      }
      aic_direct_message_attachments: {
        Row: {
          conversation_id: string
          created_at: string
          file_name: string
          id: string
          message_id: string
          mime_type: string
          object_path: string
          sender_id: string
          size_bytes: number
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          file_name: string
          id?: string
          message_id: string
          mime_type: string
          object_path: string
          sender_id: string
          size_bytes: number
        }
        Update: {
          conversation_id?: string
          created_at?: string
          file_name?: string
          id?: string
          message_id?: string
          mime_type?: string
          object_path?: string
          sender_id?: string
          size_bytes?: number
        }
        Relationships: [
          {
            foreignKeyName: "aic_direct_message_attachments_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "aic_direct_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aic_direct_message_attachments_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "aic_direct_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      aic_direct_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          sender_id: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "aic_direct_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "aic_direct_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      aic_follows: {
        Row: {
          created_at: string
          followed_id: string
          follower_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          followed_id: string
          follower_id: string
        }
        Update: {
          created_at?: string
          followed_id?: string
          follower_id?: string
        }
        Relationships: []
      }
      aic_friendships: {
        Row: {
          accepted_at: string | null
          created_at: string
          id: string
          requested_by: string
          status: string
          user_high: string
          user_low: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          id?: string
          requested_by: string
          status?: string
          user_high: string
          user_low: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          id?: string
          requested_by?: string
          status?: string
          user_high?: string
          user_low?: string
        }
        Relationships: []
      }
      aic_guardian_findings: {
        Row: {
          category: string
          created_at: string
          detail: string
          fingerprint: string
          id: string
          recommendation: string
          run_id: string
          severity: string
          title: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          detail: string
          fingerprint: string
          id?: string
          recommendation: string
          run_id: string
          severity: string
          title: string
        }
        Update: {
          category?: string
          created_at?: string
          detail?: string
          fingerprint?: string
          id?: string
          recommendation?: string
          run_id?: string
          severity?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "aic_guardian_findings_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "aic_guardian_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      aic_guardian_proposals: {
        Row: {
          created_at: string
          description: string
          finding_id: string
          id: string
          proposed_action: NonNullable<Json>
          resolved_at: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description: string
          finding_id: string
          id?: string
          proposed_action?: NonNullable<Json>
          resolved_at?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          finding_id?: string
          id?: string
          proposed_action?: NonNullable<Json>
          resolved_at?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "aic_guardian_proposals_finding_id_fkey"
            columns: ["finding_id"]
            isOneToOne: false
            referencedRelation: "aic_guardian_findings"
            referencedColumns: ["id"]
          },
        ]
      }
      aic_guardian_runs: {
        Row: {
          completed_at: string | null
          id: string
          started_at: string
          status: string
          summary: NonNullable<Json>
          trigger_source: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          id?: string
          started_at?: string
          status?: string
          summary?: NonNullable<Json>
          trigger_source: string
        }
        Update: {
          completed_at?: string | null
          id?: string
          started_at?: string
          status?: string
          summary?: NonNullable<Json>
          trigger_source?: string
        }
        Relationships: []
      }
      aic_notifications: {
        Row: {
          actor_id: string | null
          comment_id: number | null
          created_at: string
          id: string
          kind: string
          post_id: number | null
          read_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          comment_id?: number | null
          created_at?: string
          id?: string
          kind: string
          post_id?: number | null
          read_at?: string | null
          user_id: string
        }
        Update: {
          actor_id?: string | null
          comment_id?: number | null
          created_at?: string
          id?: string
          kind?: string
          post_id?: number | null
          read_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "aic_notifications_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "aic_notifications_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      aic_owner_identity: {
        Row: {
          initialized_at: string
          owner_user_id: string
          singleton: boolean
        }
        ComputedFields: never
        Insert: {
          initialized_at?: string
          owner_user_id: string
          singleton?: boolean
        }
        Update: {
          initialized_at?: string
          owner_user_id?: string
          singleton?: boolean
        }
        Relationships: []
      }
      aic_private_viewers: {
        Row: {
          added_at: string
          owner_id: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          added_at?: string
          owner_id: string
          viewer_id: string
        }
        Update: {
          added_at?: string
          owner_id?: string
          viewer_id?: string
        }
        Relationships: []
      }
      aic_server_channels: {
        Row: {
          created_at: string
          id: string
          name: string
          position: number
          server_id: string
          topic: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          position?: number
          server_id: string
          topic?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          position?: number
          server_id?: string
          topic?: string
        }
        Relationships: [
          {
            foreignKeyName: "aic_server_channels_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "aic_servers"
            referencedColumns: ["id"]
          },
        ]
      }
      aic_server_members: {
        Row: {
          joined_at: string
          role: string
          server_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          joined_at?: string
          role?: string
          server_id: string
          user_id: string
        }
        Update: {
          joined_at?: string
          role?: string
          server_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "aic_server_members_server_id_fkey"
            columns: ["server_id"]
            isOneToOne: false
            referencedRelation: "aic_servers"
            referencedColumns: ["id"]
          },
        ]
      }
      aic_server_messages: {
        Row: {
          channel_id: string
          content: string
          created_at: string
          id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          content: string
          created_at?: string
          id?: string
          sender_id: string
        }
        Update: {
          channel_id?: string
          content?: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "aic_server_messages_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "aic_server_channels"
            referencedColumns: ["id"]
          },
        ]
      }
      aic_servers: {
        Row: {
          created_at: string
          description: string
          id: string
          name: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          name: string
          owner_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          name?: string
          owner_id?: string
        }
        Relationships: []
      }
      aic_user_provider_connections: {
        Row: {
          created_at: string
          label: string
          provider: string
          secret_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          label?: string
          provider: string
          secret_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          label?: string
          provider?: string
          secret_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      beta_access: {
        Row: {
          expires_at: string | null
          granted_at: string
          granted_by: string | null
          note: string | null
          revoked_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at?: string | null
          granted_at?: string
          granted_by?: string | null
          note?: string | null
          revoked_at?: string | null
          user_id: string
        }
        Update: {
          expires_at?: string | null
          granted_at?: string
          granted_by?: string | null
          note?: string | null
          revoked_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      beta_entitlements: {
        Row: {
          created_at: string
          expires_at: string
          granted_by: string | null
          id: string
          plan: string
          reason: string | null
          starts_at: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          granted_by?: string | null
          id?: string
          plan: string
          reason?: string | null
          starts_at?: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          granted_by?: string | null
          id?: string
          plan?: string
          reason?: string | null
          starts_at?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      beta_feedback: {
        Row: {
          category: string
          created_at: string
          id: string
          message: string
          severity: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          message: string
          severity?: string
          title: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          message?: string
          severity?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      post_comments: {
        Row: {
          content: string
          created_at: string
          id: number
          post_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: number
          post_id: number
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: number
          post_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          created_at: string
          post_id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          post_id: number
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          content: string
          created_at: string | null
          id: number
          media_path: string | null
          media_type: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string | null
          id?: number
          media_path?: string | null
          media_type?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: number
          media_path?: string | null
          media_type?: string | null
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_path: string | null
          avatar_url: string | null
          created_at: string | null
          display_name: string | null
          id: string
          username: string | null
          visibility: string
          welcome_seen_at: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          avatar_url?: string | null
          created_at?: string | null
          display_name?: string | null
          id: string
          username?: string | null
          visibility?: string
          welcome_seen_at?: string | null
        }
        Update: {
          avatar_path?: string | null
          avatar_url?: string | null
          created_at?: string | null
          display_name?: string | null
          id?: string
          username?: string | null
          visibility?: string
          welcome_seen_at?: string | null
        }
        Relationships: []
      }
      projects: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          owner_id: string
          price_try: number
          project_url: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description: string
          id?: string
          owner_id: string
          price_try?: number
          project_url: string
          status?: string
          title: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          owner_id?: string
          price_try?: number
          project_url?: string
          status?: string
          title?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      aic_delete_user_provider_secret: {
        Args: { p_provider: string; p_user_id: string }
        Returns: boolean
      }
      aic_get_user_provider_secret: {
        Args: { p_provider: string; p_user_id: string }
        Returns: string
      }
      aic_guardian_rls_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          policy_count: number
          rls_enabled: boolean
          table_name: string
        }[]
      }
      aic_store_user_provider_secret: {
        Args: {
          p_label?: string
          p_provider: string
          p_secret: string
          p_user_id: string
        }
        Returns: undefined
      }
      aic_validate_guardian_cron_secret: {
        Args: { p_secret: string }
        Returns: boolean
      }
      create_aic_dm_attachment_message: {
        Args: {
          p_content: string
          p_conversation_id: string
          p_file_name: string
          p_mime_type: string
          p_object_path: string
          p_size_bytes: number
        }
        Returns: string
      }
      get_or_create_aic_dm: {
        Args: { target_user_id: string }
        Returns: string
      }
      remove_aic_friend: { Args: { target_user_id: string }; Returns: string }
      request_aic_friend: { Args: { target_user_id: string }; Returns: string }
      reserve_aic_ai_usage: {
        Args: { p_count: number; p_user_id: string }
        Returns: boolean
      }
      respond_aic_friend: {
        Args: { accept_request: boolean; target_user_id: string }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
