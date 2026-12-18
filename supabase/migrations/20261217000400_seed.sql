-- ============================================================================
-- Elumaka Zero Emissions Ltd. — Sample catalogue, services and settings
-- Migration 4 of 4
--
-- This mirrors src/data/seed.js for the documented development dataset:
--   * 4 categories
--   * 12 sample products (specs + one product photo each, all under /products/)
--   * 4 installation / support services
--   * coupon WELCOME5 (5% off, minimum subtotal ₦200,000, max discount ₦50,000)
--   * site settings (contact details, delivery fees, hero/promo copy,
--     collection locations, FAQs)
--
-- Deliberately NOT seeded: reviews, ratings, sales figures, orders,
-- payments, batches or user accounts. sold_count stays 0 until real verified
-- payments exist.
--
-- Demo user accounts are intentionally NOT created here (auth.users belongs to
-- Supabase Auth). Create them with the Auth Admin API (see README.md) or the
-- Supabase dashboard; the on_auth_user_created trigger then creates each
-- profile and default 'customer' role.
--
-- Prices and specifications are sample catalogue data and must be verified
-- against real supplier data before going live.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Categories
-- ----------------------------------------------------------------------------
insert into public.categories (id, name, slug, description, parent_id, image_url, sort_order, is_active) values
  ('11111111-1111-4111-8111-111111111101', 'Solar Panels', 'solar-panels',
   'Monocrystalline, polycrystalline and bifacial modules for homes and businesses.',
   null, '/products/panel.jpg', 1, true),
  ('11111111-1111-4111-8111-111111111102', 'Solar Inverters', 'solar-inverters',
   'Hybrid and pure sine wave inverters sized for Nigerian homes and offices.',
   null, '/products/inverter.jpg', 2, true),
  ('11111111-1111-4111-8111-111111111103', 'Solar Batteries', 'solar-batteries',
   'Lithium, gel and AGM storage batteries with long cycle life.',
   null, '/products/battery.jpg', 3, true),
  ('11111111-1111-4111-8111-111111111104', 'Solar Accessories', 'solar-accessories',
   'Charge controllers, mounting, street lights and installation essentials.',
   null, '/products/controller.jpg', 4, true)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- Products
