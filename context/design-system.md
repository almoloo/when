# When design system

Use this reference when designing, implementing or reviewing When’s landing page, builder, template gallery and flow management UI. It captures the reusable rules from the owner-supplied *When — Design system* v1.0. [Project scope](project-overview.md) and verified behavior govern what the UI can promise. Homepage sections, navigation changes, marketing copy, metadata and illustrative content proposed in the source belong to their own feature scope.

## Theme and brand

- Use a dark palette with a near-black canvas, neutral layered surfaces and restrained violet accents. Apply it consistently regardless of the operating system’s color preference.
- Use [the shared stylesheet](../src/app/globals.css) for implemented token values. The [DS1 theme contract](current-feature.md#theme-contract) holds the proposed palette while the theme is awaiting approval and implementation. Expose semantic CSS variables through Tailwind v4 `@theme inline` and use those roles in shadcn primitives and app components. Prefer `bg-card`, `text-muted-foreground`, `border-input` and `ring-ring` over literal colors in component styles. Change shared token values in one place.
- Use Geist Sans for UI and Geist Mono for technical values such as addresses and amounts, with system fallbacks. Use sentence case for UI copy and reserve uppercase for short category labels or section labels. Favor a clear heading hierarchy and readable line lengths.
- Use the lowercase `when.` wordmark with a violet period and tight tracking. Link it to Home with the accessible name “When — Home.” Use the tagline “When this happens, do that.” where it serves the page.
- Use a 4px spacing grid. Target 6px for compact chips, 8–10px for controls, 12px for flow blocks, 12–16px for cards and 20–24px for large preview frames. Use a simple hierarchy of canvas, raised surface, card and inset field. Reserve stronger elevation for overlays and large previews.
- Prefer real product UI and readable flow previews for illustrations. Use Lucide outline icons consistently. Keep decorative effects subtle and concentrate violet on brand, selection and focus.

## Components and workflow blocks

- Reuse existing primitives and shadcn variants for actions, surfaces and fields. Use links for navigation and buttons for actions. Provide an accessible name for an icon-only control and visible labels for actual inputs. Associate helper or error text with its field and expose invalid state programmatically.
- Use `primary` with `primary-foreground` for the main action. Use a visible neutral boundary for outline buttons and a subtle surface for ghost buttons. Keep hover, pressed, disabled, busy and focus states legible. Reserve `destructive` for errors and destructive actions.
- Use the same [workflow renderer](../src/components/blocks/WorkflowBlocks.tsx) in the editor, landing and template previews, and deployed read-only views. Keep blocks vertical and ordered with neutral surfaces, visible category labels and wrapping for long parameters. Keep editing and reorder controls within the editor.
- Map Trigger to `trigger` (violet), Logic to `condition` (amber), Data to `value` (blue) and Action to `action` (green). Use matching tints for category accents. Pair category and status colors with text. Use separate feedback roles for confirmed success, caution, errors and information. Green category styling identifies an action block.
- Label illustrative sequences clearly and keep them out of the tab order. Show confirmed outcomes from real evidence and label requested, pending and unknown states accurately. Keep copy clear about testnet, local drafts, wallet requirements, funding and permissions. An on-chain alert appears in run history when evidence is available.

## Interaction and review

- Design visible, immediate keyboard focus. Preserve keyboard access and focus return for dialogs, labels and reading order for the page and blocks, and usable non-drag controls for reordering. Keep decorative icons and connectors out of the accessibility tree. Aim for 44×44px touch targets where practical.
- Target WCAG AA in the dark palette. Check actual composited colors for 4.5:1 normal text, 3:1 large text and 3:1 for relevant control boundaries and focus indicators. Use the paired text color on solid action fills and check states as rendered.
- Prefer short CSS transitions for useful feedback. Honor `prefers-reduced-motion` by removing decorative movement and smooth scrolling while preserving immediate feedback. Keep content readable if optional effects fail.
- Review layouts from 320px to desktop, including 200% zoom. Check for document overflow, clipped focus and readable addresses and values. Exercise keyboard paths and relevant empty, loading, error and disabled states. Include checks and representative screenshots in UI feature reviews.
