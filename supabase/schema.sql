-- ============================================================================
-- qalib-engine: Multi-Tenant Server-Driven UI (SDUI) App Builder
-- Database Schema, Row Level Security (RLS), Indexes, Triggers, and Realtime
-- Target: Supabase (PostgreSQL 15+, 100% Free-Tier Compatible)
-- ============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. TABLES
-- ============================================================================

-- 1.1 Tenants (each tenant represents an app / organization)
CREATE TABLE IF NOT EXISTS public.tenants (
    id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    slug       text        NOT NULL UNIQUE
                           CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
    name       text        NOT NULL,
    status     text        NOT NULL DEFAULT 'active'
                           CHECK (status IN ('active', 'inactive', 'suspended')),
    created_at timestamptz NOT NULL DEFAULT now()
);

-- 1.2 Tenant Members (maps Supabase Auth users to tenants with RBAC roles)
CREATE TABLE IF NOT EXISTS public.tenant_members (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id  uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    user_id    uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role       text NOT NULL DEFAULT 'editor'
                    CHECK (role IN ('owner', 'admin', 'editor', 'viewer')),
    UNIQUE (tenant_id, user_id)
);

-- 1.3 Tenant Configs (branding, theme, navigation, and feature flags per tenant)
CREATE TABLE IF NOT EXISTS public.tenant_configs (
    tenant_id       uuid        PRIMARY KEY REFERENCES public.tenants(id) ON DELETE CASCADE,
    app_title       text        NOT NULL,
    logo_url        text,
    theme_json      jsonb       NOT NULL DEFAULT '{}'::jsonb,
    navigation_json jsonb       NOT NULL DEFAULT '{}'::jsonb,
    feature_flags   jsonb       NOT NULL DEFAULT '{}'::jsonb,
    version         integer     NOT NULL DEFAULT 1 CHECK (version >= 1),
    updated_at      timestamptz NOT NULL DEFAULT now()
);

-- 1.4 Screens (SDUI screen definitions with draft & published JSON payloads)
CREATE TABLE IF NOT EXISTS public.screens (
    id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id      uuid        NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    route_key      text        NOT NULL
                               CHECK (route_key ~ '^[a-z0-9]+(?:[-_][a-z0-9]+)*$'),
    title          text        NOT NULL,
    draft_json     jsonb       NOT NULL DEFAULT '{"blocks":[]}'::jsonb,
    published_json jsonb       NOT NULL DEFAULT '{"blocks":[]}'::jsonb,
    is_published   boolean     NOT NULL DEFAULT false,
    version        integer     NOT NULL DEFAULT 1 CHECK (version >= 1),
    updated_at     timestamptz NOT NULL DEFAULT now(),
    UNIQUE (tenant_id, route_key)
);

-- 1.5 Screen Submissions (end-user dynamic_form / form submissions)
CREATE TABLE IF NOT EXISTS public.screen_submissions (
    id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id  uuid        NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    screen_id  uuid        NOT NULL REFERENCES public.screens(id) ON DELETE CASCADE,
    payload    jsonb       NOT NULL DEFAULT '{}'::jsonb
                           CHECK (pg_column_size(payload) <= 65536),
    status     text        NOT NULL DEFAULT 'new'
                           CHECK (status IN ('new', 'in_progress', 'completed')),
    created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.screen_submissions
    ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'in_progress', 'completed'));

-- ============================================================================
-- 2. INDEXES
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_tenants_status
    ON public.tenants (status);

CREATE INDEX IF NOT EXISTS idx_tenant_members_user_id
    ON public.tenant_members (user_id);

CREATE INDEX IF NOT EXISTS idx_tenant_members_tenant_id
    ON public.tenant_members (tenant_id);

CREATE INDEX IF NOT EXISTS idx_screens_tenant_published
    ON public.screens (tenant_id, is_published);

CREATE INDEX IF NOT EXISTS idx_screens_tenant_route
    ON public.screens (tenant_id, route_key);

