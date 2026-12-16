-- ==============================================================================
-- 01_initial_schema.sql — Toko Komputer Banyuwangi
-- Skema Relasional 3 Tabel: profiles, categories, products
-- PostgreSQL / Supabase Cloud
-- ==============================================================================

-- 1. Fungsi Trigger PL/pgSQL Otomatis untuk kolom updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ==============================================================================
-- 2. Tabel: profiles (UUID v4 mandiri, siap dihubungkan ke auth.users)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'customer'
    CONSTRAINT profiles_role_check CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER set_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ==============================================================================
-- 3. Tabel: categories (FK -> profiles)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_categories_created_by
  ON public.categories USING btree (created_by);

CREATE TRIGGER set_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ==============================================================================
-- 4. Tabel: products (FK -> categories)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  specs TEXT,
  price NUMERIC(12, 2) NOT NULL DEFAULT 0
    CONSTRAINT products_price_check CHECK (price >= 0),
  stock INTEGER NOT NULL DEFAULT 0
    CONSTRAINT products_stock_check CHECK (stock >= 0),
  status TEXT NOT NULL DEFAULT 'available'
    CONSTRAINT products_status_check CHECK (status IN ('available', 'low_stock', 'out_of_stock')),
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category_id
  ON public.products USING btree (category_id);

CREATE INDEX IF NOT EXISTS idx_products_status
  ON public.products USING btree (status);

CREATE TRIGGER set_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ==============================================================================
-- 5. Seed Data Contoh (1 Profil Admin, 3 Kategori, 6 Produk Sparepart Komputer)
-- ==============================================================================

-- 1 Profil Admin Toko Komputer Banyuwangi
INSERT INTO public.profiles (id, full_name, email, phone, role)
VALUES (
  '11111111-1111-4111-8111-111111111111',
  'Admin Toko Komputer Banyuwangi',
  'admin@tokokomputerbanyuwangi.id',
  '081234567890',
  'admin'
)
ON CONFLICT (id) DO NOTHING;

-- 3 Kategori Sparepart Komputer
INSERT INTO public.categories (id, created_by, name, slug, description)
VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111111',
    'Processor',
    'processor',
    'Prosesor desktop AMD Ryzen dan Intel Core resmi bergaransi untuk gaming dan workstation.'
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111111',
    'VGA Card',
    'vga-card',
    'Kartu grafis NVIDIA GeForce RTX dan AMD Radeon untuk rendering dan gaming resolusi tinggi.'
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111111',
    'Storage & RAM',
    'storage-ram',
    'Memori DDR4/DDR5 berkecepatan tinggi dan SSD NVMe PCIe Gen 4.0 untuk performa maksimal.'
  )
ON CONFLICT (id) DO NOTHING;

-- 6 Produk Sparepart Komputer Berelasi
INSERT INTO public.products (id, category_id, sku, name, description, specs, price, stock, status)
VALUES
  (
    '33333333-3333-4333-8333-333333333301',
    '22222222-2222-4222-8222-222222222201',
    'CPU-AMD-5600X',
    'AMD Ryzen 5 5600X 6-Core Processor',
    'Prosesor desktop 6-core performa tinggi untuk gaming dan multitasking.',
    '6 Core / 12 Thread, 3.7GHz Base, 4.6GHz Boost, Socket AM4, TDP 65W.',
    2150000,
    12,
    'available'
  ),
  (
    '33333333-3333-4333-8333-333333333302',
    '22222222-2222-4222-8222-222222222201',
    'CPU-INT-13400F',
    'Intel Core i5-13400F 10-Core Processor',
    'Prosesor hybrid Intel generasi ke-13 dengan efisiensi tinggi.',
    '10 Core (6P+4E) / 16 Thread, Boost hingga 4.6GHz, Socket LGA 1700.',
    2950000,
    4,
    'low_stock'
  ),
  (
    '33333333-3333-4333-8333-333333333303',
    '22222222-2222-4222-8222-222222222202',
    'VGA-NV-4060-8G',
    'NVIDIA GeForce RTX 4060 8GB GDDR6',
    'Kartu grafis Ada Lovelace dengan DLSS 3 dan Ray Tracing.',
    '8GB GDDR6, 128-bit, PCIe 4.0, rekomendasi PSU minimal 550W.',
    4850000,
    7,
    'available'
  ),
  (
    '33333333-3333-4333-8333-333333333304',
    '22222222-2222-4222-8222-222222222202',
    'VGA-AMD-7600-8G',
    'AMD Radeon RX 7600 8GB GDDR6',
    'Kartu grafis RDNA 3 ideal untuk gaming 1080p high refresh rate.',
    '8GB GDDR6, 128-bit, PCIe 4.0, dukungan FSR 3 dan AV1 Encode.',
    4250000,
    3,
    'low_stock'
  ),
  (
    '33333333-3333-4333-8333-333333333305',
    '22222222-2222-4222-8222-222222222203',
    'RAM-KNG-16G32',
    'Kingston Fury Beast 16GB (2x8GB) DDR4 3200MHz',
    'Kit RAM dual-channel dengan heat spreader low-profile.',
    '2x8GB DDR4, 3200MHz CL16, Intel XMP & AMD Ryzen Ready.',
    680000,
    0,
    'out_of_stock'
  ),
  (
    '33333333-3333-4333-8333-333333333306',
    '22222222-2222-4222-8222-222222222203',
    'SSD-SAM-980P1T',
    'Samsung 980 PRO 1TB NVMe M.2 SSD',
    'SSD NVMe PCIe Gen 4.0 kecepatan baca hingga 7.000 MB/s.',
    'M.2 2280, PCIe Gen 4.0 x4 NVMe, Read 7000 MB/s, Write 5000 MB/s.',
    1450000,
    9,
    'available'
  )
ON CONFLICT (id) DO NOTHING;
