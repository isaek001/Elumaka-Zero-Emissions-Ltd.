-- ============================================================================
-- Elumaka Zero Emissions Ltd. — Migration 8
-- Public contact details
--
-- Updates the company phone, WhatsApp number and email address shown across
-- the storefront and used as the notification inbox for contact messages.
-- ============================================================================

update public.site_settings
set value = to_jsonb('09131718924'::text),
    updated_at = now()
where key = 'phone';

update public.site_settings
set value = to_jsonb('09131718924'::text),
    updated_at = now()
where key = 'whatsapp';

update public.site_settings
set value = to_jsonb('elumakazeltd@gmail.com'::text),
    updated_at = now()
where key = 'email';
