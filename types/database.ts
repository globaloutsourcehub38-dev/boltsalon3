export type UserRole = 'customer' | 'salon_owner' | 'admin';

export type SalonStatus = 'pending' | 'approved' | 'suspended';

export type BookingStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show';

export type PaymentMethod = 'upi' | 'card' | 'netbanking' | 'wallet';

export type PaymentStatus = 'pending' | 'completed' | 'failed' | 'refunded';

export type ServiceCategory = 'hair' | 'nails' | 'spa' | 'massage' | 'facial' | 'waxing' | 'makeup' | 'barber' | 'other';

export type GalleryType = 'interior' | 'work' | 'before_after';

export type DiscountType = 'percentage' | 'fixed';

export interface Profile {
  id: string;
  full_name: string;
  phone: string | null;
  avatar_url: string | null;
  role: UserRole;
  setup_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface Salon {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  description: string | null;
  address: string;
  city: string;
  state: string | null;
  postal_code: string | null;
  country: string;
  latitude: number | null;
  longitude: number | null;
  phone: string;
  email: string | null;
  website: string | null;
  cover_image: string | null;
  profile_image: string | null;
  opening_hours: OpeningHours;
  status: SalonStatus;
  average_rating: number;
  total_reviews: number;
  created_at: string;
  updated_at: string;
}

export interface OpeningHours {
  [key: string]: {
    open: string;
    close: string;
    closed: boolean;
  };
}

export interface SalonGallery {
  id: string;
  salon_id: string;
  image_url: string;
  title: string | null;
  type: GalleryType | null;
  order_index: number;
  created_at: string;
}

export interface Service {
  id: string;
  salon_id: string;
  name: string;
  description: string | null;
  category: ServiceCategory;
  price: number;
  duration_minutes: number;
  image_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Staff {
  id: string;
  salon_id: string;
  name: string;
  title: string | null;
  bio: string | null;
  photo_url: string | null;
  specialties: string[] | null;
  working_hours: any;
  total_earnings: number;
  total_bookings: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Package {
  id: string;
  salon_id: string;
  name: string;
  description: string | null;
  services_included: any[];
  original_price: number;
  discounted_price: number;
  duration_minutes: number;
  image_url: string | null;
  is_active: boolean;
  valid_from: string | null;
  valid_until: string | null;
  created_at: string;
  updated_at: string;
}

export interface Booking {
  id: string;
  customer_id: string;
  salon_id: string;
  service_id: string | null;
  package_id: string | null;
  staff_id: string | null;
  booking_date: string;
  booking_time: string;
  duration_minutes: number;
  total_price: number;
  status: BookingStatus;
  rejection_reason: string | null;
  is_group_booking: boolean;
  group_size: number;
  customer_notes: string | null;
  salon_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: string;
  booking_id: string;
  customer_id: string;
  amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  transaction_id: string | null;
  payment_gateway: string | null;
  metadata: any;
  created_at: string;
  updated_at: string;
}

export interface Review {
  id: string;
  salon_id: string;
  customer_id: string;
  booking_id: string | null;
  rating: number;
  review_text: string | null;
  is_verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Favorite {
  id: string;
  user_id: string;
  salon_id: string;
  created_at: string;
}

export interface Coupon {
  id: string;
  salon_id: string | null;
  code: string;
  description: string | null;
  discount_type: DiscountType;
  discount_value: number;
  min_booking_amount: number;
  max_discount: number | null;
  usage_limit: number | null;
  used_count: number;
  valid_from: string;
  valid_until: string | null;
  is_active: boolean;
  created_at: string;
}

export interface StaffAvailability {
  id: string;
  staff_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_available: boolean;
  created_at: string;
}

export type NotificationType = 'booking_confirmed' | 'booking_rejected' | 'booking_reminder' | 'system';

export interface Notification {
  id: string;
  user_id: string;
  booking_id: string | null;
  type: NotificationType;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export type TransactionType = 'booking' | 'gift_card' | 'membership' | 'manual';
export type TransactionPaymentMethod = 'cash' | 'card' | 'upi' | 'wallet' | 'gift_card' | 'membership';
export type TransactionStatus = 'pending' | 'completed' | 'refunded';

export interface Transaction {
  id: string;
  salon_id: string;
  booking_id: string | null;
  client_name: string;
  amount: number;
  payment_method: TransactionPaymentMethod;
  transaction_type: TransactionType;
  status: TransactionStatus;
  notes: string | null;
  transaction_date: string;
  created_at: string;
}

export interface Client {
  id: string;
  salon_id: string;
  profile_id: string | null;
  name: string;
  email: string | null;
  phone: string | null;
  notes: string | null;
  total_bookings: number;
  total_spent: number;
  last_visit: string | null;
  created_at: string;
  updated_at: string;
}
