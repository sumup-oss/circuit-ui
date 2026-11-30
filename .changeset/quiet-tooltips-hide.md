---
"@sumup-oss/circuit-ui": patch
---

Fixed the DateInput calendar not receiving focus when opened. Newly mounted Tooltips (e.g. the Calendar's month navigation buttons) are now hidden until Popover API support has been detected, so they no longer make their container scrollable and steal the initial focus of a parent dialog.
