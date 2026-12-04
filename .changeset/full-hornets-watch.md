---
"@sumup-oss/circuit-ui": minor
---

Changed the `useEscapeKey` hook to only call the most recently activated callback, so that stacked components are dismissed one at a time. Added an optional third `options` argument: `containers` only calls the callback while the focus is inside the given elements, and `preventDefault: false` leaves the escape key's default action, such as closing a native modal dialog, to the browser.
