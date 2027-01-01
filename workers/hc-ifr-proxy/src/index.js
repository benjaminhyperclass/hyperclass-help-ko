// hc-ifr-proxy — 교차 출처 iframe 앱을 app.hyperclass.ai 출처로 중계하는 PoC Worker (2026-11-06)
// 라우트: app.hyperclass.ai/__ifr/*  ·  app.hyperclass.ai/assets/*
// 설계: docs/research/iframe-proxy-2026-11-06.md
// 원칙: 이 Worker는 기존 화면에 닿지 않는다(두 경로 모두 메인 앱이 쓰지 않음 — 2026-11-06 실측).
// v0.2.0(2026-11-07): /assets/* 대체 순서(다른 앱 → 원래 출처). 부모 쪽 주소 바꾸기는 로더 v4.21.14(캐너리)가 한다.
// v0.3.0(2026-11-07): 해시 이름 정적 파일 브라우저 캐시 1년(Worker 호출 수 절감) — 아래 HASHED.
// v0.4.0(2026-11-08): AI 스튜디오(leadgen-vibe-ai-builder) 앱 키 vibe 추가.
// v0.5.0(2026-11-13): 폼·설문·퀴즈 빌더(leadgen-apps-form-survey-builder) 앱 키 fsb 추가(벤자민 '응 너가생각한대로' — 폼 빌더 먼저).
//       부모 쪽 주소 바꾸기는 벤자민 브라우저 수동 주입(PoC) → 통과 시 한글팩 로더 캐너리로 편입.
// v0.6.0(2026-11-26): 잠재고객 발굴(prod.analyzemy.business) 앱 키 pro 추가(벤자민 '조사만하고 번역하기로했던거 계속 진행해줘').
//       이 앱의 정적 파일은 HTML 안에서 전체 주소(https://prod.analyzemy.business/<배포번호>/assets/…)로 불러
//       중계가 필요 없다(CORS 허용 실측) → HTML 문서만 중계. /assets/* 대체 순서(ASSET_APPS)에는 넣지 않는다.
// v0.7.0(2026-12-03): 설정 → 이메일 서비스(전용 도메인·도메인 구성·SMTP·블랙리스트 등, ghl-isv-app-prod) 앱 키 isv 추가
//       (벤자민 캡처 '이메일 서비스 → 도메인 구성' 영어). 루트 /assets/ 를 쓰고 없는 파일은 진짜 404(실측) → ASSET_APPS 끝에 넣는다.
// v0.8.0(2026-12-03): 마케팅 → 제휴 관리자(client-app-affiliate-manager) 앱 키 afm 추가 — 루트 /assets/, 없는 파일 404(실측).
// v0.10.0(2026-12-16): 모바일 앱(mobile-whitelabel-customizer, Flutter) mwc — 대시보드에서 배포, 저장소는 2026-12-25 맞춤. <base href> 를 접두어로 바꿔 루트 /assets/ 를 쓰지 않음.
// v0.11.0(2027-01-01): 크리에이터 스튜디오(leadgen-creator-studio-prod) 앱 키 cs 추가 — 루트 /assets/, 없는 파일 404(실측).
// v0.9.0(2026-12-04): 설정 → 캘린더(calendar-app) cal, 설정 → 대화 제공업체(client-app-crm-conversations) conv 추가 — 둘 다 루트 /assets/, 없는 파일 404(실측).
const APPS = {
  wf: 'https://client-app-automation-workflows.leadconnectorhq.com',
  crm: 'https://client-app-crm-settings.leadconnectorhq.com',
  vibe: 'https://leadgen-vibe-ai-builder.leadconnectorhq.com', // v0.4.0(2026-11-08): AI 스튜디오(벤자민 제보)
  fsb: 'https://leadgen-apps-form-survey-builder.leadconnectorhq.com', // v0.5.0(2026-11-13): 폼·설문·퀴즈 빌더
  pro: 'https://prod.analyzemy.business', // v0.6.0(2026-11-26): 잠재고객 발굴 — HTML 문서만(정적 파일은 원래 주소)
  isv: 'https://ghl-isv-app-prod.leadconnectorhq.com', // v0.7.0(2026-12-03): 설정 → 이메일 서비스
  afm: 'https://client-app-affiliate-manager.leadconnectorhq.com', // v0.8.0(2026-12-03): 마케팅 → 제휴 관리자
  cal: 'https://calendar-app.leadconnectorhq.com', // v0.9.0(2026-12-04): 설정 → 캘린더
  conv: 'https://client-app-crm-conversations.leadconnectorhq.com', // v0.9.0(2026-12-04): 설정 → 대화 제공업체
  mwc: 'https://mobile-whitelabel-customizer.leadconnectorhq.com', // v0.10.0(2026-12-16 대시보드 배포, 저장소 반영 2026-12-25): 모바일 앱(Flutter)
  cs: 'https://leadgen-creator-studio-prod.leadconnectorhq.com', // v0.11.0(2027-01-01): 크리에이터 스튜디오
};
const ASSET_APPS = ['wf', 'crm', 'vibe', 'fsb', 'isv', 'afm', 'cal', 'conv', 'cs']; // /assets/* 대체 순서 대상(루트 /assets/ 를 쓰는 앱만)
const OFF = false; // 즉시 끄기: true 로 바꾸고 배포하면 모든 요청 404

