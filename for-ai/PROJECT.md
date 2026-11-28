# Project contract

Display “Suche zwei Karten” in black on white, in a phone-sized JPEG and on a public GitHub Pages site.

## Acceptance

- [x] Export a 1080 × 1920 JPEG. Pillow confirmed the dimensions, JPEG format, and grayscale palette.
- [x] Provide three gated contrast speeds and fullscreen with an expanded-view fallback. Rendered Edge checks covered four viewport sizes, 200% text size, keyboard focus and activation, timing, reduced motion, native fullscreen, and the fallback.
- [ ] Verify the published page and JPEG on GitHub Pages after deploying `main:/docs`.

## Architecture

`docs/` owns the static HTML, visual assets, CSS, and JavaScript. The site uses a locally bundled, locked Pretext 1.0.0 runtime to check the button labels. GitHub Pages publishes the directory directly.

The sign starts static. Controls toggle contrast at 0.5, 1, or 2 cycles per second. Reduced motion shows steady inverted contrast. The page stops animating when hidden. Fullscreen leaves a visible exit control.
