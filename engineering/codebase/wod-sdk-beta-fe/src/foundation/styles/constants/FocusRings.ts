/* Provides the keyboard focus ring — the outline a focusable target shows when a key, not a pointer, reaches it. */

/**
 * Contains the classes of the keyboard focus ring: a 2px outline in the theme's ring colour, drawn on `:focus-visible`
 * only, so a pointer press shows none. The members differ in the gap between the target's edge and the outline; the
 * outline follows the target's own corner radius. A control with its own ring (`Button`, `Tag`) keeps it.
 * The classes are written out in full in each member, since Tailwind reads class names from the source text.
 */
export const FocusRing = {
  /** Draws the ring 2px off the target — a link, a pill or a row. */
  Default: 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  /** Draws the ring 1px off the target — a small cell in a dense grid. */
  Snug: 'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
  /** Draws the ring 4px off the target — a large block whose edge would hide a closer one. */
  Roomy: 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring',
  /** Draws the ring on the target's edge with no gap — a target that sits flush in a clipped box. */
  Flush: 'focus-visible:outline-2 focus-visible:outline-ring',
} as const;
