
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "ai_usage": {
                  Row: {
                    "call_id": string | null,"created_at": string,"id": number,"kind": string,"quantity": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "call_id"?: string | null,"created_at"?: string,"id"?: never,"kind": string,"quantity"?: number,"user_id": string
                  }
                  Update: {
                    "call_id"?: string | null,"created_at"?: string,"id"?: never,"kind"?: string,"quantity"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "ai_usage_call_id_fkey"
      columns: ["call_id"]
isOneToOne: false
      referencedRelation: "calls"
      referencedColumns: ["id"]
    }
                  ]
                },"app_admins": {
                  Row: {
                    "created_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"assistant_conversations": {
                  Row: {
                    "created_at": string,"id": string,"title": string,"updated_at": string,"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"title"?: string,"updated_at"?: string,"user_id"?: string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"title"?: string,"updated_at"?: string,"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assistant_conversations_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"assistant_messages": {
                  Row: {
                    "actions": NonNullable<Json>,"content": string,"conversation_id": string,"created_at": string,"engine": string | null,"id": string,"role": string,"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actions"?: NonNullable<Json>,"content": string,"conversation_id": string,"created_at"?: string,"engine"?: string | null,"id"?: string,"role": string,"user_id"?: string,"workspace_id": string
                  }
                  Update: {
                    "actions"?: NonNullable<Json>,"content"?: string,"conversation_id"?: string,"created_at"?: string,"engine"?: string | null,"id"?: string,"role"?: string,"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "assistant_messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "assistant_conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "assistant_messages_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"beta_invitations": {
                  Row: {
                    "accepted_at": string | null,"created_at": string,"email": string,"id": string,"note": string | null,"revoked_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"created_at"?: string,"email": string,"id"?: string,"note"?: string | null,"revoked_at"?: string | null
                  }
                  Update: {
                    "accepted_at"?: string | null,"created_at"?: string,"email"?: string,"id"?: string,"note"?: string | null,"revoked_at"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"business_profiles": {
                  Row: {
                    "activity_other": string | null,"activity_type": Database["public"]['Enums']["activity_type"] | null,"common_objections": string | null,"company_name": string | null,"competitors": string | null,"created_at": string,"description": string | null,"goals": string | null,"guarantees": string | null,"ideal_customer": string | null,"instructions": string | null,"main_goal": string | null,"main_goal_other": string | null,"objection_responses": string | null,"offer_summary": string | null,"positioning": string | null,"prospect_pains": string | null,"sales_process": string | null,"selling_points": string | null,"tone": string | null,"updated_at": string,"website": string | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_other"?: string | null,"activity_type"?: Database["public"]['Enums']["activity_type"] | null,"common_objections"?: string | null,"company_name"?: string | null,"competitors"?: string | null,"created_at"?: string,"description"?: string | null,"goals"?: string | null,"guarantees"?: string | null,"ideal_customer"?: string | null,"instructions"?: string | null,"main_goal"?: string | null,"main_goal_other"?: string | null,"objection_responses"?: string | null,"offer_summary"?: string | null,"positioning"?: string | null,"prospect_pains"?: string | null,"sales_process"?: string | null,"selling_points"?: string | null,"tone"?: string | null,"updated_at"?: string,"website"?: string | null,"workspace_id": string
                  }
                  Update: {
                    "activity_other"?: string | null,"activity_type"?: Database["public"]['Enums']["activity_type"] | null,"common_objections"?: string | null,"company_name"?: string | null,"competitors"?: string | null,"created_at"?: string,"description"?: string | null,"goals"?: string | null,"guarantees"?: string | null,"ideal_customer"?: string | null,"instructions"?: string | null,"main_goal"?: string | null,"main_goal_other"?: string | null,"objection_responses"?: string | null,"offer_summary"?: string | null,"positioning"?: string | null,"prospect_pains"?: string | null,"sales_process"?: string | null,"selling_points"?: string | null,"tone"?: string | null,"updated_at"?: string,"website"?: string | null,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "business_profiles_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: true
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"calendar_connections": {
                  Row: {
                    "account_label": string | null,"created_at": string,"id": string,"last_error": string | null,"last_synced_at": string | null,"provider": string,"status": string,"updated_at": string,"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_label"?: string | null,"created_at"?: string,"id"?: string,"last_error"?: string | null,"last_synced_at"?: string | null,"provider": string,"status"?: string,"updated_at"?: string,"user_id": string,"workspace_id": string
                  }
                  Update: {
                    "account_label"?: string | null,"created_at"?: string,"id"?: string,"last_error"?: string | null,"last_synced_at"?: string | null,"provider"?: string,"status"?: string,"updated_at"?: string,"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "calendar_connections_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"calendar_events": {
                  Row: {
                    "all_day": boolean,"attendees": NonNullable<Json>,"classification": string,"connection_id": string,"created_at": string,"description": string | null,"ends_at": string | null,"external_id": string,"ical_uid": string | null,"id": string,"is_private": boolean,"meeting_url": string | null,"platform": string | null,"prospect_company": string | null,"prospect_name": string | null,"provider": string,"source_updated_at": string | null,"starts_at": string,"status": string,"time_zone": string | null,"title": string | null,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "all_day"?: boolean,"attendees"?: NonNullable<Json>,"classification"?: string,"connection_id": string,"created_at"?: string,"description"?: string | null,"ends_at"?: string | null,"external_id": string,"ical_uid"?: string | null,"id"?: string,"is_private"?: boolean,"meeting_url"?: string | null,"platform"?: string | null,"prospect_company"?: string | null,"prospect_name"?: string | null,"provider": string,"source_updated_at"?: string | null,"starts_at": string,"status"?: string,"time_zone"?: string | null,"title"?: string | null,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "all_day"?: boolean,"attendees"?: NonNullable<Json>,"classification"?: string,"connection_id"?: string,"created_at"?: string,"description"?: string | null,"ends_at"?: string | null,"external_id"?: string,"ical_uid"?: string | null,"id"?: string,"is_private"?: boolean,"meeting_url"?: string | null,"platform"?: string | null,"prospect_company"?: string | null,"prospect_name"?: string | null,"provider"?: string,"source_updated_at"?: string | null,"starts_at"?: string,"status"?: string,"time_zone"?: string | null,"title"?: string | null,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "calendar_events_connection_id_fkey"
      columns: ["connection_id"]
isOneToOne: false
      referencedRelation: "calendar_connections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "calendar_events_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"call_preparations": {
                  Row: {
                    "calendar_event_id": string | null,"context": string | null,"copilot_profile_id": string | null,"created_at": string,"duration_minutes": number | null,"id": string,"known_info": string | null,"meeting_type": string | null,"meeting_url": string | null,"notes": string | null,"objections_to_anticipate": string | null,"objective": string | null,"offer_id": string | null,"prospect_company": string | null,"prospect_name": string | null,"prospect_website": string | null,"scheduled_at": string | null,"time_zone": string,"title": string | null,"updated_at": string,"used_at": string | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "calendar_event_id"?: string | null,"context"?: string | null,"copilot_profile_id"?: string | null,"created_at"?: string,"duration_minutes"?: number | null,"id"?: string,"known_info"?: string | null,"meeting_type"?: string | null,"meeting_url"?: string | null,"notes"?: string | null,"objections_to_anticipate"?: string | null,"objective"?: string | null,"offer_id"?: string | null,"prospect_company"?: string | null,"prospect_name"?: string | null,"prospect_website"?: string | null,"scheduled_at"?: string | null,"time_zone"?: string,"title"?: string | null,"updated_at"?: string,"used_at"?: string | null,"workspace_id": string
                  }
                  Update: {
                    "calendar_event_id"?: string | null,"context"?: string | null,"copilot_profile_id"?: string | null,"created_at"?: string,"duration_minutes"?: number | null,"id"?: string,"known_info"?: string | null,"meeting_type"?: string | null,"meeting_url"?: string | null,"notes"?: string | null,"objections_to_anticipate"?: string | null,"objective"?: string | null,"offer_id"?: string | null,"prospect_company"?: string | null,"prospect_name"?: string | null,"prospect_website"?: string | null,"scheduled_at"?: string | null,"time_zone"?: string,"title"?: string | null,"updated_at"?: string,"used_at"?: string | null,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "call_preparations_calendar_event_id_fkey"
      columns: ["calendar_event_id"]
isOneToOne: true
      referencedRelation: "calendar_events"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "call_preparations_copilot_profile_id_fkey"
      columns: ["copilot_profile_id"]
isOneToOne: false
      referencedRelation: "copilot_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "call_preparations_offer_id_fkey"
      columns: ["offer_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "call_preparations_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"calls": {
                  Row: {
                    "analysis": Json | null,"consent_acknowledged_at": string | null,"consent_notice_version": string | null,"copilot_profile_id": string | null,"created_at": string,"created_by": string | null,"duration_seconds": number | null,"ended_at": string | null,"id": string,"meeting_type": string | null,"offer_id": string | null,"outcome": string | null,"outcome_amount": number | null,"outcome_recorded_at": string | null,"platform": string,"preparation_id": string | null,"prospect_company": string | null,"prospect_name": string | null,"started_at": string,"status": Database["public"]['Enums']["call_status"],"suggestion_mode": Database["public"]['Enums']["engine_mode"],"title": string,"transcription_mode": Database["public"]['Enums']["engine_mode"],"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "analysis"?: Json | null,"consent_acknowledged_at"?: string | null,"consent_notice_version"?: string | null,"copilot_profile_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"duration_seconds"?: number | null,"ended_at"?: string | null,"id"?: string,"meeting_type"?: string | null,"offer_id"?: string | null,"outcome"?: string | null,"outcome_amount"?: number | null,"outcome_recorded_at"?: string | null,"platform"?: string,"preparation_id"?: string | null,"prospect_company"?: string | null,"prospect_name"?: string | null,"started_at"?: string,"status"?: Database["public"]['Enums']["call_status"],"suggestion_mode"?: Database["public"]['Enums']["engine_mode"],"title": string,"transcription_mode"?: Database["public"]['Enums']["engine_mode"],"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "analysis"?: Json | null,"consent_acknowledged_at"?: string | null,"consent_notice_version"?: string | null,"copilot_profile_id"?: string | null,"created_at"?: string,"created_by"?: string | null,"duration_seconds"?: number | null,"ended_at"?: string | null,"id"?: string,"meeting_type"?: string | null,"offer_id"?: string | null,"outcome"?: string | null,"outcome_amount"?: number | null,"outcome_recorded_at"?: string | null,"platform"?: string,"preparation_id"?: string | null,"prospect_company"?: string | null,"prospect_name"?: string | null,"started_at"?: string,"status"?: Database["public"]['Enums']["call_status"],"suggestion_mode"?: Database["public"]['Enums']["engine_mode"],"title"?: string,"transcription_mode"?: Database["public"]['Enums']["engine_mode"],"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "calls_copilot_profile_id_fkey"
      columns: ["copilot_profile_id"]
isOneToOne: false
      referencedRelation: "copilot_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "calls_offer_id_fkey"
      columns: ["offer_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "calls_preparation_id_fkey"
      columns: ["preparation_id"]
isOneToOne: false
      referencedRelation: "call_preparations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "calls_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"copilot_profile_knowledge": {
                  Row: {
                    "copilot_profile_id": string,"knowledge_source_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "copilot_profile_id": string,"knowledge_source_id": string,"workspace_id": string
                  }
                  Update: {
                    "copilot_profile_id"?: string,"knowledge_source_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "copilot_profile_knowledge_copilot_profile_id_fkey"
      columns: ["copilot_profile_id"]
isOneToOne: false
      referencedRelation: "copilot_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "copilot_profile_knowledge_knowledge_source_id_fkey"
      columns: ["knowledge_source_id"]
isOneToOne: false
      referencedRelation: "knowledge_sources"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "copilot_profile_knowledge_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"copilot_profile_offers": {
                  Row: {
                    "copilot_profile_id": string,"offer_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "copilot_profile_id": string,"offer_id": string,"workspace_id": string
                  }
                  Update: {
                    "copilot_profile_id"?: string,"offer_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "copilot_profile_offers_copilot_profile_id_fkey"
      columns: ["copilot_profile_id"]
isOneToOne: false
      referencedRelation: "copilot_profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "copilot_profile_offers_offer_id_fkey"
      columns: ["offer_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "copilot_profile_offers_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"copilot_profiles": {
                  Row: {
                    "behavior": NonNullable<Json>,"created_at": string,"description": string | null,"id": string,"instructions": (string)[],"is_default": boolean,"main_goal": string | null,"meeting_type": string | null,"methodology": string | null,"name": string,"tone": string | null,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "behavior"?: NonNullable<Json>,"created_at"?: string,"description"?: string | null,"id"?: string,"instructions"?: (string)[],"is_default"?: boolean,"main_goal"?: string | null,"meeting_type"?: string | null,"methodology"?: string | null,"name": string,"tone"?: string | null,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "behavior"?: NonNullable<Json>,"created_at"?: string,"description"?: string | null,"id"?: string,"instructions"?: (string)[],"is_default"?: boolean,"main_goal"?: string | null,"meeting_type"?: string | null,"methodology"?: string | null,"name"?: string,"tone"?: string | null,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "copilot_profiles_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"extension_auth_codes": {
                  Row: {
                    "code_challenge": string,"code_hash": string,"created_at": string,"expires_at": string,"extension_id": string,"used_at": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code_challenge": string,"code_hash": string,"created_at"?: string,"expires_at": string,"extension_id": string,"used_at"?: string | null,"user_id": string
                  }
                  Update: {
                    "code_challenge"?: string,"code_hash"?: string,"created_at"?: string,"expires_at"?: string,"extension_id"?: string,"used_at"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"extension_sessions": {
                  Row: {
                    "access_expires_at": string,"access_token_hash": string,"created_at": string,"id": string,"label": string,"last_used_at": string | null,"refresh_expires_at": string,"refresh_token_hash": string,"revoked_at": string | null,"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "access_expires_at": string,"access_token_hash": string,"created_at"?: string,"id"?: string,"label"?: string,"last_used_at"?: string | null,"refresh_expires_at": string,"refresh_token_hash": string,"revoked_at"?: string | null,"user_id": string,"workspace_id": string
                  }
                  Update: {
                    "access_expires_at"?: string,"access_token_hash"?: string,"created_at"?: string,"id"?: string,"label"?: string,"last_used_at"?: string | null,"refresh_expires_at"?: string,"refresh_token_hash"?: string,"revoked_at"?: string | null,"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "extension_sessions_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"feedback": {
                  Row: {
                    "created_at": string,"id": string,"kind": string,"message": string,"page": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"kind": string,"message": string,"page"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"kind"?: string,"message"?: string,"page"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"knowledge_sources": {
                  Row: {
                    "category": string | null,"content": string | null,"created_at": string,"file_name": string | null,"id": string,"kind": Database["public"]['Enums']["knowledge_kind"],"mime_type": string | null,"offer_id": string | null,"processed_at": string | null,"size_bytes": number | null,"status": Database["public"]['Enums']["knowledge_status"],"status_detail": string | null,"storage_path": string | null,"title": string,"updated_at": string,"url": string | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string | null,"content"?: string | null,"created_at"?: string,"file_name"?: string | null,"id"?: string,"kind": Database["public"]['Enums']["knowledge_kind"],"mime_type"?: string | null,"offer_id"?: string | null,"processed_at"?: string | null,"size_bytes"?: number | null,"status"?: Database["public"]['Enums']["knowledge_status"],"status_detail"?: string | null,"storage_path"?: string | null,"title": string,"updated_at"?: string,"url"?: string | null,"workspace_id": string
                  }
                  Update: {
                    "category"?: string | null,"content"?: string | null,"created_at"?: string,"file_name"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["knowledge_kind"],"mime_type"?: string | null,"offer_id"?: string | null,"processed_at"?: string | null,"size_bytes"?: number | null,"status"?: Database["public"]['Enums']["knowledge_status"],"status_detail"?: string | null,"storage_path"?: string | null,"title"?: string,"updated_at"?: string,"url"?: string | null,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "knowledge_sources_offer_id_fkey"
      columns: ["offer_id"]
isOneToOne: false
      referencedRelation: "offers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "knowledge_sources_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "body": string | null,"created_at": string,"id": string,"kind": string,"link": string | null,"read_at": string | null,"title": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body"?: string | null,"created_at"?: string,"id"?: string,"kind": string,"link"?: string | null,"read_at"?: string | null,"title": string,"user_id": string
                  }
                  Update: {
                    "body"?: string | null,"created_at"?: string,"id"?: string,"kind"?: string,"link"?: string | null,"read_at"?: string | null,"title"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"offers": {
                  Row: {
                    "benefits": string | null,"created_at": string,"description": string | null,"differentiators": string | null,"features": string | null,"guarantees": string | null,"id": string,"ideal_customer": string | null,"name": string,"notes": string | null,"objections": NonNullable<Json>,"price_label": string | null,"problems": string | null,"selling_points": string | null,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "benefits"?: string | null,"created_at"?: string,"description"?: string | null,"differentiators"?: string | null,"features"?: string | null,"guarantees"?: string | null,"id"?: string,"ideal_customer"?: string | null,"name": string,"notes"?: string | null,"objections"?: NonNullable<Json>,"price_label"?: string | null,"problems"?: string | null,"selling_points"?: string | null,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "benefits"?: string | null,"created_at"?: string,"description"?: string | null,"differentiators"?: string | null,"features"?: string | null,"guarantees"?: string | null,"id"?: string,"ideal_customer"?: string | null,"name"?: string,"notes"?: string | null,"objections"?: NonNullable<Json>,"price_label"?: string | null,"problems"?: string | null,"selling_points"?: string | null,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "offers_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"first_name": string | null,"id": string,"last_name": string | null,"onboarding_completed_at": string | null,"onboarding_step": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"first_name"?: string | null,"id": string,"last_name"?: string | null,"onboarding_completed_at"?: string | null,"onboarding_step"?: string,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"first_name"?: string | null,"id"?: string,"last_name"?: string | null,"onboarding_completed_at"?: string | null,"onboarding_step"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rate_limit_hits": {
                  Row: {
                    "hit_at": string,"key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "hit_at"?: string,"key": string
                  }
                  Update: {
                    "hit_at"?: string,"key"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rewards_admin_log": {
                  Row: {
                    "action": string,"admin_id": string | null,"created_at": string,"details": Json | null,"id": number,"target": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"admin_id"?: string | null,"created_at"?: string,"details"?: Json | null,"id"?: never,"target"?: string | null
                  }
                  Update: {
                    "action"?: string,"admin_id"?: string | null,"created_at"?: string,"details"?: Json | null,"id"?: never,"target"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"rewards_events": {
                  Row: {
                    "created_at": string,"description": string,"ends_at": string,"id": string,"multiplier": number,"starts_at": string,"status": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string,"ends_at": string,"id"?: string,"multiplier"?: number,"starts_at": string,"status"?: string,"title": string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string,"ends_at"?: string,"id"?: string,"multiplier"?: number,"starts_at"?: string,"status"?: string,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rewards_items": {
                  Row: {
                    "category": string,"cost": number,"created_at": string,"description": string,"digital_content": string | null,"ends_at": string | null,"fulfillment": string,"id": string,"image_path": string | null,"per_member_limit": number,"slug": string,"sort": number,"starts_at": string | null,"status": string,"stock": number | null,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"cost": number,"created_at"?: string,"description"?: string,"digital_content"?: string | null,"ends_at"?: string | null,"fulfillment"?: string,"id"?: string,"image_path"?: string | null,"per_member_limit"?: number,"slug": string,"sort"?: number,"starts_at"?: string | null,"status"?: string,"stock"?: number | null,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "category"?: string,"cost"?: number,"created_at"?: string,"description"?: string,"digital_content"?: string | null,"ends_at"?: string | null,"fulfillment"?: string,"id"?: string,"image_path"?: string | null,"per_member_limit"?: number,"slug"?: string,"sort"?: number,"starts_at"?: string | null,"status"?: string,"stock"?: number | null,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rewards_ledger": {
                  Row: {
                    "amount": number,"created_at": string,"created_by": string | null,"id": number,"idem_key": string,"kind": string,"label": string,"member_id": string,"ref_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"created_at"?: string,"created_by"?: string | null,"id"?: never,"idem_key": string,"kind": string,"label": string,"member_id": string,"ref_id"?: string | null
                  }
                  Update: {
                    "amount"?: number,"created_at"?: string,"created_by"?: string | null,"id"?: never,"idem_key"?: string,"kind"?: string,"label"?: string,"member_id"?: string,"ref_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "rewards_ledger_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "rewards_members"
      referencedColumns: ["id"]
    }
                  ]
                },"rewards_login_tokens": {
                  Row: {
                    "created_at": string,"expires_at": string,"member_id": string,"token_hash": string,"used_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"expires_at": string,"member_id": string,"token_hash": string,"used_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"expires_at"?: string,"member_id"?: string,"token_hash"?: string,"used_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "rewards_login_tokens_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "rewards_members"
      referencedColumns: ["id"]
    }
                  ]
                },"rewards_members": {
                  Row: {
                    "created_at": string,"display_name": string | null,"email": string,"email_canonical": string,"hide_from_leaderboard": boolean,"id": string,"last_seen_at": string | null,"linked_at": string | null,"referral_code": string,"referred_by": string | null,"signup_device_hash": string | null,"signup_ip_hash": string | null,"status": string,"user_id": string | null,"verified_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name"?: string | null,"email": string,"email_canonical": string,"hide_from_leaderboard"?: boolean,"id"?: string,"last_seen_at"?: string | null,"linked_at"?: string | null,"referral_code": string,"referred_by"?: string | null,"signup_device_hash"?: string | null,"signup_ip_hash"?: string | null,"status"?: string,"user_id"?: string | null,"verified_at"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string | null,"email"?: string,"email_canonical"?: string,"hide_from_leaderboard"?: boolean,"id"?: string,"last_seen_at"?: string | null,"linked_at"?: string | null,"referral_code"?: string,"referred_by"?: string | null,"signup_device_hash"?: string | null,"signup_ip_hash"?: string | null,"status"?: string,"user_id"?: string | null,"verified_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "rewards_members_referred_by_fkey"
      columns: ["referred_by"]
isOneToOne: false
      referencedRelation: "rewards_members"
      referencedColumns: ["id"]
    }
                  ]
                },"rewards_mission_completions": {
                  Row: {
                    "answers": Json | null,"created_at": string,"id": string,"member_id": string,"mission_id": string,"period_key": string,"points": number | null,"proof": string | null,"review_note": string | null,"reviewed_at": string | null,"reviewed_by": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answers"?: Json | null,"created_at"?: string,"id"?: string,"member_id": string,"mission_id": string,"period_key": string,"points"?: number | null,"proof"?: string | null,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string
                  }
                  Update: {
                    "answers"?: Json | null,"created_at"?: string,"id"?: string,"member_id"?: string,"mission_id"?: string,"period_key"?: string,"points"?: number | null,"proof"?: string | null,"review_note"?: string | null,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rewards_mission_completions_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "rewards_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rewards_mission_completions_mission_id_fkey"
      columns: ["mission_id"]
isOneToOne: false
      referencedRelation: "rewards_missions"
      referencedColumns: ["id"]
    }
                  ]
                },"rewards_missions": {
                  Row: {
                    "action_label": string | null,"action_url": string | null,"auto_rule": string | null,"cadence": string,"created_at": string,"description": string,"ends_at": string | null,"event_id": string | null,"icon": string,"id": string,"max_per_member": number | null,"points": number,"proof": string,"questions": NonNullable<Json>,"slug": string,"sort": number,"starts_at": string | null,"status": string,"title": string,"updated_at": string,"validation": string
                  }
                  ComputedFields: never
                  Insert: {
                    "action_label"?: string | null,"action_url"?: string | null,"auto_rule"?: string | null,"cadence"?: string,"created_at"?: string,"description"?: string,"ends_at"?: string | null,"event_id"?: string | null,"icon"?: string,"id"?: string,"max_per_member"?: number | null,"points": number,"proof"?: string,"questions"?: NonNullable<Json>,"slug": string,"sort"?: number,"starts_at"?: string | null,"status"?: string,"title": string,"updated_at"?: string,"validation"?: string
                  }
                  Update: {
                    "action_label"?: string | null,"action_url"?: string | null,"auto_rule"?: string | null,"cadence"?: string,"created_at"?: string,"description"?: string,"ends_at"?: string | null,"event_id"?: string | null,"icon"?: string,"id"?: string,"max_per_member"?: number | null,"points"?: number,"proof"?: string,"questions"?: NonNullable<Json>,"slug"?: string,"sort"?: number,"starts_at"?: string | null,"status"?: string,"title"?: string,"updated_at"?: string,"validation"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rewards_missions_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "rewards_events"
      referencedColumns: ["id"]
    }
                  ]
                },"rewards_redemptions": {
                  Row: {
                    "cancelled_at": string | null,"cost": number,"created_at": string,"fulfilled_at": string | null,"id": string,"item_id": string,"member_id": string,"note": string | null,"shipping": Json | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cancelled_at"?: string | null,"cost": number,"created_at"?: string,"fulfilled_at"?: string | null,"id"?: string,"item_id": string,"member_id": string,"note"?: string | null,"shipping"?: Json | null,"status"?: string
                  }
                  Update: {
                    "cancelled_at"?: string | null,"cost"?: number,"created_at"?: string,"fulfilled_at"?: string | null,"id"?: string,"item_id"?: string,"member_id"?: string,"note"?: string | null,"shipping"?: Json | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rewards_redemptions_item_id_fkey"
      columns: ["item_id"]
isOneToOne: false
      referencedRelation: "rewards_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rewards_redemptions_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "rewards_members"
      referencedColumns: ["id"]
    }
                  ]
                },"rewards_referrals": {
                  Row: {
                    "available_at": string,"created_at": string,"credited_at": string | null,"flags": (string)[],"id": string,"referee_id": string,"referrer_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "available_at": string,"created_at"?: string,"credited_at"?: string | null,"flags"?: (string)[],"id"?: string,"referee_id": string,"referrer_id": string,"status"?: string
                  }
                  Update: {
                    "available_at"?: string,"created_at"?: string,"credited_at"?: string | null,"flags"?: (string)[],"id"?: string,"referee_id"?: string,"referrer_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rewards_referrals_referee_id_fkey"
      columns: ["referee_id"]
isOneToOne: true
      referencedRelation: "rewards_members"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "rewards_referrals_referrer_id_fkey"
      columns: ["referrer_id"]
isOneToOne: false
      referencedRelation: "rewards_members"
      referencedColumns: ["id"]
    }
                  ]
                },"rewards_sessions": {
                  Row: {
                    "created_at": string,"expires_at": string,"member_id": string,"revoked_at": string | null,"token_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"expires_at": string,"member_id": string,"revoked_at"?: string | null,"token_hash": string
                  }
                  Update: {
                    "created_at"?: string,"expires_at"?: string,"member_id"?: string,"revoked_at"?: string | null,"token_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "rewards_sessions_member_id_fkey"
      columns: ["member_id"]
isOneToOne: false
      referencedRelation: "rewards_members"
      referencedColumns: ["id"]
    }
                  ]
                },"rewards_settings": {
                  Row: {
                    "id": boolean,"referee_bonus": number,"referral_hold_hours": number,"referral_weekly_cap": number,"signups_per_ip_daily": number,"tiers": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: boolean,"referee_bonus"?: number,"referral_hold_hours"?: number,"referral_weekly_cap"?: number,"signups_per_ip_daily"?: number,"tiers"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "id"?: boolean,"referee_bonus"?: number,"referral_hold_hours"?: number,"referral_weekly_cap"?: number,"signups_per_ip_daily"?: number,"tiers"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"site_events": {
                  Row: {
                    "created_at": string,"day": string,"device": string | null,"id": number,"kind": string,"label": string | null,"path": string,"source": string | null,"visitor": string,"zone": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"day"?: string,"device"?: string | null,"id"?: never,"kind": string,"label"?: string | null,"path": string,"source"?: string | null,"visitor": string,"zone"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"day"?: string,"device"?: string | null,"id"?: never,"kind"?: string,"label"?: string | null,"path"?: string,"source"?: string | null,"visitor"?: string,"zone"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"site_presence": {
                  Row: {
                    "device": string | null,"last_seen": string,"path": string,"source": string | null,"started_at": string,"visitor": string
                  }
                  ComputedFields: never
                  Insert: {
                    "device"?: string | null,"last_seen"?: string,"path": string,"source"?: string | null,"started_at"?: string,"visitor": string
                  }
                  Update: {
                    "device"?: string | null,"last_seen"?: string,"path"?: string,"source"?: string | null,"started_at"?: string,"visitor"?: string
                  }
                  Relationships: [
                    
                  ]
                },"site_salts": {
                  Row: {
                    "day": string,"salt": string
                  }
                  ComputedFields: never
                  Insert: {
                    "day": string,"salt"?: string
                  }
                  Update: {
                    "day"?: string,"salt"?: string
                  }
                  Relationships: [
                    
                  ]
                },"suggestions": {
                  Row: {
                    "body": string,"call_id": string,"client_id": string,"created_at": string,"engine": Database["public"]['Enums']["engine_mode"],"feedback": string | null,"id": string,"kind": Database["public"]['Enums']["suggestion_kind"],"offset_ms": number,"title": string,"trigger_text": string | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"call_id": string,"client_id": string,"created_at"?: string,"engine": Database["public"]['Enums']["engine_mode"],"feedback"?: string | null,"id"?: string,"kind": Database["public"]['Enums']["suggestion_kind"],"offset_ms"?: number,"title": string,"trigger_text"?: string | null,"workspace_id": string
                  }
                  Update: {
                    "body"?: string,"call_id"?: string,"client_id"?: string,"created_at"?: string,"engine"?: Database["public"]['Enums']["engine_mode"],"feedback"?: string | null,"id"?: string,"kind"?: Database["public"]['Enums']["suggestion_kind"],"offset_ms"?: number,"title"?: string,"trigger_text"?: string | null,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "suggestions_call_id_fkey"
      columns: ["call_id"]
isOneToOne: false
      referencedRelation: "calls"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "suggestions_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"transcript_segments": {
                  Row: {
                    "call_id": string,"client_id": string,"created_at": string,"id": string,"is_demo": boolean,"offset_ms": number,"source": Database["public"]['Enums']["audio_source"],"text": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "call_id": string,"client_id": string,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"offset_ms": number,"source": Database["public"]['Enums']["audio_source"],"text": string,"workspace_id": string
                  }
                  Update: {
                    "call_id"?: string,"client_id"?: string,"created_at"?: string,"id"?: string,"is_demo"?: boolean,"offset_ms"?: number,"source"?: Database["public"]['Enums']["audio_source"],"text"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "transcript_segments_call_id_fkey"
      columns: ["call_id"]
isOneToOne: false
      referencedRelation: "calls"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "transcript_segments_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"user_preferences": {
                  Row: {
                    "created_at": string,"hide_getting_started": boolean,"keep_raw_audio": boolean,"notify_call_completed": boolean,"notify_knowledge_processed": boolean,"notify_product_updates": boolean,"notify_transcript_ready": boolean,"product_tour_seen_at": string | null,"transcript_retention_days": number | null,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"hide_getting_started"?: boolean,"keep_raw_audio"?: boolean,"notify_call_completed"?: boolean,"notify_knowledge_processed"?: boolean,"notify_product_updates"?: boolean,"notify_transcript_ready"?: boolean,"product_tour_seen_at"?: string | null,"transcript_retention_days"?: number | null,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"hide_getting_started"?: boolean,"keep_raw_audio"?: boolean,"notify_call_completed"?: boolean,"notify_knowledge_processed"?: boolean,"notify_product_updates"?: boolean,"notify_transcript_ready"?: boolean,"product_tour_seen_at"?: string | null,"transcript_retention_days"?: number | null,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"waitlist_entries": {
                  Row: {
                    "activity": string | null,"created_at": string,"email": string,"first_name": string | null,"id": string,"invited_at": string | null,"rewards_member_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activity"?: string | null,"created_at"?: string,"email": string,"first_name"?: string | null,"id"?: string,"invited_at"?: string | null,"rewards_member_id"?: string | null
                  }
                  Update: {
                    "activity"?: string | null,"created_at"?: string,"email"?: string,"first_name"?: string | null,"id"?: string,"invited_at"?: string | null,"rewards_member_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "waitlist_entries_rewards_member_id_fkey"
      columns: ["rewards_member_id"]
isOneToOne: false
      referencedRelation: "rewards_members"
      referencedColumns: ["id"]
    }
                  ]
                },"workspace_members": {
                  Row: {
                    "created_at": string,"role": string,"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"role"?: string,"user_id": string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"role"?: string,"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workspace_members_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspaces": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"owner_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"owner_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"owner_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "check_rate_limit":
{ Args: { "p_key": string,"p_max": number,"p_window_seconds": number }; Returns: boolean
                           },
"close_stale_calls":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"current_workspace_id":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"hook_before_user_created":
{ Args: { "event": Json }; Returns: Json
                           },
"is_workspace_member":
{ Args: { "ws": string }; Returns: boolean
                           },
"notify_user":
{ Args: { "p_body"?: string,"p_kind": string,"p_link"?: string,"p_title": string,"p_user_id": string }; Returns: undefined
                           },
"ping_site_presence":
{ Args: { "p_agent": string,"p_device"?: string,"p_ip": string,"p_leave"?: boolean,"p_path": string,"p_source"?: string }; Returns: undefined
                           },
"purge_expired_transcripts":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"purge_site_events":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"record_site_event":
{ Args: { "p_agent": string,"p_device"?: string,"p_ip": string,"p_kind": string,"p_label"?: string,"p_path": string,"p_source"?: string,"p_zone"?: string }; Returns: boolean
                           },
"rewards_cancel_redemption":
{ Args: { "p_admin": string,"p_redemption": string }; Returns: boolean
                           },
"rewards_canonical_email":
{ Args: { "p_email": string }; Returns: string
                           },
"rewards_leaderboard":
{ Args: { "p_limit"?: number,"p_month": boolean }; Returns: {
              "display_name": string,"member_id": string,"points": number,"rank": number,"referral_code": string
            }[]
                           },
"rewards_member_rank":
{ Args: { "p_member": string,"p_month": boolean }; Returns: number
                           },
"rewards_member_totals":
{ Args: { "p_member": string }; Returns: {
              "balance": number,"earned": number,"earned_month": number
            }[]
                           },
"rewards_redeem":
{ Args: { "p_item": string,"p_member": string,"p_shipping"?: Json }; Returns: Json
                           },
"rewards_stats":
{ Args: { "p_days": number }; Returns: Json
                           },
"set_default_copilot_profile":
{ Args: { "p_profile_id": string }; Returns: undefined
                           },
"site_fingerprint":
{ Args: { "p_agent": string,"p_ip": string }; Returns: string
                           },
"site_live":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"site_stats":
{ Args: { "p_days": number }; Returns: Json
                           },
"storage_workspace_id":
{ Args: { "object_name": string }; Returns: string
                           }
          }
          Enums: {
            "activity_type": "agency"|"coaching"|"consulting"|"freelance"|"closing"|"other","audio_source": "user"|"prospect","call_status": "live"|"completed"|"interrupted"|"failed","engine_mode": "demo"|"openai"|"none","knowledge_kind": "text"|"note"|"script"|"objection"|"company"|"service"|"case_study"|"testimonial"|"file"|"url","knowledge_status": "saved"|"pending"|"processing"|"processed"|"error","suggestion_kind": "reply"|"objection"|"question"|"key_info"|"buying_signal"|"opportunity"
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
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "activity_type": ["agency", "coaching", "consulting", "freelance", "closing", "other"],"audio_source": ["user", "prospect"],"call_status": ["live", "completed", "interrupted", "failed"],"engine_mode": ["demo", "openai", "none"],"knowledge_kind": ["text", "note", "script", "objection", "company", "service", "case_study", "testimonial", "file", "url"],"knowledge_status": ["saved", "pending", "processing", "processed", "error"],"suggestion_kind": ["reply", "objection", "question", "key_info", "buying_signal", "opportunity"]
          }
        }
} as const
