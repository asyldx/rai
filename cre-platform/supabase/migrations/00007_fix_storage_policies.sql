-- =====================================================================================
-- Fix Storage Bucket Policies for Asset Document Uploads
-- =====================================================================================
-- Description: Simplify asset-documents bucket policies to allow authenticated uploads
-- Created: 2025-12-28
-- =====================================================================================

-- Drop existing restrictive policies on asset-documents bucket
DROP POLICY IF EXISTS "Users can view asset documents they have access to" ON storage.objects;
DROP POLICY IF EXISTS "Sellers can upload asset documents" ON storage.objects;

-- Create simpler, more permissive policies for development
-- Authenticated users can upload to asset-documents
CREATE POLICY "Authenticated users can upload asset documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'asset-documents'
);

-- Authenticated users can view asset documents
CREATE POLICY "Authenticated users can view asset documents"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'asset-documents');

-- Users can update their own documents
CREATE POLICY "Users can update their own asset documents"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'asset-documents'
  AND (storage.objects.owner = auth.uid())
)
WITH CHECK (
  bucket_id = 'asset-documents'
  AND (storage.objects.owner = auth.uid())
);

-- Users can delete their own documents
CREATE POLICY "Users can delete their own asset documents"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'asset-documents'
  AND (storage.objects.owner = auth.uid())
);