-- ----------------------------------------------------------------------------
insert into public.products (
  id, category_id, name, slug, brand, model, sku, short_description, description,
  price, compare_at_price, stock_quantity, low_stock_threshold, warranty,
  is_active, is_featured, sold_count
) values
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101',
   '450W Monocrystalline Half-Cell Solar Panel', '450w-monocrystalline-half-cell-solar-panel',
   'SunVolt', 'SV-M450H', 'ELM-PNL-450M',
   'High-efficiency half-cell module for residential and small commercial arrays.',
   'A 450W monocrystalline half-cell module built for steady output in high-temperature conditions. Half-cell architecture reduces resistive losses and improves shade tolerance, making it a practical choice for rooftop arrays in Nigerian climates. Supplied with pre-attached cables and MC4-compatible connectors. Installation by a qualified solar technician is recommended.',
   185000, 210000, 42, 8, '12-year product warranty, 25-year linear performance warranty', true, true, 0),

  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101',
   '330W Polycrystalline Solar Panel', '330w-polycrystalline-solar-panel',
   'GreenGrid', 'GG-P330', 'ELM-PNL-330P',
   'Dependable polycrystalline module for budget-conscious installations.',
   'A rugged 330W polycrystalline module suited to off-grid and backup systems where cost per watt matters. Anodised aluminium frame and tempered glass construction support long outdoor service. Ideal for pairing with a 24V or 48V system through an MPPT charge controller.',
   132000, 0, 18, 6, '10-year product warranty', true, false, 0),

  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101',
   '550W Bifacial Solar Panel', '550w-bifacial-solar-panel',
   'Helios', 'HL-B550', 'ELM-PNL-550B',
   'Dual-sided module that captures reflected light for higher daily yield.',
   'A 550W bifacial module designed for ground-mount and elevated rooftop installations where reflected light can be captured from the rear face. Dual glass construction improves durability in coastal environments. Best performance is achieved with a reflective mounting surface and adequate rear clearance.',
   245000, 275000, 9, 4, '15-year product warranty, 30-year performance warranty', true, true, 0),

  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111101',
   '200W Portable Foldable Solar Panel', '200w-portable-foldable-solar-panel',
   'SunVolt', 'SV-P200', 'ELM-PNL-200F',
   'Foldable panel for travel, camping and small emergency charging.',
   'A lightweight folding panel with a protective carry sleeve, suitable for charging small power stations and 12V accessories outdoors. Not intended as a permanent rooftop installation. Output varies with sunlight angle and cloud cover.',
   98000, 0, 0, 5, '1-year limited warranty', true, false, 0),

  ('22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111102',
   '3.5kVA 24V Hybrid Solar Inverter', '3-5kva-24v-hybrid-solar-inverter',
   'PowerCell', 'PC-H3524', 'ELM-INV-3524',
   'Pure sine wave hybrid inverter with built-in MPPT for 24V battery banks.',
   'A 3.5kVA hybrid inverter that manages grid, solar and battery inputs automatically. Suitable for a medium household running lights, fans, television, refrigerator and small appliances. Supports programmable charge current and priority modes. Installation and earthing must be carried out by a qualified installer.',
   465000, 520000, 14, 4, '2-year manufacturer warranty', true, true, 0),

  ('22222222-2222-4222-8222-222222222206', '11111111-1111-4111-8111-111111111102',
   '5kVA 48V Hybrid Solar Inverter', '5kva-48v-hybrid-solar-inverter',
   'PowerCell', 'PC-H5048', 'ELM-INV-5048',
   'Higher-capacity hybrid inverter for larger homes and small businesses.',
   'A 5kVA 48V hybrid inverter designed for larger loads and expanded solar arrays. Parallel-capable for capacity growth, with configurable grid feed and generator input. Pairs with lithium or lead-acid battery banks. A site assessment is recommended before purchase.',
   720000, 0, 7, 3, '2-year manufacturer warranty', true, true, 0),

  ('22222222-2222-4222-8222-222222222207', '11111111-1111-4111-8111-111111111102',
   '1.5kVA Pure Sine Wave Inverter', '1-5kva-pure-sine-wave-inverter',
   'GreenGrid', 'GG-INV15', 'ELM-INV-1500',
   'Compact inverter for lights, fans, routers and entertainment loads.',
   'A compact 1.5kVA pure sine wave inverter for small backup systems. Suitable for a basic room setup during outages. Requires a separate charge controller when used with solar panels. Battery not included.',
   185000, 0, 22, 5, '1-year manufacturer warranty', true, false, 0),

  ('22222222-2222-4222-8222-222222222208', '11111111-1111-4111-8111-111111111103',
   '200Ah 12V Gel Deep-Cycle Battery', '200ah-12v-gel-deep-cycle-battery',
   'PowerCell', 'PC-GEL200', 'ELM-BAT-200G',
   'Maintenance-free gel battery for daily cycling in backup systems.',
   'A sealed 200Ah gel battery designed for deep-cycle backup duty. Maintenance-free construction with low self-discharge, suitable for indoor installation with adequate ventilation. Capacity figures are measured under standard test conditions and vary with temperature, age and depth of discharge.',
   195000, 0, 30, 8, '1-year warranty', true, false, 0),

  ('22222222-2222-4222-8222-222222222209', '11111111-1111-4111-8111-111111111103',
   '5.1kWh 51.2V LiFePO4 Battery', '5-1kwh-51-2v-lifepo4-battery',
   'Helios', 'HL-LFP51', 'ELM-BAT-5110',
   'Lithium iron phosphate storage with integrated battery management.',
   'A 5.1kWh 51.2V LiFePO4 battery with an integrated battery management system for safe charging and discharging. Designed for hybrid inverter systems and expandable in parallel where the inverter supports it. Requires a compatible lithium charge profile.',
   1450000, 1600000, 6, 3, '5-year manufacturer warranty', true, true, 0),

  ('22222222-2222-4222-8222-222222222210', '11111111-1111-4111-8111-111111111103',
   '100Ah 12V AGM Deep-Cycle Battery', '100ah-12v-agm-deep-cycle-battery',
   'GreenGrid', 'GG-AGM100', 'ELM-BAT-100A',
   'Sealed AGM battery for smaller backup and solar systems.',
   'A 100Ah sealed AGM battery suitable for compact backup installations and small solar systems. Valve-regulated construction allows flexible placement with normal ventilation. Not intended for repeated deep discharge below 50% state of charge.',
   105000, 118000, 25, 8, '1-year warranty', true, false, 0),

  ('22222222-2222-4222-8222-222222222211', '11111111-1111-4111-8111-111111111104',
   '60A MPPT Solar Charge Controller', '60a-mppt-solar-charge-controller',
   'SunVolt', 'SV-MPPT60', 'ELM-ACC-MPPT60',
   'Maximum power point tracking controller with configurable battery profiles.',
   'A 60A MPPT charge controller that extracts more usable energy from a solar array than a PWM controller. Supports sealed, gel, flooded and lithium profiles. Includes overcharge, over-discharge and short-circuit protection. Mount in a ventilated location close to the battery bank.',
   85000, 0, 33, 10, '1-year warranty', true, false, 0),

  ('22222222-2222-4222-8222-222222222212', '11111111-1111-4111-8111-111111111104',
   '100W All-in-One Solar Street Light', '100w-all-in-one-solar-street-light',
   'Helios', 'HL-SL100', 'ELM-ACC-SL100',
   'Integrated panel, battery and LED light for compound and street lighting.',
   'An all-in-one solar street light with integrated panel, lithium storage and motion sensor. Designed for compound entrances, estate roads and perimeter lighting. Mounting bracket included; pole not included. Runtime depends on weather and motion-sensor settings.',
   65000, 78000, 48, 12, '1-year warranty', true, false, 0)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- Product images (one real photo per product, served from /public/products/)
