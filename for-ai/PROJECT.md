# Project contract

Display “Suche 1 Karte” in black on white, in a landscape JPEG and on a public GitHub Pages site.

## Acceptance

- [x] Export a 1920 × 1080 JPEG. Pillow confirmed the dimensions, JPEG format, and grayscale palette.
- [x] Provide three contrast speeds and fullscreen with an expanded-view fallback. Rendered Edge checks covered four viewport sizes, automatic rotation in portrait, 200% text size and keyboard use for the controls, timing, reduced motion, native fullscreen, and the fallback.
- [x] Verify Signal mode. Mobile-rendered Edge confirmed the 360 ms edge sweep, steady lettering, reduced-motion behavior, switching, and fullscreen.
- [x] Configure GitHub Pages to publish `main:/docs`. Confirm the page and JPEG after changes using the [deployment history](https://github.com/GeorgeFejer91/suche-zwei-karten/deployments).

## Architecture

`docs/` owns the static HTML, visual assets, CSS, and JavaScript. The site uses a locally bundled, locked Pretext 1.0.0 runtime to check the button labels.

The sign starts static. Controls toggle contrast at 0.5, 1, or 2 cycles per second. Signal animates two small edge marks with the lettering steady. Reduced motion uses steady contrast and stationary edge marks. The page stops animating when hidden. Fullscreen leaves a visible exit control. The sign rotates within a portrait viewport and requests landscape orientation in native fullscreen when supported.
