import { SITE_URL } from '~/consts';

export function linkDestination(href: string | URL, page: URL) {
  if (!URL.canParse(href, page)) return;
  const url = new URL(href, page);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return;
  if (url.origin !== page.origin && url.origin !== SITE_URL) {
    return { external: true as const, label: url.host, href: url.href };
  }

  const path = url.pathname.replace(/\/$/, '') || '/';
  const label = path === '/' ? 'Home' : path === '/blog' ? 'Writing' : path;
  return { external: false as const, label: label + url.hash };
}
