import {
  createScreen,
  deleteScreen,
  fetchTenantConfig,
  fetchTenantScreens,
  publishScreen,
  saveScreenDraft,
  saveTenantConfig,
  updateTenantMeta,
} from './api'
import { supabase } from './supabase'
import { generateBlockId, normalizeScreenPayload } from './sduiTemplates'
import type { AiAgentAction, BlockPatchOp } from './aiAgent'
import type { AiExecutionMode } from './aiSettings'
import type {
  FeatureFlags,
  NavigationJson,
  ScreenRecord,
  SduiBlock,
  SduiScreenPayload,
  Tenant,
  TenantConfig,
  ThemeJson,
} from '../types/sdui'

export interface AiUndoSnapshot {
  tenantId: string
  previousTenantName?: string
  previousConfig: TenantConfig | null
  previousScreens: ScreenRecord[]
  createdScreenIds: string[]
  createdTenantId?: string
}

export interface AiExecutionResult {
  executedLog: string[]
  createdTenant?: Tenant
  targetTenantId: string
  modifiedScreenIds: string[]
  undoSnapshot: AiUndoSnapshot | null
  publishedImmediately: boolean
}

function deepMergeTheme(base?: ThemeJson | null, patch?: ThemeJson): ThemeJson {
  const b = base ?? {}
  const p = patch ?? {}
  const mergedColors = {
    ...(b.colors ?? {}),
    ...(p.colors ?? {}),
  }
  const primary = mergedColors.primary || p.primary || b.primary || '#0F766E'
  const background =
    mergedColors.background || p.background || b.background || '#FAFAFA'
  const surface = mergedColors.surface || p.surface || b.surface || '#FFFFFF'

  return {
    ...b,
    ...p,
    primary,
    background,
    surface,
    colors: {
      ...mergedColors,
      primary,
      background,
      surface,
    },
  }
}

function applyBlockOperations(
  existing: SduiBlock[],
  operations: BlockPatchOp[],
): SduiBlock[] {
  const blocks = existing.map((b) => ({
    ...b,
    props: { ...(b.props ?? {}) },
  }))

  for (const op of operations) {
    if (op.op === 'add' && op.block && typeof op.block === 'object') {
      const nextBlock: SduiBlock = {
        id: op.block.id || generateBlockId(op.block.type || 'block'),
        type: op.block.type || 'text_block',
        props: op.block.props ?? {},
      }
      if (
        typeof op.index === 'number' &&
        op.index >= 0 &&
        op.index <= blocks.length
      ) {
        blocks.splice(op.index, 0, nextBlock)
      } else {
        blocks.push(nextBlock)
      }
    } else if (op.op === 'update') {
      const idx = blocks.findIndex((b) => b.id === op.block_id)
      if (idx >= 0 && op.props_patch && typeof op.props_patch === 'object') {
        blocks[idx] = {
          ...blocks[idx],
          props: {
            ...blocks[idx].props,
            ...op.props_patch,
          },
        }
      }
    } else if (op.op === 'delete') {
      const idx = blocks.findIndex((b) => b.id === op.block_id)
      if (idx >= 0) blocks.splice(idx, 1)
    } else if (op.op === 'duplicate') {
      const idx = blocks.findIndex((b) => b.id === op.block_id)
      if (idx >= 0) {
        const src = blocks[idx]
        blocks.splice(idx + 1, 0, {
          id: generateBlockId(src.type),
          type: src.type,
          props: JSON.parse(JSON.stringify(src.props)) as Record<string, unknown>,
        })
      }
    } else if (op.op === 'move') {
      const idx = blocks.findIndex((b) => b.id === op.block_id)
      if (idx >= 0) {
        const [item] = blocks.splice(idx, 1)
        const target = Math.max(0, Math.min(blocks.length, op.to_index))
        blocks.splice(target, 0, item)
      }
    }
  }

  return blocks
}

