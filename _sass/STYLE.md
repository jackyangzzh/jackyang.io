# Style book

The values live in `_tokens.scss`. `_tests/style.test.cjs` opens every page and
fails when something rendered is not listed here. Change the two together, and
add a step only when no existing one can do the job.

Idea: concrete and signal. A quiet Swiss grid, one typeface, one red.

## Scales

| Property | Allowed |
| --- | --- |
| Font size | 15, 17, 22, 28, 35, 45, 57, 72, 92, 117 px |
| Line height | 1.65 reading, 1.47 small text and leads, 1.08 titles, .9 display capitals |
| Weight | 400 text, 500 labels, 600 titles, 800 display |
| Tracking | 0 text, −.02em titles, −.012em display |
| Space | 2, 4, 6, 8, 11, 13, 17, 22, 28, 35, 45, 57, 72, 92, 117, 148 px |
| Radius | 2 px, circle, pill |
| Opacity | 0, .45 dimmed, .75 secondary or pressed, 1 |
| Icon | 16 px beside text, 18 px alone in a control, 28 px over media |
| Motion | `--fast` .16s when a colour answers, `--move` .25s when something moves |
| Text colour | ink, ink-2, muted, the reds below, white over media |

Type and space share one scale, `phi(n)`. Sizes step at 640, 1024 and 1280 px.
Nothing is fluid in between except the posters: the home headline, the 404
title and the footer wordmark are fitted to the window.

## Roles

- Use a role, not a size: `--t-page`, `--t-section`, `--t-head`, `--t-title`,
  `--t-lead`, `--t-note`. The same level of meaning gets the same role.
- Use a layout step, not a number: `--s-page`, `--s-section`, `--s-part`,
  `--s-block`, `--s-row`, `--gap`, `--col-gap`.
- Everything starts on the page margin or a grid line. Large titles hang a few
  hundredths of an em to the left, so that their ink, not their box, lines up.
- A heading keeps its full gap above, whatever it follows, so it belongs to the
  text below it.
- Only running text, titles and captions wrap. Labels, dates and buttons don't.

## Colour

- Red means live, now or the agent. The only other uses are the focus ring,
  the selection, the reading progress and REAL in the headline.
- Body text keeps a contrast of 4.5:1 and large text 3:1, in both themes.
- Controls over a photo or video share `--scrim`, `--scrim-2` and `--on-media`.

## Icons

- One set, one stroke. Brand marks are the real logos, scaled until they look
  the same size: Medium 1.12, X 1.06.
- Icons are sized in rem, so they grow with the visitor's text size.
- An icon shares a vertical centre with the first line of its text, within 1 px.
- An arrow up and to the right leaves the site or opens a file. An arrow to the
  right stays on the site. Actions such as Copy have no arrow.

## Interaction

- Everything clickable answers a pointer and keyboard focus the same way:
  `@mixin point`, or `@mixin link` in running text.
- Hover styles need a real pointer. Nothing is reachable by hover alone.
- Touch targets are at least 40 px high. Timeline bars are 28 px; the list
  below them has the same content.
- Colour answers in .16s and movement ends in .25s. Set pieces (page and theme
  transitions, the headline, the waveform, the footer, the 404) keep their own
  timing. Reduced motion turns movement off.
- In forced colours the current item is underlined and the selected result is
  outlined, because backgrounds and shadows disappear.
- Printed pages drop players and their buttons and keep the captions.

## Words

- Dates: `Sep 2024 – Now`. Short months in labels, long months in sentences.
- Curly quotes, sentence case, tabular figures.
- Projects show the title, then the details. Dated records show the date first.
- No instructions on the page for things a visitor can see.

## Exempt

Waveform artwork, the bars inside the timeline, the labels in the eye
comparison (they match the footage) and the print sheet.

## Sources

- [Vercel, Web Interface Guidelines](https://vercel.com/design/guidelines):
  target sizes, optical alignment, hover, tabular figures.
- [Emil Kowalski, Great animations](https://emilkowal.ski/ui/great-animations):
  short, interruptible motion.
- [Apple, Icons](https://developer.apple.com/design/human-interface-guidelines/icons):
  optical centring.
- [Space, grids and layouts](https://designsystems.com/space-grids-and-layouts):
  spacing from one base.
