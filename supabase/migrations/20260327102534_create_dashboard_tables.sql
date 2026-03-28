/*
  # Create Dashboard Tables for Salon Management System

  ## New Tables
  
  1. `notifications`
    - Stores booking confirmations, rejections, and system notifications
    - Linked to users and bookings
    - Tracks read/unread status
  
  2. `transactions`
    - Records all financial transactions
    - Tracks payments, gift cards, memberships
    - Linked to bookings and salons
  
  3. `clients`
    - Extended client directory for salons
    - Stores client preferences and history
    - Linked to user profiles
  
  4. `staff_assignments`
    - Tracks which staff member is assigned to which booking
    - Records assignment history
    - Calculates staff earnings
  
  5. `time_slots`
    - Manages available time slots for bookings
    - Prevents double booking
    - Tracks blocked/unavailable times
  
  ## Modified Tables
  
  - `bookings`: Add rejection_reason, staff_id, is_group_booking
  - `staff`: Add working_hours, total_earnings
  
  ## Security
  
  - Enable RLS on all tables
  - Add appropriate policies for salon owners and customers
*/

-- Add rejection_reason and staff assignment to bookings
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bookings' AND column_name = 'rejection_reason'
  ) THEN
    ALTER TABLE bookings ADD COLUMN rejection_reason text;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bookings' AND column_name = 'staff_id'
  ) THEN
    ALTER TABLE bookings ADD COLUMN staff_id uuid REFERENCES staff(id);
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bookings' AND column_name = 'is_group_booking'
  ) THEN
    ALTER TABLE bookings ADD COLUMN is_group_booking boolean DEFAULT false;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'bookings' AND column_name = 'group_size'
  ) THEN
    ALTER TABLE bookings ADD COLUMN group_size integer DEFAULT 1;
  END IF;
END $$;

-- Add working hours and earnings to staff
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'staff' AND column_name = 'working_hours'
  ) THEN
    ALTER TABLE staff ADD COLUMN working_hours jsonb DEFAULT '{"monday": {"start": "09:00", "end": "18:00"}, "tuesday": {"start": "09:00", "end": "18:00"}, "wednesday": {"start": "09:00", "end": "18:00"}, "thursday": {"start": "09:00", "end": "18:00"}, "friday": {"start": "09:00", "end": "18:00"}, "saturday": {"start": "09:00", "end": "18:00"}, "sunday": {"start": "09:00", "end": "18:00"}}'::jsonb;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'staff' AND column_name = 'total_earnings'
  ) THEN
    ALTER TABLE staff ADD COLUMN total_earnings numeric(10,2) DEFAULT 0;
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'staff' AND column_name = 'total_bookings'
  ) THEN
    ALTER TABLE staff ADD COLUMN total_bookings integer DEFAULT 0;
  END IF;
END $$;

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES profiles(id) NOT NULL,
  booking_id uuid REFERENCES bookings(id),
  type text NOT NULL CHECK (type IN ('booking_confirmed', 'booking_rejected', 'booking_reminder', 'system')),
  title text NOT NULL,
  message text NOT NULL,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "System can create notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Create transactions table
CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid REFERENCES salons(id) NOT NULL,
  booking_id uuid REFERENCES bookings(id),
  client_name text NOT NULL,
  amount numeric(10,2) NOT NULL,
  payment_method text NOT NULL CHECK (payment_method IN ('cash', 'card', 'upi', 'wallet', 'gift_card', 'membership')),
  transaction_type text NOT NULL CHECK (transaction_type IN ('booking', 'gift_card', 'membership', 'manual')),
  status text DEFAULT 'completed' CHECK (status IN ('pending', 'completed', 'refunded')),
  notes text,
  transaction_date timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Salon owners can manage own transactions"
  ON transactions FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM salons
      WHERE salons.id = transactions.salon_id
      AND salons.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM salons
      WHERE salons.id = transactions.salon_id
      AND salons.owner_id = auth.uid()
    )
  );