export async function executeAiActions(params: {
  actions: AiAgentAction[]
  mode: AiExecutionMode
  activeTenant: Tenant | null
  currentConfig: TenantConfig | null
  currentScreens: ScreenRecord[]
}): Promise<AiExecutionResult> {
  if (!supabase) {
    throw new Error('عميل Supabase غير مهيأ.')
  }

  const executedLog: string[] = []
  const modifiedScreenIds = new Set<string>()
  const createdScreenIds: string[] = []

  let targetTenant = params.activeTenant
  let workingConfig: TenantConfig | null = params.currentConfig
    ? (JSON.parse(JSON.stringify(params.currentConfig)) as TenantConfig)
    : null
  let workingScreens: ScreenRecord[] = params.currentScreens.map(
    (s) => JSON.parse(JSON.stringify(s)) as ScreenRecord,
  )

  const hasCreateTenant = params.actions.some((a) => a.type === 'create_tenant')

  // Capture Undo snapshot before mutating an existing tenant
  const undoSnapshot: AiUndoSnapshot | null =
    !hasCreateTenant && targetTenant
      ? {
          tenantId: targetTenant.id,
          previousTenantName: targetTenant.name,
          previousConfig: params.currentConfig
            ? (JSON.parse(JSON.stringify(params.currentConfig)) as TenantConfig)
            : null,
          previousScreens: params.currentScreens.map(
            (s) => JSON.parse(JSON.stringify(s)) as ScreenRecord,
          ),
          createdScreenIds,
        }
      : null

  let createdTenant: Tenant | undefined

  for (const action of params.actions) {
    if (action.type === 'create_tenant') {
      const { data, error } = await supabase.rpc('create_tenant_with_owner', {
        p_slug: action.slug,
        p_name: action.name,
      })
      if (error) throw error

      createdTenant = { ...(data as Tenant), role: 'owner' }
      targetTenant = createdTenant
      executedLog.push(`إنشاء التطبيق الجديد "${createdTenant.name}" (${createdTenant.slug})`)

      workingConfig = await fetchTenantConfig(createdTenant.id)
      workingScreens = await fetchTenantScreens(createdTenant.id)

      const mergedTheme = deepMergeTheme(workingConfig?.theme_json, action.theme_json)
      const nextNav: NavigationJson = action.navigation_json ??
        workingConfig?.navigation_json ?? {
          type: 'bottom_tabs',
          initial_route: action.screens?.[0]?.route_key ?? 'home',
          tabs: (action.screens ?? []).slice(0, 5).map((s) => ({
            route_key: s.route_key,
            label: s.title,
            icon: 'dashboard_rounded',
          })),
        }
      const nextFlags: FeatureFlags = {
        ...(workingConfig?.feature_flags ?? {}),
        ...(action.feature_flags ?? {}),
      }

      workingConfig = await saveTenantConfig({
        tenantId: createdTenant.id,
        appTitle: action.app_title ?? action.name,
        logoUrl: action.logo_url ?? null,
        themeJson: mergedTheme,
        navigationJson: nextNav,
        featureFlags: nextFlags,
        currentVersion: workingConfig?.version ?? 1,
      })
      executedLog.push('تطبيق الهوية والألوان وشريط التنقل السفلي')

      if (action.screens && action.screens.length > 0) {
        for (const scr of action.screens) {
          const existing = workingScreens.find((s) => s.route_key === scr.route_key)
          if (existing) {
            const saved =
              params.mode === 'auto_publish'
                ? await publishScreen({
                    screenId: existing.id,
                    title: scr.title,
                    routeKey: scr.route_key,
                    draftJson: scr.payload,
                    currentVersion: existing.version,
                  })
                : await saveScreenDraft({
                    screenId: existing.id,
                    title: scr.title,
                    routeKey: scr.route_key,
                    draftJson: scr.payload,
                  })
            workingScreens = workingScreens.map((s) =>
              s.id === saved.id ? saved : s,
            )
            modifiedScreenIds.add(saved.id)
          } else {
            const created = await createScreen({
              tenantId: createdTenant.id,
              routeKey: scr.route_key,
              title: scr.title,
              initialPayload: scr.payload,
            })
            if (params.mode === 'auto_publish') {
              const published = await publishScreen({
                screenId: created.id,
                title: created.title,
                routeKey: created.route_key,
                draftJson: scr.payload,
                currentVersion: created.version,
              })
              workingScreens.push(published)
              modifiedScreenIds.add(published.id)
            } else {
              workingScreens.push(created)
              modifiedScreenIds.add(created.id)
            }
          }
          executedLog.push(`تجهيز شاشة "${scr.title}" (/${scr.route_key})`)
        }
      }
      continue
    }

    if (!targetTenant) {
      throw new Error('لا يوجد تطبيق محدد حالياً. اختر تطبيقاً أو اطلب إنشاء تطبيق جديد.')
    }

    switch (action.type) {
      case 'update_tenant': {
        const updated = await updateTenantMeta({
          tenantId: targetTenant.id,
          name: action.name,
          status: action.status,
        })
        targetTenant = { ...targetTenant, ...updated }
        executedLog.push(`تحديث بيانات التطبيق (${updated.name})`)
        break
      }

      case 'update_config': {
        const mergedTheme = deepMergeTheme(
          workingConfig?.theme_json,
          action.theme_json,
        )
        const mergedNav: NavigationJson = {
          ...(workingConfig?.navigation_json ?? {}),
          ...(action.navigation_json ?? {}),
        }
        const mergedFlags: FeatureFlags = {
          ...(workingConfig?.feature_flags ?? {}),
          ...(action.feature_flags ?? {}),
        }
        workingConfig = await saveTenantConfig({
          tenantId: targetTenant.id,
          appTitle: action.app_title ?? workingConfig?.app_title ?? targetTenant.name,
          logoUrl:
            action.logo_url !== undefined
              ? action.logo_url
              : (workingConfig?.logo_url ?? null),
          themeJson: mergedTheme,
          navigationJson: mergedNav,
          featureFlags: mergedFlags,
          currentVersion: workingConfig?.version ?? 1,
        })
        executedLog.push(`تحديث إعدادات الهوية والتنقل (v${workingConfig.version})`)
        break
      }

      case 'upsert_screen': {
        const existing = workingScreens.find(
          (s) => s.route_key === action.route_key,
        )
        if (existing) {
          const saved =
            params.mode === 'auto_publish'
              ? await publishScreen({
                  screenId: existing.id,
                  title: action.title,
                  routeKey: action.route_key,
                  draftJson: action.payload,
                  currentVersion: existing.version,
                })
              : await saveScreenDraft({
                  screenId: existing.id,
                  title: action.title,
                  routeKey: action.route_key,
                  draftJson: action.payload,
                })
          workingScreens = workingScreens.map((s) =>
            s.id === saved.id ? saved : s,
          )
          modifiedScreenIds.add(saved.id)
          executedLog.push(`تحديث شاشة "${action.title}" (/${action.route_key})`)
        } else {
          const created = await createScreen({
            tenantId: targetTenant.id,
            routeKey: action.route_key,
            title: action.title,
            initialPayload: action.payload,
          })
          createdScreenIds.push(created.id)
          if (params.mode === 'auto_publish') {
            const published = await publishScreen({
              screenId: created.id,
              title: created.title,
              routeKey: created.route_key,
              draftJson: action.payload,
              currentVersion: created.version,
            })
            workingScreens.push(published)
            modifiedScreenIds.add(published.id)
          } else {
            workingScreens.push(created)
            modifiedScreenIds.add(created.id)
          }
          executedLog.push(`إنشاء شاشة "${action.title}" (/${action.route_key})`)
        }

        if (action.is_home && workingConfig) {
          workingConfig = await saveTenantConfig({
            tenantId: targetTenant.id,
            appTitle: workingConfig.app_title,
            logoUrl: workingConfig.logo_url,
            themeJson: workingConfig.theme_json,
            navigationJson: {
              ...workingConfig.navigation_json,
              initial_route: action.route_key,
            },
            featureFlags: workingConfig.feature_flags,
            currentVersion: workingConfig.version,
          })
          executedLog.push(`تعيين /${action.route_key} كشاشة رئيسية`)
        }
        break
      }

      case 'patch_screen_blocks': {
        const existing = workingScreens.find(
          (s) => s.route_key === action.route_key,
        )
        if (!existing) {
          executedLog.push(`تجاوز تعديل الشاشة /${action.route_key} (غير موجودة)`)
          break
        }
        const currentPayload = normalizeScreenPayload(existing.draft_json)
        const nextBlocks = applyBlockOperations(
          currentPayload.blocks,
          action.operations,
        )
        const nextPayload: SduiScreenPayload = {
          ...currentPayload,
          blocks: nextBlocks,
        }
        const saved =
          params.mode === 'auto_publish'
            ? await publishScreen({
                screenId: existing.id,
                title: existing.title,
                routeKey: existing.route_key,
                draftJson: nextPayload,
                currentVersion: existing.version,
              })
            : await saveScreenDraft({
                screenId: existing.id,
                title: existing.title,
                routeKey: existing.route_key,
                draftJson: nextPayload,
              })
        workingScreens = workingScreens.map((s) =>
          s.id === saved.id ? saved : s,
        )
        modifiedScreenIds.add(saved.id)
        executedLog.push(
          `تعديل ${action.operations.length} عنصر في شاشة /${action.route_key}`,
        )
        break
      }

      case 'duplicate_screen': {
        const source = workingScreens.find(
          (s) => s.route_key === action.source_route_key,
        )
        if (!source) break
        const created = await createScreen({
          tenantId: targetTenant.id,
          routeKey: action.new_route_key,
          title: action.new_title,
          initialPayload: normalizeScreenPayload(source.draft_json),
        })
        createdScreenIds.push(created.id)
        workingScreens.push(created)
        modifiedScreenIds.add(created.id)
        executedLog.push(
          `نسخ شاشة /${action.source_route_key} إلى /${action.new_route_key}`,
        )
        break
      }

      case 'delete_screen': {
        const target = workingScreens.find(
          (s) => s.route_key === action.route_key,
        )
        if (!target) break
        await deleteScreen(target.id)
        workingScreens = workingScreens.filter((s) => s.id !== target.id)
        executedLog.push(`حذف شاشة /${action.route_key}`)
        break
      }

      case 'set_home_screen': {
        if (!workingConfig) break
        workingConfig = await saveTenantConfig({
          tenantId: targetTenant.id,
          appTitle: workingConfig.app_title,
          logoUrl: workingConfig.logo_url,
          themeJson: workingConfig.theme_json,
          navigationJson: {
            ...workingConfig.navigation_json,
            initial_route: action.route_key,
          },
          featureFlags: workingConfig.feature_flags,
          currentVersion: workingConfig.version,
        })
        executedLog.push(`تعيين /${action.route_key} كشاشة افتراضية`)
        break
      }
    }
  }

  return {
    executedLog,
    createdTenant,
    targetTenantId: targetTenant?.id ?? '',
    modifiedScreenIds: Array.from(modifiedScreenIds),
    undoSnapshot,
    publishedImmediately: params.mode === 'auto_publish',
  }
}

