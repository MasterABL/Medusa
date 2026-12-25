-- ============================================================================
-- T3 FIX: Habilitar CSV (text/csv, text/plain, application/vnd.ms-excel)
-- no bucket privado 'finance-documents' do Supabase Storage.
-- Causa raiz diagnosticada: bucket aceitava apenas PDF/JPG/PNG/WEBP (HTTP 415).
-- ============================================================================

UPDATE storage.buckets
SET allowed_mime_types = ARRAY[
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'text/csv',
  'application/csv',
  'text/plain',
  'application/vnd.ms-excel'
]
WHERE id = 'finance-documents';
