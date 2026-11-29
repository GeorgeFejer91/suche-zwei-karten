# Project contract

Display “Suche 1 Karte” in black on white, in a landscape JPEG and on a public GitHub Pages site.

## Acceptance

- [x] Export a 1920 × 1080 JPEG. Pillow confirmed the dimensions and format of the grayscale base and the color party export.
- [x] Provide three contrast speeds and fullscreen with an expanded-view fallback. Rendered Edge checks covered four viewport sizes, automatic rotation in portrait, 200% text size and keyboard use for the controls, timing, reduced motion, native fullscreen, and the fallback.
- [x] Verify Signal mode. Rendered Edge checks confirmed the curtains, chrome trim, moving lights, legible lettering, four screen sizes, fullscreen, and reduced-motion behavior. A separate rendered check verified the balloons, confetti, spinning irises, and liquid oil in Signal mode.
- [x] Verify the liquid paint effect. Rendered Edge checks compared animated frames to verify that the two lines of lettering visibly deform while both stay legible. Checks also covered four viewport sizes, fullscreen, reduced motion, and the CSS fallback without WebGL.
- [x] Configure GitHub Pages to publish `main:/docs`. Confirm the page and JPEG after changes using the [deployment history](https://github.com/GeorgeFejer91/suche-zwei-karten/deployments).

## Architecture

`docs/` owns the static HTML, visual assets, CSS, and JavaScript. The site uses a locally bundled, locked Pretext 1.0.0 runtime to check the button labels.

The sign starts static. Controls toggle contrast at 0.5, 1, or 2 cycles per second. Signal warps the lettering in WebGL, draws red afterimages, and animates the stage lights and liquid paint. Browsers without WebGL use a CSS title warp and color wash. Reduced motion uses steady contrast and stationary decorations. The page stops animating when hidden. Fullscreen leaves a visible exit control. The sign rotates within a portrait viewport and requests landscape orientation in native fullscreen when supported.
