// Shared domain types for Pawllo.
// Keep this file framework-free: the future React Native app will import
// the same shapes. When the schema stabilizes, you can generate these
// automatically:  supabase gen types typescript > lib/database.types.ts

export type Species = "dog" | "cat" | "other";

export interface Profile {
  id: string; // = auth.users.id
  display_name: string | null;
  city: string | null;
  created_at: string;
}

export interface Pet {
  id: string;
  owner_id: string | null; // null only for seed pets (Truffle & Waffle)
  name: string;
  species: Species;
  breed: string | null;
  photo_url: string | null;
  microchip_id: string | null;
  city: string | null;
  bio: string | null;
  created_at: string;
}

export interface Post {
  id: string;
  pet_id: string;
  image_url: string;
  caption: string | null;
  created_at: string;
}

export interface Like {
  post_id: string;
  user_id: string;
  created_at: string;
}

export interface Comment {
  id: string;
  post_id: string;
  author_id: string;
  body: string;
  created_at: string;
}

export interface Follow {
  follower_id: string; // a human user
  pet_id: string; // following a pet, not a person — that's the whole idea
  created_at: string;
}

// Comment row joined with its author's profile (byline display name).
export interface CommentWithAuthor extends Comment {
  author: Pick<Profile, "display_name"> | null;
}

export type AlertStatus = "active" | "found" | "closed";

export interface MissingAlert {
  id: string;
  pet_id: string;
  reporter_id: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
  radius_km: number;
  status: AlertStatus;
  description: string | null;
  last_seen_at: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  resolved_at: string | null;
  created_at: string;
}

// Alert row joined with its pet (alerts list / cards).
export interface AlertWithPet extends MissingAlert {
  pet: Pet | null;
}

export type ReminderType =
  | "vaccine"
  | "medication"
  | "vet_visit"
  | "grooming"
  | "other";

export type ReminderRecurrence = "none" | "daily" | "weekly" | "monthly" | "yearly";

export interface HealthReminder {
  id: string;
  pet_id: string;
  type: ReminderType;
  title: string;
  due_date: string; // ISO date, kept in sync with due_at
  due_at: string | null; // ISO timestamp; null on pre-reminders rows
  recurrence: ReminderRecurrence;
  notes: string | null;
  done: boolean;
  completed_at: string | null;
  created_at: string;
}

// Reminder row joined with its pet (all-pets reminders page).
export interface ReminderWithPet extends HealthReminder {
  pet: Pick<Pet, "id" | "name" | "photo_url"> | null;
}

export interface WaitlistEntry {
  email: string;
  has_pet: boolean;
  pet_name: string | null;
  city: string | null;
}

// Web Push subscription for missing-pet alerts nearby (own-row RLS).
// Coordinates rounded to ~1 km, same privacy rule as alerts.
export interface PushSubscription {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  radius_km: number;
  notify_missing_nearby: boolean;
  created_at: string;
  updated_at: string;
}
