# AI Chess Admin Panel - Design System

## Color Palette (Chess Theme)

### Primary Colors
- **Dark Knight**: `#1a1a1a` - Primary dark (chess board black)
- **White King**: `#ffffff` - Primary light (chess board white)
- **Royal Blue**: `#3b82f6` - Primary accent (action color)
- **Gold Crown**: `#f59e0b` - Secondary accent (highlights)

### Semantic Colors
- **Success Green**: `#10b981` - Success states
- **Warning Amber**: `#f59e0b` - Warning states
- **Error Red**: `#ef4444` - Error states
- **Info Blue**: `#3b82f6` - Information

### Neutral Grays
- **Gray 50**: `#f9fafb` - Background light
- **Gray 100**: `#f3f4f6` - Background
- **Gray 200**: `#e5e7eb` - Border light
- **Gray 300**: `#d1d5db` - Border
- **Gray 400**: `#9ca3af` - Text muted
- **Gray 500**: `#6b7280` - Text secondary
- **Gray 600**: `#4b5563` - Text secondary dark
- **Gray 700**: `#374151` - Text primary
- **Gray 800**: `#1f2937` - Text dark
- **Gray 900**: `#111827` - Text darkest

## Typography

### Font Stack
```css
font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
```

### Type Scale
- **Display**: 48px / 3rem - Page titles
- **H1**: 36px / 2.25rem - Section headers
- **H2**: 30px / 1.875rem - Card headers
- **H3**: 24px / 1.5rem - Subsection headers
- **H4**: 20px / 1.25rem - Component headers
- **Body Large**: 18px / 1.125rem - Important text
- **Body**: 16px / 1rem - Default text
- **Body Small**: 14px / 0.875rem - Secondary text
- **Caption**: 12px / 0.75rem - Labels and captions

### Font Weights
- **Light**: 300
- **Regular**: 400
- **Medium**: 500
- **Semibold**: 600
- **Bold**: 700

## Spacing System (8px base)

- **xs**: 4px / 0.25rem
- **sm**: 8px / 0.5rem
- **md**: 16px / 1rem
- **lg**: 24px / 1.5rem
- **xl**: 32px / 2rem
- **2xl**: 48px / 3rem
- **3xl**: 64px / 4rem

## Border Radius

- **sm**: 4px
- **md**: 8px
- **lg**: 12px
- **xl**: 16px
- **2xl**: 24px
- **full**: 9999px (pill shape)

## Shadows

```css
/* Elevation 1 */
box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1);

/* Elevation 2 */
box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.1);

/* Elevation 3 */
box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.1);

/* Elevation 4 */
box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
```

## Breakpoints

```css
/* Mobile first approach */
--mobile: 0px;
--tablet: 768px;
--desktop: 1024px;
--wide: 1280px;
--ultrawide: 1536px;
```

## Component Patterns

### Buttons
- **Primary**: Blue background, white text
- **Secondary**: Gray background, dark text
- **Danger**: Red background, white text
- **Ghost**: Transparent, blue text
- **Sizes**: sm (32px), md (40px), lg (48px)

### Cards
- White background
- Border: gray-200
- Border radius: lg
- Shadow: elevation-1
- Padding: lg

### Forms
- Label: gray-700, font-medium, body-small
- Input: white background, gray-300 border, gray-900 text
- Focus: blue ring
- Error: red border, red text helper

### Tables
- Header: gray-50 background
- Row hover: gray-50
- Border: gray-200
- Padding: md

## Icon System

Use Lucide React or Heroicons for consistent iconography:
- Size: 16px, 20px, 24px
- Stroke width: 2px
- Style: Outlined (default), Filled (for active states)

## Responsive Behavior

### Mobile (< 768px)
- Single column layout
- Bottom tab navigation
- Full-width cards
- Stacked forms

### Tablet (768px - 1024px)
- Side drawer navigation (collapsible)
- Two-column layouts
- Grid layouts (2 columns)

### Desktop (> 1024px)
- Fixed sidebar navigation
- Multi-column layouts
- Grid layouts (3-4 columns)
- Hover states active

## Accessibility

- **Color Contrast**: WCAG AA compliance (4.5:1 for normal text)
- **Focus Indicators**: Visible focus ring on all interactive elements
- **Keyboard Navigation**: Full keyboard support
- **ARIA Labels**: Proper labeling for screen readers
- **Touch Targets**: Minimum 44x44px
