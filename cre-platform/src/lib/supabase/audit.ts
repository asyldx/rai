import { createClient } from './server'

export type AuditAction =
  | 'auth.login'
  | 'auth.logout'
  | 'auth.2fa_enabled'
  | 'auth.password_changed'
  | 'user.created'
  | 'user.updated'
  | 'user.suspended'
  | 'user.role_changed'
  | 'asset.created'
  | 'asset.updated'
  | 'asset.teaser_generated'
  | 'asset.disclosure_level_changed'
  | 'document.uploaded'
  | 'document.viewed'
  | 'document.shared'
  | 'document.downloaded'
  | 'deal.stage_changed'
  | 'deal.loi_submitted'
  | 'deal.nda_signed'
  | 'deal.closed'
  | 'kyc.submitted'
  | 'kyc.approved'
  | 'kyc.rejected'
  | 'aml.screening_completed'
  | 'data_room.accessed'
  | 'data_room.document_viewed'
  | 'data_room.qa_posted'

export async function logAuditEvent({
  action,
  resourceType,
  resourceId,
  details = {},
  clientId,
  userId,
}: {
  action: AuditAction
  resourceType: string
  resourceId?: string
  details?: Record<string, any>
  clientId?: string
  userId?: string
}) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('audit_log')
    .insert({
      action,
      resource_type: resourceType,
      resource_id: resourceId,
      details,
      client_id: clientId,
      user_id: userId,
    })
    .select()
    .single()

  if (error) {
    console.error('Failed to log audit event:', error)
    return null
  }

  return data
}

export async function getAuditLogs({
  userId,
  resourceType,
  resourceId,
  limit = 100,
  offset = 0,
}: {
  userId?: string
  resourceType?: string
  resourceId?: string
  limit?: number
  offset?: number
}) {
  const supabase = await createClient()

  let query = supabase
    .from('audit_log')
    .select('*')
    .order('timestamp', { ascending: false })
    .range(offset, offset + limit - 1)

  if (userId) {
    query = query.eq('user_id', userId)
  }

  if (resourceType) {
    query = query.eq('resource_type', resourceType)
  }

  if (resourceId) {
    query = query.eq('resource_id', resourceId)
  }

  const { data, error } = await query

  if (error) {
    console.error('Failed to fetch audit logs:', error)
    return []
  }

  return data
}