CREATE INDEX IF NOT EXISTS idx_screen_submissions_tenant_created
    ON public.screen_submissions (tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_screen_submissions_screen_id
    ON public.screen_submissions (screen_id);

-- ============================================================================
-- 3. TRIGGERS (Automatic updated_at)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tenant_configs_updated_at ON public.tenant_configs;
CREATE TRIGGER trg_tenant_configs_updated_at
    BEFORE UPDATE ON public.tenant_configs
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_screens_updated_at ON public.screens;
CREATE TRIGGER trg_screens_updated_at
    BEFORE UPDATE ON public.screens
    FOR EACH ROW
    EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. RLS HELPER FUNCTIONS (SECURITY DEFINER to avoid recursive RLS lookups)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_tenant_member(p_tenant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.tenant_members tm
        WHERE tm.tenant_id = p_tenant_id
          AND tm.user_id = auth.uid()
    );
$$;

CREATE OR REPLACE FUNCTION public.has_tenant_role(p_tenant_id uuid, p_roles text[])
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.tenant_members tm
        WHERE tm.tenant_id = p_tenant_id
          AND tm.user_id = auth.uid()
          AND tm.role = ANY (p_roles)
    );
$$;

REVOKE ALL ON FUNCTION public.is_tenant_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_tenant_member(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.has_tenant_role(uuid, text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.has_tenant_role(uuid, text[]) TO authenticated;

-- ============================================================================
-- 5. TABLE PRIVILEGES (Explicit GRANTs to prevent 42501 permission denied)
-- ============================================================================

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.tenants, public.tenant_configs, public.screens TO anon, authenticated;
GRANT INSERT ON public.screen_submissions TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tenant_members TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.tenants, public.tenant_configs, public.screens TO authenticated;
GRANT SELECT, UPDATE ON public.screen_submissions TO authenticated;

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS)
-- ============================================================================

ALTER TABLE public.tenants            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_members     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_configs     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.screens            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.screen_submissions ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 5.1 Policies: tenants
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read active tenants" ON public.tenants;
CREATE POLICY "Public can read active tenants"
    ON public.tenants
    FOR SELECT
    TO anon, authenticated
    USING (status = 'active');

DROP POLICY IF EXISTS "Members can read own tenants" ON public.tenants;
CREATE POLICY "Members can read own tenants"
    ON public.tenants
    FOR SELECT
    TO authenticated
    USING (public.is_tenant_member(id));

DROP POLICY IF EXISTS "Admins can update own tenant" ON public.tenants;
CREATE POLICY "Admins can update own tenant"
    ON public.tenants
    FOR UPDATE
    TO authenticated
    USING (public.has_tenant_role(id, ARRAY['owner', 'admin']))
    WITH CHECK (public.has_tenant_role(id, ARRAY['owner', 'admin']));

-- ----------------------------------------------------------------------------
-- 5.2 Policies: tenant_members
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Members can read own tenant memberships" ON public.tenant_members;
CREATE POLICY "Members can read own tenant memberships"
    ON public.tenant_members
    FOR SELECT
    TO authenticated
    USING (
        user_id = auth.uid()
        OR public.is_tenant_member(tenant_id)
    );

DROP POLICY IF EXISTS "Admins can insert tenant members" ON public.tenant_members;
CREATE POLICY "Admins can insert tenant members"
    ON public.tenant_members
    FOR INSERT
    TO authenticated
    WITH CHECK (public.has_tenant_role(tenant_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS "Admins can update tenant members" ON public.tenant_members;
CREATE POLICY "Admins can update tenant members"
    ON public.tenant_members
    FOR UPDATE
    TO authenticated
    USING (public.has_tenant_role(tenant_id, ARRAY['owner', 'admin']))
    WITH CHECK (public.has_tenant_role(tenant_id, ARRAY['owner', 'admin']));

DROP POLICY IF EXISTS "Admins can delete tenant members" ON public.tenant_members;
CREATE POLICY "Admins can delete tenant members"
    ON public.tenant_members
    FOR DELETE
    TO authenticated
    USING (public.has_tenant_role(tenant_id, ARRAY['owner', 'admin']));

-- ----------------------------------------------------------------------------
-- 5.3 Policies: tenant_configs
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read active tenant configs" ON public.tenant_configs;
CREATE POLICY "Public can read active tenant configs"
    ON public.tenant_configs
    FOR SELECT
    TO anon, authenticated
    USING (
        EXISTS (
            SELECT 1
            FROM public.tenants t
            WHERE t.id = tenant_configs.tenant_id
              AND t.status = 'active'
        )
    );

DROP POLICY IF EXISTS "Members can read own tenant configs" ON public.tenant_configs;
CREATE POLICY "Members can read own tenant configs"
    ON public.tenant_configs
    FOR SELECT
    TO authenticated
    USING (public.is_tenant_member(tenant_id));

DROP POLICY IF EXISTS "Members can insert own tenant configs" ON public.tenant_configs;
CREATE POLICY "Members can insert own tenant configs"
    ON public.tenant_configs
    FOR INSERT
    TO authenticated
    WITH CHECK (public.has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

DROP POLICY IF EXISTS "Members can update own tenant configs" ON public.tenant_configs;
CREATE POLICY "Members can update own tenant configs"
    ON public.tenant_configs
    FOR UPDATE
    TO authenticated
    USING (public.has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
    WITH CHECK (public.has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

DROP POLICY IF EXISTS "Admins can delete own tenant configs" ON public.tenant_configs;
CREATE POLICY "Admins can delete own tenant configs"
    ON public.tenant_configs
    FOR DELETE
    TO authenticated
    USING (public.has_tenant_role(tenant_id, ARRAY['owner', 'admin']));

-- ----------------------------------------------------------------------------
-- 5.4 Policies: screens
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read published screens of active tenants" ON public.screens;
CREATE POLICY "Public can read published screens of active tenants"
    ON public.screens
    FOR SELECT
    TO anon, authenticated
    USING (
        is_published = true
        AND EXISTS (
            SELECT 1
            FROM public.tenants t
            WHERE t.id = screens.tenant_id
              AND t.status = 'active'
        )
    );

DROP POLICY IF EXISTS "Members can read own tenant screens" ON public.screens;
CREATE POLICY "Members can read own tenant screens"
    ON public.screens
    FOR SELECT
    TO authenticated
    USING (public.is_tenant_member(tenant_id));

DROP POLICY IF EXISTS "Members can insert own tenant screens" ON public.screens;
CREATE POLICY "Members can insert own tenant screens"
    ON public.screens
    FOR INSERT
    TO authenticated
    WITH CHECK (public.has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

DROP POLICY IF EXISTS "Members can update own tenant screens" ON public.screens;
CREATE POLICY "Members can update own tenant screens"
    ON public.screens
    FOR UPDATE
    TO authenticated
    USING (public.has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
    WITH CHECK (public.has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

DROP POLICY IF EXISTS "Members can delete own tenant screens" ON public.screens;
CREATE POLICY "Members can delete own tenant screens"
    ON public.screens
    FOR DELETE
    TO authenticated
    USING (public.has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

-- ----------------------------------------------------------------------------
-- 5.5 Policies: screen_submissions
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can insert submissions for published screens" ON public.screen_submissions;
CREATE POLICY "Public can insert submissions for published screens"
    ON public.screen_submissions
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1
            FROM public.screens s
            JOIN public.tenants t ON t.id = s.tenant_id
            WHERE s.id = screen_submissions.screen_id
              AND s.tenant_id = screen_submissions.tenant_id
              AND s.is_published = true
              AND t.status = 'active'
        )
    );

DROP POLICY IF EXISTS "Members can read own tenant submissions" ON public.screen_submissions;
CREATE POLICY "Members can read own tenant submissions"
    ON public.screen_submissions
    FOR SELECT
    TO authenticated
    USING (public.is_tenant_member(tenant_id));

-- ============================================================================
-- 6. SUPABASE REALTIME
-- ============================================================================

ALTER TABLE public.tenant_configs REPLICA IDENTITY FULL;
ALTER TABLE public.screens        REPLICA IDENTITY FULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'tenant_configs'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.tenant_configs;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'screens'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.screens;
    END IF;
END
$$;

-- ============================================================================
-- 7. ATOMIC TENANT PROVISIONING RPC (Authenticated Dashboard Users)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.create_tenant_with_owner(
    p_slug text,
    p_name text
)
RETURNS public.tenants
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id uuid := auth.uid();
    v_slug    text := lower(trim(p_slug));
    v_name    text := trim(p_name);
    v_tenant  public.tenants;
BEGIN
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF v_slug !~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' THEN
        RAISE EXCEPTION 'Invalid slug format';
    END IF;

    IF length(v_name) < 2 THEN
        RAISE EXCEPTION 'Tenant name is too short';
    END IF;

    INSERT INTO public.tenants (slug, name, status)
    VALUES (v_slug, v_name, 'active')
    RETURNING * INTO v_tenant;

    INSERT INTO public.tenant_members (tenant_id, user_id, role)
    VALUES (v_tenant.id, v_user_id, 'owner');

    INSERT INTO public.tenant_configs (
        tenant_id,
        app_title,
        logo_url,
        theme_json,
        navigation_json,
        feature_flags,
        version
    )
    VALUES (
        v_tenant.id,
        v_name,
        NULL,
        '{
          "direction": "rtl",
          "locale": "ar",
          "border_radius": 12,
          "colors": {
            "primary": "#0F766E",
            "background": "#F8FAFC",
            "surface": "#FFFFFF",
            "text_primary": "#09090B",
            "text_secondary": "#71717A"
          }
        }'::jsonb,
        '{
          "initial_route": "home",
          "type": "bottom_tabs",
          "tabs": [
            { "route_key": "home", "label": "الرئيسية", "icon": "home_rounded" }
          ]
        }'::jsonb,
        '{
          "enable_forms": true,
          "enable_search": false,
          "maintenance_mode": false
        }'::jsonb,
        1
    );

    INSERT INTO public.screens (
        tenant_id,
        route_key,
        title,
        draft_json,
        published_json,
        is_published,
        version
    )
    VALUES (
        v_tenant.id,
        'home',
        'الرئيسية',
        '{"screen_padding":16,"blocks":[]}'::jsonb,
        '{"screen_padding":16,"blocks":[]}'::jsonb,
        true,
        1
    );

    RETURN v_tenant;
END;
$$;

REVOKE ALL ON FUNCTION public.create_tenant_with_owner(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_tenant_with_owner(text, text) TO authenticated;

-- ============================================================================
-- 8. SUBMISSIONS STATUS UPDATE POLICY (Authenticated Tenant Members)
-- ============================================================================

DROP POLICY IF EXISTS "Members can update own tenant submission status" ON public.screen_submissions;
CREATE POLICY "Members can update own tenant submission status"
    ON public.screen_submissions
    FOR UPDATE
    TO authenticated
    USING (public.has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']))
    WITH CHECK (public.has_tenant_role(tenant_id, ARRAY['owner', 'admin', 'editor']));

-- ============================================================================
-- 9. TEAM MEMBERS MANAGEMENT RPCs (Email / User ID lookup via auth.users)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.list_tenant_members(p_tenant_id uuid)
RETURNS TABLE (
    id         uuid,
    tenant_id  uuid,
    user_id    uuid,
    email      text,
    role       text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
    SELECT
        tm.id,
        tm.tenant_id,
        tm.user_id,
        COALESCE(u.email, tm.user_id::text) AS email,
        tm.role
    FROM public.tenant_members tm
    LEFT JOIN auth.users u ON u.id = tm.user_id
    WHERE tm.tenant_id = p_tenant_id
      AND public.is_tenant_member(p_tenant_id)
    ORDER BY
        CASE tm.role
            WHEN 'owner'  THEN 1
            WHEN 'admin'  THEN 2
            WHEN 'editor' THEN 3
            ELSE 4
        END,
        email ASC;
$$;

CREATE OR REPLACE FUNCTION public.add_tenant_member_by_identifier(
    p_tenant_id  uuid,
    p_identifier text,
    p_role       text DEFAULT 'editor'
)
RETURNS TABLE (
    id         uuid,
    tenant_id  uuid,
    user_id    uuid,
    email      text,
    role       text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_clean      text := lower(trim(p_identifier));
    v_target_uid uuid;
    v_email      text;
    v_member_id  uuid;
BEGIN
    IF NOT public.has_tenant_role(p_tenant_id, ARRAY['owner', 'admin']) THEN
        RAISE EXCEPTION 'PERMISSION_DENIED: Only owners or admins can manage members';
    END IF;

    IF p_role NOT IN ('owner', 'admin', 'editor', 'viewer') THEN
        RAISE EXCEPTION 'INVALID_ROLE: Role must be owner, admin, editor, or viewer';
    END IF;

    IF v_clean ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
        SELECT u.id, u.email INTO v_target_uid, v_email
        FROM auth.users u
        WHERE u.id = v_clean::uuid
        LIMIT 1;
    ELSE
        SELECT u.id, u.email INTO v_target_uid, v_email
        FROM auth.users u
        WHERE lower(u.email) = v_clean
        LIMIT 1;
    END IF;

    IF v_target_uid IS NULL THEN
        RAISE EXCEPTION 'USER_NOT_FOUND: No registered Auth user found for this email or ID';
    END IF;

    INSERT INTO public.tenant_members (tenant_id, user_id, role)
    VALUES (p_tenant_id, v_target_uid, p_role)
    ON CONFLICT (tenant_id, user_id) DO UPDATE
    SET role = EXCLUDED.role
    RETURNING tenant_members.id INTO v_member_id;

    RETURN QUERY
    SELECT v_member_id, p_tenant_id, v_target_uid, COALESCE(v_email, v_target_uid::text), p_role;
END;
$$;

REVOKE ALL ON FUNCTION public.list_tenant_members(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_tenant_members(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.add_tenant_member_by_identifier(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.add_tenant_member_by_identifier(uuid, text, text) TO authenticated;

-- ============================================================================
-- 10. SUPABASE STORAGE BUCKET: tenant-assets (Public Read, Member-Scoped Write)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'tenant-assets',
    'tenant-assets',
    true,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE
SET
    public             = true,
    file_size_limit    = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE OR REPLACE FUNCTION public.can_manage_tenant_asset(p_object_name text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_prefix text;
BEGIN
    v_prefix := split_part(p_object_name, '/', 1);
    IF v_prefix !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
        RETURN false;
    END IF;
    RETURN public.has_tenant_role(v_prefix::uuid, ARRAY['owner', 'admin', 'editor']);
END;
$$;

REVOKE ALL ON FUNCTION public.can_manage_tenant_asset(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_manage_tenant_asset(text) TO authenticated;

DROP POLICY IF EXISTS "Public can read tenant assets" ON storage.objects;
CREATE POLICY "Public can read tenant assets"
    ON storage.objects
    FOR SELECT
    TO anon, authenticated
    USING (bucket_id = 'tenant-assets');

DROP POLICY IF EXISTS "Tenant members can upload tenant assets" ON storage.objects;
CREATE POLICY "Tenant members can upload tenant assets"
    ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (
        bucket_id = 'tenant-assets'
        AND public.can_manage_tenant_asset(name)
    );

DROP POLICY IF EXISTS "Tenant members can update tenant assets" ON storage.objects;
CREATE POLICY "Tenant members can update tenant assets"
    ON storage.objects
    FOR UPDATE
    TO authenticated
    USING (
        bucket_id = 'tenant-assets'
        AND public.can_manage_tenant_asset(name)
    )
    WITH CHECK (
        bucket_id = 'tenant-assets'
        AND public.can_manage_tenant_asset(name)
    );

DROP POLICY IF EXISTS "Tenant members can delete tenant assets" ON storage.objects;
CREATE POLICY "Tenant members can delete tenant assets"
    ON storage.objects
    FOR DELETE
    TO authenticated
    USING (
        bucket_id = 'tenant-assets'
        AND public.can_manage_tenant_asset(name)
    );
