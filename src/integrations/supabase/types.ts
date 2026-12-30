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
    PostgrestVersion: "14.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      error_log: {
        Row: {
          action: string | null
          app_version: string | null
          created_at: string
          fixed_at: string | null
          homegame_id: string | null
          id: string
          kind: string
          message: string
          page: string | null
          stack: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action?: string | null
          app_version?: string | null
          created_at?: string
          fixed_at?: string | null
          homegame_id?: string | null
          id?: string
          kind: string
          message: string
          page?: string | null
          stack?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string | null
          app_version?: string | null
          created_at?: string
          fixed_at?: string | null
          homegame_id?: string | null
          id?: string
          kind?: string
          message?: string
          page?: string | null
          stack?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "error_log_homegame_id_fkey"
            columns: ["homegame_id"]
            isOneToOne: false
            referencedRelation: "homegames"
            referencedColumns: ["id"]
          },
        ]
      }
      homegame_members: {
        Row: {
          created_at: string
          homegame_id: string
          id: string
          role: Database["public"]["Enums"]["homegame_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          homegame_id: string
          id?: string
          role?: Database["public"]["Enums"]["homegame_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          homegame_id?: string
          id?: string
          role?: Database["public"]["Enums"]["homegame_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "homegame_members_homegame_id_fkey"
            columns: ["homegame_id"]
            isOneToOne: false
            referencedRelation: "homegames"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "homegame_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      homegames: {
        Row: {
          created_at: string
          currency: string
          disabled_badges: string[] | null
          icon_id: string | null
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          currency?: string
          disabled_badges?: string[] | null
          icon_id?: string | null
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          currency?: string
          disabled_badges?: string[] | null
          icon_id?: string | null
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      invite_codes: {
        Row: {
          code: string
          created_at: string
          created_by: string
          expires_at: string | null
          homegame_id: string
          id: string
          is_active: boolean
          max_uses: number | null
          uses_count: number
        }
        Insert: {
          code: string
          created_at?: string
          created_by: string
          expires_at?: string | null
          homegame_id: string
          id?: string
          is_active?: boolean
          max_uses?: number | null
          uses_count?: number
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string
          expires_at?: string | null
          homegame_id?: string
          id?: string
          is_active?: boolean
          max_uses?: number | null
          uses_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "invite_codes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invite_codes_homegame_id_fkey"
            columns: ["homegame_id"]
            isOneToOne: false
            referencedRelation: "homegames"
            referencedColumns: ["id"]
          },
        ]
      }
      live_sessions: {
        Row: {
          created_at: string
          default_buy_in: number
          homegame_id: string
          id: string
          notes: string | null
          payments: Json
          players: Json
          started_at: string
          started_by: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          default_buy_in?: number
          homegame_id: string
          id?: string
          notes?: string | null
          payments?: Json
          players?: Json
          started_at?: string
          started_by?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_buy_in?: number
          homegame_id?: string
          id?: string
          notes?: string | null
          payments?: Json
          players?: Json
          started_at?: string
          started_by?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_sessions_homegame_id_fkey"
            columns: ["homegame_id"]
            isOneToOne: false
            referencedRelation: "homegames"
            referencedColumns: ["id"]
          },
        ]
      }
      oneoff_games: {
        Row: {
          created_at: string
          currency: string
          id: string
          label: string | null
          notes: string | null
          payments: Json
          played_on: string
          players: Json
          transfers: Json
          user_id: string
        }
        Insert: {
          created_at?: string
          currency: string
          id?: string
          label?: string | null
          notes?: string | null
          payments?: Json
          played_on: string
          players: Json
          transfers: Json
          user_id?: string
        }
        Update: {
          created_at?: string
          currency?: string
          id?: string
          label?: string | null
          notes?: string | null
          payments?: Json
          played_on?: string
          players?: Json
          transfers?: Json
          user_id?: string
        }
        Relationships: []
      }
      player_claim_requests: {
        Row: {
          created_at: string
          id: string
          player_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["claim_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          player_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["claim_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          player_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["claim_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_claim_requests_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_claim_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_claim_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      players: {
        Row: {
          chip: string | null
          created_at: string
          homegame_id: string
          id: string
          is_active: boolean
          name: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          chip?: string | null
          created_at?: string
          homegame_id: string
          id?: string
          is_active?: boolean
          name: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          chip?: string | null
          created_at?: string
          homegame_id?: string
          id?: string
          is_active?: boolean
          name?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "players_homegame_id_fkey"
            columns: ["homegame_id"]
            isOneToOne: false
            referencedRelation: "homegames"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "players_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          discriminator: number
          display_name: string | null
          id: string
          seen_tips: string[]
          updated_at: string
          username: string
        }
        Insert: {
          created_at?: string
          discriminator?: number
          display_name?: string | null
          id: string
          seen_tips?: string[]
          updated_at?: string
          username: string
        }
        Update: {
          created_at?: string
          discriminator?: number
          display_name?: string | null
          id?: string
          seen_tips?: string[]
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      push_send_log: {
        Row: {
          homegame_id: string
          last_sent_at: string
        }
        Insert: {
          homegame_id: string
          last_sent_at?: string
        }
        Update: {
          homegame_id?: string
          last_sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_send_log_homegame_id_fkey"
            columns: ["homegame_id"]
            isOneToOne: true
            referencedRelation: "homegames"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          homegame_id: string
          id: string
          p256dh: string
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          homegame_id: string
          id?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          homegame_id?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      session_payments: {
        Row: {
          amount: number
          created_at: string
          from_player_id: string
          id: string
          session_id: string
          to_player_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          from_player_id: string
          id?: string
          session_id: string
          to_player_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          from_player_id?: string
          id?: string
          session_id?: string
          to_player_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_payments_from_player_id_fkey"
            columns: ["from_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_payments_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_payments_to_player_id_fkey"
            columns: ["to_player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
        ]
      }
      session_players: {
        Row: {
          buy_in: number
          cash_out: number
          created_at: string
          id: string
          player_id: string
          session_id: string
          updated_at: string
        }
        Insert: {
          buy_in?: number
          cash_out?: number
          created_at?: string
          id?: string
          player_id: string
          session_id: string
          updated_at?: string
        }
        Update: {
          buy_in?: number
          cash_out?: number
          created_at?: string
          id?: string
          player_id?: string
          session_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "session_players_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_players_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      sessions: {
        Row: {
          created_at: string
          date: string
          homegame_id: string
          id: string
          is_settled: boolean
          notes: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          date?: string
          homegame_id: string
          id?: string
          is_settled?: boolean
          notes?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          date?: string
          homegame_id?: string
          id?: string
          is_settled?: boolean
          notes?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sessions_homegame_id_fkey"
            columns: ["homegame_id"]
            isOneToOne: false
            referencedRelation: "homegames"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_errors: {
        Args: { p_status?: string }
        Returns: {
          action: string
          app_version: string
          created_at: string
          fixed_at: string
          homegame_name: string
          id: string
          kind: string
          message: string
          page: string
          stack: string
          user_agent: string
          user_label: string
        }[]
      }
      admin_homegames: {
        Args: never
        Returns: {
          id: string
          last_activity: string
          last_session: string
          live_now: boolean
          members: number
          name: string
          owner: string
          players: number
          sessions_30d: number
        }[]
      }
      admin_overview: { Args: never; Returns: Json }
      admin_recent_activity: { Args: { p_days?: number }; Returns: Json }
      approve_claim: {
        Args: {
          p_player_id: string
          p_request_id: string
          p_target_user_id: string
        }
        Returns: undefined
      }
      claim_push_slot: {
        Args: { p_homegame_id: string; p_min_interval_seconds: number }
        Returns: boolean
      }
      create_session: {
        Args: {
          p_date: string
          p_homegame_id: string
          p_notes: string
          p_payments?: Json
          p_players: Json
        }
        Returns: Database["public"]["Tables"]["sessions"]["Row"]
      }
      delete_my_account: { Args: never; Returns: undefined }
      generate_invite_code: { Args: never; Returns: string }
      get_user_homegame_id: { Args: never; Returns: string }
      get_user_homegame_ids: { Args: never; Returns: string[] }
      has_owner_role: {
        Args: { _homegame_id: string; _user_id: string }
        Returns: boolean
      }
      is_homegame_member: {
        Args: { _homegame_id: string; _user_id: string }
        Returns: boolean
      }
      is_homegame_owner: {
        Args: { _homegame_id: string; _user_id: string }
        Returns: boolean
      }
      join_with_invite_code: {
        Args: { code_input: string }
        Returns: {
          error_message: string
          homegame_id: string
        }[]
      }
      lookup_invite_code: {
        Args: { code_input: string }
        Returns: {
          code: string
          expires_at: string
          homegame_id: string
          id: string
          is_active: boolean
          max_uses: number
          uses_count: number
        }[]
      }
      shares_homegame_with: {
        Args: { _profile_id: string; _viewer_id: string }
        Returns: boolean
      }
      set_player_chip: {
        Args: { p_chip: string; p_player_id: string }
        Returns: undefined
      }
      update_session: {
        Args: {
          p_date: string
          p_notes: string
          p_payments?: Json
          p_players: Json
          p_session_id: string
        }
        Returns: undefined
      }
    }
    Enums: {
      claim_status: "pending" | "approved" | "rejected"
      homegame_role: "owner" | "member" | "admin"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      claim_status: ["pending", "approved", "rejected"],
      homegame_role: ["owner", "member", "admin"],
    },
  },
} as const
