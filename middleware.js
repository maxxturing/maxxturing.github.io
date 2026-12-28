// Vercel Routing Middleware for maxxturing.com. Its one job is the visitor ID
// cookie, mt_vid, which the page script in _partials/analytics.html creates.
// Safari, and every browser on an iPhone, keeps a cookie that page script
// writes for 7 days at most, but one that the site's own server sets for as
// long as it asks. So:
//   - every page renews an mt_vid the browser already has, from the server,
//     for 400 days (the longest Chrome allows);
//   - POST /_vid/ does the same at once, for a page that has just made an ID.
// It never makes an ID itself. That stays with the page script, which makes
// none when the visitor has switched statistics off in Cookie settings, and
// switching off deletes the cookie, so there is then nothing here to renew.
import { next } from '@vercel/functions';

export const config = {
  // Pages only: not photos, styles, scripts or other files.
  matcher: ['/((?!assets/|.*\\.(?:css|js|mjs|png|jpe?g|webp|gif|svg|ico|pdf|mp4|webm|xml|txt|json|webmanifest|woff2?|ttf)$).*)'],
};

const ID = /(?:^|;\s*)mt_vid=([a-z0-9]{8,40})(?=;|$)/;
const cookie = id => `mt_vid=${id}; Max-Age=34560000; Path=/; SameSite=Lax; Secure`;

export default function middleware(request) {
  const id = (request.headers.get('cookie') || '').match(ID)?.[1];
  if (/^\/_vid\/?$/.test(new URL(request.url).pathname)) {
    const headers = { 'cache-control': 'no-store' };
    if (id && request.method === 'POST') headers['set-cookie'] = cookie(id);
    return new Response(null, { status: 204, headers });
  }
  return id ? next({ headers: { 'set-cookie': cookie(id) } }) : undefined;
}
