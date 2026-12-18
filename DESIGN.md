# Elumaka Zero Emissions Ltd. — Design System

> Modern solar-commerce experience. Build a clean, trustworthy, green-and-white retail platform with the clarity and shopping convenience of a leading Nigerian e-commerce marketplace, adapted for solar panels, inverters, batteries, and solar energy services.

**Product:** Elumaka Zero Emissions Ltd.  
**Theme:** Light  
**Design direction:** Modern e-commerce / renewable energy retail  
**Primary reference:** Jumia-style shopping conventions and discoverability, interpreted as an original Elumaka interface. Do not copy Jumia's branding, assets, exact layouts, or proprietary design.

---

## 1. Design Principles

The interface must communicate trust, product quality, affordability, clarity, and operational reliability.

1. **Commerce first:** Customers should quickly find a product, understand its specifications and price, and add it to their cart.
2. **Clear hierarchy:** Search, categories, prices, availability, and purchase actions must be easy to locate.
3. **Product-led presentation:** Use clear, accurate product photography and readable product information.
4. **Trust through transparency:** Display genuine prices, stock availability, warranty information, delivery or collection details, and verified reviews where available.
5. **Consistent brand identity:** Use white and green as the dominant visual language.
6. **Responsive by default:** Shopping, checkout, order tracking, and administrative workflows must work on mobile, tablet, and desktop.
7. **Operational clarity:** Admin interfaces should prioritise data readability, status visibility, efficient actions, and safe confirmation of important operations.
8. **Accessible interaction:** Controls must have clear labels, visible focus states, adequate contrast, and comfortable touch targets.

Do not make the application look like an Apple product launch page. Avoid oversized cinematic hardware heroes, all-black page sections, excessive empty space, and sparse product storytelling that makes shopping less efficient.

## 2. Colour Tokens

White is the dominant surface. Green is the brand and action colour. Use neutral grays for text, borders, and secondary surfaces.

| Name | Value | Token | Role |
|---|---|---|---|
| Pure White | `#FFFFFF` | `--color-white` | Main page and card backgrounds |
| Mint White | `#F0FDF4` | `--color-mint-white` | Soft section backgrounds and subtle highlights |
| Soft Green | `#DCFCE7` | `--color-soft-green` | Selected category backgrounds and subtle status surfaces |
| Fresh Green | `#86EFAC` | `--color-fresh-green` | Decorative accents and supporting highlights |
| Emerald Green | `#16A34A` | `--color-primary` | Primary buttons, links, active navigation, key actions |
| Forest Green | `#166534` | `--color-primary-dark` | Hover states, strong brand headings, emphasis |
| Graphite | `#1F2937` | `--color-text` | Main body text and headings |
| Slate | `#475569` | `--color-text-secondary` | Supporting copy and descriptions |
| Muted Gray | `#64748B` | `--color-muted` | Secondary labels and metadata |
| Border Gray | `#E2E8F0` | `--color-border` | Card borders, dividers, input borders |
| Surface Gray | `#F8FAFC` | `--color-surface` | Table backgrounds, secondary panels |
| Success Green | `#15803D` | `--color-success` | Successful payment and completed actions |
| Warning Amber | `#D97706` | `--color-warning` | Pending states and attention notices |
| Error Red | `#DC2626` | `--color-danger` | Failed payments, errors, destructive actions |
| Info Blue | `#2563EB` | `--color-info` | Informational messages and neutral guidance |

### Colour usage rules

- Keep most pages white or very light.
- Use Emerald Green for the most important action on a page, such as **Add to Cart**, **Continue to Checkout**, or **Save Changes**.
- Use Forest Green for hover and active states.
- Use Mint White and Soft Green for subtle backgrounds, not large blocks of saturated colour.
- Use status colours consistently and only when their meaning is clear.
- Red is reserved for errors and destructive actions. Amber is reserved for pending or caution states.
- Do not introduce unrelated bright colours into the brand palette.
- Do not use green text on green backgrounds unless contrast remains accessible.

## 3. Typography

Use **Inter** as the primary typeface. It is suitable for product listings, prices, technical specifications, tables, and dashboards.

Fallback stack:

`Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`

Use a clear, practical typographic hierarchy. Avoid extremely tight tracking and oversized all-caps text.

### Type scale

