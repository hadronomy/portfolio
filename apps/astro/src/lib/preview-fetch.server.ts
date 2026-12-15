import { lookup } from 'node:dns';
import http from 'node:http';
import https from 'node:https';
import { isIP, type LookupFunction } from 'node:net';
import ipaddr from 'ipaddr.js';

// Check the addresses used by the socket. Resolving once before a separate
// fetch would let a second DNS answer change the destination.
const publicLookup: LookupFunction = (hostname, options, done) => {
  lookup(hostname, { ...options, all: true }, (error, records) => {
    if (error) return done(error, '');
    const allowed = records.filter(
      ({ address }) => ipaddr.process(address).range() === 'unicast',
    );
    if (!allowed.length) return done(new Error('No public address'), '');
    if (options.all) return done(null, allowed);
    done(null, allowed[0].address, allowed[0].family);
  });
};

export function allowedPreviewUrl(url: URL) {
  return (
    (url.protocol === 'https:' || url.protocol === 'http:') &&
    !url.username &&
    !url.password &&
    !url.port &&
    !isIP(url.hostname.replace(/^\[|\]$/g, '')) &&
    url.hostname.includes('.') &&
    !url.hostname.endsWith('.local')
  );
}

function request(url: URL, signal: AbortSignal) {
  const client = url.protocol === 'https:' ? https : http;
  return new Promise<http.IncomingMessage>((resolve, reject) => {
    client
      .get(
        url,
        {
          signal,
          agent: false,
          lookup: publicLookup,
          headers: {
            'User-Agent': 'Hadronomy-LinkPreview/1.0 (+https://hadronomy.com/)',
          },
        },
        resolve,
      )
      .on('error', reject);
  });
}

export async function fetchPreview(url: URL, signal: AbortSignal) {
  for (let hop = 0; hop <= 3; hop++) {
    if (!allowedPreviewUrl(url)) throw new Error('Unsupported preview address');
    const response = await request(url, signal);
    const status = response.statusCode ?? 0;
    const { location } = response.headers;
    if (location && [301, 302, 303, 307, 308].includes(status)) {
      response.destroy();
      url = new URL(location, url);
      continue;
    }
    if (status !== 200) {
      response.destroy();
      throw new Error(`HTTP ${status}`);
    }
    return { url, response };
  }
  throw new Error('Too many redirects');
}
