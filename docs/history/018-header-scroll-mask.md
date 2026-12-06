# v0.14.1 · Sticky header scroll occlusion

The final web.css override made the shared sticky header transparent, allowing announcement text to show through the heading and menu. Restore opaque page-theme background; add a 12px non-interactive bottom fade on desktop only. Keep existing layout, spacing and mobile scrolling; bump service worker cache version. No changes to model or business logic.

Local Chromium checks using actual app assets and network/storage substitutes: light and dark desktop at scrollY=380, header top=0, body/header colors match, header hit tests pass; menu opens/closes; mobile 390px no horizontal overflow and header remains relative. Public Pages publish/cache replacement not independently verified.