| Role | Weight | Size | Line Height | Token |
|---|---:|---:|---:|---|
| Micro label | 600 | 11px | 1.35 | `--text-micro` |
| Navigation | 500 | 13px | 1.4 | `--text-nav` |
| Caption | 400 | 12px | 1.45 | `--text-caption` |
| Small body | 400 | 14px | 1.55 | `--text-small` |
| Body | 400 | 15px | 1.6 | `--text-body` |
| Strong body | 600 | 15px | 1.45 | `--text-body-strong` |
| Product title | 500/600 | 15–17px | 1.4 | `--text-product-title` |
| Card heading | 600 | 18px | 1.35 | `--text-card-heading` |
| Section heading | 700 | 24–28px | 1.25 | `--text-section-heading` |
| Page heading | 700 | 30–36px | 1.2 | `--text-page-heading` |
| Hero heading | 700 | 38–48px | 1.1 | `--text-hero` |
| Price | 700 | 20–24px | 1.25 | `--text-price` |
| Dashboard metric | 700 | 28–36px | 1.15 | `--text-metric` |

### Typography rules

- Use sentence case for headings and buttons.
- Use bold weights to establish hierarchy, not excessive font sizes.
- Product names should be readable and may occupy two or three lines.
- Prices should be visually prominent on product cards and detail pages.
- Technical specifications and order references should use clear, consistent labels.
- Use tabular numerals for prices, quantities, dates, and dashboard metrics where supported.
- Avoid tiny text for important product details, payment information, and status labels.

## 4. Spacing and Layout

**Density:** Comfortable retail density. Product grids should display enough products to make browsing efficient without feeling crowded.

### Spacing scale

| Name | Value | Token |
|---|---:|---|
| 1 | 4px | `--spacing-1` |
| 2 | 8px | `--spacing-2` |
| 3 | 12px | `--spacing-3` |
| 4 | 16px | `--spacing-4` |
| 5 | 20px | `--spacing-5` |
| 6 | 24px | `--spacing-6` |
| 8 | 32px | `--spacing-8` |
| 10 | 40px | `--spacing-10` |
| 12 | 48px | `--spacing-12` |
| 16 | 64px | `--spacing-16` |
| 20 | 80px | `--spacing-20` |

### Layout guidance

- Use a centred content container with a maximum width around 1280px to 1440px.
- Use responsive horizontal page padding: approximately 16px on mobile, 24px on tablet, and 32px or more on desktop.
- Keep section spacing consistent, generally 24px to 40px.
- Product listing pages should use a filter area and a flexible product grid on larger screens.
- On mobile, filters should open in a drawer or bottom sheet.
- Use a consistent grid gap of 12px to 20px depending on screen size.
- Admin pages may use a wider content area to support tables and operational data.
- Avoid unnecessary full-screen sections that push products below the fold.

## 5. Border Radius, Borders, and Elevation

| Element | Radius |
|---|---:|
| Small badges | 6px |
| Inputs | 8px |
| Buttons | 8px |
| Small cards | 10px |
| Product cards | 12px |
| Dashboard panels | 12px |
| Large promotional panels | 16px |
| Modal dialogs | 16px |
| Pills | 9999px |

### Borders and shadows

- Use a 1px `--color-border` border for cards, inputs, and table containers where separation is needed.
- Prefer subtle shadows for floating elements such as dropdowns, menus, drawers, and modals.
- Product cards should use a subtle border and restrained hover elevation, not heavy shadows.
- Do not place strong shadows on every element.
- Maintain consistent border radius within each component family.

## 6. Core Navigation

### Desktop commerce header

Create a practical retail header with clear shopping utilities.

Recommended structure:

1. Top utility strip for company contact, support, or relevant announcements.
2. Main header containing:
   - Elumaka logo.
   - Prominent product search.
   - Account access.
   - Wishlist access where appropriate.
   - Shopping cart with item count.
3. Category navigation for Solar Panels, Solar Inverters, Solar Batteries, and other configured categories.

The header should remain compact and usable. Search must be easy to find and wide enough to support product names and models.

### Mobile commerce header

- Show the logo and cart/account utilities.
- Provide a prominent search field.
- Use a compact category navigation pattern or category menu.
- Do not force desktop navigation into a narrow mobile viewport.
- Ensure the cart count remains visible.

### Customer dashboard navigation

Use a clear sidebar on desktop and a drawer or compact navigation on mobile.

