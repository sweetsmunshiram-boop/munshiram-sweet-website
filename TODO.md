# MunshiRam Website — PWA (Installable Mobile App) Build

## Goal
Turn the MunshiRam Sweet & Namkeen website into a Progressive Web App installable on iOS & Android home screens, with offline support.

## Steps
- [x] 1. Create `manifest.webmanifest` — install manifest (name, icons, theme, start_url)
- [x] 2. Create `icons/` directory with brand-colored app icons (192, 512, apple-touch)
- [x] 3. Create `register-sw.js` — service worker registration script
- [x] 4. Create `sw.js` — service worker for offline caching
- [x] 5. Update `index.html` — add manifest, theme-color, apple meta, SW registration
- [x] 6. Update `order.html` — add manifest meta + SW registration
- [x] 7. Update `my-orders.html` — add manifest meta + SW registration
- [x] 8. Update `panel.html` — add manifest meta + SW registration
- [x] 9. Test PWA installability & offline caching (manifest JSON validated, icons generated)

## Notes
- PWA requires HTTPS or localhost to register the service worker (browser security rule).
- For production, deploy to a HTTPS host (Netlify, Vercel, Firebase Hosting, GitHub Pages).
- `generate-icons.ps1` can be re-run (PowerShell) to regenerate icons.
- The `manifest.webmanifest` and `sw.js` must be served from the site root.
