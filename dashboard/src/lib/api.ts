import { supabase } from './supabase'
import { normalizeScreenPayload } from './sduiTemplates'
import { getAppTemplate } from './appTemplates'
import type {
  AppTemplateId,
  FeatureFlags,
  NavigationJson,
  ScreenRecord,
  ScreenSubmission,
  SduiScreenPayload,
  SubmissionStatus,
  Tenant,
  TenantConfig,
  TenantMember,
  TenantRole,
  ThemeJson,
} from '../types/sdui'

const ASSETS_BUCKET = 'tenant-assets'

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

export async function createTenantWithWizard(params: {
  slug: string
  name: string
  description?: string
  logoUrl?: string | null
  primaryColor: string
  secondaryColor: string
  accentColor: string
  backgroundColor: string
  surfaceColor: string
  fontFamily: string
  templateId: AppTemplateId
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

  const created = { ...(data as Tenant), role: 'owner' as TenantRole }
  const template = getAppTemplate(params.templateId)

  // Apply chosen branding + template navigation to tenant_configs
  const themeJson: ThemeJson = {
    direction: 'rtl',
    locale: 'ar',
    font_family: params.fontFamily || 'IBM Plex Sans Arabic',
    border_radius: 10,
    radius: 10,
    primary: params.primaryColor,
    secondary: params.secondaryColor,
    accent: params.accentColor,
    background: params.backgroundColor,
    surface: params.surfaceColor,
    description: params.description?.trim() || undefined,
    colors: {
      primary: params.primaryColor,
      secondary: params.secondaryColor,
      accent: params.accentColor,
      background: params.backgroundColor,
      surface: params.surfaceColor,
      text_primary: '#09090B',
      text_secondary: '#71717A',
    },
  }

  const navigationJson: NavigationJson = {
    type: 'bottom_tabs',
    initial_route: template.tabs[0]?.route_key ?? 'home',
    tabs: template.tabs,
  }

  await client
    .from('tenant_configs')
    .upsert(
      {
        tenant_id: created.id,
        app_title: name,
        logo_url: params.logoUrl?.trim() || null,
        theme_json: themeJson,
        navigation_json: navigationJson,
        feature_flags: {
          enable_forms: true,
          enable_search: true,
          maintenance_mode: false,
        },
        version: 1,
      },
      { onConflict: 'tenant_id' },
    )

  // Seed all screens defined in the chosen template (customize primary color on hero/slider)
  const screenRows = template.screens.map((scr) => {
    const customizedPayload: SduiScreenPayload = {
      screen_padding: scr.payload.screen_padding ?? 16,
      blocks: scr.payload.blocks.map((blk) => {
        if (blk.type === 'hero_banner') {
          return {
            ...blk,
            props: {
              ...blk.props,
              background_color: params.primaryColor,
            },
          }
        }
        return blk
      }),
    }

    return {
      tenant_id: created.id,
      route_key: scr.route_key,
      title: scr.title,
      draft_json: customizedPayload,
      published_json: customizedPayload,
      is_published: true,
      version: 1,
    }
  })

  if (screenRows.length > 0) {
    await client
      .from('screens')
      .upsert(screenRows, { onConflict: 'tenant_id,route_key' })
  }

  return created
}

export async function updateTenantMeta(params: {
  tenantId: string
  name?: string
  status?: 'active' | 'inactive' | 'suspended'
}): Promise<Tenant> {
  const client = requireClient()
  const patch: Record<string, unknown> = {}
  if (params.name && params.name.trim().length >= 2) patch.name = params.name.trim()
  if (params.status) patch.status = params.status

  const { data, error } = await client
    .from('tenants')
    .update(patch)
    .eq('id', params.tenantId)
    .select('id, slug, name, status, created_at')
    .single()

  if (error) throw error
  return data as Tenant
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
  initialPayload?: SduiScreenPayload
}): Promise<ScreenRecord> {
  const client = requireClient()
  const payload: SduiScreenPayload = params.initialPayload ?? {
    screen_padding: 16,
    blocks: [],
  }

  const { data, error } = await client
    .from('screens')
    .insert({
      tenant_id: params.tenantId,
      route_key: params.routeKey.trim().toLowerCase(),
      title: params.title.trim(),
      draft_json: payload,
      published_json: { screen_padding: 16, blocks: [] },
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

  // Try selecting with status column first; fall back cleanly if schema hasn't been upgraded yet.
  let rows: Record<string, unknown>[] = []
  const res = await client
    .from('screen_submissions')
    .select(
      'id, tenant_id, screen_id, payload, status, created_at, screens(route_key, title)',
    )
    .eq('tenant_id', tenantId)
    .order('created_at', { ascending: false })
    .limit(300)

  if (res.error) {
    if (res.error.message.includes('status')) {
      const fallback = await client
        .from('screen_submissions')
        .select(
          'id, tenant_id, screen_id, payload, created_at, screens(route_key, title)',
        )
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false })
        .limit(300)
      if (fallback.error) throw fallback.error
      rows = (fallback.data ?? []) as Record<string, unknown>[]
    } else {
      throw res.error
    }
  } else {
    rows = (res.data ?? []) as Record<string, unknown>[]
  }

  return rows.map((row) => {
    const rawScreen = row.screens
    const screenObj = Array.isArray(rawScreen) ? rawScreen[0] : rawScreen
    const rawStatus = String(row.status ?? 'new')
    const status: SubmissionStatus =
      rawStatus === 'in_progress' || rawStatus === 'completed'
        ? rawStatus
        : 'new'

    return {
      id: String(row.id),
      tenant_id: String(row.tenant_id),
      screen_id: String(row.screen_id),
      payload:
        row.payload && typeof row.payload === 'object'
          ? (row.payload as Record<string, unknown>)
          : {},
      status,
      created_at: String(row.created_at),
      screen:
        screenObj && typeof screenObj === 'object'
          ? {
              route_key: String(
                (screenObj as Record<string, unknown>).route_key ?? '',
              ),
              title: String((screenObj as Record<string, unknown>).title ?? ''),
            }
          : null,
    }
  })
}

