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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      agent_actions: {
        Row: {
          action_type: string
          consent_at: string | null
          consent_given: boolean
          consent_required: boolean
          created_at: string
          description: string
          error_message: string | null
          executed_at: string | null
          id: string
          result_data: Json | null
          result_status: string
          run_id: string
          screenshot_url: string | null
          step_index: number
          target_url: string | null
          user_id: string
        }
        Insert: {
          action_type: string
          consent_at?: string | null
          consent_given?: boolean
          consent_required?: boolean
          created_at?: string
          description: string
          error_message?: string | null
          executed_at?: string | null
          id?: string
          result_data?: Json | null
          result_status?: string
          run_id: string
          screenshot_url?: string | null
          step_index?: number
          target_url?: string | null
          user_id: string
        }
        Update: {
          action_type?: string
          consent_at?: string | null
          consent_given?: boolean
          consent_required?: boolean
          created_at?: string
          description?: string
          error_message?: string | null
          executed_at?: string | null
          id?: string
          result_data?: Json | null
          result_status?: string
          run_id?: string
          screenshot_url?: string | null
          step_index?: number
          target_url?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_actions_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "agent_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_credential_usage: {
        Row: {
          action_detail: string | null
          action_type: string
          created_at: string
          credential_id: string
          id: string
          run_id: string | null
          status: string
          user_id: string
        }
        Insert: {
          action_detail?: string | null
          action_type: string
          created_at?: string
          credential_id: string
          id?: string
          run_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          action_detail?: string | null
          action_type?: string
          created_at?: string
          credential_id?: string
          id?: string
          run_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_credential_usage_credential_id_fkey"
            columns: ["credential_id"]
            isOneToOne: false
            referencedRelation: "agent_credentials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_credential_usage_credential_id_fkey"
            columns: ["credential_id"]
            isOneToOne: false
            referencedRelation: "agent_credentials_safe"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_credential_usage_run_id_fkey"
            columns: ["run_id"]
            isOneToOne: false
            referencedRelation: "agent_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_credentials: {
        Row: {
          access_token: string
          created_at: string
          id: string
          is_active: boolean | null
          last_used_at: string | null
          metadata: Json | null
          refresh_token: string | null
          scopes: string[] | null
          service_label: string | null
          service_name: string
          token_expires_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          access_token: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          last_used_at?: string | null
          metadata?: Json | null
          refresh_token?: string | null
          scopes?: string[] | null
          service_label?: string | null
          service_name: string
          token_expires_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          created_at?: string
          id?: string
          is_active?: boolean | null
          last_used_at?: string | null
          metadata?: Json | null
          refresh_token?: string | null
          scopes?: string[] | null
          service_label?: string | null
          service_name?: string
          token_expires_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      agent_runs: {
        Row: {
          completed_at: string | null
          created_at: string
          crm_synced: boolean
          current_step: number
          error_message: string | null
          execution_mode: string
          goal: string
          id: string
          parent_run_id: string | null
          plan_json: Json
          started_at: string
          status: string
          total_steps: number
          updated_at: string
          user_id: string
          workflow_id: string | null
          workflow_step_index: number | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          crm_synced?: boolean
          current_step?: number
          error_message?: string | null
          execution_mode?: string
          goal: string
          id?: string
          parent_run_id?: string | null
          plan_json?: Json
          started_at?: string
          status?: string
          total_steps?: number
          updated_at?: string
          user_id: string
          workflow_id?: string | null
          workflow_step_index?: number | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          crm_synced?: boolean
          current_step?: number
          error_message?: string | null
          execution_mode?: string
          goal?: string
          id?: string
          parent_run_id?: string | null
          plan_json?: Json
          started_at?: string
          status?: string
          total_steps?: number
          updated_at?: string
          user_id?: string
          workflow_id?: string | null
          workflow_step_index?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "agent_runs_parent_run_id_fkey"
            columns: ["parent_run_id"]
            isOneToOne: false
            referencedRelation: "agent_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_runs_workflow_id_fkey"
            columns: ["workflow_id"]
            isOneToOne: false
            referencedRelation: "agent_workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_tier_limits: {
        Row: {
          created_at: string
          features: Json | null
          id: string
          max_autonomy_level: string
          max_connected_services: number
          max_daily_actions: number
          tier: string
        }
        Insert: {
          created_at?: string
          features?: Json | null
          id?: string
          max_autonomy_level?: string
          max_connected_services?: number
          max_daily_actions?: number
          tier: string
        }
        Update: {
          created_at?: string
          features?: Json | null
          id?: string
          max_autonomy_level?: string
          max_connected_services?: number
          max_daily_actions?: number
          tier?: string
        }
        Relationships: []
      }
      agent_workflows: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          last_run_at: string | null
          name: string
          run_count: number
          steps: Json
          tags: string[]
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          name: string
          run_count?: number
          steps?: Json
          tags?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          last_run_at?: string | null
          name?: string
          run_count?: number
          steps?: Json
          tags?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string
          id: string
          ip_address: string | null
          metadata: Json
          resource_id: string | null
          resource_type: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string
          id?: string
          ip_address?: string | null
          metadata?: Json
          resource_id?: string | null
          resource_type: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          ip_address?: string | null
          metadata?: Json
          resource_id?: string | null
          resource_type?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      behavioral_memory: {
        Row: {
          captured_at: string
          context: string
          created_at: string
          domain: string | null
          embedding_text: string | null
          expires_at: string
          field_name: string | null
          field_type: string | null
          id: string
          label: string | null
          source_title: string | null
          source_url: string | null
          synced_at: string
          type: string
          user_id: string
          value: string
        }
        Insert: {
          captured_at?: string
          context?: string
          created_at?: string
          domain?: string | null
          embedding_text?: string | null
          expires_at: string
          field_name?: string | null
          field_type?: string | null
          id?: string
          label?: string | null
          source_title?: string | null
          source_url?: string | null
          synced_at?: string
          type: string
          user_id: string
          value: string
        }
        Update: {
          captured_at?: string
          context?: string
          created_at?: string
          domain?: string | null
          embedding_text?: string | null
          expires_at?: string
          field_name?: string | null
          field_type?: string | null
          id?: string
          label?: string | null
          source_title?: string | null
          source_url?: string | null
          synced_at?: string
          type?: string
          user_id?: string
          value?: string
        }
        Relationships: []
      }
      booking_availability: {
        Row: {
          booking_page_id: string
          created_at: string
          day_of_week: number
          end_time: string
          id: string
          start_time: string
        }
        Insert: {
          booking_page_id: string
          created_at?: string
          day_of_week: number
          end_time?: string
          id?: string
          start_time?: string
        }
        Update: {
          booking_page_id?: string
          created_at?: string
          day_of_week?: number
          end_time?: string
          id?: string
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "booking_availability_booking_page_id_fkey"
            columns: ["booking_page_id"]
            isOneToOne: false
            referencedRelation: "booking_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_pages: {
        Row: {
          auto_create_deal: boolean
          buffer_minutes: number
          created_at: string
          description: string | null
          duration_minutes: number
          email_reminders_enabled: boolean
          embed_code: string | null
          id: string
          is_active: boolean
          slug: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          auto_create_deal?: boolean
          buffer_minutes?: number
          created_at?: string
          description?: string | null
          duration_minutes?: number
          email_reminders_enabled?: boolean
          embed_code?: string | null
          id?: string
          is_active?: boolean
          slug: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_create_deal?: boolean
          buffer_minutes?: number
          created_at?: string
          description?: string | null
          duration_minutes?: number
          email_reminders_enabled?: boolean
          embed_code?: string | null
          id?: string
          is_active?: boolean
          slug?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          booking_page_id: string | null
          campaign_contact_id: string | null
          client_company: string | null
          client_email: string
          client_name: string
          client_phone: string | null
          created_at: string
          duration_minutes: number
          id: string
          meeting_provider: string | null
          meeting_url: string | null
          notes: string | null
          scheduled_time: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          booking_page_id?: string | null
          campaign_contact_id?: string | null
          client_company?: string | null
          client_email: string
          client_name: string
          client_phone?: string | null
          created_at?: string
          duration_minutes?: number
          id?: string
          meeting_provider?: string | null
          meeting_url?: string | null
          notes?: string | null
          scheduled_time: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          booking_page_id?: string | null
          campaign_contact_id?: string | null
          client_company?: string | null
          client_email?: string
          client_name?: string
          client_phone?: string | null
          created_at?: string
          duration_minutes?: number
          id?: string
          meeting_provider?: string | null
          meeting_url?: string | null
          notes?: string | null
          scheduled_time?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_booking_page_id_fkey"
            columns: ["booking_page_id"]
            isOneToOne: false
            referencedRelation: "booking_pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_campaign_contact_id_fkey"
            columns: ["campaign_contact_id"]
            isOneToOne: false
            referencedRelation: "campaign_contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      bridge_exports: {
        Row: {
          created_at: string
          export_type: string
          id: string
          payload: Json
          processed_at: string | null
          source_id: string | null
          source_project: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          export_type?: string
          id?: string
          payload?: Json
          processed_at?: string | null
          source_id?: string | null
          source_project?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          export_type?: string
          id?: string
          payload?: Json
          processed_at?: string | null
          source_id?: string | null
          source_project?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      browser_task_profiles: {
        Row: {
          content_patterns: string[] | null
          created_at: string | null
          definition_of_done: Json | null
          description: string | null
          domain_patterns: string[]
          id: string
          is_active: boolean | null
          last_triggered_at: string | null
          min_dwell_seconds: number | null
          name: string
          page_type_filters: string[] | null
          priority: number | null
          profile_config: Json
          topic_cluster: string | null
          trigger_count: number | null
          trigger_type: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          content_patterns?: string[] | null
          created_at?: string | null
          definition_of_done?: Json | null
          description?: string | null
          domain_patterns?: string[]
          id?: string
          is_active?: boolean | null
          last_triggered_at?: string | null
          min_dwell_seconds?: number | null
          name: string
          page_type_filters?: string[] | null
          priority?: number | null
          profile_config?: Json
          topic_cluster?: string | null
          trigger_count?: number | null
          trigger_type?: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          content_patterns?: string[] | null
          created_at?: string | null
          definition_of_done?: Json | null
          description?: string | null
          domain_patterns?: string[]
          id?: string
          is_active?: boolean | null
          last_triggered_at?: string | null
          min_dwell_seconds?: number | null
          name?: string
          page_type_filters?: string[] | null
          priority?: number | null
          profile_config?: Json
          topic_cluster?: string | null
          trigger_count?: number | null
          trigger_type?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      calendar_events: {
        Row: {
          all_day: boolean | null
          attendees: Json | null
          created_at: string
          description: string | null
          end_time: string | null
          external_id: string
          id: string
          location: string | null
          meeting_url: string | null
          organizer_email: string | null
          provider: string
          raw_data: Json | null
          start_time: string
          status: string | null
          sync_config_id: string | null
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          all_day?: boolean | null
          attendees?: Json | null
          created_at?: string
          description?: string | null
          end_time?: string | null
          external_id: string
          id?: string
          location?: string | null
          meeting_url?: string | null
          organizer_email?: string | null
          provider: string
          raw_data?: Json | null
          start_time: string
          status?: string | null
          sync_config_id?: string | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          all_day?: boolean | null
          attendees?: Json | null
          created_at?: string
          description?: string | null
          end_time?: string | null
          external_id?: string
          id?: string
          location?: string | null
          meeting_url?: string | null
          organizer_email?: string | null
          provider?: string
          raw_data?: Json | null
          start_time?: string
          status?: string | null
          sync_config_id?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_events_sync_config_id_fkey"
            columns: ["sync_config_id"]
            isOneToOne: false
            referencedRelation: "email_sync_config"
            referencedColumns: ["id"]
          },
        ]
      }
      campaign_contacts: {
        Row: {
          autonomy_mode: string
          campaign_attempt: number
          campaign_id: string
          company_name: string | null
          cooled_at: string | null
          created_at: string
          current_step: string | null
          email: string
          first_name: string | null
          id: string
          instantly_lead_id: string | null
          last_contacted_at: string | null
          last_name: string | null
          last_reply_at: string | null
          lead_status: string
          location: string | null
          meeting_booked_at: string | null
          metadata: Json | null
          next_action_at: string | null
          notes: string | null
          nurture_count: number
          priority: number | null
          re_engage_at: string | null
          reply_classification: string | null
          status: string
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          autonomy_mode?: string
          campaign_attempt?: number
          campaign_id: string
          company_name?: string | null
          cooled_at?: string | null
          created_at?: string
          current_step?: string | null
          email: string
          first_name?: string | null
          id?: string
          instantly_lead_id?: string | null
          last_contacted_at?: string | null
          last_name?: string | null
          last_reply_at?: string | null
          lead_status?: string
          location?: string | null
          meeting_booked_at?: string | null
          metadata?: Json | null
          next_action_at?: string | null
          notes?: string | null
          nurture_count?: number
          priority?: number | null
          re_engage_at?: string | null
          reply_classification?: string | null
          status?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          autonomy_mode?: string
          campaign_attempt?: number
          campaign_id?: string
          company_name?: string | null
          cooled_at?: string | null
          created_at?: string
          current_step?: string | null
          email?: string
          first_name?: string | null
          id?: string
          instantly_lead_id?: string | null
          last_contacted_at?: string | null
          last_name?: string | null
          last_reply_at?: string | null
          lead_status?: string
          location?: string | null
          meeting_booked_at?: string | null
          metadata?: Json | null
          next_action_at?: string | null
          notes?: string | null
          nurture_count?: number
          priority?: number | null
          re_engage_at?: string | null
          reply_classification?: string | null
          status?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "campaign_contacts_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "email_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_signals: {
        Row: {
          actioned: boolean | null
          confidence: number | null
          created_at: string
          id: string
          metadata: Json | null
          signal_type: string
          signal_value: string
          source_message: string | null
          user_id: string
        }
        Insert: {
          actioned?: boolean | null
          confidence?: number | null
          created_at?: string
          id?: string
          metadata?: Json | null
          signal_type?: string
          signal_value: string
          source_message?: string | null
          user_id: string
        }
        Update: {
          actioned?: boolean | null
          confidence?: number | null
          created_at?: string
          id?: string
          metadata?: Json | null
          signal_type?: string
          signal_value?: string
          source_message?: string | null
          user_id?: string
        }
        Relationships: []
      }
      client_branding: {
        Row: {
          agency_name: string | null
          client_name: string
          client_slug: string
          color_accent: string | null
          color_background: string | null
          color_primary: string | null
          color_scheme: string | null
          color_secondary: string | null
          color_text_primary: string | null
          color_text_secondary: string | null
          created_at: string
          custom_domain: string | null
          description: string | null
          favicon_url: string | null
          font_code: string | null
          font_heading: string | null
          font_primary: string | null
          id: string
          is_active: boolean | null
          last_scraped_at: string | null
          logo_url: string | null
          og_image_url: string | null
          scraped_from_url: string | null
          source: string | null
          subdomain: string | null
          subdomain_format: string | null
          tagline: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          agency_name?: string | null
          client_name: string
          client_slug: string
          color_accent?: string | null
          color_background?: string | null
          color_primary?: string | null
          color_scheme?: string | null
          color_secondary?: string | null
          color_text_primary?: string | null
          color_text_secondary?: string | null
          created_at?: string
          custom_domain?: string | null
          description?: string | null
          favicon_url?: string | null
          font_code?: string | null
          font_heading?: string | null
          font_primary?: string | null
          id?: string
          is_active?: boolean | null
          last_scraped_at?: string | null
          logo_url?: string | null
          og_image_url?: string | null
          scraped_from_url?: string | null
          source?: string | null
          subdomain?: string | null
          subdomain_format?: string | null
          tagline?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          agency_name?: string | null
          client_name?: string
          client_slug?: string
          color_accent?: string | null
          color_background?: string | null
          color_primary?: string | null
          color_scheme?: string | null
          color_secondary?: string | null
          color_text_primary?: string | null
          color_text_secondary?: string | null
          created_at?: string
          custom_domain?: string | null
          description?: string | null
          favicon_url?: string | null
          font_code?: string | null
          font_heading?: string | null
          font_primary?: string | null
          id?: string
          is_active?: boolean | null
          last_scraped_at?: string | null
          logo_url?: string | null
          og_image_url?: string | null
          scraped_from_url?: string | null
          source?: string | null
          subdomain?: string | null
          subdomain_format?: string | null
          tagline?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      client_email_configs: {
        Row: {
          client_name: string
          client_slug: string
          created_at: string
          dkim_configured: boolean | null
          domain: string
          domain_id: string | null
          id: string
          imap_host: string | null
          imap_port: number | null
          mailbox_count: number
          mailcow_domain_id: string | null
          metadata: Json | null
          owner_user_id: string
          provider: string
          smtp_host: string | null
          smtp_port: number | null
          status: string
          updated_at: string
        }
        Insert: {
          client_name: string
          client_slug: string
          created_at?: string
          dkim_configured?: boolean | null
          domain: string
          domain_id?: string | null
          id?: string
          imap_host?: string | null
          imap_port?: number | null
          mailbox_count?: number
          mailcow_domain_id?: string | null
          metadata?: Json | null
          owner_user_id: string
          provider?: string
          smtp_host?: string | null
          smtp_port?: number | null
          status?: string
          updated_at?: string
        }
        Update: {
          client_name?: string
          client_slug?: string
          created_at?: string
          dkim_configured?: boolean | null
          domain?: string
          domain_id?: string | null
          id?: string
          imap_host?: string | null
          imap_port?: number | null
          mailbox_count?: number
          mailcow_domain_id?: string | null
          metadata?: Json | null
          owner_user_id?: string
          provider?: string
          smtp_host?: string | null
          smtp_port?: number | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_email_configs_domain_id_fkey"
            columns: ["domain_id"]
            isOneToOne: false
            referencedRelation: "email_domains"
            referencedColumns: ["id"]
          },
        ]
      }
      coaching_sessions: {
        Row: {
          completed_steps: number | null
          context: string
          created_at: string
          duration_seconds: number | null
          goal: string
          id: string
          result: string | null
          steps_json: Json | null
          tags: string[] | null
          title: string | null
          total_steps: number | null
          url: string
          user_id: string
        }
        Insert: {
          completed_steps?: number | null
          context?: string
          created_at?: string
          duration_seconds?: number | null
          goal: string
          id?: string
          result?: string | null
          steps_json?: Json | null
          tags?: string[] | null
          title?: string | null
          total_steps?: number | null
          url: string
          user_id: string
        }
        Update: {
          completed_steps?: number | null
          context?: string
          created_at?: string
          duration_seconds?: number | null
          goal?: string
          id?: string
          result?: string | null
          steps_json?: Json | null
          tags?: string[] | null
          title?: string | null
          total_steps?: number | null
          url?: string
          user_id?: string
        }
        Relationships: []
      }
      companies: {
        Row: {
          created_at: string
          domain: string | null
          id: string
          industry: string | null
          logo_url: string | null
          metadata: Json | null
          name: string
          notes: string | null
          size: string | null
          updated_at: string
          user_id: string
          website: string | null
        }
        Insert: {
          created_at?: string
          domain?: string | null
          id?: string
          industry?: string | null
          logo_url?: string | null
          metadata?: Json | null
          name: string
          notes?: string | null
          size?: string | null
          updated_at?: string
          user_id: string
          website?: string | null
        }
        Update: {
          created_at?: string
          domain?: string | null
          id?: string
          industry?: string | null
          logo_url?: string | null
          metadata?: Json | null
          name?: string
          notes?: string | null
          size?: string | null
          updated_at?: string
          user_id?: string
          website?: string | null
        }
        Relationships: []
      }
      contact_activities: {
        Row: {
          activity_type: string
          contact_id: string
          created_at: string
          deal_id: string | null
          description: string | null
          id: string
          metadata: Json | null
          title: string
          user_id: string
        }
        Insert: {
          activity_type?: string
          contact_id: string
          created_at?: string
          deal_id?: string | null
          description?: string | null
          id?: string
          metadata?: Json | null
          title: string
          user_id: string
        }
        Update: {
          activity_type?: string
          contact_id?: string
          created_at?: string
          deal_id?: string | null
          description?: string | null
          id?: string
          metadata?: Json | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_activities_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contact_activities_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_emails: {
        Row: {
          contact_id: string
          created_at: string
          email_address: string
          id: string
          is_primary: boolean
          label: string
          last_seen_at: string | null
          source: string
          updated_at: string
          user_id: string
          verified_at: string | null
        }
        Insert: {
          contact_id: string
          created_at?: string
          email_address: string
          id?: string
          is_primary?: boolean
          label?: string
          last_seen_at?: string | null
          source?: string
          updated_at?: string
          user_id: string
          verified_at?: string | null
        }
        Update: {
          contact_id?: string
          created_at?: string
          email_address?: string
          id?: string
          is_primary?: boolean
          label?: string
          last_seen_at?: string | null
          source?: string
          updated_at?: string
          user_id?: string
          verified_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "contact_emails_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          company_id: string | null
          context: string
          created_at: string
          email: string | null
          first_name: string | null
          id: string
          last_activity_at: string | null
          last_name: string | null
          lead_score: number | null
          metadata: Json | null
          notes: string | null
          phone: string | null
          source: string | null
          tags: string[] | null
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          company_id?: string | null
          context?: string
          created_at?: string
          email?: string | null
          first_name?: string | null
          id?: string
          last_activity_at?: string | null
          last_name?: string | null
          lead_score?: number | null
          metadata?: Json | null
          notes?: string | null
          phone?: string | null
          source?: string | null
          tags?: string[] | null
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string | null
          context?: string
          created_at?: string
          email?: string | null
          first_name?: string | null
          id?: string
          last_activity_at?: string | null
          last_name?: string | null
          lead_score?: number | null
          metadata?: Json | null
          notes?: string | null
          phone?: string | null
          source?: string | null
          tags?: string[] | null
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      creator_reports: {
        Row: {
          batch_id: string | null
          category: string | null
          channel_url: string | null
          completed_at: string | null
          created_at: string
          error_message: string | null
          id: string
          influencer_name: string
          influencer_number: number | null
          platform: string | null
          report_markdown: string | null
          shared_page_id: string | null
          shared_page_slug: string | null
          status: string
          subscribers: string | null
          tier: string | null
          updated_at: string
          user_id: string
          website_url: string | null
        }
        Insert: {
          batch_id?: string | null
          category?: string | null
          channel_url?: string | null
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          influencer_name: string
          influencer_number?: number | null
          platform?: string | null
          report_markdown?: string | null
          shared_page_id?: string | null
          shared_page_slug?: string | null
          status?: string
          subscribers?: string | null
          tier?: string | null
          updated_at?: string
          user_id: string
          website_url?: string | null
        }
        Update: {
          batch_id?: string | null
          category?: string | null
          channel_url?: string | null
          completed_at?: string | null
          created_at?: string
          error_message?: string | null
          id?: string
          influencer_name?: string
          influencer_number?: number | null
          platform?: string | null
          report_markdown?: string | null
          shared_page_id?: string | null
          shared_page_slug?: string | null
          status?: string
          subscribers?: string | null
          tier?: string | null
          updated_at?: string
          user_id?: string
          website_url?: string | null
        }
        Relationships: []
      }
      daily_reports: {
        Row: {
          created_at: string
          id: string
          raw_report: Json | null
          report_date: string
          session_count: number | null
          suggested_automations: Json | null
          suggested_tools: Json | null
          summary: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          raw_report?: Json | null
          report_date: string
          session_count?: number | null
          suggested_automations?: Json | null
          suggested_tools?: Json | null
          summary?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          raw_report?: Json | null
          report_date?: string
          session_count?: number | null
          suggested_automations?: Json | null
          suggested_tools?: Json | null
          summary?: string | null
          user_id?: string
        }
        Relationships: []
      }
      deals: {
        Row: {
          booking_id: string | null
          company_id: string | null
          contact_id: string | null
          created_at: string
          currency: string | null
          expected_close_date: string | null
          id: string
          lost_at: string | null
          lost_reason: string | null
          metadata: Json | null
          notes: string | null
          stage: string
          title: string
          updated_at: string
          user_id: string
          value_cents: number | null
          won_at: string | null
        }
        Insert: {
          booking_id?: string | null
          company_id?: string | null
          contact_id?: string | null
          created_at?: string
          currency?: string | null
          expected_close_date?: string | null
          id?: string
          lost_at?: string | null
          lost_reason?: string | null
          metadata?: Json | null
          notes?: string | null
          stage?: string
          title: string
          updated_at?: string
          user_id: string
          value_cents?: number | null
          won_at?: string | null
        }
        Update: {
          booking_id?: string | null
          company_id?: string | null
          contact_id?: string | null
          created_at?: string
          currency?: string | null
          expected_close_date?: string | null
          id?: string
          lost_at?: string | null
          lost_reason?: string | null
          metadata?: Json | null
          notes?: string | null
          stage?: string
          title?: string
          updated_at?: string
          user_id?: string
          value_cents?: number | null
          won_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deals_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "deals_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      deliverability_test_schedules: {
        Row: {
          cadence: string
          created_at: string
          id: string
          identity_id: string
          is_active: boolean
          last_run_at: string | null
          next_run_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          cadence?: string
          created_at?: string
          id?: string
          identity_id: string
          is_active?: boolean
          last_run_at?: string | null
          next_run_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cadence?: string
          created_at?: string
          id?: string
          identity_id?: string
          is_active?: boolean
          last_run_at?: string | null
          next_run_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deliverability_test_schedules_identity_id_fkey"
            columns: ["identity_id"]
            isOneToOne: true
            referencedRelation: "email_identities"
            referencedColumns: ["id"]
          },
        ]
      }
      deliverability_tests: {
        Row: {
          blacklisted: boolean | null
          created_at: string
          dkim_pass: boolean | null
          dmarc_pass: boolean | null
          id: string
          identity_email: string
          identity_id: string | null
          raw_breakdown: Json | null
          result_url: string
          scheduled_run: boolean
          score: number | null
          score_max: number | null
          scrape_error: string | null
          scrape_status: string
          scraped_at: string | null
          send_error: string | null
          send_status: string
          sent_at: string | null
          spf_pass: boolean | null
          test_address: string
          updated_at: string
          user_id: string
          warming_score: number | null
          warming_status: string | null
        }
        Insert: {
          blacklisted?: boolean | null
          created_at?: string
          dkim_pass?: boolean | null
          dmarc_pass?: boolean | null
          id?: string
          identity_email: string
          identity_id?: string | null
          raw_breakdown?: Json | null
          result_url: string
          scheduled_run?: boolean
          score?: number | null
          score_max?: number | null
          scrape_error?: string | null
          scrape_status?: string
          scraped_at?: string | null
          send_error?: string | null
          send_status?: string
          sent_at?: string | null
          spf_pass?: boolean | null
          test_address: string
          updated_at?: string
          user_id: string
          warming_score?: number | null
          warming_status?: string | null
        }
        Update: {
          blacklisted?: boolean | null
          created_at?: string
          dkim_pass?: boolean | null
          dmarc_pass?: boolean | null
          id?: string
          identity_email?: string
          identity_id?: string | null
          raw_breakdown?: Json | null
          result_url?: string
          scheduled_run?: boolean
          score?: number | null
          score_max?: number | null
          scrape_error?: string | null
          scrape_status?: string
          scraped_at?: string | null
          send_error?: string | null
          send_status?: string
          sent_at?: string | null
          spf_pass?: boolean | null
          test_address?: string
          updated_at?: string
          user_id?: string
          warming_score?: number | null
          warming_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "deliverability_tests_identity_id_fkey"
            columns: ["identity_id"]
            isOneToOne: false
            referencedRelation: "email_identities"
            referencedColumns: ["id"]
          },
        ]
      }
      discovered_tasks: {
        Row: {
          avg_score: number | null
          category: string
          confidence: number
          created_at: string
          description: string | null
          discovered_by: string | null
          icon: string
          id: string
          is_promoted: boolean
          label: string
          metadata: Json | null
          pattern_hash: string
          prompt: string
          source_sessions: number
          updated_at: string
        }
        Insert: {
          avg_score?: number | null
          category?: string
          confidence?: number
          created_at?: string
          description?: string | null
          discovered_by?: string | null
          icon?: string
          id?: string
          is_promoted?: boolean
          label: string
          metadata?: Json | null
          pattern_hash: string
          prompt: string
          source_sessions?: number
          updated_at?: string
        }
        Update: {
          avg_score?: number | null
          category?: string
          confidence?: number
          created_at?: string
          description?: string | null
          discovered_by?: string | null
          icon?: string
          id?: string
          is_promoted?: boolean
          label?: string
          metadata?: Json | null
          pattern_hash?: string
          prompt?: string
          source_sessions?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_campaigns: {
        Row: {
          agent_run_id: string | null
          autonomy_mode: string
          campaign_type: string
          created_at: string
          emails_bounced: number | null
          emails_opened: number | null
          emails_replied: number | null
          emails_sent: number | null
          id: string
          lead_source: string
          leads_booked: number
          leads_cooled: number
          name: string
          re_engage_months: number
          re_engagement_enabled: boolean
          settings: Json
          status: string
          steps: Json
          total_leads: number
          updated_at: string
          user_id: string
        }
        Insert: {
          agent_run_id?: string | null
          autonomy_mode?: string
          campaign_type?: string
          created_at?: string
          emails_bounced?: number | null
          emails_opened?: number | null
          emails_replied?: number | null
          emails_sent?: number | null
          id?: string
          lead_source?: string
          leads_booked?: number
          leads_cooled?: number
          name: string
          re_engage_months?: number
          re_engagement_enabled?: boolean
          settings?: Json
          status?: string
          steps?: Json
          total_leads?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          agent_run_id?: string | null
          autonomy_mode?: string
          campaign_type?: string
          created_at?: string
          emails_bounced?: number | null
          emails_opened?: number | null
          emails_replied?: number | null
          emails_sent?: number | null
          id?: string
          lead_source?: string
          leads_booked?: number
          leads_cooled?: number
          name?: string
          re_engage_months?: number
          re_engagement_enabled?: boolean
          settings?: Json
          status?: string
          steps?: Json
          total_leads?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_campaigns_agent_run_id_fkey"
            columns: ["agent_run_id"]
            isOneToOne: false
            referencedRelation: "agent_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      email_domains: {
        Row: {
          created_at: string
          dkim_verified: boolean | null
          dmarc_verified: boolean | null
          dns_verified: boolean | null
          domain: string
          id: string
          inframail_hosted: boolean | null
          notes: string | null
          registrar: string | null
          source_domain: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          dkim_verified?: boolean | null
          dmarc_verified?: boolean | null
          dns_verified?: boolean | null
          domain: string
          id?: string
          inframail_hosted?: boolean | null
          notes?: string | null
          registrar?: string | null
          source_domain?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          dkim_verified?: boolean | null
          dmarc_verified?: boolean | null
          dns_verified?: boolean | null
          domain?: string
          id?: string
          inframail_hosted?: boolean | null
          notes?: string | null
          registrar?: string | null
          source_domain?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      email_identities: {
        Row: {
          created_at: string
          daily_send_limit: number | null
          domain_id: string
          email_address: string
          first_name: string
          id: string
          last_name: string
          promoted_at: string | null
          total_sends: number | null
          updated_at: string
          user_id: string
          warming_score: number | null
          warming_status: string | null
        }
        Insert: {
          created_at?: string
          daily_send_limit?: number | null
          domain_id: string
          email_address: string
          first_name: string
          id?: string
          last_name: string
          promoted_at?: string | null
          total_sends?: number | null
          updated_at?: string
          user_id: string
          warming_score?: number | null
          warming_status?: string | null
        }
        Update: {
          created_at?: string
          daily_send_limit?: number | null
          domain_id?: string
          email_address?: string
          first_name?: string
          id?: string
          last_name?: string
          promoted_at?: string | null
          total_sends?: number | null
          updated_at?: string
          user_id?: string
          warming_score?: number | null
          warming_status?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "email_identities_domain_id_fkey"
            columns: ["domain_id"]
            isOneToOne: false
            referencedRelation: "email_domains"
            referencedColumns: ["id"]
          },
        ]
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_sync_config: {
        Row: {
          access_token: string
          created_at: string
          display_name: string | null
          email_address: string
          error_message: string | null
          id: string
          is_default_send: boolean | null
          last_history_id: string | null
          last_sync_at: string | null
          provider: string
          refresh_token: string | null
          scopes: string[] | null
          sync_cursor: string | null
          sync_status: string
          token_expires_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          access_token: string
          created_at?: string
          display_name?: string | null
          email_address: string
          error_message?: string | null
          id?: string
          is_default_send?: boolean | null
          last_history_id?: string | null
          last_sync_at?: string | null
          provider: string
          refresh_token?: string | null
          scopes?: string[] | null
          sync_cursor?: string | null
          sync_status?: string
          token_expires_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          created_at?: string
          display_name?: string | null
          email_address?: string
          error_message?: string | null
          id?: string
          is_default_send?: boolean | null
          last_history_id?: string | null
          last_sync_at?: string | null
          provider?: string
          refresh_token?: string | null
          scopes?: string[] | null
          sync_cursor?: string | null
          sync_status?: string
          token_expires_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      email_tracking: {
        Row: {
          bounced_at: string | null
          campaign_id: string | null
          click_count: number | null
          clicked_at: string | null
          complained_at: string | null
          delivered_at: string | null
          from_email: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          open_count: number | null
          opened_at: string | null
          recipient_email: string
          sent_at: string | null
          subject: string | null
          user_id: string
        }
        Insert: {
          bounced_at?: string | null
          campaign_id?: string | null
          click_count?: number | null
          clicked_at?: string | null
          complained_at?: string | null
          delivered_at?: string | null
          from_email?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          open_count?: number | null
          opened_at?: string | null
          recipient_email: string
          sent_at?: string | null
          subject?: string | null
          user_id: string
        }
        Update: {
          bounced_at?: string | null
          campaign_id?: string | null
          click_count?: number | null
          clicked_at?: string | null
          complained_at?: string | null
          delivered_at?: string | null
          from_email?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          open_count?: number | null
          opened_at?: string | null
          recipient_email?: string
          sent_at?: string | null
          subject?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_tracking_campaign_id_fkey"
            columns: ["campaign_id"]
            isOneToOne: false
            referencedRelation: "email_campaigns"
            referencedColumns: ["id"]
          },
        ]
      }
      email_triage: {
        Row: {
          action_required: boolean
          ai_summary: string | null
          category: string | null
          created_at: string
          id: string
          is_dismissed: boolean
          is_read: boolean
          message_id: string
          outlook_connection_id: string | null
          priority: string
          raw_snippet: string | null
          received_at: string | null
          sender_email: string | null
          sender_name: string | null
          subject: string | null
          suggested_action: string | null
          sync_config_id: string | null
          thread_id: string | null
          user_id: string
        }
        Insert: {
          action_required?: boolean
          ai_summary?: string | null
          category?: string | null
          created_at?: string
          id?: string
          is_dismissed?: boolean
          is_read?: boolean
          message_id: string
          outlook_connection_id?: string | null
          priority?: string
          raw_snippet?: string | null
          received_at?: string | null
          sender_email?: string | null
          sender_name?: string | null
          subject?: string | null
          suggested_action?: string | null
          sync_config_id?: string | null
          thread_id?: string | null
          user_id: string
        }
        Update: {
          action_required?: boolean
          ai_summary?: string | null
          category?: string | null
          created_at?: string
          id?: string
          is_dismissed?: boolean
          is_read?: boolean
          message_id?: string
          outlook_connection_id?: string | null
          priority?: string
          raw_snippet?: string | null
          received_at?: string | null
          sender_email?: string | null
          sender_name?: string | null
          subject?: string | null
          suggested_action?: string | null
          sync_config_id?: string | null
          thread_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_triage_outlook_connection_id_fkey"
            columns: ["outlook_connection_id"]
            isOneToOne: false
            referencedRelation: "outlook_connections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "email_triage_sync_config_id_fkey"
            columns: ["sync_config_id"]
            isOneToOne: false
            referencedRelation: "email_sync_config"
            referencedColumns: ["id"]
          },
        ]
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      email_unsubscribes: {
        Row: {
          created_at: string
          email: string
          id: string
          reason: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          reason?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      engagement_streaks: {
        Row: {
          created_at: string
          current_streak: number
          id: string
          last_active_date: string
          longest_streak: number
          streak_started_at: string
          total_active_days: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          current_streak?: number
          id?: string
          last_active_date?: string
          longest_streak?: number
          streak_started_at?: string
          total_active_days?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_streak?: number
          id?: string
          last_active_date?: string
          longest_streak?: number
          streak_started_at?: string
          total_active_days?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      entities: {
        Row: {
          aliases: string[] | null
          attributes: Json | null
          canonical_name: string
          created_at: string | null
          embedding: string | null
          entity_type: string
          first_seen_at: string | null
          id: string
          last_seen_at: string | null
          mention_count: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          aliases?: string[] | null
          attributes?: Json | null
          canonical_name: string
          created_at?: string | null
          embedding?: string | null
          entity_type: string
          first_seen_at?: string | null
          id?: string
          last_seen_at?: string | null
          mention_count?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          aliases?: string[] | null
          attributes?: Json | null
          canonical_name?: string
          created_at?: string | null
          embedding?: string | null
          entity_type?: string
          first_seen_at?: string | null
          id?: string
          last_seen_at?: string | null
          mention_count?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      entity_relationships: {
        Row: {
          context: string | null
          created_at: string | null
          first_observed_at: string | null
          from_entity_id: string
          id: string
          last_observed_at: string | null
          observation_count: number | null
          relationship_type: string
          strength: number | null
          to_entity_id: string
          user_id: string
        }
        Insert: {
          context?: string | null
          created_at?: string | null
          first_observed_at?: string | null
          from_entity_id: string
          id?: string
          last_observed_at?: string | null
          observation_count?: number | null
          relationship_type: string
          strength?: number | null
          to_entity_id: string
          user_id: string
        }
        Update: {
          context?: string | null
          created_at?: string | null
          first_observed_at?: string | null
          from_entity_id?: string
          id?: string
          last_observed_at?: string | null
          observation_count?: number | null
          relationship_type?: string
          strength?: number | null
          to_entity_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "entity_relationships_from_entity_id_fkey"
            columns: ["from_entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "entity_relationships_to_entity_id_fkey"
            columns: ["to_entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      error_reports: {
        Row: {
          coaching_action: string | null
          coaching_shown: boolean | null
          component: string | null
          created_at: string
          error_message: string | null
          error_stack: string | null
          error_type: string
          http_status: number | null
          id: string
          metadata: Json | null
          page_route: string | null
          request_url: string | null
          resolved: boolean | null
          resolved_at: string | null
          resolved_notes: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          coaching_action?: string | null
          coaching_shown?: boolean | null
          component?: string | null
          created_at?: string
          error_message?: string | null
          error_stack?: string | null
          error_type?: string
          http_status?: number | null
          id?: string
          metadata?: Json | null
          page_route?: string | null
          request_url?: string | null
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_notes?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          coaching_action?: string | null
          coaching_shown?: boolean | null
          component?: string | null
          created_at?: string
          error_message?: string | null
          error_stack?: string | null
          error_type?: string
          http_status?: number | null
          id?: string
          metadata?: Json | null
          page_route?: string | null
          request_url?: string | null
          resolved?: boolean | null
          resolved_at?: string | null
          resolved_notes?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      eval_batches: {
        Row: {
          completed_at: string | null
          created_at: string
          fail_count: number
          id: string
          model_under_test: string | null
          notes: string | null
          partial_count: number
          pass_count: number
          pass_rate: number | null
          prompt_version: string | null
          started_at: string
          status: string
          total_cost_cents: number | null
          total_latency_ms: number | null
          total_scenarios: number
          triggered_by: string | null
        }
        Insert: {
          completed_at?: string | null
          created_at?: string
          fail_count?: number
          id?: string
          model_under_test?: string | null
          notes?: string | null
          partial_count?: number
          pass_count?: number
          pass_rate?: number | null
          prompt_version?: string | null
          started_at?: string
          status?: string
          total_cost_cents?: number | null
          total_latency_ms?: number | null
          total_scenarios?: number
          triggered_by?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          fail_count?: number
          id?: string
          model_under_test?: string | null
          notes?: string | null
          partial_count?: number
          pass_count?: number
          pass_rate?: number | null
          prompt_version?: string | null
          started_at?: string
          status?: string
          total_cost_cents?: number | null
          total_latency_ms?: number | null
          total_scenarios?: number
          triggered_by?: string | null
        }
        Relationships: []
      }
      eval_runs: {
        Row: {
          agent_output: string | null
          batch_id: string
          completed_at: string | null
          cost_cents: number | null
          created_at: string
          error_message: string | null
          feature_area_snapshot: string
          id: string
          judge_must_have_hits: string[] | null
          judge_must_have_misses: string[] | null
          judge_nice_to_have_hits: string[] | null
          judge_reasoning: string | null
          latency_ms: number | null
          scenario_id: string
          scenario_key_snapshot: string
          score: number | null
          started_at: string
          status: string
          verdict: string | null
        }
        Insert: {
          agent_output?: string | null
          batch_id: string
          completed_at?: string | null
          cost_cents?: number | null
          created_at?: string
          error_message?: string | null
          feature_area_snapshot: string
          id?: string
          judge_must_have_hits?: string[] | null
          judge_must_have_misses?: string[] | null
          judge_nice_to_have_hits?: string[] | null
          judge_reasoning?: string | null
          latency_ms?: number | null
          scenario_id: string
          scenario_key_snapshot: string
          score?: number | null
          started_at?: string
          status?: string
          verdict?: string | null
        }
        Update: {
          agent_output?: string | null
          batch_id?: string
          completed_at?: string | null
          cost_cents?: number | null
          created_at?: string
          error_message?: string | null
          feature_area_snapshot?: string
          id?: string
          judge_must_have_hits?: string[] | null
          judge_must_have_misses?: string[] | null
          judge_nice_to_have_hits?: string[] | null
          judge_reasoning?: string | null
          latency_ms?: number | null
          scenario_id?: string
          scenario_key_snapshot?: string
          score?: number | null
          started_at?: string
          status?: string
          verdict?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "eval_runs_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "eval_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eval_runs_scenario_id_fkey"
            columns: ["scenario_id"]
            isOneToOne: false
            referencedRelation: "eval_scenarios"
            referencedColumns: ["id"]
          },
        ]
      }
      eval_scenarios: {
        Row: {
          category: string
          created_at: string
          expected_outcome: string
          feature_area: string
          id: string
          input_prompt: string
          is_active: boolean
          judge_model: string
          name: string
          notes: string | null
          rubric_must_have: string[]
          rubric_nice_to_have: string[]
          scenario_key: string
          target_endpoint: string | null
          target_payload: Json | null
          updated_at: string
        }
        Insert: {
          category: string
          created_at?: string
          expected_outcome: string
          feature_area: string
          id?: string
          input_prompt: string
          is_active?: boolean
          judge_model?: string
          name: string
          notes?: string | null
          rubric_must_have?: string[]
          rubric_nice_to_have?: string[]
          scenario_key: string
          target_endpoint?: string | null
          target_payload?: Json | null
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          expected_outcome?: string
          feature_area?: string
          id?: string
          input_prompt?: string
          is_active?: boolean
          judge_model?: string
          name?: string
          notes?: string | null
          rubric_must_have?: string[]
          rubric_nice_to_have?: string[]
          scenario_key?: string
          target_endpoint?: string | null
          target_payload?: Json | null
          updated_at?: string
        }
        Relationships: []
      }
      feature_request_votes: {
        Row: {
          created_at: string
          id: string
          request_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          request_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          request_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "feature_request_votes_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "feature_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      feature_requests: {
        Row: {
          category: string
          created_at: string
          description: string
          id: string
          title: string
          user_id: string
          votes: number
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          title: string
          user_id: string
          votes?: number
        }
        Update: {
          category?: string
          created_at?: string
          description?: string
          id?: string
          title?: string
          user_id?: string
          votes?: number
        }
        Relationships: []
      }
      glass_paths: {
        Row: {
          created_at: string
          domain: string
          id: string
          intent_name: string
          labels: string[]
          metadata: Json | null
          plan_text: string | null
          selectors: Json | null
          steps: Json
          updated_at: string
          url_patterns: string[]
          verified_status: string
        }
        Insert: {
          created_at?: string
          domain: string
          id?: string
          intent_name: string
          labels?: string[]
          metadata?: Json | null
          plan_text?: string | null
          selectors?: Json | null
          steps?: Json
          updated_at?: string
          url_patterns?: string[]
          verified_status?: string
        }
        Update: {
          created_at?: string
          domain?: string
          id?: string
          intent_name?: string
          labels?: string[]
          metadata?: Json | null
          plan_text?: string | null
          selectors?: Json | null
          steps?: Json
          updated_at?: string
          url_patterns?: string[]
          verified_status?: string
        }
        Relationships: []
      }
      launch_tasks: {
        Row: {
          category: string
          created_at: string
          done_at: string | null
          id: string
          is_done: boolean
          notes: string | null
          priority: string
          sort_order: number
          source: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          done_at?: string | null
          id?: string
          is_done?: boolean
          notes?: string | null
          priority?: string
          sort_order?: number
          source?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          done_at?: string | null
          id?: string
          is_done?: boolean
          notes?: string | null
          priority?: string
          sort_order?: number
          source?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          bounced_at: string | null
          company_name: string | null
          created_at: string
          email: string
          first_name: string | null
          id: string
          last_contacted_at: string | null
          last_name: string | null
          list_name: string | null
          location: string | null
          metadata: Json | null
          notes: string | null
          phone: string | null
          promoted_at: string | null
          promoted_contact_id: string | null
          replied_at: string | null
          source: string
          tags: string[] | null
          times_contacted: number
          title: string | null
          updated_at: string
          user_id: string
          validated_at: string | null
          validation_reason: string | null
          validation_status: string
        }
        Insert: {
          bounced_at?: string | null
          company_name?: string | null
          created_at?: string
          email: string
          first_name?: string | null
          id?: string
          last_contacted_at?: string | null
          last_name?: string | null
          list_name?: string | null
          location?: string | null
          metadata?: Json | null
          notes?: string | null
          phone?: string | null
          promoted_at?: string | null
          promoted_contact_id?: string | null
          replied_at?: string | null
          source?: string
          tags?: string[] | null
          times_contacted?: number
          title?: string | null
          updated_at?: string
          user_id: string
          validated_at?: string | null
          validation_reason?: string | null
          validation_status?: string
        }
        Update: {
          bounced_at?: string | null
          company_name?: string | null
          created_at?: string
          email?: string
          first_name?: string | null
          id?: string
          last_contacted_at?: string | null
          last_name?: string | null
          list_name?: string | null
          location?: string | null
          metadata?: Json | null
          notes?: string | null
          phone?: string | null
          promoted_at?: string | null
          promoted_contact_id?: string | null
          replied_at?: string | null
          source?: string
          tags?: string[] | null
          times_contacted?: number
          title?: string | null
          updated_at?: string
          user_id?: string
          validated_at?: string | null
          validation_reason?: string | null
          validation_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "leads_promoted_contact_id_fkey"
            columns: ["promoted_contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      marketplace_agents: {
        Row: {
          category: string
          created_at: string
          creator_id: string
          description: string
          icon_url: string | null
          id: string
          install_count: number
          is_published: boolean
          is_verified: boolean
          price_cents: number
          rating_count: number
          rating_sum: number
          short_description: string | null
          subcategory: string | null
          tags: string[]
          template_json: Json
          title: string
          updated_at: string
          version: string
        }
        Insert: {
          category?: string
          created_at?: string
          creator_id: string
          description: string
          icon_url?: string | null
          id?: string
          install_count?: number
          is_published?: boolean
          is_verified?: boolean
          price_cents?: number
          rating_count?: number
          rating_sum?: number
          short_description?: string | null
          subcategory?: string | null
          tags?: string[]
          template_json?: Json
          title: string
          updated_at?: string
          version?: string
        }
        Update: {
          category?: string
          created_at?: string
          creator_id?: string
          description?: string
          icon_url?: string | null
          id?: string
          install_count?: number
          is_published?: boolean
          is_verified?: boolean
          price_cents?: number
          rating_count?: number
          rating_sum?: number
          short_description?: string | null
          subcategory?: string | null
          tags?: string[]
          template_json?: Json
          title?: string
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      marketplace_installs: {
        Row: {
          agent_id: string
          id: string
          installed_at: string
          user_id: string
        }
        Insert: {
          agent_id: string
          id?: string
          installed_at?: string
          user_id: string
        }
        Update: {
          agent_id?: string
          id?: string
          installed_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "marketplace_installs_agent_id_fkey"
            columns: ["agent_id"]
            isOneToOne: false
            referencedRelation: "marketplace_agents"
            referencedColumns: ["id"]
          },
        ]
      }
      meeting_recordings: {
        Row: {
          action_items: Json
          ai_summary: string | null
          booking_id: string | null
          created_at: string
          follow_up_drafted: boolean
          follow_up_sent: boolean
          id: string
          key_topics: Json
          recording_url: string | null
          sentiment: string | null
          transcript: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          action_items?: Json
          ai_summary?: string | null
          booking_id?: string | null
          created_at?: string
          follow_up_drafted?: boolean
          follow_up_sent?: boolean
          id?: string
          key_topics?: Json
          recording_url?: string | null
          sentiment?: string | null
          transcript?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          action_items?: Json
          ai_summary?: string | null
          booking_id?: string | null
          created_at?: string
          follow_up_drafted?: boolean
          follow_up_sent?: boolean
          id?: string
          key_topics?: Json
          recording_url?: string | null
          sentiment?: string | null
          transcript?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meeting_recordings_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      memory_entities: {
        Row: {
          confidence: number | null
          created_at: string | null
          entity_id: string
          id: string
          memory_id: string
          role: string | null
          user_id: string
        }
        Insert: {
          confidence?: number | null
          created_at?: string | null
          entity_id: string
          id?: string
          memory_id: string
          role?: string | null
          user_id: string
        }
        Update: {
          confidence?: number | null
          created_at?: string | null
          entity_id?: string
          id?: string
          memory_id?: string
          role?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memory_entities_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "memory_entities_memory_id_fkey"
            columns: ["memory_id"]
            isOneToOne: false
            referencedRelation: "behavioral_memory"
            referencedColumns: ["id"]
          },
        ]
      }
      memory_feedback: {
        Row: {
          context: string | null
          created_at: string
          id: string
          memory_id: string
          signal: number
          user_id: string
        }
        Insert: {
          context?: string | null
          created_at?: string
          id?: string
          memory_id: string
          signal: number
          user_id: string
        }
        Update: {
          context?: string | null
          created_at?: string
          id?: string
          memory_id?: string
          signal?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memory_feedback_memory_id_fkey"
            columns: ["memory_id"]
            isOneToOne: false
            referencedRelation: "shared_memory"
            referencedColumns: ["id"]
          },
        ]
      }
      memory_summaries: {
        Row: {
          created_at: string
          data_types_captured: Json
          domain: string
          id: string
          key_entities: Json
          pattern_summary: string | null
          raw_row_count: number
          summary_month: string
          user_id: string
          visit_count: number
        }
        Insert: {
          created_at?: string
          data_types_captured?: Json
          domain: string
          id?: string
          key_entities?: Json
          pattern_summary?: string | null
          raw_row_count?: number
          summary_month: string
          user_id: string
          visit_count?: number
        }
        Update: {
          created_at?: string
          data_types_captured?: Json
          domain?: string
          id?: string
          key_entities?: Json
          pattern_summary?: string | null
          raw_row_count?: number
          summary_month?: string
          user_id?: string
          visit_count?: number
        }
        Relationships: []
      }
      mesh_warming_messages: {
        Row: {
          body_preview: string | null
          created_at: string
          delivered: boolean | null
          direction: string
          id: string
          opened: boolean | null
          pair_id: string
          replied: boolean | null
          sent_at: string
          subject: string | null
          user_id: string
        }
        Insert: {
          body_preview?: string | null
          created_at?: string
          delivered?: boolean | null
          direction?: string
          id?: string
          opened?: boolean | null
          pair_id: string
          replied?: boolean | null
          sent_at?: string
          subject?: string | null
          user_id: string
        }
        Update: {
          body_preview?: string | null
          created_at?: string
          delivered?: boolean | null
          direction?: string
          id?: string
          opened?: boolean | null
          pair_id?: string
          replied?: boolean | null
          sent_at?: string
          subject?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "mesh_warming_messages_pair_id_fkey"
            columns: ["pair_id"]
            isOneToOne: false
            referencedRelation: "mesh_warming_pairs"
            referencedColumns: ["id"]
          },
        ]
      }
      mesh_warming_pairs: {
        Row: {
          created_at: string
          id: string
          last_exchange_at: string | null
          pair_created_at: string
          status: string
          total_exchanges: number
          updated_at: string
          user_id: string
          warmee_domain_id: string | null
          warmee_email: string
          warmee_score_at_start: number | null
          warmee_score_current: number | null
          warmer_domain_id: string | null
          warmer_email: string
        }
        Insert: {
          created_at?: string
          id?: string
          last_exchange_at?: string | null
          pair_created_at?: string
          status?: string
          total_exchanges?: number
          updated_at?: string
          user_id: string
          warmee_domain_id?: string | null
          warmee_email: string
          warmee_score_at_start?: number | null
          warmee_score_current?: number | null
          warmer_domain_id?: string | null
          warmer_email: string
        }
        Update: {
          created_at?: string
          id?: string
          last_exchange_at?: string | null
          pair_created_at?: string
          status?: string
          total_exchanges?: number
          updated_at?: string
          user_id?: string
          warmee_domain_id?: string | null
          warmee_email?: string
          warmee_score_at_start?: number | null
          warmee_score_current?: number | null
          warmer_domain_id?: string | null
          warmer_email?: string
        }
        Relationships: [
          {
            foreignKeyName: "mesh_warming_pairs_warmee_domain_id_fkey"
            columns: ["warmee_domain_id"]
            isOneToOne: false
            referencedRelation: "email_domains"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "mesh_warming_pairs_warmer_domain_id_fkey"
            columns: ["warmer_domain_id"]
            isOneToOne: false
            referencedRelation: "email_domains"
            referencedColumns: ["id"]
          },
        ]
      }
      nudge_notifications: {
        Row: {
          body: string
          created_at: string
          id: string
          is_read: boolean
          nudge_type: string
          sent_at: string
          title: string
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          is_read?: boolean
          nudge_type?: string
          sent_at?: string
          title: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          is_read?: boolean
          nudge_type?: string
          sent_at?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      org_members: {
        Row: {
          id: string
          invited_by: string | null
          joined_at: string
          org_id: string
          role: Database["public"]["Enums"]["org_role"]
          user_id: string
        }
        Insert: {
          id?: string
          invited_by?: string | null
          joined_at?: string
          org_id: string
          role?: Database["public"]["Enums"]["org_role"]
          user_id: string
        }
        Update: {
          id?: string
          invited_by?: string | null
          joined_at?: string
          org_id?: string
          role?: Database["public"]["Enums"]["org_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "org_members_org_id_fkey"
            columns: ["org_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
          settings: Json
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          name: string
          settings?: Json
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          settings?: Json
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      outlook_connections: {
        Row: {
          access_token: string
          created_at: string
          email_address: string
          id: string
          last_sync_at: string | null
          refresh_token: string | null
          sync_status: string
          token_expires_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          access_token: string
          created_at?: string
          email_address: string
          id?: string
          last_sync_at?: string | null
          refresh_token?: string | null
          sync_status?: string
          token_expires_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          created_at?: string
          email_address?: string
          id?: string
          last_sync_at?: string | null
          refresh_token?: string | null
          sync_status?: string
          token_expires_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      pinned_tasks: {
        Row: {
          created_at: string
          id: string
          sort_order: number | null
          task_action: string
          task_description: string | null
          task_icon: string | null
          task_key: string
          task_tag: string | null
          task_title: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          sort_order?: number | null
          task_action: string
          task_description?: string | null
          task_icon?: string | null
          task_key: string
          task_tag?: string | null
          task_title: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          sort_order?: number | null
          task_action?: string
          task_description?: string | null
          task_icon?: string | null
          task_key?: string
          task_tag?: string | null
          task_title?: string
          user_id?: string
        }
        Relationships: []
      }
      popular_queries: {
        Row: {
          category: string | null
          created_at: string | null
          id: string
          last_asked_at: string | null
          normalized_query: string
          promoted_to_task: boolean | null
          query_count: number | null
          query_text: string
          task_template_id: string | null
          updated_at: string | null
        }
        Insert: {
          category?: string | null
          created_at?: string | null
          id?: string
          last_asked_at?: string | null
          normalized_query: string
          promoted_to_task?: boolean | null
          query_count?: number | null
          query_text: string
          task_template_id?: string | null
          updated_at?: string | null
        }
        Update: {
          category?: string | null
          created_at?: string | null
          id?: string
          last_asked_at?: string | null
          normalized_query?: string
          promoted_to_task?: boolean | null
          query_count?: number | null
          query_text?: string
          task_template_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "popular_queries_task_template_id_fkey"
            columns: ["task_template_id"]
            isOneToOne: false
            referencedRelation: "task_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      product_listings: {
        Row: {
          category: string | null
          created_at: string
          currency: string
          description: string | null
          id: string
          is_active: boolean
          is_recurring: boolean
          masking_config: Json
          price_cents: number
          product_type: string
          purchase_count: number
          recurring_interval: string | null
          seller_id: string
          source_report_id: string | null
          source_shared_page_id: string | null
          stripe_price_id: string | null
          stripe_product_id: string | null
          tags: string[] | null
          title: string
          updated_at: string
          view_count: number
        }
        Insert: {
          category?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_recurring?: boolean
          masking_config?: Json
          price_cents?: number
          product_type?: string
          purchase_count?: number
          recurring_interval?: string | null
          seller_id: string
          source_report_id?: string | null
          source_shared_page_id?: string | null
          stripe_price_id?: string | null
          stripe_product_id?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          category?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_recurring?: boolean
          masking_config?: Json
          price_cents?: number
          product_type?: string
          purchase_count?: number
          recurring_interval?: string | null
          seller_id?: string
          source_report_id?: string | null
          source_shared_page_id?: string | null
          stripe_price_id?: string | null
          stripe_product_id?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: []
      }
      product_purchases: {
        Row: {
          amount_cents: number
          buyer_account_created: boolean
          buyer_email: string
          buyer_user_id: string | null
          created_at: string
          currency: string
          id: string
          is_recurring: boolean
          listing_id: string
          platform_fee_cents: number
          referral_source: string | null
          seller_earning_cents: number
          seller_id: string
          status: string
          stripe_payment_id: string | null
          stripe_subscription_id: string | null
          unlocked_page_id: string | null
          updated_at: string
        }
        Insert: {
          amount_cents: number
          buyer_account_created?: boolean
          buyer_email: string
          buyer_user_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          is_recurring?: boolean
          listing_id: string
          platform_fee_cents?: number
          referral_source?: string | null
          seller_earning_cents?: number
          seller_id: string
          status?: string
          stripe_payment_id?: string | null
          stripe_subscription_id?: string | null
          unlocked_page_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          buyer_account_created?: boolean
          buyer_email?: string
          buyer_user_id?: string | null
          created_at?: string
          currency?: string
          id?: string
          is_recurring?: boolean
          listing_id?: string
          platform_fee_cents?: number
          referral_source?: string | null
          seller_earning_cents?: number
          seller_id?: string
          status?: string
          stripe_payment_id?: string | null
          stripe_subscription_id?: string | null
          unlocked_page_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_purchases_listing_id_fkey"
            columns: ["listing_id"]
            isOneToOne: false
            referencedRelation: "product_listings"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          experience_tier: string
          id: string
          identity_verified: boolean
          stripe_connect_id: string | null
          updated_at: string
          user_id: string
          verified_at: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          experience_tier?: string
          id?: string
          identity_verified?: boolean
          stripe_connect_id?: string | null
          updated_at?: string
          user_id: string
          verified_at?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          experience_tier?: string
          id?: string
          identity_verified?: boolean
          stripe_connect_id?: string | null
          updated_at?: string
          user_id?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      project_messages: {
        Row: {
          body: string
          channel: string
          created_at: string
          id: string
          message_type: string
          metadata: Json | null
          project_id: string
          read_at: string | null
          recipient_id: string | null
          sender_id: string | null
          sender_name: string | null
          sent_at: string | null
          subject: string | null
        }
        Insert: {
          body: string
          channel?: string
          created_at?: string
          id?: string
          message_type?: string
          metadata?: Json | null
          project_id: string
          read_at?: string | null
          recipient_id?: string | null
          sender_id?: string | null
          sender_name?: string | null
          sent_at?: string | null
          subject?: string | null
        }
        Update: {
          body?: string
          channel?: string
          created_at?: string
          id?: string
          message_type?: string
          metadata?: Json | null
          project_id?: string
          read_at?: string | null
          recipient_id?: string | null
          sender_id?: string | null
          sender_name?: string | null
          sent_at?: string | null
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_messages_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_messages_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "project_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      project_participants: {
        Row: {
          contribution_data: Json | null
          created_at: string
          email: string | null
          id: string
          invited_at: string | null
          last_activity_at: string | null
          last_reminded_at: string | null
          metadata: Json | null
          name: string
          phone: string | null
          project_id: string
          reminder_count: number
          responded_at: string | null
          role: string
          status: string
          updated_at: string
          user_id: string | null
        }
        Insert: {
          contribution_data?: Json | null
          created_at?: string
          email?: string | null
          id?: string
          invited_at?: string | null
          last_activity_at?: string | null
          last_reminded_at?: string | null
          metadata?: Json | null
          name: string
          phone?: string | null
          project_id: string
          reminder_count?: number
          responded_at?: string | null
          role?: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          contribution_data?: Json | null
          created_at?: string
          email?: string | null
          id?: string
          invited_at?: string | null
          last_activity_at?: string | null
          last_reminded_at?: string | null
          metadata?: Json | null
          name?: string
          phone?: string | null
          project_id?: string
          reminder_count?: number
          responded_at?: string | null
          role?: string
          status?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_participants_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          allow_peer_sharing: boolean
          completed_at: string | null
          cover_image_url: string | null
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          invite_message: string | null
          invite_subject: string | null
          launched_at: string | null
          participant_count: number
          project_type: string
          questions: Json | null
          response_count: number
          settings: Json | null
          share_slug: string | null
          status: string
          theme_config: Json | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          allow_peer_sharing?: boolean
          completed_at?: string | null
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          invite_message?: string | null
          invite_subject?: string | null
          launched_at?: string | null
          participant_count?: number
          project_type?: string
          questions?: Json | null
          response_count?: number
          settings?: Json | null
          share_slug?: string | null
          status?: string
          theme_config?: Json | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          allow_peer_sharing?: boolean
          completed_at?: string | null
          cover_image_url?: string | null
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          invite_message?: string | null
          invite_subject?: string | null
          launched_at?: string | null
          participant_count?: number
          project_type?: string
          questions?: Json | null
          response_count?: number
          settings?: Json | null
          share_slug?: string | null
          status?: string
          theme_config?: Json | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      referral_commissions: {
        Row: {
          buyer_user_id: string
          commission_cents: number
          commission_rate: number
          created_at: string
          eligible_until: string
          id: string
          purchase_id: string | null
          seller_id: string
          source_event: string
          status: string
        }
        Insert: {
          buyer_user_id: string
          commission_cents?: number
          commission_rate?: number
          created_at?: string
          eligible_until: string
          id?: string
          purchase_id?: string | null
          seller_id: string
          source_event?: string
          status?: string
        }
        Update: {
          buyer_user_id?: string
          commission_cents?: number
          commission_rate?: number
          created_at?: string
          eligible_until?: string
          id?: string
          purchase_id?: string | null
          seller_id?: string
          source_event?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "referral_commissions_purchase_id_fkey"
            columns: ["purchase_id"]
            isOneToOne: false
            referencedRelation: "product_purchases"
            referencedColumns: ["id"]
          },
        ]
      }
      report_configs: {
        Row: {
          created_at: string
          description: string | null
          dimensions: Json
          format_preferences: Json
          id: string
          is_active: boolean
          last_generated_at: string | null
          name: string
          schedule: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          dimensions?: Json
          format_preferences?: Json
          id?: string
          is_active?: boolean
          last_generated_at?: string | null
          name: string
          schedule?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          dimensions?: Json
          format_preferences?: Json
          id?: string
          is_active?: boolean
          last_generated_at?: string | null
          name?: string
          schedule?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      report_feedback: {
        Row: {
          accuracy_rating: string | null
          comment: string | null
          created_at: string
          id: string
          metadata: Json | null
          rating: string
          respondent_email: string | null
          shared_page_id: string | null
          slug: string
        }
        Insert: {
          accuracy_rating?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          metadata?: Json | null
          rating: string
          respondent_email?: string | null
          shared_page_id?: string | null
          slug: string
        }
        Update: {
          accuracy_rating?: string | null
          comment?: string | null
          created_at?: string
          id?: string
          metadata?: Json | null
          rating?: string
          respondent_email?: string | null
          shared_page_id?: string | null
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_feedback_shared_page_id_fkey"
            columns: ["shared_page_id"]
            isOneToOne: false
            referencedRelation: "shared_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      review_items: {
        Row: {
          created_at: string
          id: string
          metadata: Json | null
          note: string
          page_title: string | null
          page_url: string | null
          screenshot_url: string | null
          session_id: string
          sort_order: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          metadata?: Json | null
          note?: string
          page_title?: string | null
          page_url?: string | null
          screenshot_url?: string | null
          session_id: string
          sort_order?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          metadata?: Json | null
          note?: string
          page_title?: string | null
          page_url?: string | null
          screenshot_url?: string | null
          session_id?: string
          sort_order?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_items_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "review_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      review_sessions: {
        Row: {
          created_at: string
          description: string | null
          id: string
          status: string
          tags: string[] | null
          target_url: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          status?: string
          tags?: string[] | null
          target_url?: string | null
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          status?: string
          tags?: string[] | null
          target_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sales_documents: {
        Row: {
          admin_only: boolean
          category: string | null
          contact_id: string | null
          created_at: string
          deal_id: string | null
          description: string | null
          external_link: string | null
          file_size: number | null
          file_type: string | null
          file_url: string | null
          id: string
          name: string
          project_id: string | null
          tags: string[] | null
          updated_at: string
          usage_count: number | null
          user_id: string
          visibility: string
        }
        Insert: {
          admin_only?: boolean
          category?: string | null
          contact_id?: string | null
          created_at?: string
          deal_id?: string | null
          description?: string | null
          external_link?: string | null
          file_size?: number | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          name: string
          project_id?: string | null
          tags?: string[] | null
          updated_at?: string
          usage_count?: number | null
          user_id: string
          visibility?: string
        }
        Update: {
          admin_only?: boolean
          category?: string | null
          contact_id?: string | null
          created_at?: string
          deal_id?: string | null
          description?: string | null
          external_link?: string | null
          file_size?: number | null
          file_type?: string | null
          file_url?: string | null
          id?: string
          name?: string
          project_id?: string | null
          tags?: string[] | null
          updated_at?: string
          usage_count?: number | null
          user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "sales_documents_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_documents_deal_id_fkey"
            columns: ["deal_id"]
            isOneToOne: false
            referencedRelation: "deals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_documents_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      session_archives: {
        Row: {
          changes_made: Json | null
          created_at: string
          decisions_made: Json | null
          features_documented: Json | null
          files_changed: string[] | null
          id: string
          metadata: Json | null
          next_session_context: string | null
          pending_tasks: Json | null
          raw_transcript: string | null
          requests_log: Json | null
          sentiment_signals: Json | null
          session_date: string
          session_title: string
          summary: string | null
          topics: string[] | null
          updated_at: string
          user_id: string
        }
        Insert: {
          changes_made?: Json | null
          created_at?: string
          decisions_made?: Json | null
          features_documented?: Json | null
          files_changed?: string[] | null
          id?: string
          metadata?: Json | null
          next_session_context?: string | null
          pending_tasks?: Json | null
          raw_transcript?: string | null
          requests_log?: Json | null
          sentiment_signals?: Json | null
          session_date?: string
          session_title?: string
          summary?: string | null
          topics?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          changes_made?: Json | null
          created_at?: string
          decisions_made?: Json | null
          features_documented?: Json | null
          files_changed?: string[] | null
          id?: string
          metadata?: Json | null
          next_session_context?: string | null
          pending_tasks?: Json | null
          raw_transcript?: string | null
          requests_log?: Json | null
          sentiment_signals?: Json | null
          session_date?: string
          session_title?: string
          summary?: string | null
          topics?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shadow_contacts: {
        Row: {
          company: string | null
          confidence_score: number | null
          created_at: string
          display_name: string | null
          email: string
          first_name: string | null
          id: string
          interaction_count: number
          last_name: string | null
          last_seen_at: string | null
          merge_group_id: string | null
          metadata: Json | null
          phone: string | null
          promoted_at: string | null
          promoted_contact_id: string | null
          source_account: string
          source_type: string
          title: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          company?: string | null
          confidence_score?: number | null
          created_at?: string
          display_name?: string | null
          email: string
          first_name?: string | null
          id?: string
          interaction_count?: number
          last_name?: string | null
          last_seen_at?: string | null
          merge_group_id?: string | null
          metadata?: Json | null
          phone?: string | null
          promoted_at?: string | null
          promoted_contact_id?: string | null
          source_account?: string
          source_type?: string
          title?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          company?: string | null
          confidence_score?: number | null
          created_at?: string
          display_name?: string | null
          email?: string
          first_name?: string | null
          id?: string
          interaction_count?: number
          last_name?: string | null
          last_seen_at?: string | null
          merge_group_id?: string | null
          metadata?: Json | null
          phone?: string | null
          promoted_at?: string | null
          promoted_contact_id?: string | null
          source_account?: string
          source_type?: string
          title?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shadow_contacts_promoted_contact_id_fkey"
            columns: ["promoted_contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_memory: {
        Row: {
          created_at: string
          embedding: string | null
          event_type: string
          id: string
          metadata: Json
          payload: Json
          payload_hash: string | null
          source_app: string | null
          source_artifact_id: string | null
          source_product: string
          source_project_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          embedding?: string | null
          event_type?: string
          id?: string
          metadata?: Json
          payload?: Json
          payload_hash?: string | null
          source_app?: string | null
          source_artifact_id?: string | null
          source_product?: string
          source_project_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          embedding?: string | null
          event_type?: string
          id?: string
          metadata?: Json
          payload?: Json
          payload_hash?: string | null
          source_app?: string | null
          source_artifact_id?: string | null
          source_product?: string
          source_project_id?: string | null
          user_id?: string
        }
        Relationships: []
      }
      shared_pages: {
        Row: {
          collaborator_ids: string[] | null
          content: Json
          created_at: string
          id: string
          is_public: boolean
          owner_id: string
          page_type: string
          slug: string
          title: string
          updated_at: string
          view_count: number
        }
        Insert: {
          collaborator_ids?: string[] | null
          content?: Json
          created_at?: string
          id?: string
          is_public?: boolean
          owner_id: string
          page_type?: string
          slug: string
          title: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          collaborator_ids?: string[] | null
          content?: Json
          created_at?: string
          id?: string
          is_public?: boolean
          owner_id?: string
          page_type?: string
          slug?: string
          title?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: []
      }
      skill_performance: {
        Row: {
          created_at: string
          criteria_met: number | null
          criteria_total: number | null
          dimensions_covered: number | null
          dimensions_expected: number | null
          evidence_density: number | null
          execution_context: Json | null
          flags_count: number | null
          id: string
          overall_score: number
          passed: boolean
          quantification_rate: number | null
          skill_id: string | null
          source_function: string | null
          specificity_score: number | null
          structure_score: number | null
          task_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          criteria_met?: number | null
          criteria_total?: number | null
          dimensions_covered?: number | null
          dimensions_expected?: number | null
          evidence_density?: number | null
          execution_context?: Json | null
          flags_count?: number | null
          id?: string
          overall_score: number
          passed?: boolean
          quantification_rate?: number | null
          skill_id?: string | null
          source_function?: string | null
          specificity_score?: number | null
          structure_score?: number | null
          task_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          criteria_met?: number | null
          criteria_total?: number | null
          dimensions_covered?: number | null
          dimensions_expected?: number | null
          evidence_density?: number | null
          execution_context?: Json | null
          flags_count?: number | null
          id?: string
          overall_score?: number
          passed?: boolean
          quantification_rate?: number | null
          skill_id?: string | null
          source_function?: string | null
          specificity_score?: number | null
          structure_score?: number | null
          task_id?: string
          user_id?: string
        }
        Relationships: []
      }
      social_drafts: {
        Row: {
          created_at: string
          draft_text: string
          id: string
          platform: string
          posted_at: string | null
          source_text: string | null
          source_url: string | null
          status: string
          user_angle: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          draft_text: string
          id?: string
          platform?: string
          posted_at?: string | null
          source_text?: string | null
          source_url?: string | null
          status?: string
          user_angle?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          draft_text?: string
          id?: string
          platform?: string
          posted_at?: string | null
          source_text?: string | null
          source_url?: string | null
          status?: string
          user_angle?: string | null
          user_id?: string
        }
        Relationships: []
      }
      social_interactions: {
        Row: {
          copied_at: string
          created_at: string
          id: string
          original_post_text: string
          platform: string
          post_author_handle: string | null
          post_author_name: string | null
          post_url: string | null
          relevance_score: number | null
          response_text: string
          response_tone: string | null
          response_type: string | null
          strategy_context_name: string | null
          user_id: string
          user_intent: string | null
        }
        Insert: {
          copied_at?: string
          created_at?: string
          id?: string
          original_post_text: string
          platform: string
          post_author_handle?: string | null
          post_author_name?: string | null
          post_url?: string | null
          relevance_score?: number | null
          response_text: string
          response_tone?: string | null
          response_type?: string | null
          strategy_context_name?: string | null
          user_id: string
          user_intent?: string | null
        }
        Update: {
          copied_at?: string
          created_at?: string
          id?: string
          original_post_text?: string
          platform?: string
          post_author_handle?: string | null
          post_author_name?: string | null
          post_url?: string | null
          relevance_score?: number | null
          response_text?: string
          response_tone?: string | null
          response_type?: string | null
          strategy_context_name?: string | null
          user_id?: string
          user_intent?: string | null
        }
        Relationships: []
      }
      social_knowledge_base: {
        Row: {
          content: string
          created_at: string
          entry_type: string
          id: string
          metadata: Json | null
          platform: string | null
          tags: string[] | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          entry_type?: string
          id?: string
          metadata?: Json | null
          platform?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          entry_type?: string
          id?: string
          metadata?: Json | null
          platform?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      social_posts: {
        Row: {
          content: string
          created_at: string
          id: string
          media_urls: string[] | null
          metadata: Json | null
          platform: string
          published_at: string | null
          scheduled_for: string | null
          source_text: string | null
          source_url: string | null
          status: string
          updated_at: string
          user_angle: string | null
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          media_urls?: string[] | null
          metadata?: Json | null
          platform?: string
          published_at?: string | null
          scheduled_for?: string | null
          source_text?: string | null
          source_url?: string | null
          status?: string
          updated_at?: string
          user_angle?: string | null
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          media_urls?: string[] | null
          metadata?: Json | null
          platform?: string
          published_at?: string | null
          scheduled_for?: string | null
          source_text?: string | null
          source_url?: string | null
          status?: string
          updated_at?: string
          user_angle?: string | null
          user_id?: string
        }
        Relationships: []
      }
      social_reply_analytics: {
        Row: {
          clicked_profile: boolean | null
          comments: number | null
          context_name: string | null
          created_at: string
          id: string
          impressions: number | null
          likes: number | null
          notes: string | null
          original_post_text: string | null
          platform: string
          post_url: string | null
          posted_at: string | null
          reply_text: string
          reposts: number | null
          tone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          clicked_profile?: boolean | null
          comments?: number | null
          context_name?: string | null
          created_at?: string
          id?: string
          impressions?: number | null
          likes?: number | null
          notes?: string | null
          original_post_text?: string | null
          platform?: string
          post_url?: string | null
          posted_at?: string | null
          reply_text: string
          reposts?: number | null
          tone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          clicked_profile?: boolean | null
          comments?: number | null
          context_name?: string | null
          created_at?: string
          id?: string
          impressions?: number | null
          likes?: number | null
          notes?: string | null
          original_post_text?: string | null
          platform?: string
          post_url?: string | null
          posted_at?: string | null
          reply_text?: string
          reposts?: number | null
          tone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      strategy_contexts: {
        Row: {
          context_text: string
          created_at: string
          description: string | null
          file_paths: string[] | null
          id: string
          is_default: boolean
          name: string
          tags: string[] | null
          updated_at: string
          user_id: string
        }
        Insert: {
          context_text?: string
          created_at?: string
          description?: string | null
          file_paths?: string[] | null
          id?: string
          is_default?: boolean
          name: string
          tags?: string[] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          context_text?: string
          created_at?: string
          description?: string | null
          file_paths?: string[] | null
          id?: string
          is_default?: boolean
          name?: string
          tags?: string[] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          plan: string
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      task_audit_results: {
        Row: {
          alignment_notes: string | null
          alignment_score: number | null
          created_at: string
          error_message: string | null
          id: string
          input_prompt: string
          input_steps: string[] | null
          output_response: string | null
          run_id: string
          status: string
          task_category: string | null
          task_label: string
          task_source: string
        }
        Insert: {
          alignment_notes?: string | null
          alignment_score?: number | null
          created_at?: string
          error_message?: string | null
          id?: string
          input_prompt: string
          input_steps?: string[] | null
          output_response?: string | null
          run_id: string
          status?: string
          task_category?: string | null
          task_label: string
          task_source?: string
        }
        Update: {
          alignment_notes?: string | null
          alignment_score?: number | null
          created_at?: string
          error_message?: string | null
          id?: string
          input_prompt?: string
          input_steps?: string[] | null
          output_response?: string | null
          run_id?: string
          status?: string
          task_category?: string | null
          task_label?: string
          task_source?: string
        }
        Relationships: []
      }
      task_outputs: {
        Row: {
          content: string
          created_at: string
          format: string
          id: string
          metadata: Json | null
          task_id: string | null
          title: string
          tool_id: string
          user_id: string
        }
        Insert: {
          content?: string
          created_at?: string
          format?: string
          id?: string
          metadata?: Json | null
          task_id?: string | null
          title?: string
          tool_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          format?: string
          id?: string
          metadata?: Json | null
          task_id?: string | null
          title?: string
          tool_id?: string
          user_id?: string
        }
        Relationships: []
      }
      task_submissions: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          original_task_id: string | null
          price_cents: number | null
          pricing_type: string
          review_status: string
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_notes: string | null
          source_workflow_id: string | null
          submission_type: string
          tags: string[] | null
          task_config: Json
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          original_task_id?: string | null
          price_cents?: number | null
          pricing_type?: string
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          source_workflow_id?: string | null
          submission_type?: string
          tags?: string[] | null
          task_config?: Json
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          original_task_id?: string | null
          price_cents?: number | null
          pricing_type?: string
          review_status?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_notes?: string | null
          source_workflow_id?: string | null
          submission_type?: string
          tags?: string[] | null
          task_config?: Json
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_submissions_source_workflow_id_fkey"
            columns: ["source_workflow_id"]
            isOneToOne: false
            referencedRelation: "agent_workflows"
            referencedColumns: ["id"]
          },
        ]
      }
      task_templates: {
        Row: {
          action_schema: Json
          category: string
          confidence_threshold: number
          created_at: string
          description: string
          id: string
          is_active: boolean
          is_system: boolean
          offer_copy: string
          subcategory: string | null
          success_rate: number | null
          suggestion_type: string
          title: string
          trigger_patterns: Json
          trigger_type: string
          updated_at: string
          usage_count: number
        }
        Insert: {
          action_schema?: Json
          category?: string
          confidence_threshold?: number
          created_at?: string
          description: string
          id?: string
          is_active?: boolean
          is_system?: boolean
          offer_copy: string
          subcategory?: string | null
          success_rate?: number | null
          suggestion_type?: string
          title: string
          trigger_patterns?: Json
          trigger_type?: string
          updated_at?: string
          usage_count?: number
        }
        Update: {
          action_schema?: Json
          category?: string
          confidence_threshold?: number
          created_at?: string
          description?: string
          id?: string
          is_active?: boolean
          is_system?: boolean
          offer_copy?: string
          subcategory?: string | null
          success_rate?: number | null
          suggestion_type?: string
          title?: string
          trigger_patterns?: Json
          trigger_type?: string
          updated_at?: string
          usage_count?: number
        }
        Relationships: []
      }
      task_trust_scores: {
        Row: {
          auto_promoted_at: string | null
          consent_tier: string
          created_at: string
          id: string
          last_run_at: string | null
          successful_runs: number
          task_type: string
          total_runs: number
          updated_at: string
          user_id: string
        }
        Insert: {
          auto_promoted_at?: string | null
          consent_tier?: string
          created_at?: string
          id?: string
          last_run_at?: string | null
          successful_runs?: number
          task_type: string
          total_runs?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          auto_promoted_at?: string | null
          consent_tier?: string
          created_at?: string
          id?: string
          last_run_at?: string | null
          successful_runs?: number
          task_type?: string
          total_runs?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      template_activity: {
        Row: {
          activity_type: string
          created_at: string
          id: string
          template_id: string
          user_id: string
        }
        Insert: {
          activity_type?: string
          created_at?: string
          id?: string
          template_id: string
          user_id: string
        }
        Update: {
          activity_type?: string
          created_at?: string
          id?: string
          template_id?: string
          user_id?: string
        }
        Relationships: []
      }
      tour_definitions: {
        Row: {
          branding: Json
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          project_slug: string
          steps: Json
          title: string
          tour_key: string
          trigger_selector: string | null
          trigger_type: string
          updated_at: string
        }
        Insert: {
          branding?: Json
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          project_slug: string
          steps?: Json
          title: string
          tour_key?: string
          trigger_selector?: string | null
          trigger_type?: string
          updated_at?: string
        }
        Update: {
          branding?: Json
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          project_slug?: string
          steps?: Json
          title?: string
          tour_key?: string
          trigger_selector?: string | null
          trigger_type?: string
          updated_at?: string
        }
        Relationships: []
      }
      tribute_participants: {
        Row: {
          created_at: string
          email: string
          id: string
          invited_at: string | null
          name: string
          notes: string | null
          phone: string | null
          tribute_slug: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          invited_at?: string | null
          name: string
          notes?: string | null
          phone?: string | null
          tribute_slug?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          invited_at?: string | null
          name?: string
          notes?: string | null
          phone?: string | null
          tribute_slug?: string
        }
        Relationships: []
      }
      usage_events: {
        Row: {
          created_at: string
          event_data: Json | null
          event_type: string
          id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          event_data?: Json | null
          event_type?: string
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          event_data?: Json | null
          event_type?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      user_creations: {
        Row: {
          content: Json
          created_at: string
          creation_type: string
          id: string
          metadata: Json | null
          share_url: string | null
          shared_page_id: string | null
          status: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          user_id: string
          view_count: number
        }
        Insert: {
          content?: Json
          created_at?: string
          creation_type?: string
          id?: string
          metadata?: Json | null
          share_url?: string | null
          shared_page_id?: string | null
          status?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          user_id: string
          view_count?: number
        }
        Update: {
          content?: Json
          created_at?: string
          creation_type?: string
          id?: string
          metadata?: Json | null
          share_url?: string | null
          shared_page_id?: string | null
          status?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_creations_shared_page_id_fkey"
            columns: ["shared_page_id"]
            isOneToOne: false
            referencedRelation: "shared_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      user_email_connections: {
        Row: {
          created_at: string
          email_address: string
          id: string
          is_active: boolean
          is_default: boolean
          label: string
          last_send_at: string | null
          last_verified_at: string | null
          provider: string
          smtp_host: string | null
          smtp_password_encrypted: string | null
          smtp_port: number | null
          smtp_username: string | null
          total_sends: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email_address: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          label?: string
          last_send_at?: string | null
          last_verified_at?: string | null
          provider?: string
          smtp_host?: string | null
          smtp_password_encrypted?: string | null
          smtp_port?: number | null
          smtp_username?: string | null
          total_sends?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email_address?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          label?: string
          last_send_at?: string | null
          last_verified_at?: string | null
          provider?: string
          smtp_host?: string | null
          smtp_password_encrypted?: string | null
          smtp_port?: number | null
          smtp_username?: string | null
          total_sends?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_metrics: {
        Row: {
          created_at: string
          event_data: Json | null
          event_type: string
          id: string
          page_path: string | null
          referrer: string | null
          user_agent: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          event_data?: Json | null
          event_type?: string
          id?: string
          page_path?: string | null
          referrer?: string | null
          user_agent?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          event_data?: Json | null
          event_type?: string
          id?: string
          page_path?: string | null
          referrer?: string | null
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          active_context: string
          active_surfaces: string[]
          ai_coaching_style: string
          consent_tier: string
          created_at: string
          excluded_domains: string[]
          hipaa_mode: boolean
          id: string
          monitoring_mode: string
          onboarding_completed: boolean
          onboarding_completed_at: string | null
          onboarding_progress: Json
          persona: string
          pii_masking: boolean
          privacy_mode: string
          report_dimensions: Json
          report_schedule: string
          report_time: string
          retention_days: number
          updated_at: string
          user_id: string
        }
        Insert: {
          active_context?: string
          active_surfaces?: string[]
          ai_coaching_style?: string
          consent_tier?: string
          created_at?: string
          excluded_domains?: string[]
          hipaa_mode?: boolean
          id?: string
          monitoring_mode?: string
          onboarding_completed?: boolean
          onboarding_completed_at?: string | null
          onboarding_progress?: Json
          persona?: string
          pii_masking?: boolean
          privacy_mode?: string
          report_dimensions?: Json
          report_schedule?: string
          report_time?: string
          retention_days?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          active_context?: string
          active_surfaces?: string[]
          ai_coaching_style?: string
          consent_tier?: string
          created_at?: string
          excluded_domains?: string[]
          hipaa_mode?: boolean
          id?: string
          monitoring_mode?: string
          onboarding_completed?: boolean
          onboarding_completed_at?: string | null
          onboarding_progress?: Json
          persona?: string
          pii_masking?: boolean
          privacy_mode?: string
          report_dimensions?: Json
          report_schedule?: string
          report_time?: string
          retention_days?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      verification_codes: {
        Row: {
          code: string
          created_at: string
          email: string
          expires_at: string
          id: string
          used: boolean
          user_id: string
        }
        Insert: {
          code: string
          created_at?: string
          email: string
          expires_at: string
          id?: string
          used?: boolean
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          used?: boolean
          user_id?: string
        }
        Relationships: []
      }
      waitlist: {
        Row: {
          created_at: string
          email: string
          id: string
          invite_code: string | null
          is_approved: boolean
          used_at: string | null
          used_by: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          invite_code?: string | null
          is_approved?: boolean
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          invite_code?: string | null
          is_approved?: boolean
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: []
      }
      waitlist_signups: {
        Row: {
          created_at: string
          email: string
          id: string
          product: string
          source: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          product?: string
          source?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          product?: string
          source?: string | null
        }
        Relationships: []
      }
      wellness_appointments: {
        Row: {
          appointment_type: string
          created_at: string
          id: string
          location: string | null
          notes: string | null
          person_id: string
          reminder_sent: boolean | null
          scheduled_at: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          appointment_type?: string
          created_at?: string
          id?: string
          location?: string | null
          notes?: string | null
          person_id: string
          reminder_sent?: boolean | null
          scheduled_at: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          appointment_type?: string
          created_at?: string
          id?: string
          location?: string | null
          notes?: string | null
          person_id?: string
          reminder_sent?: boolean | null
          scheduled_at?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wellness_appointments_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "wellness_people"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_contacts: {
        Row: {
          created_at: string
          email: string | null
          id: string
          name: string
          notes: string | null
          organization: string | null
          person_id: string
          phone: string | null
          role: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          organization?: string | null
          person_id: string
          phone?: string | null
          role?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          organization?: string | null
          person_id?: string
          phone?: string | null
          role?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wellness_contacts_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "wellness_people"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_doctor_items: {
        Row: {
          answer_notes: string | null
          appointment_id: string | null
          content: string
          created_at: string
          id: string
          is_answered: boolean
          item_type: string
          person_id: string
          recording_duration_seconds: number | null
          recording_url: string | null
          sort_order: number
          updated_at: string
          user_id: string
        }
        Insert: {
          answer_notes?: string | null
          appointment_id?: string | null
          content?: string
          created_at?: string
          id?: string
          is_answered?: boolean
          item_type?: string
          person_id: string
          recording_duration_seconds?: number | null
          recording_url?: string | null
          sort_order?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          answer_notes?: string | null
          appointment_id?: string | null
          content?: string
          created_at?: string
          id?: string
          is_answered?: boolean
          item_type?: string
          person_id?: string
          recording_duration_seconds?: number | null
          recording_url?: string | null
          sort_order?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wellness_doctor_items_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "wellness_appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wellness_doctor_items_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "wellness_people"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_dose_logs: {
        Row: {
          created_at: string
          id: string
          logged_by: string
          medication_id: string
          person_id: string
          taken_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          logged_by?: string
          medication_id: string
          person_id: string
          taken_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          logged_by?: string
          medication_id?: string
          person_id?: string
          taken_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wellness_dose_logs_medication_id_fkey"
            columns: ["medication_id"]
            isOneToOne: false
            referencedRelation: "wellness_medications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wellness_dose_logs_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "wellness_people"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_family_comments: {
        Row: {
          author_email: string | null
          author_name: string
          body: string
          created_at: string
          id: string
          update_id: string
        }
        Insert: {
          author_email?: string | null
          author_name: string
          body: string
          created_at?: string
          id?: string
          update_id: string
        }
        Update: {
          author_email?: string | null
          author_name?: string
          body?: string
          created_at?: string
          id?: string
          update_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wellness_family_comments_update_id_fkey"
            columns: ["update_id"]
            isOneToOne: false
            referencedRelation: "wellness_family_updates"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_family_updates: {
        Row: {
          body: string
          body_snapshot: Json | null
          created_at: string
          id: string
          mood: string | null
          person_id: string
          share_token: string | null
          title: string | null
          updated_at: string
          user_id: string
          visibility: string
        }
        Insert: {
          body: string
          body_snapshot?: Json | null
          created_at?: string
          id?: string
          mood?: string | null
          person_id: string
          share_token?: string | null
          title?: string | null
          updated_at?: string
          user_id: string
          visibility?: string
        }
        Update: {
          body?: string
          body_snapshot?: Json | null
          created_at?: string
          id?: string
          mood?: string | null
          person_id?: string
          share_token?: string | null
          title?: string | null
          updated_at?: string
          user_id?: string
          visibility?: string
        }
        Relationships: [
          {
            foreignKeyName: "wellness_family_updates_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "wellness_people"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_journal_entries: {
        Row: {
          body: string | null
          body_parts: string[] | null
          created_at: string
          id: string
          modifiers: string[] | null
          mood: string
          person_id: string
          user_id: string
        }
        Insert: {
          body?: string | null
          body_parts?: string[] | null
          created_at?: string
          id?: string
          modifiers?: string[] | null
          mood: string
          person_id: string
          user_id: string
        }
        Update: {
          body?: string | null
          body_parts?: string[] | null
          created_at?: string
          id?: string
          modifiers?: string[] | null
          mood?: string
          person_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wellness_journal_entries_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "wellness_people"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_labs_uploads: {
        Row: {
          created_at: string
          description: string | null
          file_name: string
          file_type: string | null
          file_url: string
          id: string
          key_values: Json | null
          lab_date: string | null
          person_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          file_name: string
          file_type?: string | null
          file_url: string
          id?: string
          key_values?: Json | null
          lab_date?: string | null
          person_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          file_name?: string
          file_type?: string | null
          file_url?: string
          id?: string
          key_values?: Json | null
          lab_date?: string | null
          person_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wellness_labs_uploads_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "wellness_people"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_medications: {
        Row: {
          created_at: string
          hours_between_doses: number
          id: string
          name: string
          person_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          hours_between_doses?: number
          id?: string
          name: string
          person_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          hours_between_doses?: number
          id?: string
          name?: string
          person_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wellness_medications_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "wellness_people"
            referencedColumns: ["id"]
          },
        ]
      }
      wellness_people: {
        Row: {
          created_at: string
          id: string
          journey_type: string | null
          name: string
          share_token: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          journey_type?: string | null
          name: string
          share_token?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          journey_type?: string | null
          name?: string
          share_token?: string | null
          user_id?: string
        }
        Relationships: []
      }
      wellness_support_calendar: {
        Row: {
          created_at: string
          description: string
          id: string
          notes: string | null
          person_id: string
          scheduled_date: string
          share_token: string | null
          status: string
          supporter_email: string | null
          supporter_name: string
          supporter_phone: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          description: string
          id?: string
          notes?: string | null
          person_id: string
          scheduled_date: string
          share_token?: string | null
          status?: string
          supporter_email?: string | null
          supporter_name: string
          supporter_phone?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          notes?: string | null
          person_id?: string
          scheduled_date?: string
          share_token?: string | null
          status?: string
          supporter_email?: string | null
          supporter_name?: string
          supporter_phone?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wellness_support_calendar_person_id_fkey"
            columns: ["person_id"]
            isOneToOne: false
            referencedRelation: "wellness_people"
            referencedColumns: ["id"]
          },
        ]
      }
      widget_analytics: {
        Row: {
          created_at: string
          event_type: string
          id: string
          metadata: Json
          page_url: string | null
          project_slug: string
          session_id: string | null
          step_index: number | null
          tour_key: string | null
          user_agent: string | null
        }
        Insert: {
          created_at?: string
          event_type?: string
          id?: string
          metadata?: Json
          page_url?: string | null
          project_slug: string
          session_id?: string | null
          step_index?: number | null
          tour_key?: string | null
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          id?: string
          metadata?: Json
          page_url?: string | null
          project_slug?: string
          session_id?: string | null
          step_index?: number | null
          tour_key?: string | null
          user_agent?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      agent_credentials_safe: {
        Row: {
          created_at: string | null
          id: string | null
          is_active: boolean | null
          last_used_at: string | null
          metadata: Json | null
          scopes: string[] | null
          service_label: string | null
          service_name: string | null
          token_expires_at: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          last_used_at?: string | null
          metadata?: Json | null
          scopes?: string[] | null
          service_label?: string | null
          service_name?: string | null
          token_expires_at?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          is_active?: boolean | null
          last_used_at?: string | null
          metadata?: Json | null
          scopes?: string[] | null
          service_label?: string | null
          service_name?: string | null
          token_expires_at?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      get_org_role: {
        Args: { _org_id: string; _user_id: string }
        Returns: Database["public"]["Enums"]["org_role"]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_page_view: { Args: { p_slug: string }; Returns: undefined }
      increment_trigger_count: { Args: { p_id: string }; Returns: undefined }
      increment_votes: {
        Args: { p_delta: number; p_request_id: string }
        Returns: undefined
      }
      is_org_member: {
        Args: { _org_id: string; _user_id: string }
        Returns: boolean
      }
      log_audit: {
        Args: {
          _action: string
          _metadata?: Json
          _resource_id?: string
          _resource_type: string
          _user_id: string
        }
        Returns: undefined
      }
      match_shared_memory: {
        Args: {
          filter_event_type?: string
          filter_source_app?: string
          match_count?: number
          match_threshold?: number
          match_user_id: string
          query_embedding: string
        }
        Returns: {
          created_at: string
          event_type: string
          id: string
          metadata: Json
          payload: Json
          similarity: number
          source_app: string
          source_artifact_id: string
          source_product: string
        }[]
      }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "member"
      org_role: "owner" | "admin" | "member" | "viewer"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "member"],
      org_role: ["owner", "admin", "member", "viewer"],
    },
  },
} as const
