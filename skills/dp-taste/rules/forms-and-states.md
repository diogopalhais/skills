# Forms, feedback and states

### Labels
A placeholder is not a label. Every input has a visible label, and the placeholder shows an example (`name@example.com`).

Source: AG 63

### Errors
Check a field when the person leaves it (on blur), not while they type. After an error shows, check again on every change, so the error goes away as soon as it is fixed. Put the message next to the field, and say what is wrong and how to fix it. (own)

Source: AG 64

### Input types
Give each input the right `type`, `inputmode` and `autocomplete` (`email`, `tel`, `one-time-code`, `current-password`), so phones show the right keyboard and browsers can fill it in.

Source: own

### Submitting
Enter submits a form. While it submits, the button shows a pending state and ignores more clicks, and the rest of the form stays readable.

Source: own

### Button labels
A button names its action with a verb: "Save changes", "Delete 3 files". Not "OK" or "Submit".

Source: own

### Optimistic updates
Show the result at once, then confirm it with the server, and undo the change with a message if the server fails.

Except: payments and other actions that cannot be reversed wait for the server. (own)

Source: AG 61

### Undo
Offer undo instead of asking for confirmation: act at once, and show an Undo toast for about 5 seconds.

Except: actions that cannot be reversed or that affect other people, such as sending, paying or deleting for everyone, still ask first, and the confirm button names the action ("Delete project"). (own)

Source: AG 65

### Toasts
A toast's dismiss timer pauses while the tab is hidden (`visibilitychange`) and while the pointer is over the stack. Fill the gaps between stacked toasts with hit area, so moving the pointer from one toast to the next does not count as leaving.

Source: EK

### Loading
Show a loading indicator only after about 300ms, then keep it for at least about 500ms, so fast responses show nothing and slow ones do not flicker. For content, show a skeleton shaped like the result.

Source: own

### Empty states
An empty state says what will appear there and offers the action that adds the first item.

Source: own
