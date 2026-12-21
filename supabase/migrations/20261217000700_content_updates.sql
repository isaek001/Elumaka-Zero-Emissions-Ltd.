-- ============================================================================
-- Elumaka Zero Emissions Ltd. — Migration 7
-- Storefront content updates
--
-- - Updates the company address and company city/state.
-- - Updates the landing-page hero CTA label.
-- - Uses the newly supplied product photos for catalogue items.
-- ============================================================================

update public.site_settings
set value = to_jsonb('8, Oheme Close Agidi Ehe Quarters, Ogwashi Uku, Delta State, Nigeria'::text),
    updated_at = now()
where key = 'address';

update public.site_settings
set value = to_jsonb('Ogwashi Uku'::text),
    updated_at = now()
where key = 'city';

update public.site_settings
set value = to_jsonb('Delta State'::text),
    updated_at = now()
where key = 'state';

update public.site_settings
set value = jsonb_set(value, '{cta_label}', to_jsonb('View products'::text)),
    updated_at = now()
where key = 'hero';

update public.product_images
set url = '/products/image (2).jpeg'
where product_id = '22222222-2222-4222-8222-222222222201';

update public.product_images
set url = '/products/image (6).jpeg'
where product_id = '22222222-2222-4222-8222-222222222202';

update public.product_images
set url = '/products/image (6).jpeg'
where product_id = '22222222-2222-4222-8222-222222222203';

update public.product_images
set url = '/products/image (5).jpeg'
where product_id = '22222222-2222-4222-8222-222222222204';

update public.product_images
set url = '/products/image (1).jpeg'
where product_id = '22222222-2222-4222-8222-222222222205';

update public.product_images
set url = '/products/image (4).jpeg'
where product_id = '22222222-2222-4222-8222-222222222206';

update public.product_images
set url = '/products/image (7).jpeg'
where product_id = '22222222-2222-4222-8222-222222222207';

update public.product_images
set url = '/products/image (1).jpeg'
where product_id = '22222222-2222-4222-8222-222222222208';

update public.product_images
set url = '/products/image (5).jpeg'
where product_id = '22222222-2222-4222-8222-222222222209';

update public.product_images
set url = '/products/image (8).jpeg'
where product_id = '22222222-2222-4222-8222-222222222210';

update public.product_images
set url = '/products/image (8).jpeg'
where product_id = '22222222-2222-4222-8222-222222222211';

update public.product_images
set url = '/products/image (2).jpeg'
where product_id = '22222222-2222-4222-8222-222222222212';
