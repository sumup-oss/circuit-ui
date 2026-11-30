---
"@sumup-oss/circuit-ui": patch
---

Fixed newly mounted Tooltips taking up layout space before Popover API support had been detected. Tooltips are now hidden until then, so they no longer make their container scrollable or steal the initial focus of a parent dialog.