-- ----------------------------------------------------------------------------
delete from public.product_images
where product_id in (
  select id from public.products where sku in (
    'ELM-PNL-450M', 'ELM-PNL-330P', 'ELM-PNL-550B', 'ELM-PNL-200F',
    'ELM-INV-3524', 'ELM-INV-5048', 'ELM-INV-1500',
    'ELM-BAT-200G', 'ELM-BAT-5110', 'ELM-BAT-100A',
    'ELM-ACC-MPPT60', 'ELM-ACC-SL100'
  )
);

insert into public.product_images (product_id, url, alt, sort_order) values
  ('22222222-2222-4222-8222-222222222201', '/products/panel.jpg', '450W monocrystalline solar panel', 0),
  ('22222222-2222-4222-8222-222222222202', '/products/panel.jpg', '330W polycrystalline solar panel', 0),
  ('22222222-2222-4222-8222-222222222203', '/products/panel.jpg', '550W bifacial solar panel', 0),
  ('22222222-2222-4222-8222-222222222204', '/products/panel.jpg', 'Portable foldable solar panel', 0),
  ('22222222-2222-4222-8222-222222222205', '/products/inverter.jpg', '3.5kVA hybrid solar inverter', 0),
  ('22222222-2222-4222-8222-222222222206', '/products/inverter.jpg', '5kVA hybrid solar inverter', 0),
  ('22222222-2222-4222-8222-222222222207', '/products/inverter.jpg', '1.5kVA pure sine wave inverter', 0),
  ('22222222-2222-4222-8222-222222222208', '/products/battery.jpg', '200Ah gel deep-cycle battery', 0),
  ('22222222-2222-4222-8222-222222222209', '/products/battery.jpg', '5.1kWh LiFePO4 battery', 0),
  ('22222222-2222-4222-8222-222222222210', '/products/battery.jpg', '100Ah AGM battery', 0),
  ('22222222-2222-4222-8222-222222222211', '/products/controller.jpg', 'Solar charge controller', 0),
  ('22222222-2222-4222-8222-222222222212', '/products/streetlight.jpg', 'Solar street light', 0);

