# Motion

Most motion should be fast and appear only where it explains a change.

### Press
Give feedback when the pointer goes down, and act on release. Scale a pressed button to about 0.96 (0.9 to 0.94 for small icon buttons).

Source: AG 37

### 200ms
The response to a press (colour, scale or state) finishes within 200ms.

Source: AG 55

### Easing
Anything that answers an input starts fast: use ease-out, such as `cubic-bezier(0.33, 1, 0.68, 1)`. Never use ease-in for an entrance, because it starts slowly. Use ease-in only for exits that leave the screen, and ease-in-out for things that move from one place on screen to another. (own)

Source: AG 42

### Exits are faster
Exits are faster than entrances: about 150ms out against 200 to 250ms in.

Source: AG 38

### Never from zero
Start an entrance near full size: scale from about 0.95, with a fade. Never scale from 0.

Source: AG 46

### Origin
Things grow from where they came from: a menu grows from its trigger (set `transform-origin` to the trigger's side). Dialogs grow from the centre.

Source: AG 45

### Direction
Motion follows the direction of travel: "next" slides in from the right and "back" from the left. Mirror it in right-to-left languages. (own)

Source: AG 48

### Distance
The further something travels, the longer it takes: 100 to 200ms for short moves, and 300ms or more across the screen.

Source: AG 49

### The way back
Things leave the way they came. A sheet that rises from the bottom leaves downwards, faster, and speeds up as it goes.

Source: AG 51

### Making room
Open the space first, then fill it. Animate the space (`grid-template-rows` from `0fr` to `1fr`, or `interpolate-size: allow-keywords` where browsers support it) instead of making the content jump. (own)

Source: AG 50

### Fade through
Unrelated content leaves before its replacement arrives: about 90ms out, then 210ms in. Crossfade only two states of the same thing.

Source: AG 54

### One element
When one thing changes state, animate one element, not two that swap. Use shared-layout animation only when nothing simpler works.

Source: AG 40

### Only what changed
Animate only what changed. "Copy" to "Copied" animates only the new letters, and a counter rolls only the digits that change.

Source: AG 41

### Stagger
Stagger rows by about 30ms each, and stop adding delay after about 10 rows. People notice the wait above about 50ms per row. (own)

Source: AG 43

### Frequency
The more often an action happens, the less it moves. Actions that people repeat many times an hour, such as switching tabs or toggles, get no animation or a very short one. Actions from the keyboard usually get none. (own)

Source: AG 52

### Weight
A spring's mass matches how heavy the object looks. A press uses a mass of about 0.3 to 0.45 (for example stiffness 650, damping 26), a card 0.6 to 0.9, and a heavy object 1.0 to 1.4.

Source: AG 39

### Bounce
Use a bounce of 0.2 at most (about 2% overshoot) on anything pressed. Save more bounce for rare, playful moments.

Source: AG 53

### Blur
In an entrance with blur, the smaller the element, the smaller the blur: about 3px for a small card and 6px for a large panel.

Source: AG 36

### Interruptible
Motion that can reverse, such as open and close, hover or a toggle, uses transitions or springs that start from the current value, not keyframes that start again from the beginning.

Source: AG 47

### Reduced motion
With `prefers-reduced-motion: reduce`, remove the movement (slides, scaling, parallax) and keep the feedback: short fades and colour changes stay.

Source: AG 44

### Spinner speed
A spinner turns about once a second (`1s linear infinite`).

Source: AG 70

### Cheap properties
Animate `transform` and `opacity`. Animate layout properties (width, height, top, margin) only with the techniques above, and never use `transition: all`.

Source: own
