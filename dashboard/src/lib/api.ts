import { supabase } from './supabase'
import { normalizeScreenPayload } from './sduiTemplates'
import type {
  FeatureFlags,
  NavigationJson,
  ScreenRecord,
  ScreenSubmission,
  SduiScreenPayload,
  Tenant,
  TenantConfig,
  TenantRole,
  ThemeJson,
} from '../types/sdui'

function requireClient() {
  if (!supabase) {
    throw new Error('لم يتم تهيئة متغيرات البيئة الخاصة بـ Supabase.')
  }
  return supabase
}

export async function fetchMemberTenants(userId: string): Promise<Tenant[]> {
  const client = requireClient()

  const { data: memberships, error: memErr } = await client
    .from('tenant_members')
    .select('tenant_id, role')
    .eq('user_id', userId)

  if (memErr) throw memErr
  if (!memberships || memberships.length === 0) return []

  const roleMap = new Map<string, TenantRole>()
  const tenantIds: string[] = []
  for (const row of memberships) {
    roleMap.set(row.tenant_id, row.role as TenantRole)
    tenantIds.push(row.tenant_id)
  }

  const { data: tenants, error: tenantErr } = await client
    .from('tenants')
    .select('id, slug, name, status, created_at')
    .in('id', tenantIds)
    .order('created_at', { ascending: true })

  if (tenantErr) throw tenantErr

  return (tenants ?? []).map((t) => ({
    ...(t as Tenant),
    role: roleMap.get(t.id) ?? 'editor',
  }))
}

export async function createTenant(params: {
  slug: string
  name: string
}): Promise<Tenant> {
  const client = requireClient()
  const slug = params.slug.trim().toLowerCase()
  const name = params.name.trim()

  const { data, error } = await client.rpc('create_tenant_with_owner', {
    p_slug: slug,
    p_name: name,
  })

  if (error) {
    if (error.message.includes('create_tenant_with_owner')) {
      throw new Error(
        'دالة create_tenant_with_owner غير موجودة في Supabase بعد. يرجى تنفيذ أحدث نسخة من supabase/schema.sql.',
      )
    }
    throw error
  }

  const created = data as Tenant
  return { ...created, role: 'owner' }
}

export async function fetchTenantConfig(
  tenantId: string,
): Promise<TenantConfig | null> {
  const client = requireClient()

  const { data, error } = await client
    .from('tenant_configs')
    .select(
      'tenant_id, app_title, logo_url, theme_json, navigation_json, feature_flags, version, updated_at',
    )
    .eq('tenant_id', tenantId)
    .maybeSingle()

  if (error) throw error
  return data as TenantConfig | null
}

export async function saveTenantConfig(params: {
  tenantId: string
  appTitle: string
  logoUrl: string | null
  themeJson: ThemeJson
  navigationJson: NavigationJson
  featureFlags: FeatureFlags
  currentVersion: number
}): Promise<TenantConfig> {
  const client = requireClient()
  const nextVersion = Math.max(1, params.currentVersion) + 1

  const { data, error } = await client
    .from('tenant_configs')
    .upsert(
      {
        tenant_id: params.tenantId,
        app_title: params.appTitle.trim(),
        logo_url: params.logoUrl?.trim() || null,
        theme_json: params.themeJson,
        navigation_json: params.navigationJson,
        feature_flags: params.featureFlags,
        version: nextVersion,
      },
      { onConflict: 'tenant_id' },
    )
    .select(
      'tenant_id, app_title, logo_url, theme_json, navigation_json, feature_flags, version, updated_at',
    )
    .single()

  if (error) throw error
  return data as TenantConfig
}

export async function fetchTenantScreens(
  tenantId: string,
): Promise<ScreenRecord[]> {
  const client = requireClient()

  const { data, error } = await client
    .from('screens')
    .select(
      'id, tenant_id, route_key, title, draft_json, published_json, is_published, version, updated_at',
    )
    .eq('tenant_id', tenantId)
    .order('route_key', { ascending: true })

  if (error) throw error

  return (data ?? []).map((row) => ({
    ...(row as ScreenRecord),
    draft_json: normalizeScreenPayload(row.draft_json),
    published_json: normalizeScreenPayload(row.published_json),
  }))
}

