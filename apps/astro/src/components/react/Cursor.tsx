'use client';

import { IconArrowUpRight } from '@tabler/icons-react';
import { motion } from 'motion/react';
import * as React from 'react';
import CursorHint from '~/components/react/CursorHint';

/*
  The pointer. Not a follower any more — this replaces the native cursor, so
  the native one is hidden for as long as this is on screen.

  That is a real trade and it is made deliberately. A translucent dot beside
  the system arrow could afford to leave the arrow alone; an arrow that *is*
  the arrow cannot, or there are two. The cost is that OS cursor settings —
  size, contrast, trails — stop applying. It is bought back by only ever
  hiding the native cursor from script, and only once this component has
  decided it will render: no JavaScript, a coarse pointer, or reduced motion
  and the system cursor is untouched.

  Every variant shares one spring — stiffness 400, damping 30, mass 1. That is
  a damping ratio of 0.75: it reaches full size around 200ms, drifts under 3%
  past it, and is back down by 430ms. The overshoot is small relative to the
  growth, so it never reads as a bounce — it reads as weight.
*/

type Variant = 'dot' | 'preview' | 'label' | 'hint';

const MORPH = { type: 'spring', stiffness: 400, damping: 30, mass: 1 } as const;

/*
  The outline settles roughly three times faster than the box it bounds.

  The arrow is concave — it has a notch between its heel and its tail — and the
  card is not. Interpolating one into the other keeps the notch open for most
  of the journey, so at the same rate as the growth you spend the middle of the
  morph looking at a large torn banner. Resolving the outline while the box is
  still small means the notch closes at a few pixels across, where it cannot be
  read, and what actually grows is already a rounded card.

  It works the same in reverse: the outline becomes an arrow early and the box
  shrinks to meet it, which reads as the card folding down into a pointer.
*/
const OUTLINE = { type: 'spring', stiffness: 1200, damping: 44 } as const;

/*
  The two halves are sequenced rather than overlapped, which is what keeps the
  in-betweens clean.

  Run together, the outline is still part-way through resolving while the box
  has already grown, so somewhere around 60ms there is a frame of a
  half-unfolded arrow at four times its size — small, brief, and the one ugly
  thing left in the morph. Letting the outline finish at cursor size first means
  the shape that grows is always a plain rounded rectangle, and the arrow's
  notch closes at 11px across where there is nothing to see.

  So: out, the outline goes first and the growth waits for it. Back, the box
  shrinks first and the outline waits — a card collapses to a small rounded
  thing, and only then does it become a pointer again. The delays are short
  enough that the whole move still lands inside the time it took before.
*/
const HOLD = 0.055;
/*
  Longer coming back than going out, because the box has much further to fall
  than it had to climb before the outline matters. Held at 55ms the shape was
  still 78px wide when it started growing a notch again — the same torn frame
  the sequencing was meant to remove, just mirrored. By 100ms the box is down
  to about 27px, where an arrow's notch is a few pixels and reads as detail
  rather than as damage.
*/
const HOLD_BACK = 0.1;

/*
  The two axes are deliberately not the same spring, so the card does not
  inflate as a rigid rectangle.

  Width leads and overshoots about 4%; height follows slower and overshoots
  about 2%. The card spreads sideways, then its height catches up — squash and
  stretch, on a shape that has no character of its own to squash. Every offset
  travels with its own axis, so the card stays centred on the pointer the whole
  way rather than drifting while the two disagree.

  There is no anticipation dip before the growth, and that is a decision rather
  than an omission. On a character it costs nothing; here the move is a reply to
  a hover, and every millisecond spent winding up before responding is felt as
  the interface being slow to answer.
*/
const SPREAD = {
  type: 'spring',
  stiffness: 560,
  damping: 34,
  mass: 1,
} as const;
const RISE = { type: 'spring', stiffness: 320, damping: 30, mass: 1 } as const;

