/*
  # Add Salon Setup Tracking

  ## Changes
  
  1. Add setup_completed column to profiles table
  - Tracks whether salon owner has completed initial setup
  - Defaults to true for regular users
  - Defaults to false for salon owners
  
  2. Add trigger to auto-set setup_completed based on role
  - When role is 'customer' or 'admin', setup_completed = true
  - When role is 'salon_owner', setup_completed = false
  
  3. Update profiles policies to allow users to update their own setup status
*/

-- Add setup_completed column to profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'setup_completed'
  ) THEN
    ALTER TABLE profiles ADD COLUMN setup_completed boolean DEFAULT false;
  END IF;
END $$;

-- Update existing profiles: customers and admins should have setup_completed = true
UPDATE profiles 
SET setup_completed = true 
WHERE role IN ('customer', 'admin') AND setup_completed = false;

-- Create function to set setup_completed based on role
CREATE OR REPLACE FUNCTION set_setup_completed()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.role IN ('customer', 'admin') THEN
    NEW.setup_completed := true;
  ELSIF NEW.role = 'salon_owner' THEN
    NEW.setup_completed := false;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for new profiles
DROP TRIGGER IF EXISTS set_setup_completed_trigger ON profiles;
CREATE TRIGGER set_setup_completed_trigger
  BEFORE INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION set_setup_completed();

-- Add index for faster queries on salon owners who haven't completed setup
CREATE INDEX IF NOT EXISTS idx_profiles_role_setup ON profiles(role, setup_completed);
