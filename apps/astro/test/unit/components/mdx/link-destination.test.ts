import { expect, test } from 'vitest';
import { linkDestination } from '~/components/mdx/link-destination';

const page = new URL('http://localhost:4321/blog/typography/');

test.each([
  ['../', 'Writing'],
  ['https://hadronomy.com/blog/', 'Writing'],
  ['/', 'Home'],
  ['#lists', '/blog/typography#lists'],
  ['/projects/canary/?from=article', '/projects/canary'],
])('resolves %s inside the portfolio', (href, label) => {
  expect(linkDestination(href, page)).toEqual({ external: false, label });
});

test('the external label is the actual host, without credentials or query values', () => {
  const href = '//hadronomy.com@other.example/path?q=sensitive#section';
  expect(linkDestination(href, page)).toEqual({
    external: true,
    label: 'other.example',
    href: new URL(href, page).href,
  });
});

test.each([
  'mailto:hello@example.com',
  'tel:+1234',
  'http://[',
])('leaves %s to the browser', (href) => {
  expect(linkDestination(href, page)).toBeUndefined();
});