/*
  Going back is critically damped, and not for symmetry's sake.

  A spring's overshoot is a fraction of the distance it travels, not of where
  it lands. The 4% that reads as a pleasant stretch across a 157px expansion is
  the same 6px coming back — and 6px against an 11px arrow crushes it to little
  over half its width before it springs out again. Measured at 5.8px wide on
  the way home, which is a visible pinch on the one shape that has to look
  exactly like a system cursor.

  Damping 60 against stiffness 900 is exactly critical: no overshoot at any
  distance, settled in about 130ms. Leaving is also the moment to be quick,
  since the pointer is on its way somewhere else.
*/
const SETTLE = {
  type: 'spring',
  stiffness: 1500,
  damping: 78,
  mass: 1,
} as const;

/*
  What the card holds, arriving after the card does.

  Unheld, a picture is a third of the way in by 34ms, while the box is still
  under 15px wide — so the first thing anyone sees of a screenshot is it being
  stretched out of a slot. Holding it back until the box has most of its size
  turns that into follow-through: the container arrives, and its contents land
  just behind it.

  Leaving is not delayed. A thing on its way out should go immediately, or it
  reads as reluctance.
*/
const CONTENTS = {
  duration: 0.2,
  delay: 0.12,
  ease: 'easeOut',
} as const;
const CONTENTS_OUT = { duration: 0.1, ease: 'easeOut' } as const;

/*
  Position is not animated at all, and that is the whole point.

  It used to follow on a very stiff spring, on the theory that a spring is what
  makes a thing feel physical. It is not — it is what makes a thing feel like it
  is being dragged along behind the pointer. Measured: 113ms to arrive after a
  jump, and running up to 361px behind during a continuous sweep. A native
  cursor is never anywhere but under the hand, and that is the bar here.

  So the transform is written straight to the element in the event handler,
  outside React and outside Motion. Motion's `x` and `y` are not
  hardware-accelerated — they drive a main-thread frame loop — whereas a bare
  `translate3d` on a promoted layer is a compositor property, which is as close
  to the path the system cursor takes as a page can get.

  Everything else about the pointer stays sprung. Shape is where the character
  lives; position is where it does damage.
*/
/*
  `pointerrawupdate` reports movement as the system sees it, without being
  coalesced down to one event per frame, so it is the earliest a page can learn
  where the pointer is. It is not everywhere — Chromium has it, others do not —
  and it is listened to *in addition to* `pointermove` rather than instead of
  it. Both write the same transform, so the duplicate is one redundant style
  write on a compositor property, which is the cheap side of the trade against
  a cursor that stops moving anywhere the event is missing.
*/
const RAW_POSITION =
  typeof window !== 'undefined' && 'onpointerrawupdate' in window
    ? 'pointerrawupdate'
    : null;

/*
  The macOS arrow, traced from the system asset rather than drawn by eye.
  Source: github.com/daviddarnes/mac-cursors, `src/svg/default.svg`, which
  ships it as two filled paths — a white outline and the black body inside it.
  Both are reproduced here verbatim, translated so the tip is (0,0): the body
  below, and the outline as the percentages in `ARROW_CLIP`.

  (0,0) is the hotspot: the point the system considers "where you are
  clicking". Every other shape here is positioned against the pointer instead,
  which is what a card wants and a cursor does not.

  Worth knowing, because the internet will tell you otherwise: the macOS arrow
  has a *vertical* left edge, and its tail ends in a bevel rather than a point.
  It is 11.4 by 18.1, which is smaller than it looks — an arrow guessed at from
  memory comes out wider, taller and sharper than the real one.
*/
const ARROW_INNER =
  'M0.989 2.407 L0.989 13.595 L3.519 11.153 L6.42 16.593 L8.185 15.652 L5.41 10.45 L9.014 10.45 Z';
const ARROW_BOX = { width: 11.379, height: 18.066 };

