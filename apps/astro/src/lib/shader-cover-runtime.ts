import {
  clock,
  type Effect,
  effect,
  type FrameLoopHandle,
  frameLoop,
  type Gpu,
  init,
  type ShaderSource,
  type Surface,
  surface,
} from 'vgpu';
import { onTouchScroll } from '~/lib/touch-scroll';

/**
 * Drives every live shader cover on the page from one device and one loop.
 *
 * A WebGPU device per cover would work and is what mounting each canvas
 * independently gives you, but four prints on the work canvas would then hold
 * four devices, four swap chains, and four animation loops for four small
 * pictures. One device, one `requestAnimationFrame`, and one command buffer
 * per frame keeps the cost proportional to what is actually being drawn.
 *
 * Nothing here decides whether a cover *should* run — WebGPU support, reduced
 * motion, and visibility are the component's call, which is why
 * `registerShaderCover` expects a canvas that is already on screen.
 */

interface Cover {
  readonly surface: Surface;
  readonly pass: Effect;
  /** Set by the component: a cover outside the viewport is not drawn. */
  visible: boolean;
  /**
   * The canvas holds no frame of the current size yet: it is new, or it was
   * just resized, which clears it. A stale cover draws once whatever else is
   * going on, so a canvas is never shown empty.
   */
  stale: boolean;
  /**
   * Shader time of this cover. It starts at the poster's moment, so the live
   * canvas fades in over the very frame the poster froze, and it only runs
   * while the cover is on screen and animating, so it resumes where it was
   * left instead of jumping ahead.
   */
  time: number;
}

/** Ambient art, not a game. Half rate is invisible here and costs half. */
const FRAME_RATE = 30;

/*
  A phone GPU that shades three covers while it composites a fling drops
  about a quarter of the fling's frames; with the covers still it drops almost
  none. So the covers hold their frame while a finger scrolls the page, and
  the clock holds with them: they pick up the same motion where they left it,
  never a jump ahead. The eye is on content in flight, where a slow ambient
  drift cannot be seen anyway.
*/

const covers = new Set<Cover>();
let gpuPromise: Promise<Gpu> | undefined;
let device: Gpu | undefined;
let loop: FrameLoopHandle | undefined;
let scrolling = false;
let watchingScroll = false;

/**
 * Whether this browser can run a live cover at all.
 *
 * Callers must check this before `register`: everything downstream assumes a
 * poster is already on screen, and a browser without WebGPU should keep it.
 */
export function supportsShaderCovers(): boolean {
  return typeof navigator !== 'undefined' && 'gpu' in navigator;
}

function wanted(cover: Cover) {
  return cover.stale || (cover.visible && !scrolling);
}

/**
 * Runs the loop only while some cover has a frame to draw. A stopped loop
 * costs nothing, where a running one with every cover hidden still spends a
 * frame callback and an empty submit thirty times a second.
 */
function schedule() {
  const run = [...covers].some(wanted);
  if (run && !loop && device) startLoop(device);
  else if (!run && loop) {
    loop.stop();
    loop = undefined;
  }
}

function startLoop(gpu: Gpu) {
  const time = clock(gpu);
  // The first tick's delta measures the whole time the loop was stopped,
  // which no cover was showing.
  let resumed = true;
  loop = frameLoop(
    gpu,
    (frame) => {
      const step = resumed || scrolling ? 0 : time.deltaTime;
      resumed = false;
      for (const cover of covers) {
        if (!wanted(cover)) continue;
        // A frame drawn only to refill a canvas shows the moment it held.
        if (!cover.stale && cover.visible) cover.time += step;
        cover.stale = false;
        cover.pass.set({ params: { time: cover.time } });
        frame.pass(cover.surface, cover.pass);
      }
      // A frame drawn only to fill a stale canvas may leave nothing to run.
      queueMicrotask(schedule);
    },
    { fps: FRAME_RATE },
  );
}

function watchScroll() {
  if (watchingScroll) return;
  watchingScroll = true;
  onTouchScroll((now) => {
    scrolling = now;
    schedule();
  });
}

/**
 * Starts drawing `source` into `canvas`. Returns a handle whose `dispose`
 * releases the surface and, once the last cover is gone, the device itself.
 *
 * The cover starts hidden: the component reports what it can see through
 * `setVisible`. Its first frame is drawn on the next tick whether it is
 * visible or not, so the canvas has a picture by the time a caller fades it
 * in.
 */
export async function registerShaderCover(
  canvas: HTMLCanvasElement,
  source: ShaderSource,
  label: string,
  /** The shader time the cover's poster was rendered at. */
  posterTime: number,
): Promise<{ dispose: () => void; setVisible: (visible: boolean) => void }> {
  gpuPromise ??= init();
  const gpu = await gpuPromise;
  device = gpu;
  watchScroll();

  const canvasSurface = surface(gpu, canvas, {
    label,
    // Two device pixels per CSS pixel is the ceiling worth paying for here.
    // The prints are small and the art is hairlines, which alias badly at 1.
    dpr: [1, 2],
  });

  const cover: Cover = {
    surface: canvasSurface,
    pass: effect(gpu, source, {
      label,
      set: {
        params: {
          time: posterTime,
          aspect: canvasSurface.size[0] / canvasSurface.size[1],
          pixel: 1 / canvasSurface.size[1],
        },
      },
    }),
    visible: false,
    stale: true,
    time: posterTime,
  };

  // Aspect and pixel size are size-class values: they change when the print
  // is resized and at no other time, so they stay out of the frame loop.
  canvasSurface.onResize(({ width, height }) => {
    cover.pass.set({ params: { aspect: width / height, pixel: 1 / height } });
    cover.stale = true;
    schedule();
  });

  // Pre-warm the pipeline for the format this surface presents. Compiling
  // against the surface itself is not allowed outside a frame, and a signature
  // is all the compiler needs — without this the pipeline is built inside the
  // first `frame.pass`, which is when the browser is busiest.
  await cover.pass.compile({ colors: [canvasSurface.format] });

  covers.add(cover);
  schedule();

  return {
    setVisible(visible) {
      if (cover.visible === visible) return;
      cover.visible = visible;
      schedule();
    },
    dispose() {
      covers.delete(cover);
      canvasSurface.dispose();
      // The loop stops with the last cover, but the device stays for the life
      // of the page. Tearing it down here would race every registration still
      // in flight for another cover — and on a client-side navigation the next
      // page's covers would only have to pay for a new one.
      schedule();
    },
  };
}
