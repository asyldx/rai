-- =====================================================================================
-- Simplify Storage Policies to Remove Recursion
-- =====================================================================================
-- Description: Remove all complex storage policies and create simple ones
-- Created: 2025-12-28
-- =====================================================================================

-- Drop ALL existing policies on storage.objects
DROP POLICY IF EXISTS "Users can view asset documents they have access to" ON storage.objects;
DROP POLICY IF EXISTS "Sellers can upload asset documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can upload asset documents" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can view asset documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own asset documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own asset documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can view their own KYC documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own KYC documents" ON storage.objects;
DROP POLICY IF EXISTS "Users can view data room documents for their deals" ON storage.objects;
DROP POLICY IF EXISTS "Sellers can upload data room documents for their deals" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can update their own avatar" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete their own avatar" ON storage.objects;

-- Create super simple policies that don't query other tables
-- Asset Documents: authenticated users can do everything
CREATE POLICY "asset_documents_select"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'asset-documents');

CREATE POLICY "asset_documents_insert"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'asset-documents');

CREATE POLICY "asset_documents_update"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'asset-documents')
WITH CHECK (bucket_id = 'asset-documents');

CREATE POLICY "asset_documents_delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'asset-documents');

-- KYC Documents: authenticated users can do everything
CREATE POLICY "kyc_documents_select"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'kyc-documents');

CREATE POLICY "kyc_documents_insert"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'kyc-documents');

CREATE POLICY "kyc_documents_update"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'kyc-documents')
WITH CHECK (bucket_id = 'kyc-documents');

CREATE POLICY "kyc_documents_delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'kyc-documents');

-- Data Room Documents: authenticated users can do everything
CREATE POLICY "data_room_documents_select"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'data-room-documents');

CREATE POLICY "data_room_documents_insert"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'data-room-documents');

CREATE POLICY "data_room_documents_update"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'data-room-documents')
WITH CHECK (bucket_id = 'data-room-documents');

CREATE POLICY "data_room_documents_delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'data-room-documents');

-- User Avatars: public bucket, anyone can view, authenticated can modify
CREATE POLICY "user_avatars_select"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'user-avatars');

CREATE POLICY "user_avatars_insert"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'user-avatars');

CREATE POLICY "user_avatars_update"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'user-avatars')
WITH CHECK (bucket_id = 'user-avatars');

CREATE POLICY "user_avatars_delete"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'user-avatars');