Group links logically:
- Overview
- My Orders
- My Purchases
- Ready for Pickup
- Wishlist
- Payments
- Notifications
- Profile
- Support

### Admin navigation

Use a separate administrative layout with a sidebar and clear page title.

Group administrative links into:
- Overview
- Catalogue: Products, Categories, Inventory
- Commerce: Orders, Payments, Customers
- Logistics: Shipping Batches, Ready for Pickup, Collection Records
- Engagement: Reviews, Notifications, Services
- Insights: Reports, Activity Logs
- Configuration: Settings

Do not mix customer navigation with admin navigation.

## 7. Core Commerce Components

### Search bar

- White background.
- 1px Border Gray border.
- 8px radius.
- Search icon positioned clearly.
- Optional clear button.
- Focus state using a subtle green border or ring.
- Search suggestions may show product names, categories, and matching products.
- Must be keyboard accessible.

### Category navigation

- Use clear category names and optional simple category imagery.
- Selected category should use a Soft Green background or green text.
- Avoid oversized decorative category tiles.
- Categories must be sourced from the database.

### Product card

Product cards are a primary component and must be consistent across the homepage, category pages, search results, and recommendations.

Each card should support:
- Product image with a consistent aspect ratio.
- Product name.
- Brand or model when available.
- Current price in NGN.
- Previous price when discounted.
- Discount badge when applicable.
- Stock availability.
- Rating and review count only when real review data exists.
- Wishlist action.
- Add-to-cart action.

Use a white surface, subtle border, and 12px radius. Product images should sit on a clean neutral or white background where possible. Maintain consistent image sizing using `object-fit: contain` for isolated product photography.

On hover, use a restrained border or shadow change. Do not make the entire card jump or animate dramatically.

### Price display

- Display prices using Nigerian Naira formatting.
- Make the current price prominent.
- Show previous prices with strikethrough only when a genuine discount exists.
- Never invent discounts or discount percentages.
- Clearly distinguish product price from delivery charges and other fees.

### Product detail layout

Use a two-column layout on desktop:
- Product image gallery.
- Product information and purchase panel.

On mobile, stack the gallery and product information vertically.

The purchase panel should clearly show:
- Product name.
- Brand and model.
- Price.
- Availability.
- Quantity selector.
- Add-to-cart action.
- Warranty.
- Delivery or collection information when configured.

Present technical specifications in a structured table or grouped specification list. Do not bury important electrical ratings in long paragraphs.

### Buttons

Primary:
- Emerald Green background.
- White text.
- 8px radius.
- Clear hover, focus, disabled, and loading states.

Secondary:
- White background.
- Green or graphite text.
- Border Gray border.

Text action:
- Use Forest Green or Emerald Green text.
- Avoid styling every link as a button.

Destructive:
- Use Error Red for delete, reject, or other destructive actions.
- Require confirmation for irreversible actions.

Button labels should describe the action: “Add to Cart”, “Continue to Checkout”, “Approve Order”, “Ship Batch”, and “Confirm Collection”.

### Badges and status chips

Use compact, readable status badges.

Suggested semantic mapping:
- Success / completed: pale green surface with dark green text.
- Pending / awaiting action: pale amber surface with dark amber text.
- Failed / rejected: pale red surface with dark red text.
- Informational / in transit: pale blue surface with dark blue text.
- Neutral / draft: light gray surface with graphite text.

Use the same status colours consistently across orders, payments, batches, and collection records. Never rely on colour alone; always include a readable status label.

### Forms and inputs

- Use clear labels above inputs.
- Provide helpful validation messages.
- Use consistent heights and spacing.
- Show required fields clearly.
- Use appropriate input types for email, phone, password, number, and date.
- Keep form errors close to the relevant field.
- Provide visible focus states.
- Do not use placeholder text as the only label.

### Tables

Admin tables should prioritise scanning and data accuracy.

- Use clear column headings.
- Align currency and numeric values consistently.
- Use status badges.
- Keep action menus predictable.
- Support responsive horizontal scrolling or a mobile card layout.
- Provide pagination or suitable progressive loading.
- Include empty, loading, and error states.
- Avoid excessive vertical borders and dense decoration.

### Dialogs and drawers

Use dialogs for confirmations and short focused tasks. Use drawers for filters or secondary workflows where appropriate.

High-impact actions such as payment refunds, order rejection, batch shipment, and collection confirmation must show a clear confirmation step.

## 8. Homepage Composition

