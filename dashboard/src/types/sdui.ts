export type TenantRole = 'owner' | 'admin' | 'editor' | 'viewer'

export interface Tenant {
  id: string
  slug: string
  name: string
  status: 'active' | 'inactive' | 'suspended'
  created_at: string
  role?: TenantRole
}

export interface NavigationTab {
  route_key: string
  label: string
  icon: string
}

export interface ThemeColors {
  primary: string
  secondary?: string
  accent?: string
  background: string
  surface: string
  text_primary?: string
  text_secondary?: string
  error?: string
  success?: string
}

export interface ThemeJson {
  direction?: 'rtl' | 'ltr'
  locale?: string
  font_family?: string
  border_radius?: number
  radius?: number
  primary?: string
  background?: string
  surface?: string
  colors?: ThemeColors
}

export interface NavigationJson {
  initial_route?: string
  type?: string
  tabs?: NavigationTab[]
}

export interface FeatureFlags {
  enable_forms?: boolean
  enable_search?: boolean
  maintenance_mode?: boolean
  maintenance_message?: string
  [key: string]: unknown
}

export interface TenantConfig {
  tenant_id: string
  app_title: string
  logo_url: string | null
  theme_json: ThemeJson
  navigation_json: NavigationJson
  feature_flags: FeatureFlags
  version: number
  updated_at: string
}

export type SduiBlockType =
  | 'hero_banner'
  | 'grid_actions'
  | 'info_card'
  | 'list_items'
  | 'dynamic_form'
  | 'button'
  | 'spacer'

export interface SduiBlock {
  id: string
  type: SduiBlockType | string
  props: Record<string, unknown>
}

export interface SduiScreenPayload {
  screen_padding?: number
  blocks: SduiBlock[]
}

export interface ScreenRecord {
  id: string
  tenant_id: string
  route_key: string
  title: string
  draft_json: SduiScreenPayload
  published_json: SduiScreenPayload
  is_published: boolean
  version: number
  updated_at: string
}

export interface ScreenSubmission {
  id: string
  tenant_id: string
  screen_id: string
  payload: Record<string, unknown>
  created_at: string
  screen?: {
    route_key: string
    title: string
  } | null
}

export type DashboardSection = 'screens' | 'config' | 'submissions' | 'tenants'

export interface NormalizedTheme {
  primary: string
  background: string
  surface: string
  textPrimary: string
  textSecondary: string
  radius: number
  direction: 'rtl' | 'ltr'
}
