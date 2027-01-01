import { $, $$ } from "./dom.ts";
import { icons, whileVisible } from "./player.ts";

// An illustrated conversation drawn as a voice waveform. It plays in real
// time: words arrive as they're said, and each gap fills a meter toward the
// agent's turn. Dragging or the keyboard takes over; hovering only previews.

type Segment = { el: HTMLElement; start: number; end: number; label: string } & (
  | { voice: "gap"; yields: boolean } // Long enough for the agent to take its turn.
  | { voice: "human" | "agent"; words: HTMLElement[] }
);

// "held" is a pause the visitor didn't ask for: off screen or tab hidden.
type State =
  | { phase: "playing"; startedAt: number }
  | { phase: "idle" | "paused" | "held" | "ended"; at: number };

const BUTTON = {
  idle: [icons.play, "Play"],
  playing: [icons.pause, "Pause"],
  paused: [icons.play, "Resume"],
  held: [icons.play, "Resume"],
  ended: [icons.replay, "Replay"],
} as const;

const TOTAL = 12;
const TURN = 0.4; // Illustrative: the quiet an agent waits for before it speaks.
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const isAgentTurn = (segment: Segment) => (segment.voice === "gap" ? segment.yields : segment.voice === "agent");
const middle = ({ start, end }: Segment) => (start + end) / 2;

// Pauses keep their real length so their labels stay true; speech is squeezed to fit.
function readSegments(captions: HTMLElement): Segment[] {
  const turns = $$(HTMLElement, "[data-duration]", captions).map((el) => ({ el, gap: el.matches(".is-gap"), seconds: Number(el.dataset.duration) }));
  const sum = (gap: boolean) => turns.reduce((total, turn) => total + (turn.gap === gap ? turn.seconds : 0), 0);
  const squeeze = (TOTAL - sum(true)) / sum(false);
  let end = 0;
  return turns.map(({ el, gap, seconds }) => {
    const start = end;
    end += gap ? seconds : seconds * squeeze;
    const segment = { el, start, end, label: el.dataset.label ?? "" };
    if (gap) return { ...segment, voice: "gap", yields: seconds >= TURN };
    return { ...segment, voice: el.matches(".is-agent") ? "agent" : "human", words: $$(HTMLElement, ".w", el) };
  });
}

function draw(width: number, height: number, segmentAt: (seconds: number) => Segment) {
  const pitch = width < 560 ? 4.5 : 6;
  const count = Math.floor(width / pitch);
  let seed = 20_261_018;
  const random = () => (seed = (Math.imul(seed, 1_664_525) + 1_013_904_223) >>> 0) / 2 ** 32;
  const paths = { human: "", agent: "", gap: "" };
  for (let i = 0; i < count; i++) {
    const seconds = ((i + 0.5) / count) * TOTAL;
    const { start, end, voice } = segmentAt(seconds);
    const edge = clamp(Math.min(seconds - start, end - seconds) / 0.3, 0, 1);
    const syllable = 0.5 + 0.5 * Math.abs(Math.sin(seconds * 4.6 + start * 3));
    const phrase = 0.72 + 0.28 * Math.sin(seconds * 1.3 + start);
    const amplitude = voice === "gap" ? 0 : edge * syllable * phrase * (0.42 + 0.58 * random()) * (voice === "agent" ? 0.92 : 1);
    // Round caps add half the stroke at each end.
    const length = Math.max(0, amplitude * height - pitch / 2);
    paths[voice] += `M${(i + 0.5) * pitch} ${((height - length) / 2).toFixed(2)}v${length.toFixed(2)}`;
  }
  return `<g id="signal-bars" fill="none" stroke="var(--ink)" stroke-width="${pitch / 2}" stroke-linecap="round">
    <path d="${paths.human}" opacity=".72"/><path d="${paths.gap}" opacity=".38"/><path d="${paths.agent}" stroke="var(--signal)"/></g>`;
}

