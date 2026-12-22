# CivilBook v4.7 — 토목시공기술사 인터랙티브 학습 스튜디오

## v4.7 핵심 업데이트 (2026-12-22)

### 1. 전체 사이트 서버단 PIN 잠금 게이트 (무단 열람·스크래핑 원천 차단)
- **`wrangler.jsonc` (`run_worker_first: true`)**: Cloudflare Workers가 모든 정적 파일(`index.html`, `chapters/*.html`, `data/*.js`, `assets/*`) 요청을 **정적 자산 서빙보다 먼저** 가로채 인증을 검사합니다.
- **`worker.js` 서버단 엣지 인증**:
  - 미인증 상태로 HTML 페이지 접속 시 HTTP `401`과 함께 **CivilBook PIN 잠금 화면**만 표시하며, 실제 페이지·목차·데이터는 일절 내려주지 않습니다.
  - 미인증 상태로 `/data/bank.js`, `/data/archive.js`, `/data/concepts.js` 등 데이터 파일을 직접 호출(크롤링·스크래핑)해도 HTTP `401` JSON 응답으로 완전 차단됩니다.
  - 기존 Cloudflare Worker Secret(`SYNC_PIN` 또는 `GAS_SYNC_URL`)을 그대로 활용해 별도 설정 없이 기존 PIN 번호로 즉시 잠금 해제됩니다.
  - 인증 성공 시 `HMAC-SHA256` 서명된 `HttpOnly · Secure · SameSite=Lax` 세션 쿠키(`civil_pe_auth`)가 발급됩니다(30일 유지 선택 가능).
  - `/robots.txt` (`Disallow: /`) 및 모든 응답에 `X-Robots-Tag: noindex, nofollow, noarchive, nosnippet`, `Cache-Control: private, no-store` 헤더를 적용해 검색엔진 색인 및 공용 캐시를 차단합니다.
- **상단바 즉시 잠금 버튼 (`assets/book-shell.js`)**: 상단 우측 자물쇠 아이콘 클릭 시 `/api/auth/logout`을 호출해 공용·사무실 PC에서 즉시 잠금 화면으로 전환할 수 있습니다.

### 2. 보안 완성 체크리스트 (GitHub 저장소 비공개 전환 권장)
- Cloudflare Workers 배포 URL(`civil-pe.chulsung80.workers.dev`)은 `v4.7` 배포 즉시 PIN으로 완전 잠깁니다.
- 만약 GitHub 저장소(`momoworker/civil-pe`)가 **Public(공개)** 상태라면 저장소 코드 자체를 볼 수 있으므로, GitHub 저장소 설정에서 **Private(비공개)**로 전환해 두시면 완벽히 차단됩니다(Cloudflare Workers 자동 배포는 Private 저장소에서도 정상 작동합니다).

## 누적 데이터 현황 (v4.7 기준)
- 기출문제 은행: 2,418문항 (제63~140회 · 02장 수기답안 자동 매칭 1,217문항 + 내 수기답안 직접 첨부 지원)
- 수기답안 아카이브: 104건 (구글 드라이브 직링크 원본 65종: PDF 57종 + JPG 8종)
- 통합 검색 인덱스: 537건
- 개념 129주제 · 웹 서브노트 188건 · NET 777건 · 유튜브 195편 · 개정 피드 31건 · 트렌드 28건 · CSI 39,305건
