// Gerado a partir do schema do Supabase (supabase gen types typescript).
// Para regenerar: npx supabase gen types typescript --project-id <id> > packages/shared/src/database.types.ts
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type SkillLevel = 'todos' | 'iniciante' | 'intermediario' | 'avancado';
type MemberRole = 'owner' | 'admin' | 'member';
type MemberStatus = 'active' | 'pending';
type JoinPolicy = 'open' | 'approval';
type RsvpStatus = 'going' | 'maybe' | 'not_going';

type Rel = {
  foreignKeyName: string;
  columns: string[];
  isOneToOne: boolean;
  referencedRelation: string;
  referencedColumns: string[];
};

type GroupRow = {
  beginner_friendly: boolean;
  city: string;
  cover_url: string | null;
  created_at: string;
  description: string;
  id: string;
  instagram: string | null;
  is_claimed: boolean;
  is_demo: boolean;
  is_free: boolean;
  is_public: boolean;
  join_policy: JoinPolicy;
  lat: number | null;
  level: SkillLevel;
  lng: number | null;
  location: unknown;
  meeting_point: string | null;
  member_count: number;
  name: string;
  neighborhood: string | null;
  owner_id: string | null;
  pace_info: string | null;
  price_info: string | null;
  slug: string | null;
  sport_id: number;
  state: string | null;
  timezone: string;
  updated_at: string;
  verified: boolean;
  women_only: boolean;
};

type GroupPrivateRow = { group_id: string; whatsapp_url: string | null; updated_at: string };

type EventRow = {
  cancelled: boolean;
  capacity: number | null;
  created_at: string;
  created_by: string | null;
  description: string | null;
  ends_at: string | null;
  going_count: number;
  group_id: string;
  id: string;
  location: unknown;
  meeting_point: string | null;
  schedule_id: string | null;
  starts_at: string;
  title: string;
};

type ScheduleRow = {
  active: boolean;
  created_at: string;
  duration_min: number;
  group_id: string;
  id: string;
  meeting_point: string | null;
  notes: string | null;
  start_time: string;
  title: string;
  weekday: number;
};

type ProfileVisibility = 'public' | 'groups';
type RecordKind = 'time' | 'distance' | 'elevation' | 'milestone';

type ProfileRow = {
  avatar_url: string | null;
  bio: string | null;
  city: string | null;
  created_at: string;
  full_name: string;
  id: string;
  updated_at: string;
  username: string | null;
  cover_url: string | null;
  tagline: string | null;
  current_goal: string | null;
  pronouns: string | null;
  instagram: string | null;
  strava_url: string | null;
  preferred_days: number[];
  preferred_periods: string[];
  visibility: ProfileVisibility;
  onboarded: boolean;
};

type PromptRow = { id: string; profile_id: string; prompt_key: string; answer: string; sort: number };

type RecordRow = {
  id: string;
  profile_id: string;
  sport_id: number | null;
  kind: RecordKind;
  title: string;
  value_seconds: number | null;
  value_meters: number | null;
  event_name: string | null;
  achieved_on: string | null;
  proof_url: string | null;
  featured: boolean;
  created_at: string;
};

type PhotoRow = { id: string; profile_id: string; url: string; caption: string | null; sort: number; created_at: string };

type MemberRow = {
  group_id: string;
  joined_at: string;
  role: MemberRole;
  status: MemberStatus;
  user_id: string;
};

type AttendeeRow = {
  checked_in_at: string | null;
  created_at: string;
  event_id: string;
  status: RsvpStatus;
  user_id: string;
};

type MessageRow = {
  body: string;
  created_at: string;
  group_id: string;
  id: number;
  user_id: string | null;
};

type SportRow = {
  emoji: string;
  featured: boolean;
  id: number;
  name: string;
  slug: string;
  sort_order: number;
};

type ClaimRow = {
  created_at: string;
  group_id: string;
  id: string;
  message: string | null;
  status: string;
  user_id: string;
};

type ReportRow = {
  created_at: string;
  group_id: string | null;
  id: string;
  reason: string;
  reported_user_id: string | null;
  reporter_id: string;
};

type ProfileSportRow = { level: SkillLevel; profile_id: string; sport_id: number; since_year: number | null; is_primary: boolean };

type Opt<T, Req extends keyof T> = Partial<T> & Pick<T, Req>;

type Table<R, Req extends keyof R, Rels extends Rel[] = Rel[]> = {
  Row: R;
  Insert: Opt<R, Req>;
  Update: Partial<R>;
  Relationships: Rels;
};

