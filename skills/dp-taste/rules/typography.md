# Typography

### Tracking
The bigger the type, the tighter the letter spacing: about −0.01em at 13 to 16px, −0.02 to −0.04em on headings, and −0.05em at 56px and above. All-caps labels take +0.04em or more. (own)

Except: fonts with a display cut, such as SF Pro Display or Inter Display, are already tighter at large sizes. Check before you add more. (own)

Source: AG 14

### Line height
The bigger the type, the smaller the line height: about 1.1 for large headings, 1.2 to 1.3 for subheadings and 1.5 for body text.

Source: AG 16

### Line length
Body text has 45 to 75 characters a line, and about 65 is the target. Count the real characters: `65ch` holds about 90 characters in most fonts, because `ch` is the width of the zero.

Source: AG 18

### Wrapping
Balance headings (`text-wrap: balance`). Set `text-wrap: pretty` on paragraphs, so the last line is never a single word. (own)

Source: AG 17

### Two weights
Two weights are usually enough, such as 400 and 500, or 400 and 600. Rank text with size and colour before you add a weight.

Except: a display font on a marketing page can take a third weight. (own)

Source: AG 21

### Tabular numbers
Numbers that change, such as timers, counters and live prices, and numbers in a column use tabular figures (`tabular-nums`), so they do not move.

Source: AG 15

### Baseline
Text in mixed sizes on one line shares a baseline (`items-baseline`), for example a large number and its unit.

Source: AG 20

### Real punctuation
Use the real characters: ’ for apostrophes, “ ” for quotes, – for ranges (9–5), — for breaks in a sentence, … as one character, and × for dimensions. Put a non-breaking space between a number and its unit. (own)

Source: AG 22

### Underlines
Put link underlines below the descenders with `text-underline-offset` (about 0.2 to 0.25em) and a thin `text-decoration-thickness`. Browsers already break the line around descenders (`text-decoration-skip-ink: auto`), so the offset is a style choice. Keep it the same across the product. (own)

Source: AG 19

### Ragged right
Do not justify text in narrow columns. Align it left.

Source: AG 23

### Centred text
Centre one or two lines, such as a heading and a short lead. Align anything longer to the left.

Source: AG 24

### Hanging quotes
In a pull quote, place the opening quote mark outside the text edge (`text-indent: -0.4em`, the width of the mark), so the letters align with the text above and below.

Source: AG 25

### Icon stroke
An icon's stroke matches the stem weight of the text beside it. For a 24-unit icon drawn at 16px beside 14px medium text, `strokeWidth` 2.25 draws 1.5px. Beside regular text, use 1.75 to 2.

Source: AG 04

### Minimum sizes
Body text is at least 16px on phones. Form inputs are at least 16px, or Safari on iOS zooms the page when the input gets focus. Interface text rarely goes below 12px.

Source: own

### Numbers and dates
Format numbers, currencies and dates for the person's locale (`Intl.NumberFormat`, `Intl.DateTimeFormat`). Show recent times as relative ("3 min ago"), with the exact time on hover.

Source: own
