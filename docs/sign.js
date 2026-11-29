import { createOilLayer } from "./oil-paint.js?v=8";

const speedButtons = [...document.querySelectorAll("[data-interval]")];
const signalButton = document.querySelector("#signal");
const fullscreenButton = document.querySelector("#fullscreen");
const body = document.body;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const setOilRunning = createOilLayer(
  document.querySelector(".oil-paint"),
  document.querySelector(".sign img"),
);
const shortestInterval = 250;
let interval = 0;
let inverted = false;
let lastChange = -Infinity;
let timer;

function update() {
  clearTimeout(timer);

  const next = interval > 0 && (reduceMotion.matches || !inverted);
  if (next === inverted) return;

  // Rate-limit manual switches as well as the recurring animation.
  const delay = (interval || shortestInterval) - (performance.now() - lastChange);
  if (delay > 0) {
    timer = setTimeout(update, delay);
    return;
  }

  inverted = next;
  body.classList.toggle("inverted", inverted);
  lastChange = performance.now();

  if (interval && !reduceMotion.matches) timer = setTimeout(update, interval);
}

function setSignal(enabled) {
  body.classList.toggle("signal", enabled);
  signalButton.setAttribute("aria-pressed", String(enabled));
  setOilRunning(enabled && !reduceMotion.matches);
}

function selectSpeed(speed) {
  if (speed) setSignal(false);
  interval = speed;
  for (const button of speedButtons) {
    button.setAttribute("aria-pressed", String(Number(button.dataset.interval) === interval));
  }
  update();
}

for (const button of speedButtons) {
  button.addEventListener("click", () => {
    const speed = Number(button.dataset.interval);
    selectSpeed(interval === speed ? 0 : speed);
  });
}

signalButton.addEventListener("click", () => {
  selectSpeed(0);
  setSignal(!body.classList.contains("signal"));
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  selectSpeed(0);
  setSignal(false);
});
reduceMotion.addEventListener("change", () => {
  setOilRunning(body.classList.contains("signal") && !reduceMotion.matches);
  update();
});

function setExpanded(expanded) {
  body.classList.toggle("expanded", expanded);
  fullscreenButton.setAttribute("aria-pressed", String(expanded));
}

fullscreenButton.addEventListener("click", async () => {
  if (document.fullscreenElement) {
    await document.exitFullscreen();
  } else if (body.classList.contains("expanded")) {
    setExpanded(false);
  } else {
    try {
      await document.documentElement.requestFullscreen();
      screen.orientation?.lock?.("landscape").catch(() => {});
    } catch {
      setExpanded(true);
    }
  }
});

document.addEventListener("fullscreenchange", () => setExpanded(Boolean(document.fullscreenElement)));
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !document.fullscreenElement) setExpanded(false);
});

const buttons = [...speedButtons, signalButton, fullscreenButton];
for (const button of buttons) button.disabled = false;

async function measureControls() {
  const { measureLineStats, measureNaturalWidth, prepareWithSegments, setLocale } =
    await import("./pretext/layout.js");
  const labels = buttons.map((button) => button.textContent.trim()).join(" ");
  const faces = await document.fonts.load('900 16px "Barlow Control"', labels);
  if (!faces.length) throw new Error("Control font is unavailable");
  setLocale(document.documentElement.lang);

  const px = (value) => parseFloat(value) || 0;
  const observer = new ResizeObserver((entries) => {
    for (const { target: button, contentRect } of entries) {
      if (!contentRect.width) continue;
      const style = getComputedStyle(button);
      const prepared = prepareWithSegments(button.textContent.trim(), `900 ${style.fontSize} "Barlow Control"`, {
        letterSpacing: px(style.letterSpacing),
      });
      const width = contentRect.width + 0.5; // Allow subpixel rounding.
      const fits = measureNaturalWidth(prepared) <= width
        && measureLineStats(prepared, width).lineCount === 1
        && px(style.lineHeight) <= contentRect.height + 0.5;
      button.dataset.fit = fits ? "single" : "wrap";
    }
  });
  for (const button of buttons) observer.observe(button);
}

measureControls().catch(() => {
  for (const button of buttons) button.dataset.fit = "fallback";
});