export type Database = {
  __InternalSupabase: { PostgrestVersion: '17.1' };
  public: {
    Tables: {
      event_attendees: Table<AttendeeRow, 'event_id' | 'user_id', [
        { foreignKeyName: 'event_attendees_event_id_fkey'; columns: ['event_id']; isOneToOne: false; referencedRelation: 'events'; referencedColumns: ['id'] },
        { foreignKeyName: 'event_attendees_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
      ]>;
      events: Table<EventRow, 'group_id' | 'starts_at' | 'title', [
        { foreignKeyName: 'events_created_by_fkey'; columns: ['created_by']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        { foreignKeyName: 'events_group_id_fkey'; columns: ['group_id']; isOneToOne: false; referencedRelation: 'groups'; referencedColumns: ['id'] },
        { foreignKeyName: 'events_schedule_id_fkey'; columns: ['schedule_id']; isOneToOne: false; referencedRelation: 'group_schedules'; referencedColumns: ['id'] },
      ]>;
      group_claims: Table<ClaimRow, 'group_id' | 'user_id', [
        { foreignKeyName: 'group_claims_group_id_fkey'; columns: ['group_id']; isOneToOne: false; referencedRelation: 'groups'; referencedColumns: ['id'] },
        { foreignKeyName: 'group_claims_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
      ]>;
      group_members: Table<MemberRow, 'group_id' | 'user_id', [
        { foreignKeyName: 'group_members_group_id_fkey'; columns: ['group_id']; isOneToOne: false; referencedRelation: 'groups'; referencedColumns: ['id'] },
        { foreignKeyName: 'group_members_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
      ]>;
      group_private: Table<GroupPrivateRow, 'group_id', [
        { foreignKeyName: 'group_private_group_id_fkey'; columns: ['group_id']; isOneToOne: true; referencedRelation: 'groups'; referencedColumns: ['id'] },
      ]>;
      group_schedules: Table<ScheduleRow, 'group_id' | 'start_time' | 'weekday', [
        { foreignKeyName: 'group_schedules_group_id_fkey'; columns: ['group_id']; isOneToOne: false; referencedRelation: 'groups'; referencedColumns: ['id'] },
      ]>;
      groups: Table<GroupRow, 'city' | 'name' | 'sport_id', [
        { foreignKeyName: 'groups_owner_id_fkey'; columns: ['owner_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        { foreignKeyName: 'groups_sport_id_fkey'; columns: ['sport_id']; isOneToOne: false; referencedRelation: 'sports'; referencedColumns: ['id'] },
      ]>;
      messages: Table<MessageRow, 'body' | 'group_id', [
        { foreignKeyName: 'messages_group_id_fkey'; columns: ['group_id']; isOneToOne: false; referencedRelation: 'groups'; referencedColumns: ['id'] },
        { foreignKeyName: 'messages_user_id_fkey'; columns: ['user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
      ]>;
      profile_sports: Table<ProfileSportRow, 'profile_id' | 'sport_id', [
        { foreignKeyName: 'profile_sports_profile_id_fkey'; columns: ['profile_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        { foreignKeyName: 'profile_sports_sport_id_fkey'; columns: ['sport_id']; isOneToOne: false; referencedRelation: 'sports'; referencedColumns: ['id'] },
      ]>;
      profiles: Table<ProfileRow, 'id', []>;
      profile_prompts: Table<PromptRow, 'profile_id' | 'prompt_key' | 'answer', [
        { foreignKeyName: 'profile_prompts_profile_id_fkey'; columns: ['profile_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
      ]>;
      personal_records: Table<RecordRow, 'profile_id' | 'kind' | 'title', [
        { foreignKeyName: 'personal_records_profile_id_fkey'; columns: ['profile_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        { foreignKeyName: 'personal_records_sport_id_fkey'; columns: ['sport_id']; isOneToOne: false; referencedRelation: 'sports'; referencedColumns: ['id'] },
      ]>;
      profile_photos: Table<PhotoRow, 'profile_id' | 'url', [
        { foreignKeyName: 'profile_photos_profile_id_fkey'; columns: ['profile_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
      ]>;
      reports: Table<ReportRow, 'reason' | 'reporter_id', [
        { foreignKeyName: 'reports_group_id_fkey'; columns: ['group_id']; isOneToOne: false; referencedRelation: 'groups'; referencedColumns: ['id'] },
        { foreignKeyName: 'reports_reported_user_id_fkey'; columns: ['reported_user_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
        { foreignKeyName: 'reports_reporter_id_fkey'; columns: ['reporter_id']; isOneToOne: false; referencedRelation: 'profiles'; referencedColumns: ['id'] },
      ]>;
      sports: Table<SportRow, 'name' | 'slug', []>;
    };
    Views: { [_ in never]: never };
    Functions: {
      join_group: { Args: { p_group_id: string }; Returns: string };
      get_profile_stats: { Args: { p_user: string }; Returns: Json };
      leave_group: { Args: { p_group_id: string }; Returns: undefined };
      manage_member: { Args: { p_action: string; p_group_id: string; p_user_id: string }; Returns: undefined };
      search_groups: {
        Args: {
          p_beginner?: boolean;
          p_free?: boolean;
          p_lat?: number;
          p_level?: SkillLevel;
          p_limit?: number;
          p_lng?: number;
          p_offset?: number;
          p_query?: string;
          p_radius_km?: number;
          p_sport?: string;
          p_weekday?: number;
          p_women_only?: boolean;
        };
        Returns: {
          beginner_friendly: boolean;
          city: string;
          cover_url: string | null;
          description: string;
          distance_km: number | null;
          id: string;
          is_claimed: boolean;
          is_free: boolean;
          lat: number | null;
          level: SkillLevel;
          lng: number | null;
          member_count: number;
          name: string;
          neighborhood: string | null;
          next_event_at: string | null;
          slug: string;
          sport_emoji: string;
          sport_name: string;
          sport_slug: string;
          verified: boolean;
          weekdays: number[] | null;
          women_only: boolean;
        }[];
      };
    };
    Enums: {
      join_policy: JoinPolicy;
      member_role: MemberRole;
      profile_visibility: ProfileVisibility;
      record_kind: RecordKind;
      member_status: MemberStatus;
      rsvp_status: RsvpStatus;
      skill_level: SkillLevel;
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];
export type TablesInsert<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Update'];
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T];
