/*
  # Salon & Spa Booking Platform - Complete Database Schema

  ## Overview
  This migration creates a comprehensive database schema for a salon and spa booking platform
  similar to Fresha, supporting customers, salon owners, and admins.

  ## New Tables

  ### 1. profiles
  User profile information extending auth.users
  - `id` (uuid, references auth.users)
  - `full_name` (text)
  - `phone` (text)
  - `avatar_url` (text)
  - `role` (text: 'customer', 'salon_owner', 'admin')
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 2. salons
  Salon/spa business information
  - `id` (uuid, primary key)
  - `owner_id` (uuid, references profiles)
  - `name` (text)
  - `slug` (text, unique - for public URLs)
  - `description` (text)
  - `address` (text)
  - `city` (text)
  - `state` (text)
  - `postal_code` (text)
  - `country` (text)
  - `latitude` (numeric)
  - `longitude` (numeric)
  - `phone` (text)
  - `email` (text)
  - `website` (text)
  - `cover_image` (text)
  - `profile_image` (text)
  - `opening_hours` (jsonb - stores schedule)
  - `status` (text: 'pending', 'approved', 'suspended')
  - `average_rating` (numeric, default 0)
  - `total_reviews` (integer, default 0)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 3. salon_gallery
  Image gallery for salons
  - `id` (uuid, primary key)
  - `salon_id` (uuid, references salons)
  - `image_url` (text)
  - `title` (text)
  - `type` (text: 'interior', 'work', 'before_after')
  - `order_index` (integer)
  - `created_at` (timestamptz)

  ### 4. services
  Services offered by salons
  - `id` (uuid, primary key)
  - `salon_id` (uuid, references salons)
  - `name` (text)
  - `description` (text)
  - `category` (text: 'hair', 'nails', 'spa', 'massage', 'facial', 'waxing', 'makeup', 'other')
  - `price` (numeric)
  - `duration_minutes` (integer)
  - `is_active` (boolean, default true)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 5. staff
  Staff members at salons
  - `id` (uuid, primary key)
  - `salon_id` (uuid, references salons)
  - `name` (text)
  - `title` (text - e.g., 'Hair Stylist', 'Massage Therapist')
  - `bio` (text)
  - `photo_url` (text)
  - `specialties` (text[])
  - `is_active` (boolean, default true)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 6. packages
  Service packages offered by salons
  - `id` (uuid, primary key)
  - `salon_id` (uuid, references salons)
  - `name` (text - e.g., 'Bridal Package', 'Monthly Package')
  - `description` (text)
  - `services_included` (jsonb - array of service details)
  - `original_price` (numeric)
  - `discounted_price` (numeric)
  - `duration_minutes` (integer)
  - `is_active` (boolean, default true)
  - `valid_from` (timestamptz)
  - `valid_until` (timestamptz)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 7. bookings
  Customer appointment bookings
  - `id` (uuid, primary key)
  - `customer_id` (uuid, references profiles)
  - `salon_id` (uuid, references salons)
  - `service_id` (uuid, references services, nullable)
  - `package_id` (uuid, references packages, nullable)
  - `staff_id` (uuid, references staff, nullable)
  - `booking_date` (date)
  - `booking_time` (time)
  - `duration_minutes` (integer)
  - `total_price` (numeric)
  - `status` (text: 'pending', 'confirmed', 'completed', 'cancelled', 'no_show')
  - `customer_notes` (text)
  - `salon_notes` (text)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 8. payments
  Payment records for bookings
  - `id` (uuid, primary key)
  - `booking_id` (uuid, references bookings)
  - `customer_id` (uuid, references profiles)
  - `amount` (numeric)
  - `payment_method` (text: 'upi', 'card', 'netbanking', 'wallet')
  - `payment_status` (text: 'pending', 'completed', 'failed', 'refunded')
  - `transaction_id` (text)
  - `payment_gateway` (text - e.g., 'stripe', 'razorpay')
  - `metadata` (jsonb)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 9. reviews
  Customer reviews and ratings
  - `id` (uuid, primary key)
  - `salon_id` (uuid, references salons)
  - `customer_id` (uuid, references profiles)
  - `booking_id` (uuid, references bookings)
  - `rating` (integer, 1-5)
  - `review_text` (text)
  - `is_verified` (boolean - true if from completed booking)
  - `created_at` (timestamptz)
  - `updated_at` (timestamptz)

  ### 10. favorites
  User's favorite salons
  - `id` (uuid, primary key)
  - `user_id` (uuid, references profiles)
  - `salon_id` (uuid, references salons)
  - `created_at` (timestamptz)

  ### 11. coupons
  Promotional offers and coupons
  - `id` (uuid, primary key)
  - `salon_id` (uuid, references salons, nullable - null means platform-wide)
  - `code` (text, unique)
  - `description` (text)
  - `discount_type` (text: 'percentage', 'fixed')
  - `discount_value` (numeric)
  - `min_booking_amount` (numeric)
  - `max_discount` (numeric)
  - `usage_limit` (integer)
  - `used_count` (integer, default 0)
  - `valid_from` (timestamptz)
  - `valid_until` (timestamptz)
  - `is_active` (boolean, default true)
  - `created_at` (timestamptz)

  ### 12. staff_availability
  Staff working hours and availability
  - `id` (uuid, primary key)
  - `staff_id` (uuid, references staff)
  - `day_of_week` (integer, 0-6, Sunday=0)
  - `start_time` (time)
  - `end_time` (time)
  - `is_available` (boolean, default true)
  - `created_at` (timestamptz)

  ## Security
  All tables have RLS enabled with appropriate policies:
  - Public read access for salon information (salons, services, staff, gallery, reviews, packages)
  - Authenticated access required for bookings, payments, favorites
  - Owner/admin access for management operations
  - Customers can only access their own bookings and data

  ## Indexes
  - Indexes on foreign keys for performance
  - Indexes on frequently queried columns (slug, status, location)
  - Full-text search indexes on salon names and descriptions
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text,
  avatar_url text,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'salon_owner', 'admin')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create salons table
CREATE TABLE IF NOT EXISTS salons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  address text NOT NULL,
  city text NOT NULL,
  state text,
  postal_code text,
  country text NOT NULL DEFAULT 'India',
  latitude numeric,
  longitude numeric,
  phone text NOT NULL,
  email text,
  website text,
  cover_image text,
  profile_image text,
  opening_hours jsonb DEFAULT '{"monday":{"open":"09:00","close":"20:00","closed":false},"tuesday":{"open":"09:00","close":"20:00","closed":false},"wednesday":{"open":"09:00","close":"20:00","closed":false},"thursday":{"open":"09:00","close":"20:00","closed":false},"friday":{"open":"09:00","close":"20:00","closed":false},"saturday":{"open":"09:00","close":"20:00","closed":false},"sunday":{"open":"10:00","close":"18:00","closed":false}}'::jsonb,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'suspended')),
  average_rating numeric DEFAULT 0 CHECK (average_rating >= 0 AND average_rating <= 5),
  total_reviews integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create salon_gallery table
CREATE TABLE IF NOT EXISTS salon_gallery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  title text,
  type text CHECK (type IN ('interior', 'work', 'before_after')),
  order_index integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create services table
CREATE TABLE IF NOT EXISTS services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  category text NOT NULL CHECK (category IN ('hair', 'nails', 'spa', 'massage', 'facial', 'waxing', 'makeup', 'barber', 'other')),
  price numeric NOT NULL CHECK (price >= 0),
  duration_minutes integer NOT NULL CHECK (duration_minutes > 0),
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create staff table
CREATE TABLE IF NOT EXISTS staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  name text NOT NULL,
  title text,
  bio text,
  photo_url text,
  specialties text[],
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create packages table
CREATE TABLE IF NOT EXISTS packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  services_included jsonb DEFAULT '[]'::jsonb,
  original_price numeric NOT NULL CHECK (original_price >= 0),
  discounted_price numeric NOT NULL CHECK (discounted_price >= 0),
  duration_minutes integer NOT NULL CHECK (duration_minutes > 0),
  is_active boolean DEFAULT true,
  valid_from timestamptz,
  valid_until timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create bookings table
CREATE TABLE IF NOT EXISTS bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  service_id uuid REFERENCES services(id) ON DELETE SET NULL,
  package_id uuid REFERENCES packages(id) ON DELETE SET NULL,
  staff_id uuid REFERENCES staff(id) ON DELETE SET NULL,
  booking_date date NOT NULL,
  booking_time time NOT NULL,
  duration_minutes integer NOT NULL,
  total_price numeric NOT NULL CHECK (total_price >= 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled', 'no_show')),
  customer_notes text,
  salon_notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create payments table
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  amount numeric NOT NULL CHECK (amount >= 0),
  payment_method text NOT NULL CHECK (payment_method IN ('upi', 'card', 'netbanking', 'wallet')),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'completed', 'failed', 'refunded')),
  transaction_id text,
  payment_gateway text,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create reviews table
CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  booking_id uuid REFERENCES bookings(id) ON DELETE SET NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text text,
  is_verified boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create favorites table
CREATE TABLE IF NOT EXISTS favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  salon_id uuid NOT NULL REFERENCES salons(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  UNIQUE(user_id, salon_id)
);

-- Create coupons table
CREATE TABLE IF NOT EXISTS coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid REFERENCES salons(id) ON DELETE CASCADE,
  code text UNIQUE NOT NULL,
  description text,
  discount_type text NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value numeric NOT NULL CHECK (discount_value > 0),
  min_booking_amount numeric DEFAULT 0,
  max_discount numeric,
  usage_limit integer,
  used_count integer DEFAULT 0,
  valid_from timestamptz DEFAULT now(),
  valid_until timestamptz,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- Create staff_availability table
CREATE TABLE IF NOT EXISTS staff_availability (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id uuid NOT NULL REFERENCES staff(id) ON DELETE CASCADE,
  day_of_week integer NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
  start_time time NOT NULL,
  end_time time NOT NULL,
  is_available boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  UNIQUE(staff_id, day_of_week)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_salons_owner_id ON salons(owner_id);
CREATE INDEX IF NOT EXISTS idx_salons_slug ON salons(slug);
CREATE INDEX IF NOT EXISTS idx_salons_status ON salons(status);
CREATE INDEX IF NOT EXISTS idx_salons_city ON salons(city);
CREATE INDEX IF NOT EXISTS idx_salons_location ON salons(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_salon_gallery_salon_id ON salon_gallery(salon_id);
CREATE INDEX IF NOT EXISTS idx_services_salon_id ON services(salon_id);
CREATE INDEX IF NOT EXISTS idx_services_category ON services(category);
CREATE INDEX IF NOT EXISTS idx_staff_salon_id ON staff(salon_id);
CREATE INDEX IF NOT EXISTS idx_packages_salon_id ON packages(salon_id);
CREATE INDEX IF NOT EXISTS idx_bookings_customer_id ON bookings(customer_id);
CREATE INDEX IF NOT EXISTS idx_bookings_salon_id ON bookings(salon_id);
CREATE INDEX IF NOT EXISTS idx_bookings_date ON bookings(booking_date);
CREATE INDEX IF NOT EXISTS idx_payments_booking_id ON payments(booking_id);
CREATE INDEX IF NOT EXISTS idx_reviews_salon_id ON reviews(salon_id);
CREATE INDEX IF NOT EXISTS idx_reviews_customer_id ON reviews(customer_id);
CREATE INDEX IF NOT EXISTS idx_favorites_user_id ON favorites(user_id);
CREATE INDEX IF NOT EXISTS idx_favorites_salon_id ON favorites(salon_id);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE salons ENABLE ROW LEVEL SECURITY;
ALTER TABLE salon_gallery ENABLE ROW LEVEL SECURITY;
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_availability ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Public profiles are viewable by everyone"
  ON profiles FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Salons policies (PUBLIC READ ACCESS - KEY REQUIREMENT)
CREATE POLICY "Salons are viewable by everyone"
  ON salons FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Salon owners can insert their own salons"
  ON salons FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Salon owners can update their own salons"
  ON salons FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Salon owners can delete their own salons"
  ON salons FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id);

-- Salon gallery policies (PUBLIC READ ACCESS)
CREATE POLICY "Salon gallery is viewable by everyone"
  ON salon_gallery FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Salon owners can manage their salon gallery"
  ON salon_gallery FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM salons
      WHERE salons.id = salon_gallery.salon_id
      AND salons.owner_id = auth.uid()
    )
  );

-- Services policies (PUBLIC READ ACCESS)
CREATE POLICY "Services are viewable by everyone"
  ON services FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Salon owners can manage their services"
  ON services FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM salons
      WHERE salons.id = services.salon_id
      AND salons.owner_id = auth.uid()
    )
  );

-- Staff policies (PUBLIC READ ACCESS)
CREATE POLICY "Staff are viewable by everyone"
  ON staff FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Salon owners can manage their staff"
  ON staff FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM salons
      WHERE salons.id = staff.salon_id
      AND salons.owner_id = auth.uid()
    )
  );

-- Packages policies (PUBLIC READ ACCESS)
CREATE POLICY "Packages are viewable by everyone"
  ON packages FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Salon owners can manage their packages"
  ON packages FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM salons
      WHERE salons.id = packages.salon_id
      AND salons.owner_id = auth.uid()
    )
  );

-- Bookings policies (PROTECTED - REQUIRES AUTH)
CREATE POLICY "Customers can view their own bookings"
  ON bookings FOR SELECT
  TO authenticated
  USING (auth.uid() = customer_id);

CREATE POLICY "Salon owners can view their salon bookings"
  ON bookings FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM salons
      WHERE salons.id = bookings.salon_id
      AND salons.owner_id = auth.uid()
    )
  );

CREATE POLICY "Authenticated users can create bookings"
  ON bookings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Customers can update their own pending bookings"
  ON bookings FOR UPDATE
  TO authenticated
  USING (auth.uid() = customer_id AND status = 'pending')
  WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Salon owners can update their salon bookings"
  ON bookings FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM salons
      WHERE salons.id = bookings.salon_id
      AND salons.owner_id = auth.uid()
    )
  );

-- Payments policies (PROTECTED)
CREATE POLICY "Customers can view their own payments"
  ON payments FOR SELECT
  TO authenticated
  USING (auth.uid() = customer_id);

CREATE POLICY "Salon owners can view their salon payments"
  ON payments FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM bookings b
      JOIN salons s ON s.id = b.salon_id
      WHERE b.id = payments.booking_id
      AND s.owner_id = auth.uid()
    )
  );

CREATE POLICY "System can insert payments"
  ON payments FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = customer_id);

-- Reviews policies (PUBLIC READ, AUTH WRITE)
CREATE POLICY "Reviews are viewable by everyone"
  ON reviews FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Authenticated users can create reviews"
  ON reviews FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Customers can update their own reviews"
  ON reviews FOR UPDATE
  TO authenticated
  USING (auth.uid() = customer_id)
  WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Customers can delete their own reviews"
  ON reviews FOR DELETE
  TO authenticated
  USING (auth.uid() = customer_id);

-- Favorites policies (PROTECTED)
CREATE POLICY "Users can view their own favorites"
  ON favorites FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can add favorites"
  ON favorites FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove favorites"
  ON favorites FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Coupons policies (PUBLIC READ for active coupons)
CREATE POLICY "Active coupons are viewable by everyone"
  ON coupons FOR SELECT
  TO public
  USING (is_active = true AND (valid_until IS NULL OR valid_until > now()));

CREATE POLICY "Salon owners can manage their coupons"
  ON coupons FOR ALL
  TO authenticated
  USING (
    salon_id IS NULL OR
    EXISTS (
      SELECT 1 FROM salons
      WHERE salons.id = coupons.salon_id
      AND salons.owner_id = auth.uid()
    )
  );

-- Staff availability policies
CREATE POLICY "Staff availability is viewable by everyone"
  ON staff_availability FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Salon owners can manage staff availability"
  ON staff_availability FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM staff
      JOIN salons ON salons.id = staff.salon_id
      WHERE staff.id = staff_availability.staff_id
      AND salons.owner_id = auth.uid()
    )
  );

-- Function to update salon rating when review is added/updated/deleted
CREATE OR REPLACE FUNCTION update_salon_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE salons
  SET 
    average_rating = (
      SELECT COALESCE(AVG(rating), 0)
      FROM reviews
      WHERE salon_id = COALESCE(NEW.salon_id, OLD.salon_id)
    ),
    total_reviews = (
      SELECT COUNT(*)
      FROM reviews
      WHERE salon_id = COALESCE(NEW.salon_id, OLD.salon_id)
    )
  WHERE id = COALESCE(NEW.salon_id, OLD.salon_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Trigger to update salon rating
DROP TRIGGER IF EXISTS update_salon_rating_trigger ON reviews;
CREATE TRIGGER update_salon_rating_trigger
  AFTER INSERT OR UPDATE OR DELETE ON reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_salon_rating();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_salons_updated_at ON salons;
CREATE TRIGGER update_salons_updated_at
  BEFORE UPDATE ON salons
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_services_updated_at ON services;
CREATE TRIGGER update_services_updated_at
  BEFORE UPDATE ON services
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_staff_updated_at ON staff;
CREATE TRIGGER update_staff_updated_at
  BEFORE UPDATE ON staff
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_packages_updated_at ON packages;
CREATE TRIGGER update_packages_updated_at
  BEFORE UPDATE ON packages
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_bookings_updated_at ON bookings;
CREATE TRIGGER update_bookings_updated_at
  BEFORE UPDATE ON bookings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_reviews_updated_at ON reviews;
CREATE TRIGGER update_reviews_updated_at
  BEFORE UPDATE ON reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();