The homepage should be designed as a practical e-commerce storefront.

Recommended sequence:

1. Utility strip.
2. Main commerce header and search.
3. Category navigation.
4. Promotional hero/banner with a clear shopping action.
5. Shop by category.
6. Featured products.
7. Best-selling products.
8. Special offers, if configured.
9. Solar solutions or service highlights.
10. Why choose Elumaka.
11. Customer reviews, only when genuine data exists.
12. FAQs or customer support information.
13. Newsletter section, if enabled.
14. Footer.

### Hero area

- Use a clean, bright layout.
- Use authentic solar product or installation imagery.
- Keep the headline concise and relevant.
- Include one primary action, such as “Shop Solar Products”.
- Do not use a full black cinematic hero.
- Avoid placing important text inside images where it becomes inaccessible or difficult to edit.

### Promotional banners

- Use the brand palette.
- Keep text readable.
- Use configured campaign information.
- Do not invent countdowns, limited stock claims, or discount values.
- Ensure banners adapt cleanly to mobile.

## 9. Product Imagery and Media

Product photography is central to the shopping experience.

Use:
- Clear images of solar panels, inverters, batteries, accessories, and related products.
- Consistent image dimensions and crop behaviour.
- Neutral backgrounds for catalogue images.
- Multiple images when supplied.
- Authentic installation photography for service and company sections.

Avoid:
- Apple Watch or unrelated consumer-electronics imagery.
- Generic images that misrepresent the product.
- Overly dark product images that hide details.
- Stretched or distorted product photography.
- Decorative images that compete with product information.
- Fake manufacturer logos or certification marks.

Use `object-fit: contain` for most product catalogue images. Use `object-fit: cover` for lifestyle, installation, and promotional photography when appropriate.

If product imagery is missing, use a neutral placeholder that clearly indicates an image is unavailable. Do not silently substitute an unrelated product image.

## 10. Customer Account and Order Tracking UI

Customer pages should be reassuring, readable, and task-oriented.

### Customer overview

Use compact summary cards for:
- Total orders.
- Pending orders.
- Shipped items.
- Ready for pickup.
- Completed purchases.

### Order list

Each order summary should show:
- Order number.
- Order date.
- Total amount.
- Payment status.
- Approval status.
- Product count.
- View details action.

### Purchase tracking

Show a clear chronological progress tracker for each order-item quantity:

1. Order Placed
2. Purchase Approved
3. Assigned to Shipping Batch
4. Shipped
5. Arrived at Collection Location
6. Ready for Pickup
7. Collected

Display the timestamp for completed steps when available. Clearly distinguish the current step from future steps.

### Ready for Pickup

Use a prominent but restrained information card showing:
- Product image and name.
- Quantity ready for collection.
- Order number.
- Batch number.
- Collection location.
- Collection instructions.
- Ready date.
- Current status.

Never imply that a product is ready for pickup until the backend status confirms it.

## 11. Shipping and Batch Management UI

The shipping workflow is a key operational feature and should have a dedicated visual language within the admin dashboard.

### Batch list

Show:
- Batch number.
- Destination.
- Shipping date.
- Expected arrival.
- Assigned product quantity.
- Capacity.
- Batch status.
- View/manage action.

### Batch detail

Organise information into clear sections:
- Batch summary.
- Capacity and progress.
- Assigned order items.
- Customer list.
- Product breakdown.
- Preparation checklist.
- Status history.
- Available actions.

### Batch status

Use consistent status labels:
- Preparing
- Ready for Shipment
- Shipped
- Arrived
- Ready for Pickup
- Completed

### High-impact batch actions

Use clearly labelled actions:
- Mark Ready for Shipment
- Ship Batch
- Mark Batch as Arrived
- Mark Batch as Ready for Pickup
- Complete Batch

Before a status-changing action, show a confirmation dialog with the batch number and the effect of the action.

The interface must make it clear which customers and quantities are affected. Do not imply that every item in a customer's order is included when only part of that order is assigned to a batch.

### Collection interface

Design for fast, accurate staff use:
- Search by order number, customer, or phone.
- Display the relevant order item and batch.
- Show quantity assigned and quantity already collected.
- Allow authorised staff to record the quantity collected.
- Confirm before saving.
- Display a clear success result and collection reference.

## 12. Admin Dashboard Visualisation

Admin dashboards should be information-dense but not cluttered.

### Metric cards

