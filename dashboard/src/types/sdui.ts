export type TenantRole = 'owner' | 'admin' | 'editor' | 'viewer'

export interface Tenant {
  id: string
  slug: string
  name: string
  status: 'active' | 'inactive' | 'suspended'
  created_at: string
  role?: TenantRole
}

export interface TenantMember {
  id: string
  tenant_id: string
  user_id: string
  email: string
  role: TenantRole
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

export type ColorMode = 'light' | 'dark'
export type BorderRadiusPreset = 'sharp' | 'rounded' | 'pill'
export type CardStyle = 'flat' | 'outlined' | 'elevated'
export type SurfaceLanguage = 'classic' | 'editorial' | 'glass' | 'bold'
export type HeaderStyle = 'standard' | 'transparent' | 'centered'
export type NavStyle = 'docked' | 'floating' | 'drawer' | 'top_tabs'
export type FloatingActionType = 'none' | 'whatsapp' | 'call' | 'navigate'

export interface FloatingActionConfig {
  type: FloatingActionType
  target?: string
  label?: string
}

export interface ThemeJson {
  direction?: 'rtl' | 'ltr'
  locale?: string
  font_family?: string
  color_mode?: ColorMode
  border_radius?: number | BorderRadiusPreset
  radius?: number | BorderRadiusPreset
  card_style?: CardStyle
  surface_language?: SurfaceLanguage
  header_style?: HeaderStyle
  nav_style?: NavStyle
  floating_action?: FloatingActionConfig
  primary?: string
  secondary?: string
  accent?: string
  background?: string
  surface?: string
  contact_phone?: string
  contact_whatsapp?: string
  contact_address?: string
  description?: string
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
  | 'floating_hero'
  | 'bento_grid'
  | 'story_strip'
  | 'editorial_list'
  | 'category_tabs'
  | 'hero_banner'
  | 'banner_slider'
  | 'text_block'
  | 'card_list'
  | 'searchable_list'
  | 'action_buttons'
  | 'form'
  | 'info_card'
  | 'spacer'
  | 'divider'
  // Legacy aliases kept for full backward compatibility
  | 'grid_actions'
  | 'list_items'
  | 'dynamic_form'
  | 'button'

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

export type SubmissionStatus = 'new' | 'in_progress' | 'completed'

export interface ScreenSubmission {
  id: string
  tenant_id: string
  screen_id: string
  payload: Record<string, unknown>
  status: SubmissionStatus
  created_at: string
  screen?: {
    route_key: string
    title: string
  } | null
}

export type DashboardSection =
  | 'screens'
  | 'config'
  | 'submissions'
  | 'members'
  | 'tenants'

export type AppTemplateId =
  | 'clinic'
  | 'institute'
  | 'store'
  | 'restaurant'
  | 'blank'

export interface NormalizedTheme {
  primary: string
  secondary: string
  accent: string
  background: string
  surface: string
  border: string
  textPrimary: string
  textSecondary: string
  radius: number
  radiusPreset: BorderRadiusPreset
  colorMode: ColorMode
  cardStyle: CardStyle
  surfaceLanguage: SurfaceLanguage
  headerStyle: HeaderStyle
  navStyle: NavStyle
  floatingAction: FloatingActionConfig
  direction: 'rtl' | 'ltr'
  fontFamily: string
}