-- ----------------------------------------------------------------------------
-- Product specifications
-- ----------------------------------------------------------------------------
delete from public.product_specs
where product_id in (
  select id from public.products where sku in (
    'ELM-PNL-450M', 'ELM-PNL-330P', 'ELM-PNL-550B', 'ELM-PNL-200F',
    'ELM-INV-3524', 'ELM-INV-5048', 'ELM-INV-1500',
    'ELM-BAT-200G', 'ELM-BAT-5110', 'ELM-BAT-100A',
    'ELM-ACC-MPPT60', 'ELM-ACC-SL100'
  )
);

-- Panels
insert into public.product_specs (product_id, label, value, sort_order) values
  ('22222222-2222-4222-8222-222222222201', 'Wattage', '450W', 0),
  ('22222222-2222-4222-8222-222222222201', 'Panel type', 'Monocrystalline half-cell', 1),
  ('22222222-2222-4222-8222-222222222201', 'Efficiency', '21.3%', 2),
  ('22222222-2222-4222-8222-222222222201', 'Open-circuit voltage (Voc)', '49.5V', 3),
  ('22222222-2222-4222-8222-222222222201', 'Maximum power voltage (Vmp)', '41.8V', 4),
  ('22222222-2222-4222-8222-222222222201', 'Dimensions', '2094 × 1038 × 35 mm', 5),
  ('22222222-2222-4222-8222-222222222201', 'Warranty', '25 years performance', 6),

  ('22222222-2222-4222-8222-222222222202', 'Wattage', '330W', 0),
  ('22222222-2222-4222-8222-222222222202', 'Panel type', 'Polycrystalline', 1),
  ('22222222-2222-4222-8222-222222222202', 'Efficiency', '17.1%', 2),
  ('22222222-2222-4222-8222-222222222202', 'Open-circuit voltage (Voc)', '46.2V', 3),
  ('22222222-2222-4222-8222-222222222202', 'Maximum power voltage (Vmp)', '37.8V', 4),
  ('22222222-2222-4222-8222-222222222202', 'Dimensions', '1956 × 992 × 40 mm', 5),
  ('22222222-2222-4222-8222-222222222202', 'Warranty', '10 years product', 6),

  ('22222222-2222-4222-8222-222222222203', 'Wattage', '550W', 0),
  ('22222222-2222-4222-8222-222222222203', 'Panel type', 'Bifacial monocrystalline', 1),
  ('22222222-2222-4222-8222-222222222203', 'Efficiency', '22.5%', 2),
  ('22222222-2222-4222-8222-222222222203', 'Open-circuit voltage (Voc)', '50.1V', 3),
  ('22222222-2222-4222-8222-222222222203', 'Maximum power voltage (Vmp)', '42.6V', 4),
  ('22222222-2222-4222-8222-222222222203', 'Dimensions', '2278 × 1134 × 30 mm', 5),
  ('22222222-2222-4222-8222-222222222203', 'Warranty', '30 years performance', 6),

  ('22222222-2222-4222-8222-222222222204', 'Wattage', '200W', 0),
  ('22222222-2222-4222-8222-222222222204', 'Panel type', 'Monocrystalline foldable', 1),
  ('22222222-2222-4222-8222-222222222204', 'Efficiency', '19.8%', 2),
  ('22222222-2222-4222-8222-222222222204', 'Open-circuit voltage (Voc)', '23.4V', 3),
  ('22222222-2222-4222-8222-222222222204', 'Maximum power voltage (Vmp)', '19.6V', 4),
  ('22222222-2222-4222-8222-222222222204', 'Dimensions', 'Fold: 590 × 540 × 55 mm', 5),
  ('22222222-2222-4222-8222-222222222204', 'Warranty', '1 year limited', 6);

