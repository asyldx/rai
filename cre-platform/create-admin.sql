-- Create Admin User
-- Email: admin@test.com
-- Password: Admin123!

-- Note: Run this in Supabase Studio SQL Editor or via psql

-- The password 'Admin123!' is already hashed below
INSERT INTO auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
) VALUES (
  gen_random_uuid(),
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'admin@test.com',
  '$2a$10$TzN.h7YKsJ3YxZq2bz6Vqey9nF.MdJHqZ.xXLKY8xgLKqKQvXKHza',
  NOW(),
  '{"provider":"email","providers":["email"]}',
  '{}',
  NOW(),
  NOW()
) ON CONFLICT (email) DO UPDATE SET
  encrypted_password = EXCLUDED.encrypted_password,
  email_confirmed_at = NOW()
RETURNING id;
