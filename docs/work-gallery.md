# Selected work

The home page shows one film and four prints. Each print selects a project.
The full caption below the prints links to the project page. The two buttons
beside the count change the selection. Arrow keys move between
projects while a gallery control has focus. Home and End select the first and
last projects. The selection persists in the current browser tab.

The film loops without sound. Press the film to pause or resume it.
Playback stops when the film leaves the viewport or the tab is hidden.
Reduced motion starts with playback off.

## Loading images and films

Astro uses Sharp to generate 32-pixel WebP placeholders and responsive images
at build time. Keep the originals in `public/work`. The widths in
`src/lib/work-images.server.ts` drive both the static preview routes and
the image candidates in the page. Update the `sizes` attributes if you
change the layout.

The gallery loads the selected poster when the film enters the viewport.
Project pages request their poster in the initial HTML. Keep the poster on
screen until the browser presents a video frame. If playback fails, the
poster stays visible. A paused film keeps its place.

Test a cold load with slow images and video. Switch projects before the
first frame arrives and check that only the selected film plays. With
reduced motion, check that the browser requests no MP4 before Play. Open
a BOE page and check that the full scan replaces the same page preview.

## Project pages

Each page pairs the film with one example. In `src/components/core/ProjectExample.astro`,
render the React component directly so Astro can load just that example.
Astro renders the initial state as HTML. It loads the controls when the
example comes within 480 pixels of the viewport.

Keep the example in `src/components/react/work/examples/` with its own CSS.
Use `Example` from `work/Controls.tsx` for the figure and tooltip provider.
Use `ActionButton` for a primary action and `IconButton` for an icon with
a required accessible label. In a native dialog, set `inDialog` to keep
the tooltip inside the dialog. Use a native button for a custom target
such as a receipt or a map stop.

`useExampleSound` gives each example its own sound control and player.
Sound starts off. Every action must also give visible feedback.

- Inari simulates local printing. Take the receipt, disconnect the Controller
  or remove the paper. Jobs wait for paper and print in order when it returns.
  The reducer in `src/lib/receipt-printer.ts` records the connection state
  when each receipt starts. Only the current receipt can finish its feed.
- Canary compares Article 13.2 in the [1978 Constitution](https://www.boe.es/boe/dias/1978/12/29/pdfs/A29313-29424.pdf#page=4)
  and the [1992 amendment](https://www.boe.es/boe/dias/1992/08/28/pdfs/A29905-29936.pdf#page=5).
  The images in `public/work/boe/` are full pages from those PDFs. Render pages
  4 and 5 respectively at 2304 pixels high with Poppler and encode as WebP
  at quality 89. Keep the margins intact. The highlights and zoom positions
  use coordinates relative to the original page.
- RAM traces the sample loop with two editable numbers followed by zero.
  The first zero ends the loop. Check the output against the CLI below.
- VRPT-SWTS compares all 5,040 orders of seven stops at build time.
  The browser compares the distance of each new order with the minimum.
  The full solver also accounts for capacity, timing and transport routes.

Run `bun run --cwd apps/astro test --project unit` from the repository root
to check the printer queue, audio playback, RAM trace, route and media.
Run `bun run --cwd apps/astro build` to check types, pages and links.

## Project records

Edit `apps/astro/src/lib/work-projects.ts`. Each record needs a stable ID,
title, year, category, short caption, summary and source URL. Set `href` to
`/work/<id>/`. Add the project notes to `src/lib/project-details.ts`.

The cover includes three files from `apps/astro/public/work`.

| Field | File | Use |
| --- | --- | --- |
| `src` | 1440 × 810 WebP | First frame, project page and link preview |
| `still` | 320 × 240 WebP | Detail from the film before the title overlay |
| `film` | 1152 × 648 MP4 | Eight seconds of H.264 video at 30 frames per second |

Set the width and height to the poster dimensions. Describe the silent film
in `alt`. The player exposes this description on the playback button.

## Render the films

Run these commands from `apps/astro` on a machine with WebGPU and FFmpeg
with libx264. The titles use Helvetica Neue and Menlo on macOS.

```sh
bun run shaders:check
bun run covers:render
node scripts/shaders/render-covers.mjs routes
```

The second command renders all four films. The last renders only VRPT-SWTS.
The site build uses the finished files and does not run the renderer.

The shaders in `src/shaders` draw the scenes. The renderer in
`scripts/shaders/render-covers.mjs` selects the opening frame, crops each
print and adds the titles. Keep the first frame and poster in sync.

- Canary uses a recording of the project's Fumadocs homepage in dark mode.
  The source clip is `scripts/shaders/canary-home.mp4`. A new capture needs
  at least 120 frames at 1440 × 810 and 30 frames per second.
- Inari uses the torii path from the Inari brand package's `inari-mark.svg`.
- RAM animates a run of the CLI sample. Reproduce the result with
  `ram init sums` and `ram run sums --input "13 21 0"`. The output is 34.
- VRPT-SWTS uses points from the project's `examples/instance1-mod.txt`.
  The route illustrates a collection tour. The terrain is synthetic.

Inspect the transition across the last and first frames. Test rapid changes,
pause and resume, keyboard selection, horizontal swipes, reduced motion and
return navigation. Only the selected film can play.