-- Inverters
insert into public.product_specs (product_id, label, value, sort_order) values
  ('22222222-2222-4222-8222-222222222205', 'Rated power', '3.5kVA / 2800W', 0),
  ('22222222-2222-4222-8222-222222222205', 'Input voltage', '230V AC, 24V DC', 1),
  ('22222222-2222-4222-8222-222222222205', 'Output voltage', '230V AC ± 5%', 2),
  ('22222222-2222-4222-8222-222222222205', 'Phase', 'Single phase', 3),
  ('22222222-2222-4222-8222-222222222205', 'Waveform', 'Pure sine wave', 4),
  ('22222222-2222-4222-8222-222222222205', 'Battery compatibility', '24V lead-acid or lithium', 5),
  ('22222222-2222-4222-8222-222222222205', 'Warranty', '2 years', 6),

  ('22222222-2222-4222-8222-222222222206', 'Rated power', '5kVA / 4000W', 0),
  ('22222222-2222-4222-8222-222222222206', 'Input voltage', '230V AC, 48V DC', 1),
  ('22222222-2222-4222-8222-222222222206', 'Output voltage', '230V AC ± 5%', 2),
  ('22222222-2222-4222-8222-222222222206', 'Phase', 'Single phase', 3),
  ('22222222-2222-4222-8222-222222222206', 'Waveform', 'Pure sine wave', 4),
  ('22222222-2222-4222-8222-222222222206', 'Battery compatibility', '48V lithium or lead-acid', 5),
  ('22222222-2222-4222-8222-222222222206', 'Warranty', '2 years', 6),

  ('22222222-2222-4222-8222-222222222207', 'Rated power', '1.5kVA / 1200W', 0),
  ('22222222-2222-4222-8222-222222222207', 'Input voltage', '230V AC, 12V/24V DC', 1),
  ('22222222-2222-4222-8222-222222222207', 'Output voltage', '230V AC ± 5%', 2),
  ('22222222-2222-4222-8222-222222222207', 'Phase', 'Single phase', 3),
  ('22222222-2222-4222-8222-222222222207', 'Waveform', 'Pure sine wave', 4),
  ('22222222-2222-4222-8222-222222222207', 'Battery compatibility', '12V or 24V lead-acid', 5),
  ('22222222-2222-4222-8222-222222222207', 'Warranty', '1 year', 6);

-- Batteries
insert into public.product_specs (product_id, label, value, sort_order) values
  ('22222222-2222-4222-8222-222222222208', 'Battery chemistry', 'Gel lead-acid', 0),
  ('22222222-2222-4222-8222-222222222208', 'Voltage', '12V', 1),
  ('22222222-2222-4222-8222-222222222208', 'Capacity', '2.4kWh (C10)', 2),
  ('22222222-2222-4222-8222-222222222208', 'Ampere-hour rating', '200Ah', 3),
  ('22222222-2222-4222-8222-222222222208', 'Cycle life', 'Approx. 1,200 cycles at 50% DoD', 4),
  ('22222222-2222-4222-8222-222222222208', 'Dimensions', '522 × 240 × 224 mm', 5),
  ('22222222-2222-4222-8222-222222222208', 'Warranty', '1 year', 6),

  ('22222222-2222-4222-8222-222222222209', 'Battery chemistry', 'LiFePO4', 0),
  ('22222222-2222-4222-8222-222222222209', 'Voltage', '51.2V', 1),
  ('22222222-2222-4222-8222-222222222209', 'Capacity', '5.1kWh', 2),
  ('22222222-2222-4222-8222-222222222209', 'Ampere-hour rating', '100Ah', 3),
  ('22222222-2222-4222-8222-222222222209', 'Cycle life', '6,000+ cycles at 80% DoD', 4),
  ('22222222-2222-4222-8222-222222222209', 'Dimensions', '480 × 440 × 160 mm', 5),
  ('22222222-2222-4222-8222-222222222209', 'Warranty', '5 years', 6),

  ('22222222-2222-4222-8222-222222222210', 'Battery chemistry', 'AGM lead-acid', 0),
  ('22222222-2222-4222-8222-222222222210', 'Voltage', '12V', 1),
  ('22222222-2222-4222-8222-222222222210', 'Capacity', '1.2kWh (C10)', 2),
  ('22222222-2222-4222-8222-222222222210', 'Ampere-hour rating', '100Ah', 3),
  ('22222222-2222-4222-8222-222222222210', 'Cycle life', 'Approx. 600 cycles at 50% DoD', 4),
  ('22222222-2222-4222-8222-222222222210', 'Dimensions', '330 × 171 × 220 mm', 5),
  ('22222222-2222-4222-8222-222222222210', 'Warranty', '1 year', 6);

