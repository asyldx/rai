import { createClient } from './supabase/server'

export type Resource =
  | 'assets'
  | 'client_users'
  | 'deals'
  | 'documents'
  | 'data_room'
  | 'reports'
  | 'kyc'
  | 'aml'
  | 'users'
  | 'clients'
  | 'audit_log'
  | 'system'

export type Action =
  | 'view'
  | 'view_all'
  | 'view_approved'
  | 'create'
  | 'update'
  | 'delete'
  | 'manage'
  | 'approve'
  | 'sign'
  | 'submit_loi'
  | 'access'
  | 'review'
  | 'screen'
  | 'generate'
  | 'read'
  | 'configure'

export type Role =
  | 'decision_maker'
  | 'negotiator'
  | 'analyst'
  | 'legal'
  | 'compliance'
  | 'viewer'
  | 'admin'

export async function checkPermission({
  userId,
  resource,
  action,
  clientId,
}: {
  userId: string
  resource: Resource
  action: Action
  clientId?: string
}): Promise<boolean> {
  const supabase = await createClient()

  const { data, error } = await supabase.rpc('check_permission', {
    p_user_id: userId,
    p_resource: resource,
    p_action: action,
    p_client_id: clientId,
  })

  if (error) {
    console.error('Permission check failed:', error)
    return false
  }

  return data as boolean
}

export async function getUserRole(userId: string, clientId?: string): Promise<Role | null> {
  const supabase = await createClient()

  let query = supabase
    .from('client_members')
    .select('role')
    .eq('user_id', userId)

  if (clientId) {
    query = query.eq('client_id', clientId)
  }

  const { data, error } = await query.single()

  if (error) {
    console.error('Failed to get user role:', error)
    return null
  }

  return data?.role as Role
}

export async function getUserClients(userId: string) {
  const supabase = await createClient()

  const { data, error } = await supabase
    .from('client_members')
    .select(`
      *,
      client:clients(*)
    `)
    .eq('user_id', userId)

  if (error) {
    console.error('Failed to get user clients:', error)
    return []
  }

  return data
}

export function hasPermission(role: Role, resource: Resource, action: Action): boolean {
  const permissions: Record<Role, Record<Resource, Action[]>> = {
    decision_maker: {
      assets: ['view', 'create', 'update'],
      client_users: ['manage'],
      deals: ['view', 'approve'],
      documents: ['view', 'sign'],
      data_room: ['access'],
      reports: ['generate'],
      kyc: ['view'],
      aml: ['view'],
      users: [],
      clients: [],
      audit_log: [],
      system: [],
    },
    negotiator: {
      assets: ['view'],
      client_users: [],
      deals: ['view', 'submit_loi'],
      documents: ['view'],
      data_room: ['access'],
      reports: [],
      kyc: [],
      aml: [],
      users: [],
      clients: [],
      audit_log: [],
      system: [],
    },
    analyst: {
      assets: ['view'],
      client_users: [],
      deals: ['view'],
      documents: ['view'],
      data_room: ['view'],
      reports: ['generate'],
      kyc: [],
      aml: [],
      users: [],
      clients: [],
      audit_log: [],
      system: [],
    },
    legal: {
      assets: ['view'],
      client_users: [],
      deals: ['view'],
      documents: ['view', 'review'],
      data_room: ['access'],
      reports: [],
      kyc: [],
      aml: [],
      users: [],
      clients: [],
      audit_log: [],
      system: [],
    },
    compliance: {
      assets: ['view'],
      client_users: [],
      deals: ['view'],
      documents: ['view'],
      data_room: [],
      reports: ['generate'],
      kyc: ['review', 'approve'],
      aml: ['screen', 'review'],
      users: [],
      clients: [],
      audit_log: ['read'],
      system: [],
    },
    viewer: {
      assets: ['view_approved'],
      client_users: [],
      deals: [],
      documents: [],
      data_room: [],
      reports: [],
      kyc: [],
      aml: [],
      users: [],
      clients: [],
      audit_log: [],
      system: [],
    },
    admin: {
      assets: ['view_all', 'create', 'update', 'delete'],
      client_users: ['manage'],
      deals: ['view_all', 'manage'],
      documents: ['view', 'manage'],
      data_room: ['access', 'manage'],
      reports: ['generate'],
      kyc: ['review', 'approve'],
      aml: ['screen', 'review'],
      users: ['manage'],
      clients: ['manage'],
      audit_log: ['read'],
      system: ['configure'],
    },
  }

  const rolePermissions = permissions[role]?.[resource] || []
  return rolePermissions.includes(action)
}
