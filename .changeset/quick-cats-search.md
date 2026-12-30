---
"@sumup-oss/circuit-ui": patch
---

Fixed the AutocompleteInput calling `onSearch` with the selected option's label after an option was selected. Pending searches are now canceled when the list box closes or the component unmounts.
