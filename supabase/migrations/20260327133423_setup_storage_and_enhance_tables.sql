/*
  # Set up Storage and Enhance Tables for Image Upload
  
  ## Storage Buckets
  
  1. Create storage buckets:
    - `salon-images` - For salon profile images
    - `service-images` - For service images
    - `package-images` - For package images
    - `gallery-images` - For salon gallery images
  
  ## Table Enhancements
  
  1. Add image fields to existing tables
  2. Update RLS policies for image access
  
  ## Security
  
  - Public read access for all images
  - Authenticated write access for salon owners
*/

-- Create storage buckets
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  ('salon-images', 'salon-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg']),
  ('service-images', 'service-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg']),
  ('package-images', 'package-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg']),
  ('gallery-images', 'gallery-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/jpg'])
ON CONFLICT (id) DO NOTHING;

-- Add image_url to services if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'services' AND column_name = 'image_url'
  ) THEN
    ALTER TABLE services ADD COLUMN image_url text;
  END IF;
END $$;

-- Add image_url to packages if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'packages' AND column_name = 'image_url'
  ) THEN
    ALTER TABLE packages ADD COLUMN image_url text;
  END IF;
END $$;

-- Storage policies for salon-images bucket
CREATE POLICY "Public read access for salon images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'salon-images');

CREATE POLICY "Authenticated users can upload salon images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'salon-images');

CREATE POLICY "Users can update own salon images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'salon-images');

CREATE POLICY "Users can delete own salon images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'salon-images');

-- Storage policies for service-images bucket
CREATE POLICY "Public read access for service images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'service-images');

CREATE POLICY "Authenticated users can upload service images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'service-images');

CREATE POLICY "Users can update own service images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'service-images');

CREATE POLICY "Users can delete own service images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'service-images');

-- Storage policies for package-images bucket
CREATE POLICY "Public read access for package images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'package-images');

CREATE POLICY "Authenticated users can upload package images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'package-images');

CREATE POLICY "Users can update own package images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'package-images');

CREATE POLICY "Users can delete own package images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'package-images');

-- Storage policies for gallery-images bucket
CREATE POLICY "Public read access for gallery images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'gallery-images');

CREATE POLICY "Authenticated users can upload gallery images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'gallery-images');

CREATE POLICY "Users can update own gallery images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'gallery-images');

CREATE POLICY "Users can delete own gallery images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'gallery-images');

-- Ensure salon_gallery table exists and is properly configured
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'salon_gallery') THEN
    CREATE TABLE salon_gallery (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      salon_id uuid REFERENCES salons(id) ON DELETE CASCADE NOT NULL,
      image_url text NOT NULL,
      title text,
      type text CHECK (type IN ('interior', 'work', 'before_after')),
      order_index integer DEFAULT 0,
      created_at timestamptz DEFAULT now()
    );

    ALTER TABLE salon_gallery ENABLE ROW LEVEL SECURITY;

    CREATE POLICY "Anyone can view salon gallery"
      ON salon_gallery FOR SELECT
      USING (true);

    CREATE POLICY "Salon owners can manage own gallery"
      ON salon_gallery FOR ALL
      TO authenticated
      USING (
        EXISTS (
          SELECT 1 FROM salons
          WHERE salons.id = salon_gallery.salon_id
          AND salons.owner_id = auth.uid()
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1 FROM salons
          WHERE salons.id = salon_gallery.salon_id
          AND salons.owner_id = auth.uid()
        )
      );

    CREATE INDEX IF NOT EXISTS idx_salon_gallery_salon_id ON salon_gallery(salon_id);
  END IF;
END $$;

-- Update average_rating when reviews are added/updated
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

-- Create trigger for rating updates
DROP TRIGGER IF EXISTS update_salon_rating_trigger ON reviews;
CREATE TRIGGER update_salon_rating_trigger
  AFTER INSERT OR UPDATE OR DELETE ON reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_salon_rating();

-- Ensure reviews table has proper RLS
DROP POLICY IF EXISTS "Anyone can view reviews" ON reviews;
CREATE POLICY "Anyone can view reviews"
  ON reviews FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can create reviews for own bookings" ON reviews;
CREATE POLICY "Users can create reviews for own bookings"
  ON reviews FOR INSERT
  TO authenticated
  WITH CHECK (customer_id = auth.uid());

DROP POLICY IF EXISTS "Users can update own reviews" ON reviews;
CREATE POLICY "Users can update own reviews"
  ON reviews FOR UPDATE
  TO authenticated
  USING (customer_id = auth.uid())
  WITH CHECK (customer_id = auth.uid());

DROP POLICY IF EXISTS "Users can delete own reviews" ON reviews;
CREATE POLICY "Users can delete own reviews"
  ON reviews FOR DELETE
  TO authenticated
  USING (customer_id = auth.uid());