-- Accessories
insert into public.product_specs (product_id, label, value, sort_order) values
  ('22222222-2222-4222-8222-222222222211', 'Rated charge current', '60A', 0),
  ('22222222-2222-4222-8222-222222222211', 'System voltage', '12V / 24V / 48V auto-detect', 1),
  ('22222222-2222-4222-8222-222222222211', 'Maximum PV input', '150V DC', 2),
  ('22222222-2222-4222-8222-222222222211', 'Battery profiles', 'Sealed, gel, flooded, lithium', 3),
  ('22222222-2222-4222-8222-222222222211', 'Protection', 'Overcharge, over-discharge, short circuit', 4),
  ('22222222-2222-4222-8222-222222222211', 'Warranty', '1 year', 5),

  ('22222222-2222-4222-8222-222222222212', 'LED power', '100W', 0),
  ('22222222-2222-4222-8222-222222222212', 'Luminous flux', 'Approx. 10,000 lumens', 1),
  ('22222222-2222-4222-8222-222222222212', 'Battery', 'Integrated LiFePO4', 2),
  ('22222222-2222-4222-8222-222222222212', 'Sensor', 'Dusk-to-dawn with motion detection', 3),
  ('22222222-2222-4222-8222-222222222212', 'Mounting', 'Pole or wall bracket (pole not included)', 4),
  ('22222222-2222-4222-8222-222222222212', 'Warranty', '1 year', 5);

-- ----------------------------------------------------------------------------
-- Services
-- ----------------------------------------------------------------------------
insert into public.services (id, title, summary, description, price_from, is_active, sort_order) values
  ('33333333-3333-4333-8333-333333333301', 'Solar system installation',
   'Site assessment, system sizing, mounting and commissioning by qualified technicians.',
   'We assess your load profile, roof or ground space and battery requirements, then install and commission a system sized for your actual consumption. Installation includes mounting, wiring, earthing, protection devices and a handover walkthrough.',
   150000, true, 1),
  ('33333333-3333-4333-8333-333333333302', 'Energy audit and system sizing',
   'Understand your consumption before you spend on panels, inverters or batteries.',
   'A structured review of your appliances, daily energy demand and backup expectations. You receive a sizing recommendation covering array wattage, inverter capacity and battery bank, with an indicative budget. Recommended before any significant purchase.',
   45000, true, 2),
  ('33333333-3333-4333-8333-333333333303', 'Maintenance and performance checks',
   'Scheduled inspection, cleaning and performance verification for existing systems.',
   'Panel cleaning, connection inspection, battery health checks and inverter configuration review. A short report records measured performance and any recommended corrective work. Available as a one-off visit or a scheduled plan.',
   35000, true, 3),
  ('33333333-3333-4333-8333-333333333304', 'Repair and component replacement',
   'Diagnosis and repair of underperforming or faulty solar systems.',
   'Fault diagnosis for inverters, charge controllers, battery banks and wiring. Where a component has failed, we confirm the correct replacement specification before fitting. Repair work is quoted after diagnosis.',
   25000, true, 4)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- Coupon
-- ----------------------------------------------------------------------------
insert into public.coupons (id, code, type, value, min_subtotal, max_discount, is_active, expires_at) values
  ('44444444-4444-4444-8444-444444444401', 'WELCOME5', 'percent', 5, 200000, 50000, true, null)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- Site settings (each key stored as its own jsonb row)
