-- =====================================================================================
-- Storage Buckets for CRE Platform
-- =====================================================================================
-- Description: Creates storage buckets for documents and files
-- Created: 2025-12-27
-- =====================================================================================

-- Create asset documents bucket (private)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'asset-documents',
  'asset-documents',
  false,
  52428800, -- 50MB
  ARRAY['application/pdf', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO NOTHING;

-- Create KYC documents bucket (private)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'kyc-documents',
  'kyc-documents',
  false,
  10485760, -- 10MB
  ARRAY['application/pdf', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO NOTHING;

-- Create data room documents bucket (private)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'data-room-documents',
  'data-room-documents',
  false,
  104857600, -- 100MB
  ARRAY['application/pdf', 'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/zip', 'application/x-zip-compressed', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO NOTHING;

-- Create user avatars bucket (public)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'user-avatars',
  'user-avatars',
  true,
  5242880, -- 5MB
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- =====================================================================================
-- Storage Policies
-- =====================================================================================

-- Asset Documents Policies
CREATE POLICY "Users can view asset documents they have access to"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'asset-documents'
  AND EXISTS (
    SELECT 1 FROM assets a
    JOIN disclosure_access da ON da.asset_id = a.id
    WHERE da.client_id IN (
      SELECT client_id FROM client_members
      WHERE user_id = auth.uid()
    )
    AND storage.objects.name LIKE (a.id::text || '%')
  )
);

CREATE POLICY "Sellers can upload asset documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'asset-documents'
  AND EXISTS (
    SELECT 1 FROM assets a
    WHERE a.seller_client_id IN (
      SELECT client_id FROM client_members
      WHERE user_id = auth.uid()
    )
    AND storage.objects.name LIKE (a.id::text || '%')
  )
);

-- KYC Documents Policies
CREATE POLICY "Users can view their own KYC documents"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'kyc-documents'
  AND (storage.objects.owner = auth.uid() OR storage.objects.owner IN (
    SELECT user_id FROM client_members
    WHERE client_id IN (
      SELECT client_id FROM client_members WHERE user_id = auth.uid()
    )
  ))
);

CREATE POLICY "Users can upload their own KYC documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'kyc-documents'
  AND storage.objects.owner = auth.uid()
);

-- Data Room Documents Policies
CREATE POLICY "Users can view data room documents for their deals"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'data-room-documents'
  AND EXISTS (
    SELECT 1 FROM deals d
    WHERE (
      d.buyer_client_id IN (
        SELECT client_id FROM client_members WHERE user_id = auth.uid()
      )
      OR d.seller_client_id IN (
        SELECT client_id FROM client_members WHERE user_id = auth.uid()
      )
    )
    AND storage.objects.name LIKE (d.id::text || '%')
  )
);

CREATE POLICY "Sellers can upload data room documents for their deals"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'data-room-documents'
  AND EXISTS (
    SELECT 1 FROM deals d
    WHERE d.seller_client_id IN (
      SELECT client_id FROM client_members WHERE user_id = auth.uid()
    )
    AND storage.objects.name LIKE (d.id::text || '%')
  )
);

-- User Avatars Policies (public bucket)
CREATE POLICY "Anyone can view avatars"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'user-avatars');

CREATE POLICY "Users can upload their own avatar"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'user-avatars'
  AND storage.objects.name LIKE (auth.uid()::text || '%')
);

CREATE POLICY "Users can update their own avatar"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'user-avatars'
  AND storage.objects.name LIKE (auth.uid()::text || '%')
)
WITH CHECK (
  bucket_id = 'user-avatars'
  AND storage.objects.name LIKE (auth.uid()::text || '%')
);

CREATE POLICY "Users can delete their own avatar"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'user-avatars'
  AND storage.objects.name LIKE (auth.uid()::text || '%')
);