export async function updateSubmissionStatus(
  submissionId: string,
  status: SubmissionStatus,
): Promise<void> {
  const client = requireClient()
  const { error } = await client
    .from('screen_submissions')
    .update({ status })
    .eq('id', submissionId)
  if (error) throw error
}

// ============================================================================
// Team Members Management
// ============================================================================

export async function fetchTenantMembers(
  tenantId: string,
): Promise<TenantMember[]> {
  const client = requireClient()

  const { data, error } = await client.rpc('list_tenant_members', {
    p_tenant_id: tenantId,
  })

  if (error) {
    // Graceful fallback if RPC hasn't been installed yet
    const fallback = await client
      .from('tenant_members')
      .select('id, tenant_id, user_id, role')
      .eq('tenant_id', tenantId)
    if (fallback.error) throw fallback.error
    return (fallback.data ?? []).map((row) => ({
      id: row.id,
      tenant_id: row.tenant_id,
      user_id: row.user_id,
      email: row.user_id,
      role: row.role as TenantRole,
    }))
  }

  return ((data ?? []) as TenantMember[]).map((m) => ({
    ...m,
    role: m.role as TenantRole,
  }))
}

export async function addTenantMember(params: {
  tenantId: string
  identifier: string
  role: TenantRole
}): Promise<TenantMember> {
  const client = requireClient()

  const { data, error } = await client.rpc('add_tenant_member_by_identifier', {
    p_tenant_id: params.tenantId,
    p_identifier: params.identifier.trim(),
    p_role: params.role,
  })

  if (error) {
    if (error.message.includes('USER_NOT_FOUND')) {
      throw new Error(
        'لم يتم العثور على مستخدم مسجّل بهذا البريد الإلكتروني أو المعرّف في Supabase Auth. يجب أن ينشئ المستخدم حساباً أولاً.',
      )
    }
    if (error.message.includes('PERMISSION_DENIED')) {
      throw new Error('صلاحية إضافة الأعضاء متاحة للمالك (Owner) أو المدير (Admin) فقط.')
    }
    if (error.message.includes('add_tenant_member_by_identifier')) {
      throw new Error(
        'دالة إدارة الأعضاء غير مفعّلة في قاعدة البيانات بعد. يرجى تنفيذ أحدث نسخة من supabase/schema.sql.',
      )
    }
    throw error
  }

  const row = Array.isArray(data) ? data[0] : data
  return row as TenantMember
}

export async function updateTenantMemberRole(
  memberId: string,
  role: TenantRole,
): Promise<void> {
  const client = requireClient()
  const { error } = await client
    .from('tenant_members')
    .update({ role })
    .eq('id', memberId)
  if (error) throw error
}

export async function removeTenantMember(memberId: string): Promise<void> {
  const client = requireClient()
  const { error } = await client
    .from('tenant_members')
    .delete()
    .eq('id', memberId)
  if (error) throw error
}

// ============================================================================
// Supabase Storage Media Upload (tenant-assets)
// ============================================================================

async function compressImageIfPossible(file: File): Promise<Blob> {
  if (
    !file.type.startsWith('image/') ||
    file.type === 'image/svg+xml' ||
    file.type === 'image/gif'
  ) {
    return file
  }

  try {
    const bitmap = await createImageBitmap(file)
    const maxDim = 1280
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      bitmap.close()
      return file
    }
    ctx.drawImage(bitmap, 0, 0, width, height)
    bitmap.close()

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/webp', 0.82),
    )
    return blob && blob.size < file.size ? blob : file
  } catch {
    return file
  }
}

export async function uploadTenantAsset(
  tenantId: string,
  file: File,
): Promise<string> {
  const client = requireClient()
  const compressed = await compressImageIfPossible(file)
  const ext =
    compressed.type === 'image/webp'
      ? 'webp'
      : file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') ||
        'png'

  const filePath = `${tenantId}/${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}.${ext}`

  const { error } = await client.storage
    .from(ASSETS_BUCKET)
    .upload(filePath, compressed, {
      cacheControl: '3600',
      upsert: false,
      contentType: compressed.type || file.type || 'image/webp',
    })

  if (error) {
    if (error.message.toLowerCase().includes('bucket')) {
      throw new Error(
        'مخزن الصور (tenant-assets) غير منشأ بعد في Supabase Storage. نفّذ كود Storage من supabase/schema.sql.',
      )
    }
    throw error
  }

  const { data } = client.storage.from(ASSETS_BUCKET).getPublicUrl(filePath)
  return data.publicUrl
}
