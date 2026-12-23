-- =============================================================================
-- Elumaka Zero Emissions Ltd.
-- Client corrections: homepage wording, company description, FAQs
--
-- * Homepage headline and supporting line.
-- * Removes "Nigerian" / "across Nigeria" from public copy (the address stays).
-- * Replaces shop links and order FAQs now the online shop is retired.
-- Products, orders and customers are not changed.
-- =============================================================================

insert into public.site_settings (key, value) values
  ('tagline', to_jsonb('Solar power systems you can rely on'::text)),
  ('about_short', to_jsonb('Elumaka Zero Emissions Ltd. supplies solar panels, hybrid inverters, battery storage systems and installation services for homes, businesses and community projects.'::text)),
  ('hero', $json${
  "title": "Solar power systems you can rely on",
  "subtitle": "Solar panels, hybrid inverters and battery storage systems.",
  "cta_label": "Request a quote",
  "cta_link": "/contact"
}$json$::jsonb),
  ('promo', $json${
  "title": "Build your system with confidence",
  "body": "Tell us what you need to power and we will recommend a system to match.",
  "cta_label": "Request a quote",
  "cta_link": "/contact"
}$json$::jsonb),
  ('faqs', $json$[
  {
    "q": "How do I find my daily power usage?",
    "a": "Multiply each appliance’s watts by the hours it runs, add them up and divide by 1,000 to get kWh a day. Our Technical Guidance page has a worked example."
  },
  {
    "q": "How do I get a quotation?",
    "a": "Send the contact form with your location, what you want to power and your daily usage in kWh if you know it. After an assessment, you receive a written scope of work and quotation."
  },
  {
    "q": "Who installs the system?",
    "a": "Our accredited solar panels installer is Star Innovation Energy (RC 7823055)."
  },
  {
    "q": "Can you work on a system I already have?",
    "a": "Yes. We offer maintenance, performance checks, fault diagnosis and component replacement for existing systems. Repair work is quoted after diagnosis."
  },
  {
    "q": "Do you supply high voltage batteries?",
    "a": "Yes. We specify, install and commission high voltage lithium battery systems with compatible inverters, and set up monitoring so you can follow charge, usage and alarms."
  }
]$json$::jsonb)
on conflict (key) do update
set value = excluded.value,
    updated_at = now();

update public.categories
set description = replace(description, 'for Nigerian homes', 'for homes')
where description like '%for Nigerian homes%';

update public.products
set description = replace(description, 'in Nigerian climates', 'in hot climates')
where description like '%in Nigerian climates%';