// v0.3.0(2026-11-07): 이름에 내용 해시가 붙은 정적 파일은 브라우저가 1년 동안 다시 묻지 않게 한다(immutable).
// 이유: 무료 한도는 'Worker 호출 수'(하루 10만)다. 원래 출처는 4시간(max-age=14400, 워크플로우·폼 빌더)이나
// no-store(페이지 빌더 5MB 번들)로 주어, 4시간마다(페이지 빌더는 열 때마다) 같은 파일 수백 건이 다시 Worker 를 탄다.
// 실측(2026-11-07 워크플로우 목록): 처음 열 때 207건, 캐시가 살아 있으면 1건(HTML 문서만).
// 해시가 붙은 이름은 내용이 바뀌면 이름도 바뀌므로(GHL 새 배포 = 새 파일 이름) 오래 둬도 낡은 코드를 쓰지 않는다.
// 해시로 보기 어려운 이름·HTML·200 이 아닌 응답은 원래 헤더 그대로.
const HASHED = /\/assets\/[^/]*[.-]([A-Za-z0-9_]{8,})\.(?:m?js|css|woff2?|ttf|otf|svg|png|jpe?g|webp|gif)$/;
function isHashed(pathname) {
  const m = pathname.match(HASHED);
  if (!m) return false;
  const h = m[1];
  return /\d/.test(h) || (/[a-z]/.test(h) && /[A-Z]/.test(h)); // 'workflows' 같은 보통 단어는 해시로 보지 않는다
}

