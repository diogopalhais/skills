# Motion

Most motion should be fast and appear only where it explains a change.

### Purpose
Every animation has a job: it confirms an input, shows where something came from or went, or shows that a state changed. Remove animation that only decorates.

Source: EK

### Press
Give feedback when the pointer goes down, and act on release. Scale a pressed button to about 0.96 (0.9 to 0.94 for small icon buttons).

Source: AG 37

### 200ms
The response to a press (colour, scale or state) finishes within 200ms.

Source: AG 55

### Under 300ms
Interface motion finishes within 300ms. Match the time to the element's size: buttons 100 to 160ms, tooltips 125 to 200ms, menus and popovers 150 to 250ms.

Except: long moves across the screen (see Distance), and rare moments such as a first-run screen.

Source: EK

### Easing
Anything that answers an input starts fast: use ease-out, such as `cubic-bezier(0.23, 1, 0.32, 1)`, for entrances and exits alike. Never use ease-in in interface motion, because its slow start reads as lag. Use ease-in-out only for things already on screen that move from one place to another.

Source: AG 42, EK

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
Things leave the way they came. A sheet that rises from the bottom leaves downwards, and faster. Like every exit, it starts fast (ease-out).

Source: AG 51, EK

### Making room
Open the space first, then fill it. Animate the space (`grid-template-rows` from `0fr` to `1fr`, or `interpolate-size: allow-keywords` where browsers support it) instead of making the content jump. (own)

Source: AG 50

### Fade through
Unrelated content leaves before its replacement arrives: about 90ms out, then 210ms in. Crossfade only two states of the same thing, and add about 2px of blur halfway through, so the two states read as one shape that changes.

Source: AG 54, EK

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
The more often an action happens, the less it moves. Actions that people repeat many times an hour, such as switching tabs or toggles, get no animation or a very short one. Actions from the keyboard get none, because motion makes a shortcut feel slow. A command palette opens and closes with no animation. (own)

Source: AG 52, EK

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
Motion that can reverse, such as open and close, hover or a toggle, uses transitions or springs that start from the current value, not keyframes that start again from the beginning. Springs also keep their speed when the person reverses a drag or presses Escape halfway.

Source: AG 47, EK

### Reduced motion
With `prefers-reduced-motion: reduce`, remove the movement (slides, scaling, parallax) and keep the feedback: short fades and colour changes stay.

Source: AG 44

### Spinner speed
A spinner turns about once a second (`1s linear infinite`). Do not slow it down: a faster spinner makes the same wait feel shorter.

Source: AG 70, EK

### Cheap properties
Animate `transform` and `opacity`. Animate layout properties (width, height, top, margin) only with the techniques above, and never use `transition: all`.

During a drag, set `transform` on the moving element itself. Do not update a CSS variable on a parent, because every child then recalculates its styles.

Use CSS transitions or the Web Animations API, not JavaScript frame loops, for motion that plays while the page loads. The browser can run `transform` and `opacity` animations off the main thread, so they stay smooth while scripts run.

Source: own, EK
