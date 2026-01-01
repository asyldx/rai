export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      user_profiles: {
        Row: {
          id: string
          email: string
          full_name: string | null
          phone: string | null
          job_title: string | null
          avatar_url: string | null
          two_factor_enabled: boolean
          two_factor_secret: string | null
          device_limit: number
          is_active: boolean
          last_login_at: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['user_profiles']['Row'], 'created_at'>
        Update: Partial<Database['public']['Tables']['user_profiles']['Insert']>
      }
      clients: {
        Row: {
          id: string
          legal_name: string
          trading_name: string | null
          registration_number: string | null
          jurisdiction: string | null
          entity_type: string | null
          address_line1: string | null
          address_line2: string | null
          city: string | null
          country: string | null
          postal_code: string | null
          kyc_status: string
          kyc_approved_at: string | null
          kyc_expires_at: string | null
          aml_risk_rating: string | null
          is_intermediary: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['clients']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['clients']['Insert']>
      }
      client_members: {
        Row: {
          id: string
          client_id: string
          user_id: string
          role: string
          is_signatory: boolean
          signatory_verified_at: string | null
          joined_at: string
          invited_by: string | null
        }
        Insert: Omit<Database['public']['Tables']['client_members']['Row'], 'id' | 'joined_at'>
        Update: Partial<Database['public']['Tables']['client_members']['Insert']>
      }
      audit_log: {
        Row: {
          id: string
          timestamp: string
          user_id: string | null
          client_id: string | null
          action: string
          resource_type: string
          resource_id: string | null
          details: Json
          ip_address: string | null
          user_agent: string | null
          session_id: string | null
        }
        Insert: Omit<Database['public']['Tables']['audit_log']['Row'], 'id' | 'timestamp'>
        Update: never // Audit log is immutable
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      check_permission: {
        Args: {
          p_user_id: string
          p_resource: string
          p_action: string
          p_client_id?: string
        }
        Returns: boolean
      }
      get_asset_disclosure_level: {
        Args: {
          p_asset_id: string
          p_user_id: string
        }
        Returns: string
      }
      calculate_match_score: {
        Args: {
          p_asset_id: string
          p_client_id: string
        }
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
    }
  }
}