-- ----------------------------------------------------------------------------
insert into public.site_settings (key, value) values
  ('company_name', to_jsonb('Elumaka Zero Emissions Ltd.'::text)),
  ('tagline', to_jsonb('Reliable solar power for Nigerian homes and businesses'::text)),
  ('about_short', to_jsonb('Elumaka Zero Emissions Ltd. supplies solar panels, inverters, batteries and installation services for homes, businesses and community projects across Nigeria.'::text)),
  ('email', to_jsonb('support@elumaka.ng'::text)),
  ('phone', to_jsonb('+234 800 000 0000'::text)),
  ('whatsapp', to_jsonb('+234 800 000 0000'::text)),
  ('address', to_jsonb('Elumaka Zero Emissions Ltd., Lagos, Nigeria'::text)),
  ('city', to_jsonb('Lagos'::text)),
  ('state', to_jsonb('Lagos'::text)),
  ('support_hours', to_jsonb('Monday to Saturday, 8:00am – 6:00pm'::text)),
  ('socials', $json${"facebook": "", "instagram": "", "x": "", "linkedin": ""}$json$::jsonb),
  ('delivery_fee', to_jsonb(25000)),
  ('free_delivery_threshold', to_jsonb(1500000)),
  ('announcement', to_jsonb('Verified payments via Paystack and Monnify · Nationwide collection points'::text)),
  ('hero', $json${
    "title": "Solar power you can plan around",
    "subtitle": "Genuine panels, inverters and batteries with clear specifications, verified payments and tracked delivery to your collection point.",
    "cta_label": "Shop solar products",
    "cta_link": "/shop"
  }$json$::jsonb),
  ('promo', $json${
    "title": "Build your system with confidence",
    "body": "Compare real specifications, confirm stock before you pay, and follow every unit from approval to collection.",
    "cta_label": "Browse special offers",
    "cta_link": "/shop?offer=true"
  }$json$::jsonb),
  ('collection_locations', $json$[
    {
      "id": "lagos-hub",
      "name": "Lagos collection hub",
      "address": "Collection address to be confirmed by support before pickup",
      "city": "Lagos",
      "state": "Lagos",
      "hours": "Monday to Saturday, 9:00am – 5:00pm"
    },
    {
      "id": "abuja-hub",
      "name": "Abuja collection point",
      "address": "Collection address to be confirmed by support before pickup",
      "city": "Abuja",
      "state": "FCT - Abuja",
      "hours": "Monday to Friday, 9:00am – 5:00pm"
    }
  ]$json$::jsonb),
  ('testimonials', '[]'::jsonb),
  ('faqs', $json$[
    {
      "q": "How do I know a product is in stock?",
      "a": "Stock levels shown on each product page come directly from our inventory records. If a product is unavailable, the add-to-cart action is disabled until stock is replenished."
    },
    {
      "q": "When is my order approved?",
      "a": "Payment confirmation is automatic, but every order is reviewed by our team before it enters shipping. You will see the approval status in My Orders and receive a notification when it changes."
    },
    {
      "q": "Can my order be shipped in parts?",
      "a": "Yes. If you buy several units, they can travel in different shipping batches. Each batch is tracked separately, and your purchase page shows exactly how many units are assigned, shipped, ready for pickup and collected."
    },
    {
      "q": "What do I need to collect my order?",
      "a": "Bring a valid means of identification and your order number. If someone else is collecting on your behalf, they should present the order number and identification, and our team will record who authorised the collection."
    },
    {
      "q": "Are payments verified?",
      "a": "Every Paystack and Monnify transaction is verified on our backend before an order is marked as paid. A browser success message alone is never treated as proof of payment."
    },
    {
      "q": "Is delivery available outside Lagos and Abuja?",
      "a": "Delivery and collection options depend on the destination and batch schedule. Enter your state at checkout to see the arrangement available to you, or contact support before ordering."
    }
  ]$json$::jsonb),
  ('terms_note', to_jsonb('Product specifications are supplied by manufacturers and should be confirmed against your installation requirements. Prices are in Nigerian Naira and include applicable taxes unless stated otherwise.'::text))
on conflict (key) do nothing;
