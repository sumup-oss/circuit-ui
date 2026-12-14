---
"@sumup-oss/circuit-ui": minor
---

Changed the `useEscapeKey` hook to dismiss stacked components one at a time, topmost first, without blocking unrelated components from being dismissed. Added an optional `options` argument to configure which elements belong to a component (`containers`), whether it is modal (`modal`), and whether to prevent the escape key's default action (`preventDefault`).
