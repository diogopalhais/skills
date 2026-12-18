# Interaction

### Hover changes colour
Hover changes the background or text colour, such as a 4 to 6% tint, not the opacity.

Source: AG 62

### Hover only where it exists
Put hover styles inside `@media (hover: hover)`, so a tap on a touch screen does not leave an element stuck in its hover state. (Tailwind v4 does this by default.)

Source: own

### Hover intent
A menu that opens on hover opens after about 70ms and closes after about 160ms. Once one menu is open, moving to the next one switches at once.

Source: AG 56

### Open on press
A menu opens on pointer down, not on release. On touch screens, open on tap, so that scrolling does not open it. From the keyboard, Enter, Space and the arrow keys open it.

Source: AG 71

### Focus ring
Show the focus ring for keyboard use only (`:focus-visible`), 2px away from the element (`ring-offset-2`), in a colour with 3:1 contrast. (own)

Source: AG 58

### Keyboard
Every action works from the keyboard. Escape closes the top layer, and focus returns to the element that opened it. A dialog keeps focus inside it while it is open.

Source: own

### Links and buttons
A link goes somewhere (`<a href>`). A button does something (`<button>`). Do not put click handlers on a `div`.

Source: own

### Disabled
A disabled control uses muted colours, not opacity, because opacity shows what is behind it. Keep the normal cursor, as native controls do. (own)

Except: a control that is disabled without a reason confuses people. Prefer an enabled control that says what is missing when it is used. If it must be disabled, say why next to it. (own)

Source: AG 59

### Follow the finger
Once a drag starts, the element moves with the pointer, measured from where the pointer went down, so it does not jump.

Except: when the element can also be clicked or sits in a scrolling area, start the drag after 3 to 8px of movement, or after a long press on touch screens. (own)

Source: AG 60

### Keeping hold
A drag ends when the pointer is released, not when it leaves the element. Call `setPointerCapture` on pointer down.

Source: AG 72

### Rubber band
Past its limit, a dragged element slows down but never stops dead. It follows about 55% of the pull at first, and less as the pull grows.

Source: AG 66

### Flick
On release, move the element to where the throw would land, not to where the finger stopped. Project the distance from the release speed with a friction of about 0.998 per ms (1000px/s coasts about 500px).

Source: AG 67

### Click sound
A click sound lasts 5 to 15ms. Interface sounds are off by default, or follow a mute setting. (own)

Source: AG 68

### Pitch
A confirmation sound moves in pitch, for example from 400Hz down to 150Hz over 40ms. A flat tone sounds like an alert.

Source: AG 69
