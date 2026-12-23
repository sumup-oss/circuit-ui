---
'@sumup-oss/eslint-plugin-circuit-ui': patch
---

Fixed the `no-renamed-components` ESLint rule leaving non-JSX references behind. Values, type references and re-exports of a renamed component (for example `const Component = Badge`, `let props: BadgeProps` or `export { Badge }`) are now flagged and renamed along with the import and JSX usages. Aliased imports keep their local name, and shadowed locals, property keys and JSX attributes with the old name are no longer renamed.
