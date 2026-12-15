import { previewPaths, source } from '~/lib/work-images.server';

export const prerender = true;
export const getStaticPaths = previewPaths;

export async function GET({
  props,
}: {
  props: { src: string; width: number };
}) {
  const data = await source(props.src)
    .resize(props.width)
    .webp({ quality: 82 })
    .toBuffer();
  return new Response(new Uint8Array(data), {
    headers: { 'Content-Type': 'image/webp' },
  });
}
