import sharp from 'sharp';
import ico from 'sharp-ico';

const size = 48;
const options = { limitInputPixels: 2048 ** 2 };

function iconFrame(bytes: Buffer) {
  if (bytes.readUInt32LE(0) !== 0x10000) return sharp(bytes, options);

  // The directory can include 16px bitmaps and high-density PNGs in any order.
  if (bytes.readUInt16LE(4) > 32) throw new Error('Too many favicon frames');
  const [frame] = ico.decode(bytes).sort((a, b) => b.width - a.width);
  if (!frame) throw new Error('Empty favicon');
  return frame.type === 'png'
    ? sharp(frame.data, options)
    : sharp(frame.data, {
        raw: { width: frame.width, height: frame.height, channels: 4 },
      });
}

// Some sites ship their mark on a solid square with a wide margin. Remove
// that field only when the entire perimeter agrees on its color.
function removeSolidMargin(pixels: Buffer, width: number, height: number) {
  const corner = pixels.subarray(0, 4);
  if (corner[3] !== 255) return false;
  let contrast = 0;
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < mask.length; i++) {
    const x = i % width;
    const edge =
      x === 0 || x === width - 1 || i < width || i >= mask.length - width;
    const offset = i * 4;
    if (pixels[offset + 3] !== 255) return false;
    const delta = Math.max(
      Math.abs(pixels[offset] - corner[0]),
      Math.abs(pixels[offset + 1] - corner[1]),
      Math.abs(pixels[offset + 2] - corner[2]),
    );
    if (edge && delta > 8) return false;
    mask[i] = delta;
    contrast = Math.max(contrast, delta);
  }
  if (contrast < 64) return false;
  for (let i = 0; i < mask.length; i++) {
    pixels.fill(0, i * 4, i * 4 + 3);
    pixels[i * 4 + 3] = Math.round((255 * mask[i]) / contrast);
  }
  return true;
}

export async function favicon(bytes: Buffer) {
  const icon = iconFrame(bytes);
  const { width, height } = await icon.metadata();
  if (
    Math.min(width, height) < 8 ||
    Math.max(width, height) > 2 * Math.min(width, height)
  )
    throw new Error('Invalid favicon dimensions');

  // SVGs become pixels here. The page never embeds remote markup.
  const { data, info } = await icon
    .resize(144, 144, { fit: 'inside', withoutEnlargement: true })
    .toColourspace('srgb')
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const cropped = removeSolidMargin(data, info.width, info.height);
  // A pale logo on transparent pixels would disappear on the light page.
  // Store dark ink and let the theme invert it for dark pages.
  let ink = 0;
  let coverage = 0;
  for (let i = 0; i < data.length; i += 4) {
    const alpha = data[i + 3];
    coverage += alpha;
    ink += (data[i] * 0.21 + data[i + 1] * 0.72 + data[i + 2] * 0.07) * alpha;
  }
  if (!coverage) throw new Error('Empty favicon');
  const mark = sharp(data, { raw: info });
  if (cropped) mark.trim({ threshold: 12 });
  if (ink > coverage * 128) mark.negate({ alpha: false });
  return mark
    .resize(size, size, { fit: 'contain', background: 'transparent' })
    .webp({ lossless: true })
    .toBuffer();
}
