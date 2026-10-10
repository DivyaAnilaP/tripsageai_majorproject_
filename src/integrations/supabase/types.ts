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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      activities: {
        Row: {
          booking_url: string | null
          category: string | null
          cost: number | null
          created_at: string
          description: string | null
          duration_minutes: number | null
          end_time: string | null
          id: string
          itinerary_day_id: string
          location: string | null
          notes: string | null
          order_index: number | null
          start_time: string | null
          title: string
        }
        Insert: {
          booking_url?: string | null
          category?: string | null
          cost?: number | null
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          end_time?: string | null
          id?: string
          itinerary_day_id: string
          location?: string | null
          notes?: string | null
          order_index?: number | null
          start_time?: string | null
          title: string
        }
        Update: {
          booking_url?: string | null
          category?: string | null
          cost?: number | null
          created_at?: string
          description?: string | null
          duration_minutes?: number | null
          end_time?: string | null
          id?: string
          itinerary_day_id?: string
          location?: string | null
          notes?: string | null
          order_index?: number | null
          start_time?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_itinerary_day_id_fkey"
            columns: ["itinerary_day_id"]
            isOneToOne: false
            referencedRelation: "itinerary_days"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_completions: {
        Row: {
          activity_id: string
          completed_at: string
          id: string
          itinerary_id: string
          user_id: string
        }
        Insert: {
          activity_id: string
          completed_at?: string
          id?: string
          itinerary_id: string
          user_id: string
        }
        Update: {
          activity_id?: string
          completed_at?: string
          id?: string
          itinerary_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activity_completions_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activity_completions_itinerary_id_fkey"
            columns: ["itinerary_id"]
            isOneToOne: false
            referencedRelation: "itineraries"
            referencedColumns: ["id"]
          },
        ]
      }
      destinations: {
        Row: {
          average_budget: number | null
          best_time_to_visit: string | null
          country: string
          created_at: string
          currency: string | null
          description: string | null
          highlights: string[] | null
          id: string
          image_url: string | null
          is_featured: boolean | null
          latitude: number | null
          longitude: number | null
          name: string
          rating: number | null
          region: string | null
          review_count: number | null
          tags: string[] | null
          updated_at: string
        }
        Insert: {
          average_budget?: number | null
          best_time_to_visit?: string | null
          country: string
          created_at?: string
          currency?: string | null
          description?: string | null
          highlights?: string[] | null
          id?: string
          image_url?: string | null
          is_featured?: boolean | null
          latitude?: number | null
          longitude?: number | null
          name: string
          rating?: number | null
          region?: string | null
          review_count?: number | null
          tags?: string[] | null
          updated_at?: string
        }
        Update: {
          average_budget?: number | null
          best_time_to_visit?: string | null
          country?: string
          created_at?: string
          currency?: string | null
          description?: string | null
          highlights?: string[] | null
          id?: string
          image_url?: string | null
          is_featured?: boolean | null
          latitude?: number | null
          longitude?: number | null
          name?: string
          rating?: number | null
          region?: string | null
          review_count?: number | null
          tags?: string[] | null
          updated_at?: string
        }
        Relationships: []
      }
      evacuation_plans: {
        Row: {
          ai_generated: boolean | null
          created_at: string
          disaster_protocols: Json | null
          embassy_contacts: Json | null
          emergency_contacts: Json | null
          evacuation_routes: Json | null
          id: string
          itinerary_id: string
          local_emergency_numbers: Json | null
          nearest_hospitals: Json | null
          police_stations: Json | null
          updated_at: string
        }
        Insert: {
          ai_generated?: boolean | null
          created_at?: string
          disaster_protocols?: Json | null
          embassy_contacts?: Json | null
          emergency_contacts?: Json | null
          evacuation_routes?: Json | null
          id?: string
          itinerary_id: string
          local_emergency_numbers?: Json | null
          nearest_hospitals?: Json | null
          police_stations?: Json | null
          updated_at?: string
        }
        Update: {
          ai_generated?: boolean | null
          created_at?: string
          disaster_protocols?: Json | null
          embassy_contacts?: Json | null
          emergency_contacts?: Json | null
          evacuation_routes?: Json | null
          id?: string
          itinerary_id?: string
          local_emergency_numbers?: Json | null
          nearest_hospitals?: Json | null
          police_stations?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "evacuation_plans_itinerary_id_fkey"
            columns: ["itinerary_id"]
            isOneToOne: false
            referencedRelation: "itineraries"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          display_name: string | null
          group_id: string
          id: string
          joined_at: string
          last_seen_at: string | null
          phone_number: string | null
          role: Database["public"]["Enums"]["group_member_role"]
          status: Database["public"]["Enums"]["member_status"] | null
          user_id: string
          vehicle_name: string | null
        }
        Insert: {
          display_name?: string | null
          group_id: string
          id?: string
          joined_at?: string
          last_seen_at?: string | null
          phone_number?: string | null
          role?: Database["public"]["Enums"]["group_member_role"]
          status?: Database["public"]["Enums"]["member_status"] | null
          user_id: string
          vehicle_name?: string | null
        }
        Update: {
          display_name?: string | null
          group_id?: string
          id?: string
          joined_at?: string
          last_seen_at?: string | null
          phone_number?: string | null
          role?: Database["public"]["Enums"]["group_member_role"]
          status?: Database["public"]["Enums"]["member_status"] | null
          user_id?: string
          vehicle_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "trip_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_notifications: {
        Row: {
          checkpoint_name: string | null
          created_at: string
          group_id: string
          id: string
          location_lat: number | null
          location_lng: number | null
          message: string
          notification_type: string
          read_by: string[] | null
          sender_id: string
          sender_name: string
          title: string
        }
        Insert: {
          checkpoint_name?: string | null
          created_at?: string
          group_id: string
          id?: string
          location_lat?: number | null
          location_lng?: number | null
          message: string
          notification_type: string
          read_by?: string[] | null
          sender_id: string
          sender_name: string
          title: string
        }
        Update: {
          checkpoint_name?: string | null
          created_at?: string
          group_id?: string
          id?: string
          location_lat?: number | null
          location_lng?: number | null
          message?: string
          notification_type?: string
          read_by?: string[] | null
          sender_id?: string
          sender_name?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_notifications_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "trip_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_trips: {
        Row: {
          created_at: string
          created_by: string
          destination: string
          destination_lat: number | null
          destination_lng: number | null
          end_date: string
          group_id: string
          id: string
          notes: string | null
          start_date: string
          status: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          destination: string
          destination_lat?: number | null
          destination_lng?: number | null
          end_date: string
          group_id: string
          id?: string
          notes?: string | null
          start_date: string
          status?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          destination?: string
          destination_lat?: number | null
          destination_lng?: number | null
          end_date?: string
          group_id?: string
          id?: string
          notes?: string | null
          start_date?: string
          status?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_trips_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "user_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      itineraries: {
        Row: {
          ai_explanation: Json | null
          ai_generated: boolean | null
          budget: number | null
          cover_image_url: string | null
          created_at: string
          currency: string | null
          description: string | null
          destination_id: string | null
          destination_name: string | null
          duration_days: number | null
          end_date: string | null
          id: string
          is_public: boolean | null
          likes_count: number | null
          start_date: string | null
          status: string | null
          title: string
          travel_style: string | null
          updated_at: string
          user_id: string
          views_count: number | null
        }
        Insert: {
          ai_explanation?: Json | null
          ai_generated?: boolean | null
          budget?: number | null
          cover_image_url?: string | null
          created_at?: string
          currency?: string | null
          description?: string | null
          destination_id?: string | null
          destination_name?: string | null
          duration_days?: number | null
          end_date?: string | null
          id?: string
          is_public?: boolean | null
          likes_count?: number | null
          start_date?: string | null
          status?: string | null
          title: string
          travel_style?: string | null
          updated_at?: string
          user_id: string
          views_count?: number | null
        }
        Update: {
          ai_explanation?: Json | null
          ai_generated?: boolean | null
          budget?: number | null
          cover_image_url?: string | null
          created_at?: string
          currency?: string | null
          description?: string | null
          destination_id?: string | null
          destination_name?: string | null
          duration_days?: number | null
          end_date?: string | null
          id?: string
          is_public?: boolean | null
          likes_count?: number | null
          start_date?: string | null
          status?: string | null
          title?: string
          travel_style?: string | null
          updated_at?: string
          user_id?: string
          views_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "itineraries_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
        ]
      }
      itinerary_days: {
        Row: {
          created_at: string
          date: string | null
          day_number: number
          description: string | null
          id: string
          itinerary_id: string
          title: string | null
        }
        Insert: {
          created_at?: string
          date?: string | null
          day_number: number
          description?: string | null
          id?: string
          itinerary_id: string
          title?: string | null
        }
        Update: {
          created_at?: string
          date?: string | null
          day_number?: number
          description?: string | null
          id?: string
          itinerary_id?: string
          title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "itinerary_days_itinerary_id_fkey"
            columns: ["itinerary_id"]
            isOneToOne: false
            referencedRelation: "itineraries"
            referencedColumns: ["id"]
          },
        ]
      }
      itinerary_likes: {
        Row: {
          created_at: string
          id: string
          itinerary_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          itinerary_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          itinerary_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "itinerary_likes_itinerary_id_fkey"
            columns: ["itinerary_id"]
            isOneToOne: false
            referencedRelation: "itineraries"
            referencedColumns: ["id"]
          },
        ]
      }
      location_updates: {
        Row: {
          accuracy: number | null
          altitude: number | null
          battery_level: number | null
          heading: number | null
          id: string
          latitude: number
          longitude: number
          member_id: string
          speed: number | null
          timestamp: string
        }
        Insert: {
          accuracy?: number | null
          altitude?: number | null
          battery_level?: number | null
          heading?: number | null
          id?: string
          latitude: number
          longitude: number
          member_id: string
          speed?: number | null
          timestamp?: string
        }
        Update: {
          accuracy?: number | null
          altitude?: number | null
          battery_level?: number | null
          heading?: number | null
          id?: string
          latitude?: number
          longitude?: number
          member_id?: string
          speed?: number | null
          timestamp?: string
        }
        Relationships: [
          {
            foreignKeyName: "location_updates_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "group_members"
            referencedColumns: ["id"]
          },
        ]
      }
      otp_verifications: {
        Row: {
          attempts: number | null
          created_at: string
          expires_at: string
          id: string
          otp_hash: string
          phone_number: string
          verified: boolean | null
        }
        Insert: {
          attempts?: number | null
          created_at?: string
          expires_at: string
          id?: string
          otp_hash: string
          phone_number: string
          verified?: boolean | null
        }
        Update: {
          attempts?: number | null
          created_at?: string
          expires_at?: string
          id?: string
          otp_hash?: string
          phone_number?: string
          verified?: boolean | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          favorite_destinations: string[] | null
          full_name: string | null
          id: string
          otp_secret: string | null
          phone_number: string | null
          phone_verified: boolean | null
          travel_preferences: Json | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          favorite_destinations?: string[] | null
          full_name?: string | null
          id?: string
          otp_secret?: string | null
          phone_number?: string | null
          phone_verified?: boolean | null
          travel_preferences?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          favorite_destinations?: string[] | null
          full_name?: string | null
          id?: string
          otp_secret?: string | null
          phone_number?: string | null
          phone_verified?: boolean | null
          travel_preferences?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      rate_limit_logs: {
        Row: {
          action: string
          created_at: string
          id: string
          identifier: string
        }
        Insert: {
          action: string
          created_at?: string
          id?: string
          identifier: string
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          identifier?: string
        }
        Relationships: []
      }
      safety_checkins: {
        Row: {
          checkpoint_name: string
          confirmed_at: string | null
          created_at: string
          group_id: string
          id: string
          location_lat: number | null
          location_lng: number | null
          member_id: string
          message: string | null
          status: Database["public"]["Enums"]["safety_status"]
        }
        Insert: {
          checkpoint_name: string
          confirmed_at?: string | null
          created_at?: string
          group_id: string
          id?: string
          location_lat?: number | null
          location_lng?: number | null
          member_id: string
          message?: string | null
          status?: Database["public"]["Enums"]["safety_status"]
        }
        Update: {
          checkpoint_name?: string
          confirmed_at?: string | null
          created_at?: string
          group_id?: string
          id?: string
          location_lat?: number | null
          location_lng?: number | null
          member_id?: string
          message?: string | null
          status?: Database["public"]["Enums"]["safety_status"]
        }
        Relationships: [
          {
            foreignKeyName: "safety_checkins_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "trip_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "safety_checkins_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "group_members"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_destinations: {
        Row: {
          created_at: string
          destination_id: string
          id: string
          notes: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          destination_id: string
          id?: string
          notes?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          destination_id?: string
          id?: string
          notes?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_destinations_destination_id_fkey"
            columns: ["destination_id"]
            isOneToOne: false
            referencedRelation: "destinations"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_group_locations: {
        Row: {
          accuracy: number | null
          altitude: number | null
          battery_level: number | null
          created_at: string
          heading: number | null
          id: string
          is_sharing: boolean | null
          latitude: number
          longitude: number
          shared_group_id: string
          speed: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          accuracy?: number | null
          altitude?: number | null
          battery_level?: number | null
          created_at?: string
          heading?: number | null
          id?: string
          is_sharing?: boolean | null
          latitude: number
          longitude: number
          shared_group_id: string
          speed?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          accuracy?: number | null
          altitude?: number | null
          battery_level?: number | null
          created_at?: string
          heading?: number | null
          id?: string
          is_sharing?: boolean | null
          latitude?: number
          longitude?: number
          shared_group_id?: string
          speed?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_group_locations_shared_group_id_fkey"
            columns: ["shared_group_id"]
            isOneToOne: false
            referencedRelation: "shared_trip_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_trip_groups: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          expires_at: string | null
          id: string
          invite_code: string | null
          is_active: boolean | null
          name: string
          trip_id: string
        }
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          expires_at?: string | null
          id?: string
          invite_code?: string | null
          is_active?: boolean | null
          name: string
          trip_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          expires_at?: string | null
          id?: string
          invite_code?: string | null
          is_active?: boolean | null
          name?: string
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_trip_groups_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: true
            referencedRelation: "group_trips"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_trip_messages: {
        Row: {
          content: string
          created_at: string
          delivery_status: string | null
          id: string
          location_lat: number | null
          location_lng: number | null
          message_type: string
          sender_family_name: string | null
          sender_id: string
          sender_name: string
          shared_group_id: string
        }
        Insert: {
          content: string
          created_at?: string
          delivery_status?: string | null
          id?: string
          location_lat?: number | null
          location_lng?: number | null
          message_type?: string
          sender_family_name?: string | null
          sender_id: string
          sender_name: string
          shared_group_id: string
        }
        Update: {
          content?: string
          created_at?: string
          delivery_status?: string | null
          id?: string
          location_lat?: number | null
          location_lng?: number | null
          message_type?: string
          sender_family_name?: string | null
          sender_id?: string
          sender_name?: string
          shared_group_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_trip_messages_shared_group_id_fkey"
            columns: ["shared_group_id"]
            isOneToOne: false
            referencedRelation: "shared_trip_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_trip_participants: {
        Row: {
          family_group_id: string
          id: string
          is_active: boolean | null
          opted_in_at: string
          representative_name: string | null
          representative_phone: string
          representative_user_id: string
          shared_group_id: string
        }
        Insert: {
          family_group_id: string
          id?: string
          is_active?: boolean | null
          opted_in_at?: string
          representative_name?: string | null
          representative_phone: string
          representative_user_id: string
          shared_group_id: string
        }
        Update: {
          family_group_id?: string
          id?: string
          is_active?: boolean | null
          opted_in_at?: string
          representative_name?: string | null
          representative_phone?: string
          representative_user_id?: string
          shared_group_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_trip_participants_family_group_id_fkey"
            columns: ["family_group_id"]
            isOneToOne: false
            referencedRelation: "user_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shared_trip_participants_shared_group_id_fkey"
            columns: ["shared_group_id"]
            isOneToOne: false
            referencedRelation: "shared_trip_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_checkpoints: {
        Row: {
          created_at: string
          description: string | null
          expected_arrival: string | null
          group_id: string
          id: string
          location_lat: number | null
          location_lng: number | null
          name: string
          order_index: number | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          expected_arrival?: string | null
          group_id: string
          id?: string
          location_lat?: number | null
          location_lng?: number | null
          name: string
          order_index?: number | null
        }
        Update: {
          created_at?: string
          description?: string | null
          expected_arrival?: string | null
          group_id?: string
          id?: string
          location_lat?: number | null
          location_lng?: number | null
          name?: string
          order_index?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "trip_checkpoints_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "trip_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_groups: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          group_type: Database["public"]["Enums"]["trip_group_type"]
          id: string
          invite_code: string
          is_active: boolean | null
          itinerary_id: string
          max_members: number | null
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          group_type?: Database["public"]["Enums"]["trip_group_type"]
          id?: string
          invite_code: string
          is_active?: boolean | null
          itinerary_id: string
          max_members?: number | null
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          group_type?: Database["public"]["Enums"]["trip_group_type"]
          id?: string
          invite_code?: string
          is_active?: boolean | null
          itinerary_id?: string
          max_members?: number | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_groups_itinerary_id_fkey"
            columns: ["itinerary_id"]
            isOneToOne: false
            referencedRelation: "itineraries"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_notifications: {
        Row: {
          created_at: string
          delivery_channel: string | null
          delivery_status: string | null
          group_id: string
          id: string
          location_lat: number | null
          location_lng: number | null
          message: string
          notification_type: string
          read_by: string[] | null
          sender_id: string
          sender_phone: string
          title: string
          trip_id: string | null
        }
        Insert: {
          created_at?: string
          delivery_channel?: string | null
          delivery_status?: string | null
          group_id: string
          id?: string
          location_lat?: number | null
          location_lng?: number | null
          message: string
          notification_type: string
          read_by?: string[] | null
          sender_id: string
          sender_phone: string
          title: string
          trip_id?: string | null
        }
        Update: {
          created_at?: string
          delivery_channel?: string | null
          delivery_status?: string | null
          group_id?: string
          id?: string
          location_lat?: number | null
          location_lng?: number | null
          message?: string
          notification_type?: string
          read_by?: string[] | null
          sender_id?: string
          sender_phone?: string
          title?: string
          trip_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "trip_notifications_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "user_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trip_notifications_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "group_trips"
            referencedColumns: ["id"]
          },
        ]
      }
      user_group_members: {
        Row: {
          display_name: string | null
          group_id: string
          id: string
          joined_at: string
          last_active_at: string | null
          phone_number: string
          role: Database["public"]["Enums"]["user_group_role"]
          user_id: string
        }
        Insert: {
          display_name?: string | null
          group_id: string
          id?: string
          joined_at?: string
          last_active_at?: string | null
          phone_number: string
          role?: Database["public"]["Enums"]["user_group_role"]
          user_id: string
        }
        Update: {
          display_name?: string | null
          group_id?: string
          id?: string
          joined_at?: string
          last_active_at?: string | null
          phone_number?: string
          role?: Database["public"]["Enums"]["user_group_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "user_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      user_groups: {
        Row: {
          admin_phone: string
          admin_user_id: string
          created_at: string
          description: string | null
          group_type: Database["public"]["Enums"]["user_group_type"]
          id: string
          invite_code: string | null
          is_active: boolean | null
          max_members: number | null
          name: string
          updated_at: string
        }
        Insert: {
          admin_phone: string
          admin_user_id: string
          created_at?: string
          description?: string | null
          group_type?: Database["public"]["Enums"]["user_group_type"]
          id?: string
          invite_code?: string | null
          is_active?: boolean | null
          max_members?: number | null
          name: string
          updated_at?: string
        }
        Update: {
          admin_phone?: string
          admin_user_id?: string
          created_at?: string
          description?: string | null
          group_type?: Database["public"]["Enums"]["user_group_type"]
          id?: string
          invite_code?: string | null
          is_active?: boolean | null
          max_members?: number | null
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      cleanup_rate_limit_logs: { Args: never; Returns: undefined }
      generate_invite_code: { Args: never; Returns: string }
      is_group_member: {
        Args: { _group_id: string; _user_id: string }
        Returns: boolean
      }
      is_group_organizer: {
        Args: { _group_id: string; _user_id: string }
        Returns: boolean
      }
      is_shared_group_participant: {
        Args: { _shared_group_id: string; _user_id: string }
        Returns: boolean
      }
      is_user_group_admin: {
        Args: { _group_id: string; _user_id: string }
        Returns: boolean
      }
      is_user_group_member: {
        Args: { _group_id: string; _user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      group_member_role: "organizer" | "member"
      member_status: "traveling" | "reached" | "delayed" | "offline"
      safety_status: "safe" | "delayed" | "emergency" | "pending"
      trip_group_type:
        | "family"
        | "college"
        | "corporate"
        | "tourism_board"
        | "friends"
      user_group_role: "admin" | "member"
      user_group_type: "family" | "solo" | "group"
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
    Enums: {
      group_member_role: ["organizer", "member"],
      member_status: ["traveling", "reached", "delayed", "offline"],
      safety_status: ["safe", "delayed", "emergency", "pending"],
      trip_group_type: [
        "family",
        "college",
        "corporate",
        "tourism_board",
        "friends",
      ],
      user_group_role: ["admin", "member"],
      user_group_type: ["family", "solo", "group"],
    },
  },
} as const
