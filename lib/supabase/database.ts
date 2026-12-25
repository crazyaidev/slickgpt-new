// Written by a program. After a change of supabase/migrations, write it again (see supabase/README.md).
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      agents: {
        Row: {
          created_at: string;
          enable_file_upload: boolean;
          enable_web_search: boolean;
          id: string;
          knowledge_base_id: string | null;
          model: string;
          name: string;
          system_prompt: string;
          temperature: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          enable_file_upload?: boolean;
          enable_web_search?: boolean;
          id?: string;
          knowledge_base_id?: string | null;
          model: string;
          name: string;
          system_prompt: string;
          temperature?: number;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          enable_file_upload?: boolean;
          enable_web_search?: boolean;
          id?: string;
          knowledge_base_id?: string | null;
          model?: string;
          name?: string;
          system_prompt?: string;
          temperature?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "agents_knowledge_base_id_user_id_fkey";
            columns: ["knowledge_base_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "knowledge_bases";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      ai_calls: {
        Row: {
          cost: number | null;
          created_at: string;
          id: string;
          month: string;
          purpose: string;
          reserved: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cost?: number | null;
          created_at?: string;
          id?: string;
          month: string;
          purpose: string;
          reserved: number;
          user_id: string;
        };
        Update: {
          cost?: number | null;
          created_at?: string;
          id?: string;
          month?: string;
          purpose?: string;
          reserved?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      ai_usage: {
        Row: {
          micros: number;
          month: string;
          requests: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          micros?: number;
          month: string;
          requests?: number;
          user_id: string;
        };
        Update: {
          micros?: number;
          month?: string;
          requests?: number;
          user_id?: string;
        };
        Relationships: [];
      };
      chat_sessions: {
        Row: {
          agent_id: string;
          created_at: string;
          id: string;
          message_count: number;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          agent_id: string;
          created_at?: string;
          id?: string;
          message_count?: number;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          agent_id?: string;
          created_at?: string;
          id?: string;
          message_count?: number;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "chat_sessions_agent_id_user_id_fkey";
            columns: ["agent_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "agents";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      documents: {
        Row: {
          content: string;
          created_at: string;
          id: string;
          knowledge_base_id: string | null;
          source: string;
          source_type: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          content: string;
          created_at?: string;
          id?: string;
          knowledge_base_id?: string | null;
          source: string;
          source_type: string;
          user_id?: string;
        };
        Update: {
          content?: string;
          created_at?: string;
          id?: string;
          knowledge_base_id?: string | null;
          source?: string;
          source_type?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "documents_knowledge_base_id_user_id_fkey";
            columns: ["knowledge_base_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "knowledge_bases";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      knowledge_bases: {
        Row: {
          created_at: string;
          description: string;
          id: string;
          name: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string;
          id?: string;
          name: string;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: string;
          name?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      messages: {
        Row: {
          chat_id: string;
          citations: Json | null;
          content: string;
          created_at: string;
          cut_off: boolean;
          id: string;
          position: number;
          role: string;
          sources: Json | null;
          user_id: string;
          web_search_used: boolean;
        };
        ComputedFields: never;
        Insert: {
          chat_id: string;
          citations?: Json | null;
          content?: string;
          created_at?: string;
          cut_off?: boolean;
          id?: string;
          position: number;
          role: string;
          sources?: Json | null;
          user_id?: string;
          web_search_used?: boolean;
        };
        Update: {
          chat_id?: string;
          citations?: Json | null;
          content?: string;
          created_at?: string;
          cut_off?: boolean;
          id?: string;
          position?: number;
          role?: string;
          sources?: Json | null;
          user_id?: string;
          web_search_used?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "messages_chat_id_user_id_fkey";
            columns: ["chat_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "chat_sessions";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      practice_lines: {
        Row: {
          before: string | null;
          created_at: string;
          due_at: string;
          example: string | null;
          first_worked_at: string | null;
          fits: string;
          id: string;
          misses: number;
          move: string;
          source: string;
          status: string;
          step: number;
          text: string;
          used_for_real: number;
          user_id: string;
          worked_with: string[];
        };
        ComputedFields: never;
        Insert: {
          before?: string | null;
          created_at?: string;
          due_at?: string;
          example?: string | null;
          first_worked_at?: string | null;
          fits?: string;
          id?: string;
          misses?: number;
          move: string;
          source: string;
          status?: string;
          step?: number;
          text: string;
          used_for_real?: number;
          user_id?: string;
          worked_with?: string[];
        };
        Update: {
          before?: string | null;
          created_at?: string;
          due_at?: string;
          example?: string | null;
          first_worked_at?: string | null;
          fits?: string;
          id?: string;
          misses?: number;
          move?: string;
          source?: string;
          status?: string;
          step?: number;
          text?: string;
          used_for_real?: number;
          user_id?: string;
          worked_with?: string[];
        };
        Relationships: [];
      };
      practice_profiles: {
        Row: {
          created_at: string;
          days_a_week: number;
          native_language: string | null;
          swap_uses_mine: boolean;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          days_a_week?: number;
          native_language?: string | null;
          swap_uses_mine?: boolean;
          updated_at?: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          days_a_week?: number;
          native_language?: string | null;
          swap_uses_mine?: boolean;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      practice_reports: {
        Row: {
          client_line: string | null;
          created_at: string;
          episode_id: string | null;
          id: string;
          labels: NonNullable<Json>;
          message: string;
          note: string | null;
          user_id: string;
          verdict: string | null;
        };
        ComputedFields: never;
        Insert: {
          client_line?: string | null;
          created_at?: string;
          episode_id?: string | null;
          id?: string;
          labels: NonNullable<Json>;
          message: string;
          note?: string | null;
          user_id?: string;
          verdict?: string | null;
        };
        Update: {
          client_line?: string | null;
          created_at?: string;
          episode_id?: string | null;
          id?: string;
          labels?: NonNullable<Json>;
          message?: string;
          note?: string | null;
          user_id?: string;
          verdict?: string | null;
        };
        Relationships: [];
      };
      practice_sessions: {
        Row: {
          bad_promise: boolean;
          client_id: string | null;
          draft: string | null;
          ending: string | null;
          episode_id: string | null;
          finished_at: string | null;
          flip: Json | null;
          gave_away: boolean;
          hints_used: number;
          hunch: string | null;
          id: string;
          kind: string;
          line_id: string | null;
          local_day: string | null;
          opening: string;
          remembers: NonNullable<Json>;
          rewrite: Json | null;
          started_at: string;
          status: string;
          user_id: string;
          versions: NonNullable<Json>;
          worked: boolean;
        };
        ComputedFields: never;
        Insert: {
          bad_promise?: boolean;
          client_id?: string | null;
          draft?: string | null;
          ending?: string | null;
          episode_id?: string | null;
          finished_at?: string | null;
          flip?: Json | null;
          gave_away?: boolean;
          hints_used?: number;
          hunch?: string | null;
          id?: string;
          kind: string;
          line_id?: string | null;
          local_day?: string | null;
          opening?: string;
          remembers?: NonNullable<Json>;
          rewrite?: Json | null;
          started_at?: string;
          status?: string;
          user_id?: string;
          versions?: NonNullable<Json>;
          worked?: boolean;
        };
        Update: {
          bad_promise?: boolean;
          client_id?: string | null;
          draft?: string | null;
          ending?: string | null;
          episode_id?: string | null;
          finished_at?: string | null;
          flip?: Json | null;
          gave_away?: boolean;
          hints_used?: number;
          hunch?: string | null;
          id?: string;
          kind?: string;
          line_id?: string | null;
          local_day?: string | null;
          opening?: string;
          remembers?: NonNullable<Json>;
          rewrite?: Json | null;
          started_at?: string;
          status?: string;
          user_id?: string;
          versions?: NonNullable<Json>;
          worked?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "practice_sessions_line_id_user_id_fkey";
            columns: ["line_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "practice_lines";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      practice_turns: {
        Row: {
          client: NonNullable<Json>;
          created_at: string;
          labels: NonNullable<Json>;
          learner: string;
          session_id: string;
          take: number;
          turn: number;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          client: NonNullable<Json>;
          created_at?: string;
          labels: NonNullable<Json>;
          learner: string;
          session_id: string;
          take?: number;
          turn: number;
          user_id?: string;
        };
        Update: {
          client?: NonNullable<Json>;
          created_at?: string;
          labels?: NonNullable<Json>;
          learner?: string;
          session_id?: string;
          take?: number;
          turn?: number;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "practice_turns_session_id_user_id_fkey";
            columns: ["session_id", "user_id"];
            isOneToOne: false;
            referencedRelation: "practice_sessions";
            referencedColumns: ["id", "user_id"];
          },
        ];
      };
      profiles: {
        Row: {
          accepted_at: string | null;
          ai_allowance_cents: number;
          country: string | null;
          created_at: string;
          display_name: string;
          id: string;
          practice_early: boolean;
          time_zone: string;
          ui_state: NonNullable<Json>;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          ai_allowance_cents?: number;
          country?: string | null;
          created_at?: string;
          display_name?: string;
          id: string;
          practice_early?: boolean;
          time_zone?: string;
          ui_state?: NonNullable<Json>;
          updated_at?: string;
        };
        Update: {
          accepted_at?: string | null;
          ai_allowance_cents?: number;
          country?: string | null;
          created_at?: string;
          display_name?: string;
          id?: string;
          practice_early?: boolean;
          time_zone?: string;
          ui_state?: NonNullable<Json>;
          updated_at?: string;
        };
        Relationships: [];
      };
      write_usage: {
        Row: {
          bytes: number;
          day: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          bytes: number;
          day: string;
          user_id: string;
        };
        Update: {
          bytes?: number;
          day?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      add_message: {
        Args: {
          p_answers?: string;
          p_chat: string;
          p_last?: string;
          p_message: Json;
          p_replaces?: string;
        };
        Returns: number;
      };
      admin_list_users: {
        Args: { p_limit?: number; p_offset?: number; p_search?: string };
        Returns: {
          ai_allowance_cents: number;
          ai_used_micros: number;
          banned_until: string;
          created_at: string;
          display_name: string;
          email: string;
          id: string;
          last_sign_in_at: string;
          practice_early: boolean;
          role: string;
          total: number;
        }[];
      };
      admin_practice_numbers: {
        Args: Record<PropertyKey, never>;
        Returns: {
          minutes_per_chat: number;
          opened_third_chat: number;
          practised_this_week: number;
          still_there_in_week_5: number;
        }[];
      };
      ai_reserve: {
        Args: { p_micros: number; p_purpose: string; p_user: string };
        Returns: string;
      };
      ai_settle: { Args: { p_call: string; p_cost: number }; Returns: undefined };
      create_chat: { Args: { p_chat: Json; p_messages: Json }; Returns: boolean };
      cut_chat: { Args: { p_chat: string; p_from: string; p_last: string }; Returns: undefined };
      lock_account: { Args: Record<PropertyKey, never>; Returns: undefined };
      refuse_blocked: { Args: Record<PropertyKey, never>; Returns: undefined };
      search_chats: { Args: { p_agent_id: string; p_query: string }; Returns: string[] };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
