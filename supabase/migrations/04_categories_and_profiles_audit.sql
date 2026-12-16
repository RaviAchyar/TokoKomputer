-- ==============================================================================
-- 04_categories_and_profiles_audit.sql — Toko Komputer Banyuwangi
-- Audit & Penyempurnaan: Kategori Dinamis (image_url, is_active, ON DELETE RESTRICT),
-- Sinkronisasi Profiles (anti-rekursi RLS, proteksi kolom role), & Storage Bucket
-- Aman dijalankan di Supabase SQL Editor tanpa menghapus data eksisting.
-- ==============================================================================

-- 1. Fungsi Helper Anti-Rekursi untuk Membaca Role Pengguna Saat Ini
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.get_my_role() = 'admin', false);
$$;

-- ==============================================================================
-- 2. Penyempurnaan Tabel: public.categories
-- ==============================================================================
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS image_url TEXT,
  ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS idx_categories_is_active
  ON public.categories (is_active);

-- Ubah FK products.category_id ke ON DELETE RESTRICT agar penghapusan kategori
-- tidak merusak data produk yang masih menggunakannya.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_schema = 'public'
      AND table_name = 'products'
      AND constraint_name = 'products_category_id_fkey'
  ) THEN
    ALTER TABLE public.products DROP CONSTRAINT products_category_id_fkey;
  END IF;

  ALTER TABLE public.products
    ADD CONSTRAINT products_category_id_fkey
    FOREIGN KEY (category_id)
    REFERENCES public.categories(id)
    ON DELETE RESTRICT;
END $$;

-- Perbarui RLS Categories: Guest & Customer hanya bisa baca kategori aktif
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Categories viewable by everyone" ON public.categories;
DROP POLICY IF EXISTS "Active categories viewable by everyone, all by admin" ON public.categories;
CREATE POLICY "Active categories viewable by everyone, all by admin"
  ON public.categories
  FOR SELECT
  USING (is_active = true OR public.is_admin());

-- ==============================================================================
-- 3. Audit & Penyempurnaan Tabel: public.profiles
-- ==============================================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS full_name TEXT NOT NULL DEFAULT 'Pelanggan TKB',
  ADD COLUMN IF NOT EXISTS email TEXT,
  ADD COLUMN IF NOT EXISTS phone TEXT,
  ADD COLUMN IF NOT EXISTS avatar_url TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'customer',
  ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- Sinkronkan profil bagi user auth.users yang mungkin belum punya baris di profiles
INSERT INTO public.profiles (id, full_name, email, avatar_url, role)
SELECT
  u.id,
  COALESCE(
    u.raw_user_meta_data->>'full_name',
    u.raw_user_meta_data->>'name',
    SPLIT_PART(u.email, '@', 1),
    'Pelanggan TKB'
  ),
  u.email,
  COALESCE(u.raw_user_meta_data->>'avatar_url', ''),
  'customer'
FROM auth.users u
LEFT JOIN public.profiles p ON p.id = u.id
WHERE p.id IS NULL
ON CONFLICT (id) DO NOTHING;

-- Perbarui fungsi trigger handle_new_user() agar aman (selalu role = 'customer')
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url, role)
  VALUES (
    new.id,
    COALESCE(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      SPLIT_PART(new.email, '@', 1),
      'Pelanggan TKB'
    ),
    new.email,
    COALESCE(new.raw_user_meta_data->>'avatar_url', ''),
    'customer'
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    full_name = COALESCE(NULLIF(public.profiles.full_name, ''), EXCLUDED.full_name),
    avatar_url = COALESCE(NULLIF(public.profiles.avatar_url, ''), EXCLUDED.avatar_url),
    updated_at = NOW();
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Perkuat RLS Profiles:
-- 1. User hanya bisa melihat profilnya sendiri; Admin bisa melihat semua profil.
-- 2. User hanya bisa mengubah profilnya sendiri DAN DILARANG mengubah kolom role.
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile or admin all" ON public.profiles;
CREATE POLICY "Users can view own profile or admin all"
  ON public.profiles
  FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can update their own profile." ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile without changing role" ON public.profiles;
CREATE POLICY "Users can update own profile without changing role"
  ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = public.get_my_role()
  );

-- ==============================================================================
-- 4. Supabase Storage Bucket: categories (Publik Baca, Hanya Admin Kelola)
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'categories',
  'categories',
  true,
  3145728, -- 3 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view category images" ON storage.objects;
CREATE POLICY "Public can view category images"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'categories');

DROP POLICY IF EXISTS "Only admins can upload category images" ON storage.objects;
CREATE POLICY "Only admins can upload category images"
  ON storage.objects
  FOR INSERT
  WITH CHECK (bucket_id = 'categories' AND public.is_admin());

DROP POLICY IF EXISTS "Only admins can update category images" ON storage.objects;
CREATE POLICY "Only admins can update category images"
  ON storage.objects
  FOR UPDATE
  USING (bucket_id = 'categories' AND public.is_admin())
  WITH CHECK (bucket_id = 'categories' AND public.is_admin());

DROP POLICY IF EXISTS "Only admins can delete category images" ON storage.objects;
CREATE POLICY "Only admins can delete category images"
  ON storage.objects
  FOR DELETE
  USING (bucket_id = 'categories' AND public.is_admin());
