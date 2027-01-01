// hc-ifr-proxy 단위 시험 — fetch 를 가짜로 바꿔 외부 호출 0. 실행: node workers/hc-ifr-proxy/test/run.mjs
import worker from '../src/index.js';
let ok = 0, bad = 0; const chk = (c, m) => { if (c) ok++; else { bad++; console.log('  ✗ ' + m); } };
const calls = [];
const have = { cs: new Set(['/assets/index-CsTest123.js', '/']), wf: new Set(['/assets/wf-a.js', '/v2/x', '/assets/index-V8vU7Pxn.js', '/assets/index.976028e2.js', '/assets/automation-workflows.js']), crm: new Set(['/assets/crm-b.css']), vibe: new Set(['/assets/vibe-c.js']), pro: new Set([]), fsb: new Set(['/assets/index-926c79d3.js', '/form-builder-v2/F1']), isv: new Set(['/assets/main.c2f96e5a.js', '/location/L1/settings/smtp_service/dedicated-domains']), afm: new Set(['/assets/index.0f730ea4.js', '/v2/location/L1/marketing/affiliate-manager']), cal: new Set(['/assets/index.cal11111.js', '/v2/location/L1/settings/calendars']), conv: new Set(['/assets/index.conv2222.js', '/v2/location/L1/settings/conversation_providers']) };
globalThis.fetch = async (input, init) => {
  const u = new URL(typeof input === 'string' ? input : input.url);
  calls.push(u.host + u.pathname);
  if (u.host === 'app.hyperclass.ai') return new Response('origin', { status: 200, headers: { 'x-origin': '1' } });
  const k = u.host.startsWith('client-app-automation-workflows') ? 'wf' : u.host.startsWith('client-app-crm-settings') ? 'crm' : u.host.startsWith('leadgen-vibe-ai-builder') ? 'vibe' : u.host.startsWith('leadgen-apps-form-survey-builder') ? 'fsb' : u.host === 'prod.analyzemy.business' ? 'pro' : u.host.startsWith('ghl-isv-app-prod') ? 'isv' : u.host.startsWith('client-app-affiliate-manager') ? 'afm' : u.host.startsWith('calendar-app') ? 'cal' : u.host.startsWith('client-app-crm-conversations') ? 'conv' : u.host.startsWith('leadgen-creator-studio-prod') ? 'cs' : null;
  if (k === 'pro' && u.pathname === '/') return new Response('<!doctype html><html><head><script type="module" src="https://prod.analyzemy.business/165/assets/js/index-X1b165.js"></script></head><body><div id="app"></div></body></html>', { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  if (!k) throw new Error('unexpected host ' + u.host);
  if (u.pathname === '/v2/x') return new Response('<html><head><title>t</title></head><body><script src="/assets/wf-a.js"></script><a href="//cdn.example/x">x</a></body></html>', { status: 200, headers: { 'content-type': 'text/html', 'set-cookie': 'a=1', 'content-security-policy': "default-src 'self'", 'x-frame-options': 'DENY' } });
  if (have[k].has(u.pathname)) return new Response('asset:' + k, { status: 200, headers: { 'content-type': 'text/javascript', 'cache-control': u.pathname.includes('976028e2') ? 'no-store, max-age=0' : 'public, max-age=14400', pragma: 'no-cache' } });
  return new Response('<h1>404</h1>', { status: 404, headers: { 'content-type': 'text/html' } });
};
const R = (p, h = {}, m = 'GET') => new Request('https://app.hyperclass.ai' + p, { method: m, headers: h });

let r = await worker.fetch(R('/__ifr/wf/v2/x?q=1', { cookie: 'sess=1' }));
let t = await r.text();
chk(r.status === 200 && r.headers.get('x-hc-ifr') === 'wf', 'html relay status/header');
chk(t.includes('src="/__ifr/wf/assets/wf-a.js"') && t.includes('href="//cdn.example/x"'), 'html rewrite (root-relative only)');
chk(t.includes('window.__hcIfr={app:"wf"') && t.indexOf('__hcIfr') < t.indexOf('<title>'), 'boot injected first in head');
chk(!r.headers.get('set-cookie') && !r.headers.get('content-security-policy') && !r.headers.get('x-frame-options'), 'headers stripped');

calls.length = 0; r = await worker.fetch(R('/assets/crm-b.css', { referer: 'https://app.hyperclass.ai/v2/location/L/settings/company' }));
chk((await r.text()) === 'asset:crm' && calls.length === 1, 'assets: referer crm hit first');
calls.length = 0; r = await worker.fetch(R('/assets/crm-b.css', { referer: 'https://app.hyperclass.ai/assets/some.css' }));
chk((await r.text()) === 'asset:crm' && calls.length === 2, 'assets: wrong guess → other app');
calls.length = 0; r = await worker.fetch(R('/assets/main-app.js'));
chk((await r.text()) === 'origin' && r.headers.get('x-origin') === '1' && calls.length === 10, 'assets: none → origin passthrough');
calls.length = 0; r = await worker.fetch(R('/assets/vibe-c.js', { referer: 'https://app.hyperclass.ai/__ifr/vibe/v2/location/L/vibe' }));
chk((await r.text()) === 'asset:vibe' && calls.length === 1, 'assets: referer vibe hit first (v0.4.0)');
calls.length = 0; r = await worker.fetch(R('/assets/x.js', {}, 'POST'));
chk((await r.text()) === 'origin' && calls.length === 1, 'assets: non-GET → origin');
r = await worker.fetch(R('/__ifr/zzz/v2/x'));
chk(r.status === 404, 'unknown app key → 404');
r = await worker.fetch(R('/__ifr/wf/assets/index-V8vU7Pxn.js'));
chk(r.headers.get('cache-control') === 'public, max-age=31536000, immutable' && !r.headers.get('pragma'), 'hashed (base64url) → immutable');
r = await worker.fetch(R('/__ifr/wf/assets/index.976028e2.js'));
chk(r.headers.get('cache-control') === 'public, max-age=31536000, immutable', 'hashed (hex, origin no-store) → immutable');
r = await worker.fetch(R('/__ifr/wf/assets/automation-workflows.js'));
chk(r.headers.get('cache-control') === 'public, max-age=14400', 'plain word name → original header');
r = await worker.fetch(R('/__ifr/wf/assets/missing-AbCd1234.js'));
chk(r.status === 404 && r.headers.get('cache-control') !== 'public, max-age=31536000, immutable', '404 never immutable');
r = await worker.fetch(R('/__ifr/wf/v2/x'));
chk(r.headers.get('cache-control') === 'no-store', 'html stays no-store');
calls.length = 0; r = await worker.fetch(R('/assets/index-926c79d3.js', { referer: 'https://app.hyperclass.ai/form-builder-v2/F1' }));
chk((await r.text()) === 'asset:fsb' && calls.length === 1, 'assets: referer form builder → fsb first (v0.5.0)');
calls.length = 0; r = await worker.fetch(R('/assets/index-926c79d3.js', { referer: 'https://app.hyperclass.ai/survey-builder-v2/S1' }));
chk((await r.text()) === 'asset:fsb' && calls.length === 1, 'assets: referer survey builder → fsb first');
r = await worker.fetch(R('/__ifr/fsb/form-builder-v2/F1'));
chk(r.status === 200 && r.headers.get('x-hc-ifr') === 'fsb', 'fsb relay (v0.5.0)');
calls.length = 0; r = await worker.fetch(R('/assets/main-app.js'));
chk((await r.text()) === 'origin' && calls.length === 10, 'assets: none → origin passthrough (9 apps + origin)');
r = await worker.fetch(R('/__ifr/pro/?locationId=L#/prospecting'));
t = await r.text();
chk(r.status === 200 && r.headers.get('x-hc-ifr') === 'pro' && t.includes('window.__hcIfr={app:"pro"') && t.includes('src="https://prod.analyzemy.business/165/assets/js/index-X1b165.js"'), 'pro relay — HTML only, absolute assets untouched (v0.6.0)');
calls.length = 0; r = await worker.fetch(R('/assets/main-app.js'));
chk(!calls.some((c) => c.startsWith('prod.analyzemy.business')), 'assets fallback never asks pro (v0.6.0)');

// v0.7.0: 이메일 서비스(isv)
calls.length = 0;
r = await worker.fetch(R('/__ifr/isv/location/L1/settings/smtp_service/dedicated-domains'));
chk(r.status === 200 && r.headers.get('x-hc-ifr') === 'isv', 'isv relay (v0.7.0)');
calls.length = 0;
r = await worker.fetch(R('/assets/main.c2f96e5a.js', { referer: 'https://app.hyperclass.ai/location/L1/settings/smtp_service/dedicated-domains' }));
chk((await r.text()) === 'asset:isv' && calls.length === 1, 'assets: referer smtp_service → isv first (v0.7.0)');
calls.length = 0;
r = await worker.fetch(R('/assets/crm-b.css', { referer: 'https://app.hyperclass.ai/location/L1/settings/smtp_service' }));
chk((await r.text()) === 'asset:crm', 'assets: isv miss → falls back to crm');
calls.length = 0;
r = await worker.fetch(R('/assets/main.c2f96e5a.js', { referer: 'https://app.hyperclass.ai/v2/location/L1/automation/workflows' }));
chk((await r.text()) === 'asset:isv', 'assets: other referer → isv reached last');

// v0.8.0: 제휴 관리자(afm)
calls.length = 0;
r = await worker.fetch(R('/__ifr/afm/v2/location/L1/marketing/affiliate-manager'));
chk(r.status === 200 && r.headers.get('x-hc-ifr') === 'afm', 'afm relay (v0.8.0)');
calls.length = 0;
r = await worker.fetch(R('/assets/index.0f730ea4.js', { referer: 'https://app.hyperclass.ai/v2/location/L1/marketing/affiliate-manager' }));
chk((await r.text()) === 'asset:afm' && calls.length === 1, 'assets: referer affiliate-manager → afm first (v0.8.0)');
// v0.9.0: 캘린더(cal)·대화 제공업체(conv)
calls.length = 0;
r = await worker.fetch(R('/__ifr/cal/v2/location/L1/settings/calendars'));
chk(r.status === 200 && r.headers.get('x-hc-ifr') === 'cal', 'cal relay (v0.9.0)');
calls.length = 0;
r = await worker.fetch(R('/assets/index.cal11111.js', { referer: 'https://app.hyperclass.ai/v2/location/L1/settings/calendars/groups' }));
chk((await r.text()) === 'asset:cal' && calls.length === 1, 'assets: referer settings/calendars → cal first, not crm (v0.9.0)');
calls.length = 0;
r = await worker.fetch(R('/__ifr/conv/v2/location/L1/settings/conversation_providers'));
chk(r.status === 200 && r.headers.get('x-hc-ifr') === 'conv', 'conv relay (v0.9.0)');
calls.length = 0;
r = await worker.fetch(R('/assets/index.conv2222.js', { referer: 'https://app.hyperclass.ai/v2/location/L1/settings/conversation_providers' }));
chk((await r.text()) === 'asset:conv' && calls.length === 1, 'assets: referer conversation_providers → conv first (v0.9.0)');
calls.length = 0;
r = await worker.fetch(R('/assets/crm-b.css', { referer: 'https://app.hyperclass.ai/v2/location/L1/settings/calendars' }));
chk((await r.text()) === 'asset:crm', 'assets: cal miss → falls back to crm');
// v0.11.0: 크리에이터 스튜디오(cs)
calls.length = 0;
r = await worker.fetch(R('/__ifr/cs/'));
chk(r.status === 200 && r.headers.get('x-hc-ifr') === 'cs', 'cs relay (v0.11.0)');
calls.length = 0;
r = await worker.fetch(R('/assets/index-CsTest123.js', { referer: 'https://app.hyperclass.ai/v2/location/L1/creator-studio' }));
chk((await r.text()) === 'asset:cs' && calls.length === 1, 'assets: referer creator-studio → cs first (v0.11.0)');
console.log(`케이스 33 · ok 단언 ${ok} · 실패 ${bad}`);
process.exit(bad ? 1 : 0);