function pickAppForAssets(req) {
  // /assets/* 는 iframe 앱 번들의 CSS 미리 불러오기가 루트 경로로 오는 경우. 문서 경로로 앱을 고른다.
  const ref = req.headers.get('referer') || '';
  // v0.7.0: 이메일 서비스 iframe 은 부트가 /__ifr/isv 를 지워 /location/<id>/settings/smtp_service/… 꼴(에이전시는 /settings/email_services/…)
  if (/\/marketing\/affiliate-manager(?:\/|$|\?)|\/__ifr\/afm\//.test(ref)) return 'afm'; // v0.8.0
  if (/\/calendars(?:\/|$|\?)|\/__ifr\/cal\//.test(ref)) return 'cal'; // v0.9.0 — 설정 → 캘린더 외 캘린더 화면도
  if (/\/settings\/conversation_providers(?:\/|$|\?)|\/__ifr\/conv\//.test(ref)) return 'conv'; // v0.9.0
  if (/\/settings\/(?:smtp_service|email_services)(?:\/|$|\?)|\/__ifr\/isv\//.test(ref)) return 'isv';
  if (/\/creator-studio(?:\/|$|\?)|\/__ifr\/cs\//.test(ref)) return 'cs'; // v0.11.0
  if (/\/settings\//.test(ref)) return 'crm';
  if (/\/vibe(\/|$|\?)|\/__ifr\/vibe\//.test(ref)) return 'vibe';
  // 빌더 iframe 은 Worker 부트가 주소에서 /__ifr/fsb 를 지워 /form-builder-v2/<id> 꼴이 된다(설문·퀴즈도 같은 꼴)
  if (/\/(?:form|survey|quiz)-builder(?:-v2)?\/|\/__ifr\/fsb\//.test(ref)) return 'fsb';
  return 'wf';
}

async function relay(req, key, rest, url) {
  const upstream = new URL(rest + url.search, APPS[key]);
  const headers = new Headers(req.headers);
  headers.delete('cookie'); // 메인 앱 쿠키를 다른 출처로 보내지 않는다
  const init = { method: req.method, headers, redirect: 'manual' };
  if (!['GET', 'HEAD'].includes(req.method)) init.body = req.body;
  const res = await fetch(upstream.toString(), init);
  const ct = res.headers.get('content-type') || '';
  const out = new Headers(res.headers);
  out.set('x-hc-ifr', key);
  out.delete('set-cookie'); // 다른 출처의 쿠키를 app.hyperclass.ai 에 심지 않는다
  if (ct.includes('text/html')) {
    const prefix = '/__ifr/' + key;
    let html = await res.text();
    html = html.replace(/(src|href)="\/(?!\/)/g, '$1="' + prefix + '/');
    const boot = '<script>(function(){var p=' + JSON.stringify(prefix) + ';var l=location;' +
      'if(l.pathname.indexOf(p)===0){history.replaceState(history.state,"",(l.pathname.slice(p.length)||"/")+l.search+l.hash);}' +
      'window.__hcIfr={app:' + JSON.stringify(key) + ',prefix:p,v:"0.1.0"};})();</script>';
    html = html.replace(/<head([^>]*)>/i, '<head$1>' + boot);
    out.delete('content-length');
    out.delete('content-security-policy');
    out.delete('x-frame-options');
    out.set('cache-control', 'no-store');
    return new Response(html, { status: res.status, headers: out });
  }
  if (res.status === 200 && isHashed(upstream.pathname)) {
    out.set('cache-control', 'public, max-age=31536000, immutable');
    out.delete('expires');
    out.delete('pragma');
  }
  return new Response(res.body, { status: res.status, headers: out });
}

// /assets/* — Referer 로 고른 앱 → 없으면(404) 다른 앱 → 어디에도 없으면 원래 출처로 그대로(2026-11-07).
// CSS 안 url() 처럼 Referer 가 CSS 파일이라 앱을 잘못 고르는 경우와, 메인 앱이 나중에 /assets/ 를 쓰게 되는 경우를 함께 막는다.
// 두 앱 모두 없는 파일엔 진짜 404 를 준다(SPA 대체 200 아님 — 2026-11-07 실측).
async function relayAssets(req, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return fetch(req);
  const first = pickAppForAssets(req);
  const order = [first].concat(ASSET_APPS.filter((k) => k !== first));
  for (const k of order) {
    const res = await relay(req, k, url.pathname, url);
    if (res.status !== 404) return res;
  }
  return fetch(req);
}

export default {
  async fetch(req) {
    const url = new URL(req.url);
    if (OFF) return new Response('off', { status: 404 });
    const m = url.pathname.match(/^\/__ifr\/([a-z]+)(\/.*)?$/);
    if (m && APPS[m[1]]) return relay(req, m[1], m[2] || '/', url);
    if (url.pathname.startsWith('/assets/')) return relayAssets(req, url);
    return new Response('not found', { status: 404 });
  },
};