export async function revertAiUndoSnapshot(
  snapshot: AiUndoSnapshot,
): Promise<void> {
  // 1. Delete screens newly created during that step
  for (const id of snapshot.createdScreenIds) {
    try {
      await deleteScreen(id)
    } catch {
      // ignore if already deleted
    }
  }

  // 2. Restore previous config
  if (snapshot.previousConfig) {
    const current = await fetchTenantConfig(snapshot.tenantId)
    await saveTenantConfig({
      tenantId: snapshot.tenantId,
      appTitle: snapshot.previousConfig.app_title,
      logoUrl: snapshot.previousConfig.logo_url,
      themeJson: snapshot.previousConfig.theme_json,
      navigationJson: snapshot.previousConfig.navigation_json,
      featureFlags: snapshot.previousConfig.feature_flags,
      currentVersion: current?.version ?? snapshot.previousConfig.version,
    })
  }

  // 3. Restore previous screens (re-create if deleted, or revert draft_json)
  const currentScreens = await fetchTenantScreens(snapshot.tenantId)
  for (const prev of snapshot.previousScreens) {
    const exists = currentScreens.find((s) => s.id === prev.id)
    if (exists) {
      await saveScreenDraft({
        screenId: prev.id,
        title: prev.title,
        routeKey: prev.route_key,
        draftJson: prev.draft_json,
      })
    } else {
      await createScreen({
        tenantId: snapshot.tenantId,
        routeKey: prev.route_key,
        title: prev.title,
        initialPayload: prev.draft_json,
      })
    }
  }
}
