# Layout and shape

### Spacing between groups
Leave less space inside a group than between groups: about 2 to 4px between a label and its value, and 16 to 24px between groups. Equal spacing everywhere hides the structure.

Source: AG 06

### One spacing scale
Take every space from one scale, such as steps of 4px. A value outside the scale needs a reason, such as an optical offset or a formula in these rules.

Source: own

### Nested corners
The outer radius equals the inner radius plus the padding between them. A 20px image inside 12px of padding needs a 32px card (`rounded-[32px] p-3` around `rounded-[20px]`).

Except: when the design system fixes the outer radius, derive the inner one: inner = outer − padding, never below 0. (own)

Source: AG 01

### A few radii
Use three or four radii in a product (for example 6, 10 and 16px, plus full for pills), and the values that nested corners derive from them. Many unrelated radii make a product look assembled from parts.

Source: own

### Hairline grid
Draw each divider once. For a grid of cells, set `gap-px` on a container whose background is the border colour, instead of a border on each cell, which makes the inner lines 2px.

Except: when the last row can be incomplete, the empty cells show as a block of border colour. Fill them with the page background, or draw the lines another way. (own)

Source: AG 02

### Text column
Text under a row that starts with an icon aligns with the row's text, not with the icon: indent = row padding + icon width + gap (12 + 20 + 12 = 44px).

Source: AG 03

### Optical centre
Centre the visual weight of a shape, not its box. Move a play triangle about a sixth of its width towards its point (3px for an 18px triangle).

Source: AG 08

### The icon's side
A button with an icon and a label gets less padding on the icon's side (12px against 16px), because an icon's ink sits about 3px inside its box.

Source: AG 09

### Icons on the first line
When the text beside an icon can wrap, align the icon to the first line (`items-start`, then move the icon down to centre it on that line's height), not to the middle of the block.

Source: AG 11

### Button padding
A button's side padding is about twice its top and bottom padding (`px-4 py-2`).

Except: icon-only buttons are square. (own)

Source: AG 12

### One primary action
Use one filled button in each view. The other actions are outline, ghost or text buttons.

Except: separate cards or panels in one view can each have their own. (own)

Source: AG 10

### Hit area
A touch target is at least 44 × 44px, whatever the size of the icon. Make a small control's target bigger with an invisible pseudo-element (`relative before:absolute before:-inset-3`).

Except: in dense desktop interfaces, 24px is the minimum (WCAG 2.2 AA). An enlarged target must never overlap the target of a neighbour. (own)

Source: AG 57

### Hover bridge
A gap inside a hover target is part of the target. Fill the gap between a trigger and its panel with an invisible bridge 1px taller than the gap, so the pointer never crosses empty space and closes the panel.

Source: AG 73

### The stack
In a stack of cards, each layer further back moves up and scales down by the same step, for example 14px and 5% per layer. It needs no shadow or dimming.

Source: AG 13

### Scroll-edge fade
A fade at a scroll edge means there is more content. Show it only on an edge that has more: grow the top fade with `scrollTop` up to 24px, and shrink the bottom fade to 0 at the end.

Source: AG 05

### Worst data
A component is not finished until the worst data fits: the longest name (test 45 or more characters), an empty value, counts in the thousands and a 320px screen. Give flex children `min-w-0` so text can truncate. When text is truncated, show the full text on hover and focus. (own)

Source: AG 07

### No layout shift
Reserve the space for content that loads late. Set `width` and `height` or `aspect-ratio` on images and video, and make skeletons the size of the final content. Use `scrollbar-gutter: stable` where a scrollbar can appear or disappear, for example when a dialog locks the page.

Source: own

### Phone edges
On phones, keep fixed and full-height elements inside the safe area (`viewport-fit=cover` with `env(safe-area-inset-*)`). Use `dvh` or `svh` in place of `vh`, which ignores the browser's toolbars.

Source: own

### One icon set
Use one icon set in one style (outline or solid, one corner style) across the product, at two or three sizes.

Source: own
