---
'@heliumui/core': minor
---

Add two keyboard controllers for composite widgets, each its own entry point:

- `@heliumui/core/roving-tabindex`: `RovingTabindexController` keeps one item tabbable and moves focus with the arrow keys, Home and End. ArrowLeft and ArrowRight swap in right-to-left text. Options for orientation, wrapping, which items to skip, and an `onMove` callback that runs only on key presses. `rovingTabindexKeyboard` lists its keys as data.
- `@heliumui/core/typeahead`: `TypeaheadController` jumps to an item by typing the first letters of its text (500 ms buffer, case-insensitive, repeated letters cycle through matches).