/*
  The same eight vertices as a percentage of the box, and the box's own outline
  written with eight points in the same order. Those two interpolate, which is
  what lets one element travel from an arrow to a card instead of two elements
  trading places.

  The rounding is left to `border-radius` rather than baked into the target
  polygon. A polygon can only round a corner by spending points on it — eight
  would give a chamfer — and this way the end state is a plain box outline that
  clips nothing at all, with the radius doing the shape.

  The mapping is monotonic around both outlines: the tip goes to the top-left,
  the heel and tail walk along the bottom edge, and the shoulder ends at the
  top-right. Nothing crosses anything else, so the arrow inflates into the card
  rather than folding through itself on the way.
*/
const ARROW_CLIP =
  'polygon(0% 0%, 0% 88.65%, 29.14% 70.82%, 53.93% 100%, 70.31% 94.45%, 84.5% 89.8%, 61.93% 63.15%, 100% 63.15%)';
const BOX_CLIP =
  'polygon(0% 0%, 0% 100%, 25% 100%, 50% 100%, 75% 100%, 100% 100%, 100% 60%, 100% 0%)';

/* Link Preview: 164x104 of media inside 2px of padding. The pressed variant
   carries its own smaller media, so the card dips by about 4% under a click. */
const PREVIEW = { width: 168, height: 108 };
const ARTICLE_PREVIEW = { width: 200, height: 107 };
const PREVIEW_PRESSED = { width: 162, height: 104 };

function previewOffset(target: Element, height: number) {
  const link = target.getBoundingClientRect();
  const paragraph = target
    .closest('[data-preview-context], .article p')
    ?.getBoundingClientRect();
  const text = paragraph && paragraph.height <= 120 ? paragraph : link;
  const gap = 10;
  const above = link.bottom - text.top + gap;
  const below = text.bottom - link.top + gap;
  const roomAbove = link.top - above >= height;
  const roomBelow = link.bottom + below + height <= window.innerHeight;
  if (roomBelow && (!roomAbove || below < above)) return below;
  if (roomAbove) return -above;
  return link.top > window.innerHeight - link.bottom
    ? -link.height - gap
    : link.height + gap;
}