export function signal() {
  const figure = $(HTMLElement, "[data-signal]");
  const stage = $(HTMLElement, "[data-signal-stage]", figure);
  const time = $(HTMLElement, "[data-signal-time]", figure);
  const captions = $(HTMLElement, "[data-signal-text]", figure);
  const button = $(HTMLButtonElement, "[data-signal-play]", figure);
  const intro = $(HTMLElement, ".signal__intro", captions);
  const segments = readSegments(captions);
  const gaps = segments.filter((segment) => segment.voice === "gap");
  const segmentAt = (seconds: number) => segments.reduce((last, next) => (seconds >= next.start ? next : last));

  // The wave is drawn twice, said and unsaid, and cut at the playhead.
  const wave = document.createElement("div");
  wave.className = "signal__wave";
  wave.ariaHidden = "true";
  wave.innerHTML = `<svg class="signal__said" focusable="false"></svg><svg class="signal__rest" focusable="false"><use href="#signal-bars"/></svg>
    <svg class="signal__lens" focusable="false"><use href="#signal-bars"/></svg>`;
  stage.prepend(wave);
  const lens = $(SVGSVGElement, ".signal__lens", wave);
  const moving = [...$$(SVGSVGElement, ".signal__said, .signal__rest", wave), $(HTMLElement, "[data-signal-head]", stage)];
  new ResizeObserver(() => {
    const { offsetWidth: width, offsetHeight: height } = stage;
    for (const svg of $$(SVGSVGElement, "svg", wave)) svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    $(SVGSVGElement, ".signal__said", wave).innerHTML = draw(width, height, segmentAt);
  }).observe(stage);

  for (const gap of gaps) {
    const length = gap.end - gap.start;
    const stop = document.createElement("span");
    stop.className = "signal__stop";
    stop.ariaHidden = "true";
    stop.style.left = `${(middle(gap) / TOTAL) * 100}%`;
    stop.dataset.duration = String(Number(length.toFixed(2)));
    stop.dataset.seconds = String(middle(gap));
    stop.dataset.does = gap.yields ? "speaks" : "waits";
    stage.append(stop);
    gap.el.classList.toggle("is-over", gap.yields);
    gap.el.style.setProperty("--p", String(Math.min(1, length / TURN)));
  }

  let state: State = { phase: "idle", at: 0 };
  let hovered: number | undefined;
  const playhead = () => (state.phase === "playing" ? Math.min(TOTAL, (performance.now() - state.startedAt) / 1000) : state.at);

  function show(el: HTMLElement, agent: boolean, classes = ["is-current"]) {
    // toggle() leaves an unchanged element alone, so a frame costs little.
    for (const line of captions.children) {
      for (const name of ["is-current", "is-live", "is-wait"]) line.classList.toggle(name, line === el && classes.includes(name));
    }
    figure.classList.toggle("is-agent", agent);
  }

  // While playing, the last speaker stays up through the pause that follows.
  function showLive(seconds: number) {
    const now = segmentAt(seconds);
    const line = now.voice === "gap" ? segments[segments.indexOf(now) - 1] : now;
    if (!line || line.voice === "gap") return;
    const quiet = now === line ? 0 : seconds - now.start;
    const over = quiet >= TURN;
    show(line.el, over || line.voice === "agent", ["is-current", "is-live", quiet ? "is-wait" : ""]);
    line.el.classList.toggle("is-over", over);
    line.el.style.setProperty("--p", String(Math.min(1, quiet / TURN)));
    // Words land across the first 70% of the line.
    const said = (line.words.length * (seconds - line.start)) / ((line.end - line.start) * 0.7);
    for (const [i, word] of line.words.entries()) word.classList.toggle("is-said", i < said);
  }

  function readOut(seconds: string, label: string) {
    if (stage.ariaValueNow === seconds && stage.ariaValueText === label) return;
    stage.ariaValueNow = seconds;
    stage.ariaValueText = label;
    time.textContent = `00:${seconds.padStart(4, "0")}`;
  }

  function render() {
    const resting = state.phase === "idle" && hovered === undefined;
    const at = hovered ?? playhead();
    const segment = segmentAt(at);
    figure.classList.toggle("is-scrub", !resting);
    // Not on the stage: everything inside would inherit it, on every frame.
    for (const el of moving) el.style.setProperty("--at", String(resting ? 1 : at / TOTAL));
    readOut(at.toFixed(1), resting ? intro.textContent : segment.label);
    if (state.phase === "playing") showLive(at);
    else if (resting) show(intro, false);
    else show(segment.el, isAgentTurn(segment));
  }

  function enter(next: State) {
    state = next;
    hovered = undefined;
    figure.dataset.state = state.phase;
    const [icon, label] = BUTTON[state.phase];
    button.innerHTML = `${icon}<span>${label}</span>`;
    button.ariaLabel = `${label} the illustrated hiring conversation`;
    render();
  }

  function play() {
    // From the end, start over.
    const playing: State = { phase: "playing", startedAt: performance.now() - (playhead() % TOTAL) * 1000 };
    enter(playing);
    requestAnimationFrame(function frame() {
      if (state !== playing) return;
      if (playhead() >= TOTAL) return enter({ phase: "ended", at: TOTAL });
      render();
      requestAnimationFrame(frame);
    });
  }

  // Any direct handling of the figure takes over from playback.
  const seek = (seconds: number) => enter({ phase: seconds < TOTAL ? "paused" : "ended", at: clamp(seconds, 0, TOTAL) });

  const secondsAt = (e: PointerEvent) => {
    const { left, width } = stage.getBoundingClientRect();
    const label = e.target instanceof HTMLElement && e.target.dataset.seconds;
    const seconds = label ? Number(label) : ((e.clientX - left) / width) * TOTAL;
    // Ease into the nearest pause without jumping at the edge of its zone.
    const radius = ((e.pointerType === "mouse" ? 8 : 14) / width) * TOTAL;
    const [near = 0] = gaps.map(middle).toSorted((a, b) => Math.abs(a - seconds) - Math.abs(b - seconds));
    return near + (seconds - near) * clamp(Math.abs(seconds - near) / radius - 1, 0, 1);
  };
  const hover = (seconds?: number) => {
    if (state.phase === "playing" || figure.querySelector(".signal__stage:focus-visible, .signal__captions:focus-within")) return;
    hovered = seconds;
    render();
  };
  stage.addEventListener("pointermove", (e) => {
    const seconds = clamp(secondsAt(e), 0, TOTAL);
    lens.style.setProperty("--x", `${(seconds / TOTAL) * stage.offsetWidth}px`);
    if (stage.hasPointerCapture(e.pointerId)) seek(seconds);
    else if (e.pointerType === "mouse") hover(seconds);
  });
  stage.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button) return;
    stage.setPointerCapture(e.pointerId);
    seek(secondsAt(e));
  });
  stage.addEventListener("pointerleave", () => hover());

  // A slider that steps one turn, or one pause, at a time.
  const steps = new Map([["ArrowRight", 1], ["ArrowUp", 1], ["PageUp", 3], ["ArrowLeft", -1], ["ArrowDown", -1], ["PageDown", -3], ["Home", -Infinity], ["End", Infinity]]);
  stage.addEventListener("keydown", (e) => {
    const step = steps.get(e.key);
    if (step === undefined) return;
    e.preventDefault();
    const segment = segments[segments.indexOf(segmentAt(playhead())) + step];
    seek(segment ? middle(segment) : step * TOTAL);
  });
  // The opening link stays in the tab order until the visitor seeks or plays.
  stage.addEventListener("focus", () => {
    if (!stage.matches(":focus-visible")) return;
    if (state.phase === "idle") enter(state);
    else seek(playhead());
  });
  button.addEventListener("click", () => (state.phase === "playing" ? seek(playhead()) : play()));

  // Plays by itself once, after a moment on screen, unless the visitor is busy with it.
  let timer = 0;
  whileVisible(figure, 0.6, () => {
    clearTimeout(timer);
    if (state.phase === "held") play();
    else if (state.phase === "idle") timer = setTimeout(() => { if (state.phase === "idle" && !figure.matches(":hover, :focus-within")) play(); }, 2500);
  }, () => {
    clearTimeout(timer);
    if (state.phase === "playing") enter({ phase: "held", at: playhead() });
  });

  enter(state);
  stage.ariaHidden = null;
  stage.ariaValueMin = "0";
  stage.ariaValueMax = TOTAL.toFixed(1);
  stage.tabIndex = 0;
  stage.role = "slider";
  button.disabled = false;
}