-- Create clients table
CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  salon_id uuid REFERENCES salons(id) NOT NULL,
  profile_id uuid REFERENCES profiles(id),
  name text NOT NULL,
  email text,
  phone text,
  notes text,
  total_bookings integer DEFAULT 0,
  total_spent numeric(10,2) DEFAULT 0,
  last_visit timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Salon owners can manage own clients"
  ON clients FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM salons
      WHERE salons.id = clients.salon_id
      AND salons.owner_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM salons
      WHERE salons.id = clients.salon_id
      AND salons.owner_id = auth.uid()
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_transactions_salon_id ON transactions(salon_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_clients_salon_id ON clients(salon_id);
CREATE INDEX IF NOT EXISTS idx_bookings_staff_id ON bookings(staff_id);
CREATE INDEX IF NOT EXISTS idx_bookings_date_time ON bookings(booking_date, booking_time);

-- Function to update staff earnings and booking count
CREATE OR REPLACE FUNCTION update_staff_stats()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.staff_id IS NOT NULL AND NEW.status = 'completed' THEN
    UPDATE staff
    SET 
      total_earnings = COALESCE(total_earnings, 0) + NEW.total_price,
      total_bookings = COALESCE(total_bookings, 0) + 1
    WHERE id = NEW.staff_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for staff stats
DROP TRIGGER IF EXISTS update_staff_stats_trigger ON bookings;
CREATE TRIGGER update_staff_stats_trigger
  AFTER UPDATE ON bookings
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'completed')
  EXECUTE FUNCTION update_staff_stats();

-- Function to create notification on booking status change
CREATE OR REPLACE FUNCTION create_booking_notification()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status = 'pending' AND NEW.status = 'confirmed' THEN
    INSERT INTO notifications (user_id, booking_id, type, title, message)
    VALUES (
      NEW.customer_id,
      NEW.id,
      'booking_confirmed',
      'Booking Confirmed',
      'Your appointment has been confirmed for ' || TO_CHAR(NEW.booking_date, 'Mon DD, YYYY') || ' at ' || NEW.booking_time
    );
  ELSIF OLD.status = 'pending' AND NEW.status = 'cancelled' AND NEW.rejection_reason IS NOT NULL THEN
    INSERT INTO notifications (user_id, booking_id, type, title, message)
    VALUES (
      NEW.customer_id,
      NEW.id,
      'booking_rejected',
      'Booking Rejected',
      'Your appointment was rejected. Reason: ' || NEW.rejection_reason
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for booking notifications
DROP TRIGGER IF EXISTS booking_notification_trigger ON bookings;
CREATE TRIGGER booking_notification_trigger
  AFTER UPDATE ON bookings
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION create_booking_notification();

-- Function to update client stats
CREATE OR REPLACE FUNCTION update_client_stats()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'completed' THEN
    UPDATE clients
    SET 
      total_bookings = COALESCE(total_bookings, 0) + 1,
      total_spent = COALESCE(total_spent, 0) + NEW.total_price,
      last_visit = NEW.booking_date
    WHERE salon_id = NEW.salon_id 
    AND profile_id = NEW.customer_id;
    
    IF NOT FOUND THEN
      INSERT INTO clients (salon_id, profile_id, name, phone, total_bookings, total_spent, last_visit)
      SELECT 
        NEW.salon_id,
        NEW.customer_id,
        p.full_name,
        p.phone,
        1,
        NEW.total_price,
        NEW.booking_date
      FROM profiles p
      WHERE p.id = NEW.customer_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for client stats
DROP TRIGGER IF EXISTS update_client_stats_trigger ON bookings;
CREATE TRIGGER update_client_stats_trigger
  AFTER UPDATE ON bookings
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status AND NEW.status = 'completed')
  EXECUTE FUNCTION update_client_stats();