Use white cards with subtle borders and compact headings. Display:
- Metric name.
- Current value.
- Optional comparison with a previous period, only when calculated correctly.
- Small supporting icon where useful.

### Charts

- Use simple, readable charts.
- Use green as the primary data colour.
- Use neutral supporting colours.
- Label axes and values clearly.
- Provide useful tooltips.
- Avoid unnecessary 3D effects and decorative chart elements.
- Ensure charts remain usable on mobile.

### Filters

Use consistent date-range and status filters. Keep active filters visible and provide a clear reset action.

### Data states

Every dashboard section must handle:
- Loading.
- No data.
- Error.
- Data available.

Do not use hardcoded sample numbers in production views.

## 13. Notifications and Feedback

### Toast notifications

Use concise messages for:
- Successful actions.
- Validation issues.
- Failed operations.
- Payment outcomes.
- Saved changes.

### Notification centre

Use a clear unread state, timestamp, notification type, and link to the relevant order or batch.

### Realtime updates

When Supabase Realtime updates a status, reflect it in the interface without requiring a full page refresh where practical.

Do not use animation as the only indication that a status has changed.

## 14. Motion and Interaction

Motion should be restrained and functional.

Recommended:
- 150–200ms transitions for hover and focus states.
- Subtle dropdown and drawer transitions.
- Small feedback transitions for buttons and status changes.
- Skeleton loaders for content loading where useful.

Avoid:
- Large parallax effects.
- Long cinematic transitions.
- Constant animated backgrounds.
- Excessive card movement.
- Motion that delays checkout or administrative work.

Respect reduced-motion preferences.

## 15. Responsive Behaviour

### Desktop
- Full commerce header.
- Search prominently visible.
- Multi-column product grid.
- Filter sidebar on catalogue pages.
- Dashboard sidebar and wide tables.

### Tablet
- Condensed navigation.
- Two- or three-column product grid depending on available width.
- Collapsible filters.
- Responsive dashboard cards.

### Mobile
- Compact header with accessible search and cart.
- Two-column product grid where card content remains readable; use one column where necessary.
- Filters in a drawer or bottom sheet.
- Stacked product details.
- Full-width primary checkout actions.
- Customer navigation in a drawer or mobile navigation pattern.
- Admin tables transformed into readable cards or horizontally scrollable containers.
- Comfortable touch targets, ideally at least 44px high.

Never allow horizontal overflow across the page.

## 16. Accessibility

- Maintain WCAG-conscious colour contrast.
- Use semantic HTML.
- Associate labels with form controls.
- Provide keyboard navigation.
- Show visible focus indicators.
- Provide descriptive alternative text for meaningful images.
- Ensure buttons and icon-only actions have accessible names.
- Do not communicate status through colour alone.
- Support reduced motion.
- Use logical heading order.
- Make dialogs keyboard accessible and manage focus appropriately.

## 17. Design Do's and Don'ts

### Do

- Use white as the primary page surface.
- Use green consistently for brand identity and primary actions.
- Make product search prominent.
- Make product prices and availability easy to scan.
- Use consistent product image ratios.
- Keep product cards compact and informative.
- Use structured technical specification layouts.
- Use clear status badges and tracking timelines.
- Keep checkout focused and trustworthy.
- Make admin tables practical and readable.
- Use responsive layouts from the beginning.
- Follow `design.md` consistently across all application modules.

### Don't

- Do not use Apple's black-and-blue visual language.
- Do not make the entire website dark.
- Do not use blue as the primary purchase colour.
- Do not use oversized cinematic headlines on ordinary shopping pages.
- Do not use pill-shaped controls for every input and button.
- Do not overuse gradients, glassmorphism, or heavy shadows.
- Do not invent ratings, reviews, product specifications, prices, discounts, or stock.
- Do not hide important delivery, collection, or warranty information.
- Do not make the admin dashboard look like the customer storefront.
- Do not use Lucide React or another icon library; use Phosphor Icons only.

## 18. Iconography

Use **Phosphor Icons** exclusively through:

`@phosphor-icons/react`

Use a consistent icon weight, preferably `regular` for general interface icons and `fill` only for selected or active states.

Suggested icon concepts:
- Shopping cart
- Magnifying glass
- User circle
- Heart
- House
- Package
- Truck
- Map pin
- Wallet
- Credit card
- Bell
- Chart line
- Clipboard
- Gear
- Check circle
- Warning circle