export default function Cursor() {
  // Nothing is rendered on the server, or on a device that cannot hover, or for
  // a visitor who asked for less motion.
  const [enabled, setEnabled] = React.useState(false);
  const [variant, setVariant] = React.useState<Variant>('dot');
  const [pressed, setPressed] = React.useState(false);
  const [away, setAway] = React.useState(true);
  const [src, setSrc] = React.useState<string | null>(null);
  const [destination, setDestination] = React.useState('');
  const [previewY, setPreviewY] = React.useState(0);
  const [previewSize, setPreviewSize] = React.useState(PREVIEW);
  const captionRef = React.useRef<HTMLSpanElement>(null);
  const previewTarget = React.useRef<Element | null>(null);

  const point = React.useRef({ x: 0, y: 0, width: PREVIEW.width });
  const [label, setLabel] = React.useState({
    text: '',
    active: false,
    tint: '',
  });
  const [pill, setPill] = React.useState({ width: 20, height: 20 });

  const ghost = React.useRef<HTMLSpanElement>(null);
  const placed = React.useRef(false);
  /* Mirrors `away` so the move handler can skip the dispatch entirely when it
     has nothing to change. React bails out on an unchanged value, but only
     after the call has gone through the scheduler — and this runs per event. */
  const isAway = React.useRef(true);

  const root = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const pointer = window.matchMedia(
      '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
    );
    function sync() {
      setEnabled(pointer.matches);
      isAway.current = true;
      setAway(true);
      setPressed(false);
      setVariant('dot');
    }
    sync();
    pointer.addEventListener('change', sync);
    return () => pointer.removeEventListener('change', sync);
  }, []);

  /*
    Hidden from script rather than from the stylesheet, and only once this
    component has committed to rendering. A page that never runs this — no
    JavaScript, a touch device, reduced motion — keeps the system cursor it
    has always had.
  */
  React.useEffect(() => {
    if (!enabled) return;
    const root = document.documentElement;

    /*
      A swap replaces the `html` element's attributes with the incoming
      document's, and those come from the static build with no class on them —
      the same thing that once lost the theme on every client-side navigation.

      Written onto the incoming document *before* the swap rather than onto the
      live one after it. `astro:after-swap` repairs the class, but only once the
      document without it is already in place, which is a frame of the system
      cursor. Reaching into `newDocument` means there is no such frame: the page
      that arrives already has it.

      `after-swap` stays as well, for any path that reaches a new document
      without going through `before-swap`.
    */
    const hide = () => root.classList.add('cursor-hidden');
    const hideNext = (event: Event) => {
      const next = (event as CustomEvent & { newDocument?: Document })
        .newDocument;
      next?.documentElement.classList.add('cursor-hidden');
    };

    hide();
    document.addEventListener('astro:before-swap', hideNext);
    document.addEventListener('astro:after-swap', hide);

    return () => {
      document.removeEventListener('astro:before-swap', hideNext);
      document.removeEventListener('astro:after-swap', hide);
      root.classList.remove('cursor-hidden');
    };
  }, [enabled]);

  const position = React.useCallback(() => {
    const { x: lastX, y: lastY } = point.current;
    if (!root.current) return;
    const edge = point.current.width / 2 + 8;
    const x = previewTarget.current
      ? Math.max(edge, Math.min(lastX, window.innerWidth - edge))
      : lastX;
    root.current.style.transform = `translate3d(${x}px, ${lastY}px, 0)`;
  }, []);
  React.useEffect(() => {
    if (!enabled) return;
    let dwell: number | undefined;
    const reset = () => {
      window.clearTimeout(dwell);
      previewTarget.current = null;
      position();
      setVariant('dot');
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') reset();
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;

      point.current.x = event.clientX;
      point.current.y = event.clientY;
      position();

      // Landing on the pointer rather than flying in from the corner is now
      // just the first write; there is no travel to suppress.
      placed.current = true;
      if (isAway.current) {
        isAway.current = false;
        setAway(false);
      }
    };

    const over = (event: PointerEvent) => {
      const target = (event.target as Element | null)?.closest?.(
        '[data-cursor]',
      );

      if (event.pointerType !== 'mouse') return;
      if (
        target &&
        event.relatedTarget instanceof Node &&
        target.contains(event.relatedTarget)
      )
        return;
      if (!target) return reset();
      window.clearTimeout(dwell);
      previewTarget.current = null;

      const kind = target.getAttribute('data-cursor');
      const preview = target.getAttribute('data-cursor-src');
      const host = target.getAttribute('data-destination') ?? '';
      if (kind === 'preview' && (preview || host)) {
        if (host && target.querySelector('img, picture')) return reset();
        const open = () => {
          previewTarget.current = target;
          setDestination(host);
          setSrc(preview);
          setVariant('preview');
          if (!host) setPreviewY(previewOffset(target, PREVIEW.height));
        };
        if (!host) return open();
        reset();
        // Use the pause to load the local thumbnail before the cursor opens.
        if (preview?.startsWith('/') && !preview.startsWith('//')) {
          const image = new Image();
          image.src = preview;
        }
        dwell = window.setTimeout(open, 380);
        return;
      }

      if (kind === 'label' || kind === 'hint') {
        setLabel({
          text: target.getAttribute('data-cursor-label') ?? '',
          active: target.hasAttribute('data-cursor-active'),
          tint: target.getAttribute('data-cursor-tint') ?? '',
        });
        return setVariant(kind);
      }

      setVariant('dot');
    };

    // The press gesture rides on pointerdown/up rather than :active, so it
    // still reads when the press lands on something that is not a control.
    const down = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') setPressed(true);
    };
    const up = () => setPressed(false);

    // Leaving the window fades the follower but keeps its position, so coming
    // back does not send it flying in from wherever it was parked.
    const leave = () => {
      reset();
      isAway.current = true;
      setAway(true);
      setPressed(false);
    };

    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('astro:before-swap', reset);
    document.addEventListener('pointermove', move, { passive: true });
    if (RAW_POSITION) {
      document.addEventListener(RAW_POSITION as 'pointermove', move, {
        passive: true,
      });
    }
    document.addEventListener('pointerover', over, { passive: true });
    document.addEventListener('pointerdown', down, { passive: true });
    document.addEventListener('pointerup', up, { passive: true });
    document.addEventListener('pointercancel', up, { passive: true });
    document.addEventListener('pointerleave', leave, { passive: true });

    return () => {
      window.clearTimeout(dwell);
      previewTarget.current = null;
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('astro:before-swap', reset);
      document.removeEventListener('pointermove', move);
      if (RAW_POSITION) {
        document.removeEventListener(RAW_POSITION as 'pointermove', move);
      }
      document.removeEventListener('pointerover', over);
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      document.removeEventListener('pointerleave', leave);
    };
  }, [enabled, position]);

  // The pill is sized by its own text, and Motion needs a number to spring
  // towards, so the copy is laid out once in a hidden twin and measured.
  React.useLayoutEffect(() => {
    const el = ghost.current;
    if (!el) return;
    const box = el.getBoundingClientRect();
    setPill({ width: Math.ceil(box.width), height: Math.ceil(box.height) });
  }, [label, enabled]);

  React.useLayoutEffect(() => {
    const target = previewTarget.current;
    if (variant !== 'preview' || !target) return;
    const caption = captionRef.current;
    const size = caption
      ? {
          width: Math.max(
            src ? ARTICLE_PREVIEW.width : 0,
            caption.offsetWidth + 4,
          ),
          height: (src ? ARTICLE_PREVIEW.height : 4) + caption.offsetHeight,
        }
      : PREVIEW;
    if (caption) setPreviewY(previewOffset(target, size.height));
    setPreviewSize(size);
    point.current.width = size.width;
    position();
  }, [variant, destination, src, position]);

  // The empty React element identifies this idle island before it has visible content.
  if (!enabled) return <React.Fragment />;

  const isPreview = variant === 'preview';
  const isDestination = isPreview && !!destination;
  const isLabel = variant === 'label';
  const isHint = variant === 'hint';
  const isArrow = variant === 'dot' || isHint;

  const size = isPreview
    ? pressed && !destination
      ? PREVIEW_PRESSED
      : previewSize
    : isLabel
      ? pill
      : ARROW_BOX;

  const offset = isPreview
    ? {
        x: -size.width / 2,
        y: previewY < 0 ? previewY - size.height : previewY,
      }
    : isLabel
      ? { x: 16, y: 12 }
      : { x: 0, y: 0 };

  return (
    /* Two elements, so that nothing but this handler ever writes `transform`.
       Motion owns opacity on the child; the position is written here and by
       nobody else, which is what keeps it a compositor property. */
    <div
      ref={root}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[2147483647] will-change-transform"
    >
      <motion.div
        animate={{ opacity: away ? 0 : 1 }}
        transition={{ opacity: { duration: 0.16, ease: 'easeOut' } }}
      >
        {/*
        One element for every shape it takes, so this is a morph and not a
        hand-off between two things fading past each other.

        The box travels from the arrow's own size to the card's, its offset
        from the tip to wherever that shape belongs, and its clip from the
        arrow's outline to the box's — which by the end clips nothing, leaving
        `border-radius` to round the card. What the arrow is made of never
        changes until the caption needs an opaque surface for contrast.

        Anchored by the tip rather than centred, because a pointer's hotspot is
        its point. Where a card wants to sit relative to that is `offset`'s job.
      */}
        <motion.div
          className={`absolute top-0 left-0 flex items-center justify-center overflow-hidden backdrop-blur-[10px] transition-colors duration-200 ${
            isLabel
              ? 'cursor-pill'
              : isDestination
                ? 'bg-[light-dark(white,#242424)]'
                : 'bg-cursor'
          }`}
          style={{
            /* Whatever the trigger is reporting. The pill mixes its own tint
             from this, so one variable dresses the label and its dot. */
            ...(label.tint
              ? { ['--cursor-tint' as string]: label.tint }
              : null),
            boxShadow: isDestination
              ? 'inset 0 0 0 1px hsl(var(--foreground) / 0.12)'
              : undefined,
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            transformOrigin: '0 0',
          }}
          animate={{
            ...size,
            ...offset,
            clipPath: isArrow ? ARROW_CLIP : BOX_CLIP,
            borderRadius: isArrow ? 0 : isPreview ? 10 : 16,
            padding: isPreview ? 2 : 0,
            scale:
              pressed && isArrow ? 0.88 : pressed && isDestination ? 0.965 : 1,
          }}
          transition={{
            ...MORPH,
            width: isArrow ? SETTLE : { ...SPREAD, delay: HOLD },
            x: isArrow ? SETTLE : { ...SPREAD, delay: HOLD },
            height: isArrow ? SETTLE : { ...RISE, delay: HOLD },
            y: isArrow ? SETTLE : { ...RISE, delay: HOLD },
            clipPath: isArrow ? { ...OUTLINE, delay: HOLD_BACK } : OUTLINE,
            borderRadius: isArrow ? { ...OUTLINE, delay: HOLD_BACK } : OUTLINE,
          }}
        >
          {/*
          The darker body, and the only part that is arrow-shaped rather than
          box-shaped. It is a fixed size pinned to the tip and fades out as the
          shape opens, because there is nothing for it to become — the card's
          interior is a picture or a word.

          A black tint in both themes: "darker" only means one thing, and this
          composites over the tint rather than replacing it, so lightening it in
          dark mode would come out lighter than its surround.
        */}
          <motion.svg
            width={ARROW_BOX.width}
            height={ARROW_BOX.height}
            viewBox={`0 0 ${ARROW_BOX.width} ${ARROW_BOX.height}`}
            className="absolute top-0 left-0 block"
            aria-hidden="true"
            focusable="false"
            animate={{ opacity: isArrow ? 1 : 0 }}
            transition={isArrow ? CONTENTS : CONTENTS_OUT}
          >
            <path d={ARROW_INNER} fill="hsl(var(--cursor-core))" />
          </motion.svg>

          {/* Sized to the box rather than fixed, so the picture grows with the
            card instead of popping in at full size once the morph finishes. */}
          <motion.div
            className="flex h-full w-full flex-col items-center overflow-hidden rounded-[8px]"
            animate={{ opacity: isPreview ? 1 : 0 }}
            transition={isPreview ? CONTENTS : CONTENTS_OUT}
          >
            {src && (
              <img
                key={src}
                src={src}
                onError={() => {
                  if (destination) setSrc(null);
                }}
                alt=""
                className="min-h-0 w-full flex-1 rounded-[8px] bg-white object-cover"
              />
            )}
            {destination && (
              <span
                ref={captionRef}
                className="flex w-max max-w-[min(16rem,80vw)] shrink-0 items-center gap-1 px-2 py-1 text-[13px] leading-[18px] font-medium text-foreground"
              >
                <span className="[overflow-wrap:anywhere]">{destination}</span>
                <IconArrowUpRight
                  size={14}
                  stroke={1.8}
                  className="shrink-0 opacity-70"
                />
              </span>
            )}
          </motion.div>

          <motion.span
            className="type-body-xs absolute inset-0 flex items-center justify-center gap-1.5 px-2.5 py-1 whitespace-nowrap text-foreground"
            animate={{ opacity: isLabel ? 1 : 0 }}
            transition={isLabel ? CONTENTS : CONTENTS_OUT}
          >
            {label.active && (
              <span
                className="size-2 shrink-0 rounded-pill"
                style={{ background: 'var(--cursor-tint, rgb(22,191,94))' }}
              />
            )}
            {label.text}
          </motion.span>
        </motion.div>

        <CursorHint
          active={isHint}
          text={label.text}
          width={pill.width}
          height={pill.height}
        />
        <span
          ref={ghost}
          aria-hidden="true"
          className="type-body-xs pointer-events-none invisible absolute top-0 left-0 flex items-center gap-1.5 px-2.5 py-1 whitespace-nowrap"
        >
          {label.active && <span className="size-2 shrink-0" />}
          {label.text}
        </span>
      </motion.div>
    </div>
  );
}