export async function createScreen(params: {
  tenantId: string
  routeKey: string
  title: string
}): Promise<ScreenRecord> {
  const client = requireClient()
  const emptyPayload: SduiScreenPayload = { screen_padding: 16, blocks: [] }

  const { data, error } = await client
    .from('screens')
    .insert({
      tenant_id: params.tenantId,
      route_key: params.routeKey.trim().toLowerCase(),
      title: params.title.trim(),
      draft_json: emptyPayload,
      published_json: emptyPayload,
      is_published: false,
      version: 1,
    })
    .select(
      'id, tenant_id, route_key, title, draft_json, published_json, is_published, version, updated_at',
    )
    .single()

  if (error) throw error

  return {
    ...(data as ScreenRecord),
    draft_json: normalizeScreenPayload(data.draft_json),
    published_json: normalizeScreenPayload(data.published_json),
  }
}

export async function saveScreenDraft(params: {
  screenId: string
  title: string
  routeKey: string
  draftJson: SduiScreenPayload
}): Promise<ScreenRecord> {
  const client = requireClient()

  const { data, error } = await client
    .from('screens')
    .update({
      title: params.title.trim(),
      route_key: params.routeKey.trim().toLowerCase(),
      draft_json: params.draftJson,
    })
    .eq('id', params.screenId)
    .select(
      'id, tenant_id, route_key, title, draft_json, published_json, is_published, version, updated_at',
    )
    .single()

  if (error) throw error

  return {
    ...(data as ScreenRecord),
    draft_json: normalizeScreenPayload(data.draft_json),
    published_json: normalizeScreenPayload(data.published_json),
  }
}

export async function publishScreen(params: {
  screenId: string
  title: string
  routeKey: string
  draftJson: SduiScreenPayload
  currentVersion: number
}): Promise<ScreenRecord> {
  const client = requireClient()
  const nextVersion = Math.max(1, params.currentVersion) + 1

  const { data, error } = await client
    .from('screens')
    .update({
      title: params.title.trim(),
      route_key: params.routeKey.trim().toLowerCase(),
      draft_json: params.draftJson,
      published_json: params.draftJson,
      is_published: true,
      version: nextVersion,
    })
    .eq('id', params.screenId)
    .select(
      'id, tenant_id, route_key, title, draft_json, published_json, is_published, version, updated_at',
    )
    .single()

  if (error) throw error

  return {
    ...(data as ScreenRecord),
    draft_json: normalizeScreenPayload(data.draft_json),
    published_json: normalizeScreenPayload(data.published_json),
  }
}

export async function deleteScreen(screenId: string): Promise<void> {
  const client = requireClient()
  const { error } = await client.from('screens').delete().eq('id', screenId)
  if (error) throw error
}

export async function fetchTenantSubmissions(
  tenantId: string,
): Promise<ScreenSubmission[]> {
  const client = requireClient()

  const { data, error } = await client
    .from('screen_submissions')
    .select('id, tenant_id, screen_id, payload, created_at, screens(route_key, title)')
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false })
    .limit(200)

  if (error) throw error

  return (data ?? []).map((row) => {
    const rawScreen = (row as Record<string, unknown>).screens
    const screenObj = Array.isArray(rawScreen) ? rawScreen[0] : rawScreen
    return {
      id: row.id,
      tenant_id: row.tenant_id,
      screen_id: row.screen_id,
      payload:
        row.payload && typeof row.payload === 'object'
          ? (row.payload as Record<string, unknown>)
          : {},
      created_at: row.created_at,
      screen:
        screenObj && typeof screenObj === 'object'
          ? {
              route_key: String((screenObj as Record<string, unknown>).route_key ?? ''),
              title: String((screenObj as Record<string, unknown>).title ?? ''),
            }
          : null,
    }
  })
}
