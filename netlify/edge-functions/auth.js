// Penjaga akses (HTTP Basic). Tetapkan SITE_PASSWORD (dan pilihan SITE_USER, lalai "lg") di Netlify.
// Jika SITE_PASSWORD tiada, tapak ditutup.
const enc = new TextEncoder();
async function same(a, b) {
  const [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest('SHA-256', enc.encode(s))));
  const u = new Uint8Array(x), v = new Uint8Array(y); let d = 0;
  for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i];
  return d === 0;
}
export default async (request, context) => {
  const deny = (status, msg) => new Response(msg, { status, headers: { 'WWW-Authenticate': 'Basic realm="LG Subscribe (dalaman)", charset="UTF-8"', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } });
  const pw = Netlify.env.get('SITE_PASSWORD');
  if (!pw) return new Response('Tapak ditutup: SITE_PASSWORD belum ditetapkan.', { status: 503, headers: { 'Cache-Control': 'no-store' } });
  const h = request.headers.get('Authorization') || '';
  if (!h.startsWith('Basic ')) return deny(401, 'Perlu log masuk');
  let user = '', pass = '';
  try { const s = atob(h.slice(6)); const i = s.indexOf(':'); user = s.slice(0, i); pass = s.slice(i + 1); } catch (e) { return deny(401, 'Perlu log masuk'); }
  const okU = await same(user, Netlify.env.get('SITE_USER') || 'lg'), okP = await same(pass, pw);
  if (!(okU && okP)) return deny(401, 'Log masuk salah');
  const res = await context.next();
  res.headers.set('Cache-Control', 'private, no-store');
  res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return res;
};
