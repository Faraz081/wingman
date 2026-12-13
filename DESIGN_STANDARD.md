# WINGMAN DESIGN STANDARD (TYPOGRAPHY & SPACING)

This document establishes the official typography, spacing, and structural design standards for the Wingman web application. Every page, component, and section must adhere to these standards to ensure visual consistency, accessibility, and responsiveness.

---

## 1. Token Reference Table

All tokens are defined in [`src/styles/tokens.css`](file:///d:/Websites/wingman/src/styles/tokens.css) under `:root`. Below are the exact mathematical and computed values across standard viewport widths:

| Token Name | Property / Unit | Formula / Base | 320px | 375px | 768px | 1024px | 1280px | 1536px | 1720px | 2560px | Used By Elements |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `--text-hero` | `font-size` | `clamp(48px, calc(48px + (32 * (100vw - 375px) / 1345)), 80px)` | 48px | 48px | 57.35px | 63.44px | 69.53px | 75.62px | 80px | 80px | Hero section main headline (`.wm-angular-hero__headline`) |
| `--text-section-title` | `font-size` | `clamp(29.6px, calc(29.6px + (31.2 * (100vw - 375px) / 1161)), 60.8px)` | 29.6px | 29.6px | 40.16px | 47.04px | 53.92px | 60.8px | 60.8px | 60.8px | Section titles across all page sections (`.section-title`, `h2`) |
| `--text-lead` | `font-size` | `clamp(16px, calc(16px + (0.8 * (100vw - 375px) / 649)), 16.8px)` | 16px | 16px | 16.48px | 16.8px | 16.8px | 16.8px | 16.8px | 16.8px | Section subtitle / intro lead text (`.section-lead`) |
| `--text-subheading` | `font-size` | `clamp(21.6px, calc(21.6px + (16.8 * (100vw - 375px) / 1161)), 38.4px)` | 21.6px | 21.6px | 27.29px | 30.99px | 34.7px | 38.4px | 38.4px | 38.4px | Subsection group headers (`.sub-heading`, e.g., Roadside vs Towing) |
| `--text-card-title` | `font-size` | `20px` | 20px | 20px | 20px | 20px | 20px | 20px | 20px | 20px | Card titles (`.card-title`, `h3`, service card headers) |
| `--text-card-desc` | `font-size` | `14.1px` | 14.1px | 14.1px | 14.1px | 14.1px | 14.1px | 14.1px | 14.1px | 14.1px | Card body copy / descriptions (`.card-desc`) |
| `--text-label` | `font-size` | `12px` | 12px | 12px | 12px | 12px | 12px | 12px | 12px | 12px | Section category labels / pill badges (`.section-label`) |
| `--text-chip` | `font-size` | `12px` | 12px | 12px | 12px | 12px | 12px | 12px | 12px | 12px | Metadata tags, status chips, ETA tags (`.chip`) |
| `--text-button-link` | `font-size` | `14px` | 14px | 14px | 14px | 14px | 14px | 14px | 14px | 14px | Nav items, buttons, interactive card links (`.text-button`) |
| `--text-supporting` | `font-size` | `14px` | 14px | 14px | 14px | 14px | 14px | 14px | 14px | 14px | Auxiliary trust copy, stats labels, helper notes (`.text-supporting`) |
| `--text-micro` | `font-size` | `12px` | 12px | 12px | 12px | 12px | 12px | 12px | 12px | 12px | Stepper phase tags, stat micro-labels, badge tags (`--text-micro`) |
| `--text-footer` | `font-size` | `15px` | 15px | 15px | 15px | 15px | 15px | 15px | 15px | 15px | Footer links and navigation list items |
| `--text-step-tab` | `font-size` | `14px` | 14px | 14px | 14px | 14px | 14px | 14px | 14px | 14px | How It Works step tab button labels |
| `--text-safety-title` | `font-size` | `clamp(15.2px, calc(15.2px + (1.6 * (100vw - 375px) / 649)), 16.8px)` | 15.2px | 15.2px | 16.17px | 16.8px | 16.8px | 16.8px | 16.8px | 16.8px | Safety protocol row titles (`.sft-protocol-title`) |
| `--text-showcase-title` | `font-size` | `clamp(2rem, 3vw, 2.75rem)` | 32px | 32px | 32px | 32.77px | 38.4px | 44px | 44px | 44px | How It Works Customer segment card titles (`.segment-card__title`, `h3`) |
| `--section-pad-top` | `padding-top` | `clamp(50px, calc(50px + (60 * (100vw - 375px) / 393)), 110px)` | 50px | 50px | 110px | 110px | 110px | 110px | 110px | 110px | Top padding for standard sections (`.section`) |
| `--section-pad-bottom` | `padding-bottom` | `clamp(50px, calc(50px + (20 * (100vw - 375px) / 649)), 70px)` | 50px | 50px | 62.11px | 70px | 70px | 70px | 70px | 70px | Bottom padding for standard sections (`.section`) |
| `--heading-content-gap` | `margin-bottom` / `gap` | `clamp(32px, calc(32px + (28 * (100vw - 375px) / 649)), 60px)` | 32px | 32px | 48.96px | 60px | 60px | 60px | 60px | 60px | Distance between heading block and content grid/list |
| `--label-title-gap` | `margin-bottom` | `12px` | 12px | 12px | 12px | 12px | 12px | 12px | 12px | 12px | Space between eyebrow label and section title |
| `--title-lead-gap` | `margin-bottom` | `clamp(12px, calc(12px + (4 * (100vw - 375px) / 649)), 16px)` | 12px | 12px | 14.42px | 16px | 16px | 16px | 16px | 16px | Space between section title and intro lead text |
| `--card-gap` | `gap` | `clamp(16px, calc(16px + (8 * (100vw - 375px) / 905)), 24px)` | 16px | 16px | 19.47px | 21.74px | 24px | 24px | 24px | 24px | Space between cards in grids and flex rows |
| `--card-padding` | `padding` | `clamp(20px, calc(20px + (4 * (100vw - 375px) / 393)), 24px)` | 20px | 20px | 24px | 24px | 24px | 24px | 24px | 24px | Internal padding of standard cards (`.card`) |
| `--container-pad` | `padding-inline` | `clamp(16px, calc(16px + (48 * (100vw - 375px) / 649)), 64px)` | 16px | 16px | 45.07px | 64px | 64px | 64px | 64px | 64px | Gutter padding of the main container |
| `--container-max` | `max-width` | `1640px` | 1640px | 1640px | 1640px | 1640px | 1640px | 1640px | 1640px | 1640px | Maximum width of the main content container |

---

## 2. Core Rules & Design System Principles

1. **Tokens and Shared Classes Only:**
   - Always use defined tokens (`var(--token-name)`) and shared utility classes for `font-size`, `font-weight`, `line-height`, `padding`, `margin`, `gap`, and container `max-width`.
   - Never write arbitrary, hard-coded pixel or rem values in page-specific CSS for standardized roles.
2. **No New `!important`:**
   - CSS specificity must be handled structurally. Do not introduce new `!important` declarations.
3. **Spacing Discipline:**
   - **Stacked Vertical Blocks:** Use `margin-bottom` on parent blocks or headings (e.g. `margin-bottom: var(--label-title-gap)` on labels, `margin-bottom: var(--title-lead-gap)` on titles, `margin-bottom: var(--heading-content-gap)` on header blocks). Avoid `margin-top`.
   - **Sibling Elements:** Use `gap` on CSS Flex or Grid containers (e.g. `gap: var(--card-gap)`).
   - **Box Interiors:** Use `padding` exclusively for the inside of containers and cards (e.g. `padding: var(--card-padding)`).
4. **Semantic Heading Hierarchy:**
   - Exactly **one `<h1>`** per page (Hero headline).
   - **`<h2>`** for all major section titles.
   - **`<h3>`** for card titles, stage headings, and modal subheadings.

---

## 3. Standard Markup Pattern & Shared Classes

Every page section should follow this standardized HTML markup pattern:

```html
<section class="section">
  <div class="container">
    <!-- Heading Block -->
    <div class="section-header">
      <span class="section-label">CATEGORY TAG</span>
      <h2 class="section-title">Section Main Title</h2>
      <p class="section-lead">Descriptive lead paragraph explaining the section.</p>
    </div>

    <!-- Content Block (Cards, Grid, Stepper, etc.) -->
    <div class="card-grid">
      <article class="card">
        <span class="chip">Active</span>
        <h3 class="card-title">Card Heading</h3>
        <p class="card-desc">Detailed card body copy explaining the service or feature.</p>
        <button class="text-button">Learn More</button>
      </article>
    </div>
  </div>
</section>
```

### Shared Class Examples

1. **`.section`**
   ```css
   .section {
     padding-top: var(--section-pad-top);
     padding-bottom: var(--section-pad-bottom);
     box-sizing: border-box;
   }
   ```
2. **`.container`**
   ```css
   .container {
     width: min(100% - 2 * var(--container-pad), var(--container-max, 1640px));
     margin-inline: auto;
     box-sizing: border-box;
   }
   ```
3. **`.section-label`**
   ```css
   .section-label {
     font-size: var(--text-label);
     font-weight: var(--text-label-weight);
     line-height: var(--text-label-line-height);
     margin-bottom: var(--label-title-gap);
   }
   ```
4. **`.section-title`**
   ```css
   .section-title {
     font-size: var(--text-section-title);
     font-weight: var(--text-section-title-weight);
     line-height: var(--text-section-title-line-height);
     margin-bottom: var(--title-lead-gap);
   }
   ```
5. **`.section-lead`**
   ```css
   .section-lead {
     font-size: var(--text-lead);
     font-weight: var(--text-lead-weight);
     line-height: var(--text-lead-line-height);
   }
   ```
6. **`.sub-heading`**
   ```css
   .sub-heading {
     font-size: var(--text-subheading);
     font-weight: var(--text-subheading-weight);
     line-height: var(--text-subheading-line-height);
   }
   ```
7. **`.card`**
   ```css
   .card {
     padding: var(--card-padding);
     box-sizing: border-box;
   }
   ```
8. **`.card-title`**
   ```css
   .card-title {
     font-size: var(--text-card-title);
     font-weight: var(--text-card-title-weight);
     line-height: var(--text-card-title-line-height);
   }
   ```
9. **`.card-desc`**
   ```css
   .card-desc {
     font-size: var(--text-card-desc);
     font-weight: var(--text-card-desc-weight);
     line-height: var(--text-card-desc-line-height);
   }
   ```
10. **`.chip`**
    ```css
    .chip {
      font-size: var(--text-chip);
      font-weight: var(--text-chip-weight);
      line-height: var(--text-chip-line-height);
    }
    ```
11. **`.text-button`**
    ```css
    .text-button {
      font-size: var(--text-button-link);
      font-weight: var(--text-button-link-weight);
    }
    ```
12. **`.text-supporting`**
    ```css
    .text-supporting {
      font-size: var(--text-supporting);
      font-weight: var(--text-supporting-weight);
      line-height: var(--text-supporting-line-height);
    }
    ```

---

## 4. Known Exceptions

The following elements intentionally deviate from standard card or text rules due to specialized visual, brand, or interactive requirements:

1. **App Download Card (`.apd-dark-inner`):**
   - *File:* [`src/components/Home/AppDownload.css:12`](file:///d:/Websites/wingman/src/components/Home/AppDownload.css#L12)
   - *Reason:* High-impact banner card with inverted dark color scheme, QR code layout, and custom padding (`clamp(28px, 4vw, 56px)`).
2. **"Select Your Issue" Stage Card (`.hiw-stage-visual-card`, `.hiw-stage-info-card`):**
   - *File:* [`src/components/Home/HowItWorks.css:120`](file:///d:/Websites/wingman/src/components/Home/HowItWorks.css#L120)
   - *Reason:* Interactive interactive demonstration widget showcasing the step-by-step dispatch workflow with custom aspect ratio and control pads.
3. **Active Safety Protocol Card (`.sft-shield-card`):**
   - *File:* [`src/components/Home/SafetySection.css:176`](file:///d:/Websites/wingman/src/components/Home/SafetySection.css#L176)
   - *Reason:* Specialized status panel featuring animated shield graphic, live telemetry badges, and emergency contact triggers.
4. **State Styles Using `!important`:**
   - `.hiw-stepper-btn--active` ([`HowItWorks.css:88`](file:///d:/Websites/wingman/src/components/Home/HowItWorks.css#L88)): Overrides default tab button states during active selection.
   - `.hiw-timeline-title` ([`HowItWorks.css:10`](file:///d:/Websites/wingman/src/components/Home/HowItWorks.css#L10)): Preserves explicit title sizing against inherited generic heading styles.
   - Reduced motion queries (`@media (prefers-reduced-motion)`): Disables CSS transitions and animations unconditionally for accessibility compliance.
   - Scroll reveal animations: Utility overrides for initial opacity prior to intersection observation.

---

## 5. How to Add a New Token or Component

### Adding a New Token
1. Open [`src/styles/tokens.css`](file:///d:/Websites/wingman/src/styles/tokens.css).
2. Define the new token on `:root` using appropriate semantic prefixes:
   - Typography: `--text-{role}`
   - Spacing: `--space-{role}`, `--section-{role}`, or `--pad-{role}`
3. For responsive fluid values, use `clamp(min, calc(min + (delta * (100vw - 375px) / range)), max)` to ensure predictable interpolation between 375px and target desktop breakpoints.
4. Update this `DESIGN_STANDARD.md` document with the token definition, computed values table, and component associations.

### Adding a New Component
1. Structure the component using the semantic markup hierarchy:
   `.section > .container > [header block] > [content block]`
2. Utilize shared classes (`.section`, `.container`, `.section-title`, `.card`, etc.) wherever applicable.
3. If component-specific classes are required, reference the design tokens in the component CSS:
   ```css
   .my-component__heading {
     font-size: var(--text-section-title);
     margin-bottom: var(--title-lead-gap);
   }
   ```
4. Verify computed values and responsive behavior at 375px, 768px, 1280px, and 1720px before shipping.
