import { getImage } from 'astro:assets';
import source from 'virtual:portrait.png';

// The preload and the portrait must advertise the same candidates. Otherwise
// a high-density screen can fetch the default image before choosing a larger one.
export const portrait = await getImage({
  src: source,
  width: 64,
  height: 64,
  densities: [1, 2, 3],
  format: 'webp',
  quality: 82,
  priority: true,
});
