/* 하이퍼클래스 앱 메뉴 다듬기(hyperclass-launch 저장소 public/app-ui/app.js) 불러오기.
 * 부트스트랩(js/hc-bootstrap.js)이 포인터 loader.files 로 이 파일을 주입하면, launch 서버의 app-ui/app.js 를 한 번만 붙인다.
 * 지금 보는 고객 계정 id(loc)를 같이 보낸다 → launch 서버가 기존 회원 계정이면 빈 스크립트를 준다(운영 중인 회원 화면은 바꾸지 않음).
 * app.js 는 새 메뉴(.switchyard-*) 계정에서만 움직이고 이 저장소의 로더·사전·어댑터와 겹치지 않는다
 * (클래스 접두사 hc-ask·hc-pop·hc-guide·hc-anch·hc-hint·hc-hide).
 * 끄기 = 포인터 loader.files 에서 이 줄을 빼면 다음 로드부터 안 실린다. */
(function () {
  if (window.__hcLaunchUi) return;
  var m = /\/location\/([A-Za-z0-9]{8,40})(?:\/|$)/.exec(location.pathname);
  if (!m) return; // 고객 계정 화면이 아니면(본사 화면·로그인) 싣지 않음
  window.__hcLaunchUi = 1;
  var s = document.createElement('script');
  s.src = 'https://launch.hyperclass.ai/app-ui/app.js?loc=' + m[1];
  s.defer = true;
  s.setAttribute('data-hc', 'launch-ui');
  (document.head || document.documentElement).appendChild(s);
})();
