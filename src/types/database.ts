export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          full_name: string
          role: 'marketing' | 'sampling' | 'admin'
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name: string
          role?: 'marketing' | 'sampling' | 'admin'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string
          role?: 'marketing' | 'sampling' | 'admin'
          created_at?: string
          updated_at?: string
        }
      }
      sample_requests: {
        Row: {
          id: string
          requester_id: string
          requester_name: string
          requested_date: string
          sample_names: string[]
          sample_size: string
          sample_finish: string
          remarks: string | null
          delivery_address: string
          dispatch_date: string | null
          current_status: 'draft' | 'submitted' | 'in_progress' | 'ready' | 'dispatched' | 'delivered' | 'cancelled'
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          requester_id: string
          requester_name: string
          requested_date: string
          sample_names: string[]
          sample_size: string
          sample_finish: string
          remarks?: string | null
          delivery_address: string
          dispatch_date?: string | null
          current_status?: 'draft' | 'submitted' | 'in_progress' | 'ready' | 'dispatched' | 'delivered' | 'cancelled'
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          requester_id?: string
          requester_name?: string
          requested_date?: string
          sample_names?: string[]
          sample_size?: string
          sample_finish?: string
          remarks?: string | null
          delivery_address?: string
          dispatch_date?: string | null
          current_status?: 'draft' | 'submitted' | 'in_progress' | 'ready' | 'dispatched' | 'delivered' | 'cancelled'
          created_at?: string
          updated_at?: string
        }
      }
      status_history: {
        Row: {
          id: string
          request_id: string
          status: 'draft' | 'submitted' | 'in_progress' | 'ready' | 'dispatched' | 'delivered' | 'cancelled'
          changed_by: string
          notes: string | null
          changed_at: string
        }
        Insert: {
          id?: string
          request_id: string
          status: 'draft' | 'submitted' | 'in_progress' | 'ready' | 'dispatched' | 'delivered' | 'cancelled'
          changed_by: string
          notes?: string | null
          changed_at?: string
        }
        Update: {
          id?: string
          request_id?: string
          status?: 'draft' | 'submitted' | 'in_progress' | 'ready' | 'dispatched' | 'delivered' | 'cancelled'
          changed_by?: string
          notes?: string | null
          changed_at?: string
        }
      }
      comments: {
        Row: {
          id: string
          request_id: string
          user_id: string
          content: string
          created_at: string
        }
        Insert: {
          id?: string
          request_id: string
          user_id: string
          content: string
          created_at?: string
        }
        Update: {
          id?: string
          request_id?: string
          user_id?: string
          content?: string
          created_at?: string
        }
      }
      attachments: {
        Row: {
          id: string
          request_id: string
          file_path: string
          file_name: string
          file_size: number
          mime_type: string
          uploaded_by: string
          created_at: string
        }
        Insert: {
          id?: string
          request_id: string
          file_path: string
          file_name: string
          file_size: number
          mime_type: string
          uploaded_by: string
          created_at?: string
        }
        Update: {
          id?: string
          request_id?: string
          file_path?: string
          file_name?: string
          file_size?: number
          mime_type?: string
          uploaded_by?: string
          created_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      user_role: 'marketing' | 'sampling' | 'admin'
      request_status: 'draft' | 'submitted' | 'in_progress' | 'ready' | 'dispatched' | 'delivered' | 'cancelled'
    }
  }
}

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type InsertTables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert']
export type UpdateTables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update']

export type User = Tables<'users'>
export type SampleRequest = Tables<'sample_requests'>
export type StatusHistory = Tables<'status_history'>
export type Comment = Tables<'comments'>
export type Attachment = Tables<'attachments'>