Do not mix icon families or use emoji as interface icons.

## 19. CSS Custom Properties

Use these tokens as the shared design foundation. Extend them only when a real component need requires it.

```css
:root {
  /* Brand colours */
  --color-white: #ffffff;
  --color-mint-white: #f0fdf4;
  --color-soft-green: #dcfce7;
  --color-fresh-green: #86efac;
  --color-primary: #16a34a;
  --color-primary-dark: #166534;

  /* Neutral colours */
  --color-text: #1f2937;
  --color-text-secondary: #475569;
  --color-muted: #64748b;
  --color-border: #e2e8f0;
  --color-surface: #f8fafc;

  /* Semantic colours */
  --color-success: #15803d;
  --color-warning: #d97706;
  --color-danger: #dc2626;
  --color-info: #2563eb;

  /* Typography */
  --font-sans: Inter, ui-sans-serif, system-ui, -apple-system,
    BlinkMacSystemFont, "Segoe UI", sans-serif;

  --text-micro: 11px;
  --text-caption: 12px;
  --text-nav: 13px;
  --text-small: 14px;
  --text-body: 15px;
  --text-product-title: 16px;
  --text-card-heading: 18px;
  --text-section-heading: 26px;
  --text-page-heading: 34px;
  --text-hero: 44px;
  --text-price: 22px;
  --text-metric: 32px;

  --font-weight-regular: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;
  --font-weight-bold: 700;

  /* Spacing */
  --spacing-1: 4px;
  --spacing-2: 8px;
  --spacing-3: 12px;
  --spacing-4: 16px;
  --spacing-5: 20px;
  --spacing-6: 24px;
  --spacing-8: 32px;
  --spacing-10: 40px;
  --spacing-12: 48px;
  --spacing-16: 64px;
  --spacing-20: 80px;

  /* Radius */
  --radius-sm: 6px;
  --radius-input: 8px;
  --radius-button: 8px;
  --radius-card: 12px;
  --radius-panel: 12px;
  --radius-modal: 16px;
  --radius-pill: 9999px;

  /* Layout */
  --container-max: 1360px;
  --page-gutter-mobile: 16px;
  --page-gutter-tablet: 24px;
  --page-gutter-desktop: 32px;
  --section-gap: 32px;
  --card-padding: 16px;
  --grid-gap: 16px;

  /* Elevation */
  --shadow-dropdown: 0 8px 24px rgba(15, 23, 42, 0.10);
  --shadow-modal: 0 16px 48px rgba(15, 23, 42, 0.16);
}
```

## 20. Tailwind Integration Guidance

Map the design tokens into the project's Tailwind theme rather than scattering arbitrary colours and spacing values throughout components.

If using Tailwind v4, define the appropriate theme variables in the main stylesheet. If using an earlier Tailwind version, configure equivalent theme extensions in the Tailwind configuration.

Use the same token names and values across:
- Public storefront.
- Authentication pages.
- Customer dashboard.
- Admin dashboard.
- Checkout.
- Shipping and collection workflows.

Do not create separate, conflicting colour palettes for individual pages.

## 21. Agent Implementation Instructions

Before implementing the interface:

1. Read this entire `DESIGN.md`.
2. Inspect the existing project and identify its current framework and dependencies.
3. Confirm the installed Tailwind version before choosing its configuration method.
4. Use React with Vite and Tailwind CSS as specified by the project requirements.
5. Install and use `@phosphor-icons/react` for all interface icons.
6. Build reusable design tokens and shared components before duplicating page-specific styling.
7. Apply this design system consistently to every route and state.
8. Use real product and company assets when supplied.
9. Use real Supabase data for production content and dashboard figures.
10. Build loading, empty, error, success, and disabled states—not only ideal populated screens.
11. Test layouts at mobile, tablet, and desktop widths.
12. Do not introduce a new visual direction without a clear product requirement.

### Final visual objective

The finished product should feel like a polished Nigerian solar-energy e-commerce business: easy to shop, easy to trust, and easy to operate.

A customer should immediately understand how to search for a solar panel, compare an inverter, check a battery's specifications, add products to a cart, pay securely, and track a purchase through shipping and collection.

An administrator should be able to manage products, inventory, customers, orders, payments, shipping batches, and collections through a consistent and efficient dashboard.

The visual system must support the actual business workflows—not compete with them.
