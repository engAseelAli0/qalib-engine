import {
  createScreen,
  deleteScreen,
  fetchTenantConfig,
  fetchTenantScreens,
  saveScreenDraft,
  saveTenantConfig,
} from './api'
import type { ScreenRecord, TenantConfig } from '../types/sdui'

export interface AiUndoSnapshot {
  tenantId: string
  previousTenantName?: string
  previousConfig: TenantConfig | null
  previousScreens: ScreenRecord[]
  createdScreenIds: string[]
  createdTenantId?: string
}

export async function revertAiUndoSnapshot(
  snapshot: AiUndoSnapshot,
): Promise<void> {
  // 1. Delete screens newly created during the agent run
  for (const id of snapshot.createdScreenIds) {
    try {
      await deleteScreen(id)
    } catch {
      // ignore if already deleted
    }
  }

  // 2. Restore previous tenant config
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
