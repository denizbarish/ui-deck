# Building three directions

The deck only helps if the three directions are truly different and each is good enough to ship. A deck of
three recolours of one layout wastes the person's choice.

## Before building

1. **Material.** Name what each direction is made of: real product screenshots, photography, illustration, a
   distinctive type family, a brand shape. Shapes drawn in CSS to look like an object (a fake invoice, a phone
   frame, a dashboard) are not material. If a direction has no material, produce it first or ask for it.
2. **Grey structure.** Build the key screen once in greys only, at 390 and 1440: content order, sizes, one filled
   button, one empty or error state. Blur your eyes: if the strongest element is not the primary action, the
   structure is wrong and colour will not fix it.

## The three

| | Must differ in |
|---|---|
| Typography | Family and scale (a 76px display with tight tracking is a different direction from a 40px text-led page) |
| Palette | Strategy: light, dark, or one saturated field; not three hues on the same layout |
| Density | Generous marketing rhythm versus compact information |
| Layout skeleton | Where the eye lands first, how sections stack, the hero composition |

- Each direction rests on a different main reference from `NOTES.md`, ideally from a different gallery.
- Each has one **signature element**: the thing someone remembers after closing the tab.
- Each is complete: full header with navigation, every section of the brief, a multi-column footer, real or
  believable content, both widths.
- Use the project's component library and icon set when there is one; a direction is a real screen, not a mock.
- Use measured values from the references' `tokens.md`, adapted to the brand: proportions and rhythm transfer,
  brand colours and typefaces do not.

## Contract (written for the chosen direction)

`design-refs/direction.md`, about 200 words:

- Palette strategy and the token values
- Type families, scale and weights
- Spacing rhythm (base unit, section spacing)
- Radius and shape language
- Motion (durations, easing, what moves)
- Layout skeleton and what the first screen shows
- Signature element
- Material and where it comes from
- References it rests on (live URL and gallery entry)

Anything the contract leaves blank will be filled with defaults during the build, so leave nothing blank.

## Avoid

- Similarity above 90% (user rule, 2026-12-01): each direction is a near one-to-one build of one primary reference: section order and skeleton, grid, type scale and weights, spacing rhythm, radius, component shapes, palette strategy and image placement are measured and kept. Only content (copy, photos, logo, brand name) and sections the product needs differ. Show each capture beside its reference.
- Banned aesthetics (user rule, 2026-12-01, every project): Editorial Minimalism, Soft Brutalism, Neo-Brutalism, Swiss-style layouts, vintage magazine-inspired aesthetics; decorative serif typography, monospace UI text, muted beige palettes, excessive divider lines, arch-shaped imagery, unnecessary whitespace. Prioritize contemporary, premium, product-oriented UI/UX with intentional art direction, strong visual hierarchy and balanced composition. No AI slop. A reference in these aesthetics is not used.
- Centered hero with a gradient headline and three feature cards below
- Purple or blue-violet gradients, cream with a serif and rust, black with neon
- Grids of identical bordered cards as the main layout
- Eyebrow labels in tracked capitals above every heading, numbered 01/02/03 sections
- Emoji as icons, decorative blobs, glass panels with no reason
- A single stock illustration repeated across sections
