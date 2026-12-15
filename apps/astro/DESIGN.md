# Core — design guide

This guide defines the design rules for the portfolio. It covers the Astro pages,
React islands, styles, and shared UI components.

Read this guide before a design or interaction change. Use the current user
instructions when they conflict with this guide. Existing code and old PR
measurements do not prove that a design meets these rules.

## 1. Design authority

The Framer project [Core](https://framer.com/projects/UBvNr14GiAfSEZbWBajU)
provides the original geometry, spacing, color, and type. The port also includes
project-specific decisions from [PRs #126–#139](https://github.com/hadronomy/portfolio/pull/139).
Later commits and discussions can supersede a PR description.

Use the reference for visual intent. Use platform documentation for browser
behavior and accessibility requirements. A copied reference value can still fail
an accessibility requirement.

### Reference access

Use the installed Framer skill to open the project. Reuse its session for related
reads. Read the generated project inventory before using node IDs.

| Reference            | Node ID     |
| -------------------- | ----------- |
| Home                 | `augiA20Il` |
| Desktop breakpoint   | `WQLkyLRf1` |
| Tablet breakpoint    | `PhRnepxN8` |
| Phone breakpoint     | `zScCFXbQK` |
| Writing detail page  | `a7AgsWINa` |
| 404 page             | `Ui5rKlUXk` |
| Blog Post component  | `TMwCt9Fxc` |
| Work Image component | `jrf7ZQQtO` |
| Cursor component     | `pKlcJRcBX` |

Read values from the document, then compare them with a screenshot. Work Image
instances can report zero rotation despite visible tilt. Use measured geometry
when the serialized attributes do not explain the image.

Color names also need interpretation. `/Global/Foreground` is a surface:
`rgb(250,250,250)` in light and `rgb(20,20,20)` in dark.
`/Global/Default` is the text color: `rgb(18,18,18)` and white.

Record reference values, measurements, and approximations in the PR description.
Source comments explain current behavior, contracts, and reasons. They do not
narrate earlier defects or repeat values already visible in the code.

## 2. Visual direction

The page uses a narrow text column and a restrained palette. White photo mats,
real logos, and small physical interactions give it character.

The peelable sticker row is the main interactive detail. The presence dot reacts
near the avatar. It stays a status dot at rest. Additional decoration must support
this composition without competing for attention.

### Palette and materials

- Keep page surfaces and body text achromatic. Use color for article annotations and links.
- Keep authentic brand colors where the composition calls for them.
- Treat the existing blue badge and status colors as specific exceptions.
- Use `src/lib/status.ts` for status colors. Keep those colors out of unrelated UI.
- Use tonal surface changes and small directional shadows for depth.
- Keep white photo mats in both themes.
- Use actual backdrop blur for the glass cursor.

Tokens live in `src/styles/global.css`. HSL tokens resolve through
`hsl(var(--x))`. Tokens with alpha use the `H S% L% / A` form.
Tailwind bindings live in `tailwind.config.ts`.

Theme-specific edges use `--border-light-only` and `--border-dark-only`.
The keycap and sticker contact shadows use zero alpha in dark mode. This keeps
one token for each effect.

### Article byline and tags

Add an optional list to the MDX frontmatter.

```yaml
tags: [Typography, CSS, Design]
```

The article keeps this order. The writing index sorts the topics by name.
Each topic links to an archive such as `/blog/tag/css/`. The archive, counts,
and RSS categories use the same visible posts. A draft can add a topic in
development without publishing its archive.

Use the same spelling across posts. The URL ignores case, and the schema
rejects two tags with the same URL on one post. New topics get a tag icon.
To give a topic its own icon and pen, add its slug to `symbol` in
`src/components/mdx/TagList.astro`.

Keep the topic name visible when the icon changes to a count. The byline
and tags use `Flip` to reserve space for both states. The reading time and
the pace shown on the clock share `wordsPerMinute` in `src/lib/posts.ts`.

### Article annotations

Every blog post in MDX has access to `Ink`, `Note`, and `Scribble` without imports.
Use Markdown `**bold**` for strong emphasis. Save ink for a detail the reader can
look for in the text or a figure.

| Mark | MDX | Default color |
| --- | --- | --- |
| Broad felt tip | `<Ink>more room above</Ink>` | `lemon` |
| Translucent wash | `<Ink kind="wash">lightness</Ink>` | `mint` |
| Low stroke | `<Ink kind="low">fallback font</Ink>` | `sky` |
| Pencil underline | `<Ink kind="underline">left edge</Ink>` | `rose` |
| Pencil circle | `<Ink kind="circle">gap</Ink>` | `sky` |
| Colored type | `<Ink kind="text">curve</Ink>` | `mint` |

Choose one ink by name for `Ink`, `Note`, `Scribble`, `InlineCode`, or `Quote`.
The Riso palette includes `sky`, `lagoon`, `mint`, `sage`, `lemon`, `poppy`, `rose`, and `mist`.
For example, pair `<Ink color="lagoon">letter spacing</Ink>` with a
`<Note color="lagoon" text="Look between the letters">` around the paragraph.
The highlight uses a pale tint. The note uses dark ink on a light page and
pastel ink on a dark page. Edit the shades in [ink.ts](src/components/mdx/ink.ts).

Keep circles short. Each line gets its own stroke when a phrase wraps.

#### Margin notes

Wrap the passage in `Note`. Keep the note short and leave a blank line on each
side of the paragraph so MDX parses the Markdown. On narrow screens the note
sits below the passage. Pointers turn back towards the text, and braces and
brackets run horizontally.

```mdx
<Note kind="loop" text="Try squinting at the page" color="rose">

Give the heading <Ink>more room above than below</Ink>.

</Note>
```

| Use | Note kinds |
| --- | --- |
| Point to the first line | `loop`, `sweep`, `elbow`, `spring`, `trail`, `bolt` |
| Group a passage | `brace`, `bracket` |
| Emphasize the note itself | `rays`, `spark`, `heart`, `underline` |

#### Section dividers

Put a single `Scribble` between paragraphs or before a heading.

```mdx
<Scribble kind="orbit" color="sky" />
```

| Drawing | Scribble kinds |
| --- | --- |
| Pen strokes | `loop`, `flourish`, `ribbon`, `knot` |
| Patterns | `wave`, `scallop`, `zigzag`, `hatch` |
| Stars | `stars`, `asterism`, `comet`, `orbit` |
| Ornaments | `sprig`, `flower`, `heart`, `bow` |
| Landscapes | `sunrise`, `peaks`, `tide`, `birds` |
| Sketches | `plane`, `sail`, `whale`, `cat` |

Both components default to `kind="loop"` and `color="sky"`.
The [drawings](src/components/mdx/marks.ts) define the available kinds.

### Article links

Write `[Inter](https://rsms.me/inter/)` to show the site's favicon beside
an underlined label. The mark stays with the first word as the line wraps.
Pause over the link to see the hostname and cursor preview. Keyboard focus
shows the destination. A single tap opens the link.

Internal links use Slip and show the destination on hover. Set
`typography.link.kind` to change the article's internal link style. To change
one link, use `Link` without an import. Choose `favicon`, `slip`, `type` or
`pencil`. Use `color` for an [ink](#article-annotations) or a pair of hex
colors for light and dark themes.

```mdx
<Link kind="pencil" color="mint" href="/blog/">More writing</Link>
<Link href="https://github.com/hadronomy" preview="/previews/github.webp">GitHub</Link>
<Link href="https://rsms.me/inter/" preview={false}>Inter</Link>
```

Astro reads the destination once for the icon and the social image. It
serves both as local WebPs. Links to sections of the same page share these
files. The build reuses cached files for a day and keeps the last good copy
if a request fails. A small globe takes the place of a missing favicon.

Use a local path in `favicon` or `preview` to supply that asset. Keep the
subject near the center of the image for the wide preview. Set
`favicon={false}` to use the globe. Set `preview={false}` for private links
to skip all discovery and show the hostname alone in the cursor.

### Inline code and quotations

Backticks give you Inset code. A Markdown `>` gives you a Quill quotation.
Use `<q>too loose</q>` for a short quotation in a sentence. The browser supplies
the punctuation. You do not need imports.

To change the defaults for one article, add `typography` to its frontmatter.
Each setting is optional. These settings leave fenced code and type hints alone.

```yaml
typography:
  code:
    kind: plain
    color: mint
  quote:
    kind: bracket
    color: { light: '#235ea9', dark: '#9bcbff' }
```

| Element | Available kinds |
| --- | --- |
| Inline code | `inset`, `plain`, `pencil`, `ticks` |
| Block quotation | `quill`, `bracket`, `brace` |

Use any ink from the [annotation palette](#article-annotations). For a custom color, supply
both themes as six-digit hex values. Check the contrast on both backgrounds.
Quote colors apply to the punctuation or margin mark.

To override one passage, use `InlineCode` or `Quote`. A color on its own keeps
the article's style. Both components accept a CSS `class`.

```mdx
Try <InlineCode color="sky" kind="inset">line-height</InlineCode>.

The Spanish term is <Quote inline lang="es" color="mint">interlineado</Quote>.

<Quote author="Pablo Hernández" source="Typography specimen" href="/blog/typography/">

Look away from the words for a moment. Can you still see where one
section ends and the next begins?

</Quote>
```

Omit any credit you do not have. With `href`, the title links to the source.
If you give only the author and URL, the name becomes the link. Use a site path
that starts with `/` or an HTTP or HTTPS URL.

### Equations, lists and tables

Every post gets these components through the blog route. Use Markdown lists,
task lists and tables as usual. The ordered list keeps its start number.
Use `:---`, `:---:` and `---:` for left, centre and right alignment. A wide
table or display equation scrolls within the reading column.

Use `$...$` for inline maths and `$$...$$` for display maths. To let the reader
change a value, put an equation on its own line.

```mdx
<Equation name="lightness" />

<Equation name="hypotenuse" />
```

Hover over a marked term to highlight its label. Drag the term to see its
value in place. The other symbols stay visible. Release to see the formula
again. Hold Shift when you start a drag for finer control. Click or tap to
type. Tab focuses each term. Up and Down change one step. Home and End select the limits. Enter accepts the edit and Escape
restores the value from the start of the edit. Reset restores all inputs.

To add a formula, create a file such as `src/equations/area.ts`. Use the file
name in MDX, for example `<Equation name="area" />`.

```ts
import { defineEquation } from '~/components/mdx/equation';

export default defineEquation({
  tex: String.raw`\term{result}{A} = \pi \term{radius}{r}^2`,
  inputs: {
    radius: { label: 'Radius', color: 'mint', min: 0, max: 10, step: 0.1, initial: 2 },
  },
  result: { label: 'Area', color: 'sky', digits: 2 },
  calculate: ({ radius }) => Math.PI * radius ** 2,
});
```

Use `\term{key}{symbol}` for each input and `\term{result}{symbol}` for the
answer. Repeat a key to link all its occurrences. The build checks names,
ranges and initial values. Use the same ink names as `Ink`. An optional
`unit` follows the number. An input can set `ramp: ['black', 'white']` to
show a colour sample that changes with the input in linear sRGB.
Keep the calculation pure. The server and the browser use the same function.

Use `Swatch` in a Markdown cell or in prose. A tone is an HSL grey percentage.
A colour takes three or six hex digits. Add a child to replace the printed value.

```mdx
| Paper | Ink |
| :--- | ---: |
| <Swatch tone={98} /> | <Swatch color="#205bad">Sky</Swatch> |
```

For captions, row headers or grouped cells, use `<Table caption="…">` with
native `thead`, `tbody`, `tr`, `th` and `td` elements.

### Type and layout

The type system has eight utilities: `type-h1`, `type-h2`, `type-h3`, `type-body`,
`type-body-sm`, `type-body-xs`, `type-button`, and `type-overline`.
Use this scale for new components.

Inter Variable is the main face. Geist Mono serves metadata and code.
Brittany Signature serves the signature line only. Inter and Geist Mono are
explicitly allowed by the project instructions.

`type-h1` uses 40px on phones, 32px on tablets, and 36px on desktops.
The size change is intentional. Heading levels express document structure
independently of their visual size.

| Layout constraint         | Value or owner                                  |
| ------------------------- | ----------------------------------------------- |
| Content column            | 640px, owned by `Section.astro`                 |
| Text measure              | 608px with 16px column gutters                  |
| Reference desktop frame   | 1200px                                          |
| Reference widths          | 390px, 810px, 1200px                            |
| Section internal gaps     | 16px, 24px, 32px                                |
| Gap between page sections | 40px, owned by `Layout.astro`                   |
| Row hover fill            | Full width, square edges, aligned inner content |
| Work prints               | 4:3 stills in white mats over a 16:9 film      |
| Personal photos           | 184×248px, 10px radius, 8px mat inset           |

The reference widths are checkpoints, not a complete responsive test.
The layout must also work between breakpoints, at 320px, and with enlarged text.

Use the Meridian header on every page. Keep the year or Back on the left.
Anchor the UTC clock and theme button to the right. Keep the header and
footer out of the page entrance animation.

The clock opens a comparison between Tenerife and the visitor's time zone.
Keep the header clock live while the visitor moves the 15-minute ruler.
Format both rows from one instant so date changes and daylight saving agree.

The Teide sprite sheet uses 156 × 72 pixel frames at 2×. Crop the sides
on narrow screens. Each plane has five palettes in order of increasing solar
elevation. The planes are sky, cumulus, cirrus and land. The clouds tile
horizontally. Keep the sun, moon and stars behind both cloud layers.
With reduced motion, show the selected time without ambient animation.

Use the Letter profile on every screen. Keep the portrait beside the name and
role when they fit. Start the bio and email shortcut at the portrait's left
edge, even on wide screens.

From Selected work through Contact, use `.index-row` inside a container that
measures the column after padding. Its `--keyline` in `src/styles/index-row.css`
sets the inner edge. The project number, dates and contact labels occupy the
margin. Align captions, experience entries, expanded skills, article titles,
and contact details to the inner edge. At less than 17rem of available
space, stack labels above the text.

Keep each social handle visible. Use the full-width Row for social links and
articles. Both the highlight and the link extend to the viewport edges.
The email link opens a mail app. Use the code block's `CopyButton` for email
and share its feedback with the C shortcut. Keep the two CV downloads separate
and use the same download control as Experience.

Align the first stroke of the signature with the copyright and the left page
margin. Group the location and weather opposite the copyright. Put them below
it when the footer has less than 30rem of space.

Check alignment with All skills open and a title that wraps. Inline links can
have wider hit areas, but their text or logo must sit flush at a line break.
Keep the first and last stickers on the outer edges of each row.

The Inter fallback uses Arial with metric overrides to reduce font-swap movement.
A font change requires new measurements across the supported platforms.

### Selected work

A single 16:9 film sits above four loose prints. Each print shows a 4:3 detail
from its film without the title. Keep the white mats in both themes. The
selected print sits in front. Keep the film and prints centered across the page.
Place the project number in the margin. Align the name, description and “View
project” link with the text below. Make the whole caption one link. Reserve
space for the longest caption so the next section stays still. Put navigation
on the right and playback on the film.

Use Tabler for controls in Astro and React. Keep the two navigation targets
44 pixels square. Use spacing to group metadata. Reserve the envelope for
email links and the GitHub mark for links to source code.

The contours come from a seeded height field in `src/lib/terrain.ts`. They
fade into the page at both edges. Astro generates the paths at build time.
Move the field slightly when the selection changes. Keep the film, prints
and captions visible during page entry.

Select a print, use the arrows or swipe across the film to change projects.
Keep vertical scrolling and pinch zoom available. Press the film to toggle playback. Keep the chosen project when visitors return.
Keyboard selection is immediate. With reduced motion, show the poster until
the visitor presses play.

### Project covers

Use a recording of the project or original motion graphics based on its
subject. Render the film and both stills offline. The project page frames the same film in a white mat. It uses
the first frame as a poster. See [the gallery guide](../../docs/work-gallery.md) for the
source material, rendering commands and verification steps.

## 3. Motion and interaction

Motion must explain a state change or answer an action. Frequent actions need
immediate feedback. [Emil Kowalski's motion guidance](https://emilkowal.ski/ui/you-dont-need-animations)
uses purpose and frequency to decide whether animation helps.

Keep page content visible throughout entrance animations, including their delays.
An opacity-zero entrance violates this rule even when CSS runs without JavaScript.
Use motion on visible content and honor `prefers-reduced-motion`.
The [Motion accessibility guide](https://motion.dev/docs/react-accessibility)
explains how to adapt effects to that preference.

Inspect intermediate frames in both directions. Correct endpoints do not prove
that a morph is correct. Keep resting elements free of unnecessary transforms,
filters, and layer promotion.

### Sound

The speaker in the header and the project controls share one setting. Sound
starts off. Keep the visual response complete when the reader mutes the site.

Call `play` from `~/lib/sound` when an action changes state. For example, use
`play('confirm')` after a successful copy. Keep hover, scrolling, page loads
and automatic changes silent. A running demo can follow its own steps.
Use `tick` for discrete values during a drag and `home` when a control resets.

Define sounds in `src/lib/sound/cues.ts`. Each sound renders once on demand.
The player fades the full recording when interrupted. Test a rapid reversal,
mute during the printer feed, and switch tabs while a sound starts.

### Control review

Use the [Craft](https://craft.gustavofior.com/) and Emil design engineering
guidance for each new or changed control. Check every state in both themes.

- Inspect the rendered icon and label together at 1× and 2×. Blur the icon
  to locate its visual center. Adjust its size, stroke, gap and padding for
  the actual shape. Allow less padding on the icon side.
- Keep targets at least 44 pixels across where space permits. Test taps around
  each target on a narrow phone. Give dense diagrams a separate row of controls.
- Keep labels and adjacent controls steady when values or actions change.
  Use tabular digits for counters. Match nested radii to their inset.
- Give pointer presses 100–150 ms of feedback. Reduce the scale change on large
  surfaces. Keep frequent hover feedback immediate. Delay the first tooltip
  and show adjacent labels immediately.
- Check focus, disabled controls, keyboard activation and reduced motion.
  Interrupt each transition with a second action. Check the result and focus.
- Check image edges against both surfaces. Use a subtle inset outline where
  the edge disappears. Keep the document background in sync with the theme.

### Experience

Keep dates and headings on the same baseline. The ruler tracks the pointer while the text stays still. The university track branches off to show that study and independent work overlap. Collapse the branch first on narrow screens, then stack dates above headings.

Use “Now” for independent work. The start predates university, but the year is unknown. Keep the full work history in the CV and the skills list under Stack.

### Cursor

`src/components/react/Cursor.tsx` replaces the native cursor on supported fine
pointers with motion enabled. Without that enhancement, the native cursor remains.

- Keep pointer position immediate. Apply coordinates directly without a follow spring.
- Keep one owner for the position transform. Motion controls the child shape and opacity.
- Keep `pointermove` support alongside optional `pointerrawupdate` support.
- Persist the island across Astro navigation and carry its cursor class through the swap.
- Restore the native cursor when the enhancement stops.
- Retain the traced arrow silhouette and its tip as the hotspot.
- Morph one element through a small rounded shape into the preview or status label.
- Resolve the outline before expansion. Shrink the box before restoring the arrow outline.
- Let preview contents arrive after the container has enough space.

The arrow uses the translucent cursor token with a darker core in both themes.
Keep the preview clear of the active link. Place it above the pointer, or below when space is tight. A status label sits clear of the status dot.
Interaction hints use `data-cursor="hint"`. Keep the arrow distinct and fixed at the
pointer. Grow the neutral glass label from its lower-right edge. Do not use the
status dot's green appearance for an interaction hint. Avoid outer shadows inside
the cursor's shape mask; they produce square corners around a rounded label.
The native arrow asset comes from
[`daviddarnes/mac-cursors`](https://github.com/daviddarnes/mac-cursors/blob/main/src/svg/default.svg).

Direct style writes still depend on the browser main thread. They do not provide
native cursor latency guarantees. The custom cursor also loses OS pointer size,
contrast, and shape preferences. These limitations require explicit attention
when the cursor changes.

### Presence

`profile.status` selects `available`, `busy`, `away`, or `offline`.
`src/lib/status.ts` owns each label, color, and animation eligibility.
A valid type does not establish that the status claim is true.

The server renders the status dot. The React island enhances it for supported
pointers. Offline status and reduced motion retain the static dot.

- Keep the resting dot at 12px and at the same center as the server-rendered dot.
- Keep the background ring at every size.
- Derive the dot and cursor label from the same status appearance.
- Keep the face without a mouth or an unsolicited performance loop.
- Tie expressions to events: the copy action produces the dome eyes, and wake produces the alert eyes.
- Keep dozing separate from status. Pointer inactivity does not change availability.

The eyes use spherical projection and foreshortening. Their geometry needs
optical adjustment at this size. Neutral eyes are capsules, pleased eyes are
domes, and alert eyes are circles.

The face opens near the pointer. After 20 seconds of inactivity, the open face
can doze. The closed status dot must retain its size and appearance.

The island has a pointer-sensitive overlay for the cursor label. It has no
navigation action. Treat that overlay as real hit-test geometry when evaluating
nearby controls and accessible status information.

### Stickers

`Sticker.astro` owns the cut, peel, gloss, drag, and label.
Positions persist as offsets from each sticker slot. Stable tool names identify
placements. Clamp restored placements after layout changes, including the clip margin.

A drop keeps the sticker in place. A drop near its slot snaps home.
A double click returns a displaced sticker. The label travels with the sticker,
and the slot shows its silhouette after displacement.

The white cut separates the mark in dark mode. A small contact shadow provides
separation in light mode. The peeled underside casts its own shadow.

Use `feBlend mode="screen"` to combine specular highlights with the artwork.
Use `feComposite operator="in"` to constrain the result to the artwork alpha.
`screen` is not a valid `feComposite` operator. See the
[SVG filter specification](https://www.w3.org/TR/filter-effects-1/#feBlendElement).
Resolve both light nodes from `.sticker-slot`, which contains the artwork and filter definitions.

The sampled `linear()` curves preserve the chosen spring motion.
CSS Bézier curves can overshoot when their y control points exceed the normal range.
Only their x control points require values from zero to one.
See [MDN's Bézier reference](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Values/easing-function/cubic-bezier).

## 4. Implementation rules

Astro owns static content. React islands own interactions that need their state
and Motion hooks. The current islands are `Cursor`, `Presence`, and `WorkGallery`.
The cursor and presence use `client:idle`. The interactive gallery uses `client:load`.
See [Astro islands](https://docs.astro.build/en/concepts/islands/).

- Use installed library versions and types before adopting examples from newer documentation.
- Use Node as the runtime and Bun as the package manager, unless a script explicitly requires Bun.
- Use existing dependencies before adding a new one.
- Keep React effects for external synchronization, with listener, timer, and animation cleanup.
- Keep pointer-rate values outside React state when no render is necessary.
- Use delegated listeners for repeated Astro controls.
- Keep UI behavior separate from its visual transition.

[React's effect guidance](https://react.dev/learn/you-might-not-need-an-effect)
explains when render logic or event handlers are sufficient.
[Motion's performance guide](https://motion.dev/docs/performance)
explains the limits of accelerated properties. Measure actual frame behavior
before adding caches or changing animation architecture.

`IconSwap.astro` owns the CSS transition. `CopyButton.astro` owns clipboard
behavior and per-button reset timers. Success feedback requires a successful copy.
`ThemeGlyph.astro` and the accessible button name follow the root theme class.
Only a pointer press animates the theme. The root paints the canvas, and the
body stays transparent. The canvas and glyph share `--theme-duration`. The
text switches once as the canvas passes through its middle tones. Use
`var(--hover-color-duration, 140ms)` for hover colors so they switch with the
text. Keep the film, prints and pointer live. Only Astro navigation gives
the film a transition name.

The blocking head script resolves the initial theme. The persistent store owns
later changes and cross-tab synchronization. Astro swaps require theme restoration.
A persisted cursor requires the incoming document to retain its cursor class.
See [Astro view transitions](https://docs.astro.build/en/guides/view-transitions/)
and [Nano Stores persistence](https://github.com/nanostores/persistent).

### Rendering constraints

| Concern               | Rule                                                                                                                         |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Sticker outline       | Use morphology, blur, and an alpha threshold. Chained shadows process earlier shadows too.                                   |
| Flood transparency    | Use `flood-opacity` or element opacity explicitly.                                                                           |
| Specular attributes   | Preserve SVG attribute casing, including `specularConstant`.                                                                 |
| Peel geometry         | Keep face and flap geometry synchronized. Inspect the crease throughout the transition.                                      |
| Empty filtered layers | Inspect their paint output. The underside filter owns the flap shadow here.                                                  |
| Custom properties     | Register interpolated values with `@property`, or animate the real properties together.                                      |
| Motion transforms     | Compose each transform under one owner, or use separate wrappers.                                                            |
| Presence alignment    | Measure the center against the static dot. Keep a real anchor box for the expanded face.                                     |
| Theme-aware ring      | Let CSS resolve the constant shadow color. Avoid interpolating an unresolved `var()` inside a shadow.                        |
| Sticker return        | Supply explicit transform endpoints after direct drag writes.                                                                |
| Pointer capture       | Handle capture failure and cancellation without stranding the drag.                                                          |
| Astro styles          | Scoped selectors need matching scope attributes. Use narrowly named global selectors for island descendants where necessary. |
| Flex whitespace       | Use `gap` between flex items. Whitespace-only text does not provide their spacing.                                           |
| Overflow              | A clip path alone does not remove layout overflow. Account for rotated and parked elements.                                  |
| Hover cards           | Anchor to the trigger and rank transient cards above pinned cards.                                                           |

`getPosts` owns publication filtering for pages and RSS. Drafts remain available
in development and produce no published page. The typography specimen is a draft.

Twoslash runs only for explicitly tagged fences. The code-block plugin identifies
real blocks before adding copy controls. Copied code excludes popup text.
Use the [Shiki](https://shiki.style/packages/twoslash),
[Fumadocs](https://www.fumadocs.dev/docs/headless/mdx/rehype-code),
[Astro Icon](https://www.astroicon.dev/guides/customization/), and
[KaTeX](https://katex.org/docs/options.html) documentation for changes to those integrations.
Use the [Tailwind directive reference](https://tailwindcss.com/docs/functions-and-directives)
for the existing v4 utilities and configuration bridge.

## 5. Content and accessibility

Use real project captures, photographs, logos, and personal facts.
Keep placeholders explicit until those assets exist. Placeholder panels gain links
and reveal arrows only when they have destinations.

The ULL symbol is a trace of the university asset. Prefer an official vector if
one becomes available. Keep the trace provenance in the asset documentation.

Testimonials, ventures, and Spotify content remain absent without real content.
The contact section uses working social links until a form endpoint exists.
Weather comes from Open-Meteo and stays absent when the request fails.

Use [WCAG 2.2](https://www.w3.org/WAI/WCAG22/quickref/) as the accessibility baseline.
Normal text needs at least 4.5:1 contrast. Large text needs at least 3:1.
Evaluate the composited color, including opacity and the actual background.

Controls need keyboard access, visible focus, meaningful names, and usable targets.
Hover information also needs an accessible route. Color alone cannot communicate
status. Drag interactions need an equivalent alternative unless dragging is essential.

## 6. Verification

1. Run the app build, which includes `astro check`.
2. Inspect changed UI in both themes at 390px, 810px, and 1200px.
3. Include 320px, intermediate widths, and enlarged text when layout or typography changes.
4. Measure horizontal overflow numerically and inspect clipping separately.
5. Inspect rest, hover, press, exit, and intermediate animation frames where applicable.
6. Exercise keyboard access, reduced motion, and relevant pointer types.
7. Exercise client navigation and reload when state or lifecycle behavior changes.
8. Combine screenshots, computed styles, and behavior checks.
9. Report measured results separately from assumptions and historical measurements.

A clean build does not establish accessibility or visual correctness.
An automated accessibility scan also needs manual interaction checks.

Use an isolated `agent-browser` session. Real pointer events can interfere with
synthetic measurements. Track `event.isTrusted` during synthetic runs and reject
contaminated measurements. Dispatch probes on realistic targets.

For long timers, start the observation and collect its result in a later call.
Tool timeouts and screenshot failures do not establish a browser defect.

## 7. Current gaps

This list records known gaps from the review at `dda59d7`. It is not permission
to retain them in new work.

- Four personal photographs remain missing. They block deployment.
- Outside the homepage, page entry starts at zero opacity. It conflicts with the visible-content rule in section 3.
- Check muted text contrast in light mode outside Experience. Heading order also needs correction.
- The custom cursor suppresses native grab and text shapes and OS pointer preferences.
- Presence eligibility does not react to preference changes after mount.
- Sticker placement needs an accessible alternative to pointer dragging.

The original PR stack records the decisions in order:

| PR   | Scope                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------ |
| #126 | Remove legacy effects and animation libraries                                                    |
| #127 | Tokens and theme toggle                                                                          |
| #128 | Homepage                                                                                         |
| #130 | Blog, 404, stickers, gallery, theme persistence, ULL symbol                                      |
| #131 | Design guide                                                                                     |
| #132 | Comment rules and layout name                                                                    |
| #133 | Dependency cleanup                                                                               |
| #134 | Reactive presence dot                                                                            |
| #135 | Light-mode sticker shadow                                                                        |
| #136 | Twoslash hover stacking order                                                                    |
| #137 | Icon swap and copy button                                                                        |
| #138 | Theme icon swap                                                                                  |
| #139 | Arrow morph, presence expressions, status model, page entry, contour canvas, pointer performance |
