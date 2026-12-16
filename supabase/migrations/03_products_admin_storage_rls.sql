-- ==============================================================================
-- 03_products_admin_storage_rls.sql — Toko Komputer Banyuwangi
-- Migrasi Aman (Idempotent): Penyempurnaan Categories, Products, Product Images,
-- Fungsi Helper Anti-Rekursi is_admin(), Kebijakan RLS, & Supabase Storage Bucket
-- ==============================================================================

-- 1. Fungsi Helper is_admin() SECURITY DEFINER (Anti-Rekursi RLS pada profiles)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
  );
$$;

-- ==============================================================================
-- 2. Penyesuaian Tabel: public.categories (Tanpa menghapus data lama)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Buat kolom created_by opsional jika sebelumnya NOT NULL agar seed/admin fleksibel
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'categories'
      AND column_name = 'created_by'
  ) THEN
    ALTER TABLE public.categories ALTER COLUMN created_by DROP NOT NULL;
  END IF;
END $$;

-- Seed 11 Kategori Sparepart Komputer (Aman dijalankan berulang)
INSERT INTO public.categories (name, slug, description)
VALUES
  ('Processor', 'processor', 'Prosesor desktop AMD Ryzen dan Intel Core resmi bergaransi.'),
  ('Motherboard', 'motherboard', 'Mainboard Intel & AMD berbagai chipset untuk gaming dan kerja.'),
  ('RAM', 'ram', 'Memori DDR4 dan DDR5 performa tinggi untuk PC desktop dan laptop.'),
  ('VGA / GPU', 'vga-gpu', 'Kartu grafis NVIDIA GeForce RTX dan AMD Radeon.'),
  ('Storage (SSD / HDD)', 'storage-ssd-hdd', 'SSD NVMe M.2, SSD SATA, dan Harddisk internal/eksternal.'),
  ('Power Supply', 'power-supply', 'PSU bersertifikasi 80+ Bronze, Gold, hingga Platinum.'),
  ('Casing', 'casing', 'Casing PC ATX, Micro-ATX, dan Mini-ITX dengan airflow optimal.'),
  ('Cooling', 'cooling', 'Air cooler, liquid AIO cooler, thermal paste, dan kipas casing.'),
  ('Monitor', 'monitor', 'Monitor gaming high refresh rate dan monitor desain akurasi warna tinggi.'),
  ('Peripheral', 'peripheral', 'Keyboard mekanikal, mouse gaming, headset, dan webcam.'),
  ('Aksesoris Komputer', 'aksesoris-komputer', 'Kabel, hub USB, bracket monitor, dan perlengkapan rakit PC.')
ON CONFLICT (slug) DO NOTHING;

-- ==============================================================================
-- 3. Penyesuaian Tabel: public.products (Tanpa menghapus data lama)
-- ==============================================================================
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS slug TEXT,
  ADD COLUMN IF NOT EXISTS brand TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS specifications JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

-- Isi slug otomatis untuk produk lama yang belum punya slug
UPDATE public.products
SET slug = LOWER(REGEXP_REPLACE(name, '[^a-zA-Z0-9]+', '-', 'g')) || '-' || LEFT(id::text, 6)
WHERE slug IS NULL OR slug = '';

-- Pastikan slug unik dan NOT NULL
ALTER TABLE public.products
  ALTER COLUMN slug SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_products_slug_unique
  ON public.products (slug);

CREATE INDEX IF NOT EXISTS idx_products_is_active
  ON public.products (is_active);

-- ==============================================================================
-- 4. Tabel Tambahan: public.product_images (Dukungan Multi-Gambar Produk)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_product_images_product_id
  ON public.product_images USING btree (product_id);

-- ==============================================================================
-- 5. Row Level Security (RLS) pada categories, products, dan product_images
-- ==============================================================================

-- Categories RLS
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Categories viewable by everyone" ON public.categories;
CREATE POLICY "Categories viewable by everyone"
  ON public.categories
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Only admins can insert categories" ON public.categories;
CREATE POLICY "Only admins can insert categories"
  ON public.categories
  FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admins can update categories" ON public.categories;
CREATE POLICY "Only admins can update categories"
  ON public.categories
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admins can delete categories" ON public.categories;
CREATE POLICY "Only admins can delete categories"
  ON public.categories
  FOR DELETE
  USING (public.is_admin());

-- Products RLS
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Active products viewable by everyone, all by admin" ON public.products;
CREATE POLICY "Active products viewable by everyone, all by admin"
  ON public.products
  FOR SELECT
  USING (is_active = true OR public.is_admin());

DROP POLICY IF EXISTS "Only admins can insert products" ON public.products;
CREATE POLICY "Only admins can insert products"
  ON public.products
  FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admins can update products" ON public.products;
CREATE POLICY "Only admins can update products"
  ON public.products
  FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Only admins can delete products" ON public.products;
CREATE POLICY "Only admins can delete products"
  ON public.products
  FOR DELETE
  USING (public.is_admin());

-- Product Images RLS
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Product images viewable by everyone" ON public.product_images;
CREATE POLICY "Product images viewable by everyone"
  ON public.product_images
  FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Only admins can manage product images" ON public.product_images;
CREATE POLICY "Only admins can manage product images"
  ON public.product_images
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ==============================================================================
-- 6. Supabase Storage Bucket: products (Publik Baca, Hanya Admin Upload/Edit/Hapus)
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'products',
  'products',
  true,
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view product images" ON storage.objects;
CREATE POLICY "Public can view product images"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'products');

DROP POLICY IF EXISTS "Only admins can upload product images" ON storage.objects;
CREATE POLICY "Only admins can upload product images"
  ON storage.objects
  FOR INSERT
  WITH CHECK (bucket_id = 'products' AND public.is_admin());

DROP POLICY IF EXISTS "Only admins can update product images" ON storage.objects;
CREATE POLICY "Only admins can update product images"
  ON storage.objects
  FOR UPDATE
  USING (bucket_id = 'products' AND public.is_admin())
  WITH CHECK (bucket_id = 'products' AND public.is_admin());

DROP POLICY IF EXISTS "Only admins can delete product images" ON storage.objects;
CREATE POLICY "Only admins can delete product images"
  ON storage.objects
  FOR DELETE
  USING (bucket_id = 'products' AND public.is_admin());
