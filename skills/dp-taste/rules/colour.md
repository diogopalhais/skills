# Colour and surfaces

### Replace defaults
If you have seen it a hundred times, it is a default: replace it with a choice that comes from the product. Common defaults: a gradient pill button with a large shadow, a purple-to-blue gradient, glass cards, emoji as icons, and `shadow-lg` on everything.

Source: AG 26

### Three greys before three sizes
Rank text with colour first. Three greys (primary, secondary, tertiary) at one size show the order better than three sizes in one colour.

Source: AG 28

### One accent
Use one accent colour, in three places at most in a view. Everything else is neutral. Status colours (red, green, amber) are not accents: use them only for status. (own)

Source: AG 29

### Contrast
Text that people must read has a contrast of at least 4.5:1, or 3:1 for text from 24px (or 18.7px bold). Icons and borders that carry meaning, such as the edge of an input, need 3:1. (own)

Source: AG 32

### Not colour alone
Show a state with colour and one more signal: an icon, a word or a pattern. About one man in twelve cannot tell red from green.

Source: AG 34

### Tinted greys
Greys take a little of the page's hue: in oklch, a chroma of up to about 0.012 at the brand's hue.

Source: AG 33

### Gradients
Blend two bright colours in oklch (`linear-gradient(to right in oklch, …)`). In sRGB, the middle of yellow and blue is grey. oklch takes the shorter way round the colour wheel, so check the colours it passes through: yellow to blue passes through green. Add a middle stop to choose the path. (own)

Source: AG 35

### Shadows
Use a big blur, a negative spread and a low alpha, plus a tight contact shadow: `0 12px 40px -12px rgb(15 23 42 / 0.18), 0 1px 2px rgb(15 23 42 / 0.06)`.

Source: AG 27

### Image edge
Every image gets a 1px inner outline at 10% of the text colour (`outline outline-1 -outline-offset-1 outline-black/10`), so a light image keeps its edge on a light page.

Source: AG 31

### Borders in the dark
In dark mode, a border is the text colour at a low alpha (about 10 to 12%), not a fixed grey.

Source: AG 30

### Dark surfaces
In dark mode, show depth with lighter surfaces, not shadows. Do not put text on pure black (#000), and lower the chroma of bright accents.

Source: own

### Native controls follow the theme
Set `color-scheme` to the active theme, so scrollbars, form controls and the page background match it. Apply the theme before the first paint, so a dark-mode user never sees a white flash.

Source: own
