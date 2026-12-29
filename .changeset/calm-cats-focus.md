---
"@sumup-oss/circuit-ui": patch
---

Fixed the focus management of the AutocompleteInput. The focus now always stays on the input while navigating the options, which are exposed to assistive technologies using `aria-activedescendant` only. Pressing Enter now selects the active option when `allowNewItems` is enabled.
