# CivilBook v3.6 (2026-12-14) — MOMOFORT 동일 방식 구글 드라이브 PIN 동기화 (/api/sync)

## 주요 변경 사항 (v3.5 → v3.6)
1. **MOMOFORT 동일 `/api/sync` 프록시 아키텍처 전환**
   - 브라우저 UI에서 Apps Script 웹앱 URL 입력 칸을 완전히 제거했습니다.
   - 이제 학습 홈페이지 14장에서 **PIN 번호만 입력**하면 동일 출처 `/api/sync` (`X-Sync-Pin` 헤더)를 통해 Cloudflare Worker가 `env.GAS_SYNC_URL`(Worker Secret)로 안전하게 중계합니다.
   - 사내망·행망에서 `script.google.com`이 차단되어도 Cloudflare Worker 경유(**행망 우회**)로 정상 동작합니다.
2. **Cloudflare Worker (`cloudflare/worker.js`) 포함**
   - `GET /api/sync` (`action=ping|load`, `kind=study|shots`) 및 `POST /api/sync` (`action=save`, `kind=study|shots`) 지원.
   - URL 쿼리 `?pin=` 전달 차단(400), `X-Sync-Pin` 헤더 전용 인증, 선택적 엣지 `SYNC_PIN` 상수시간(`timingSafeEq`) 검증 지원.
   - 정적 자산 서빙(`env.ASSETS.fetch`) 및 내부 소스 파일(`.gs`, `.md`, `worker.js` 등) 노출 차단.
3. **Google Apps Script (`apps-script/civil-pe-sync.gs` v1.1) 업그레이드**
   - `doGet` (`ping` / `load`) 및 `doPost` (`save` / `load` / `ping`) 모두 지원.
   - Script Properties의 `SYNC_PIN` 우선 참조 + `LockService` 동시 쓰기 보호.

## 설치 요약 (1회 설정)
1. `apps-script/civil-pe-sync.gs`를 Apps Script에 붙여넣고 웹앱(실행: 나, 액세스: 모든 사용자)으로 배포해 URL 복사.
2. Cloudflare Workers(`civil-pe`)에 `cloudflare/worker.js` 반영 후 **Settings → Variables and Secrets**에 `GAS_SYNC_URL`(Secret) 등록 (선택: `SYNC_PIN`).
3. 학습 홈페이지 **14장 · 백업·복원**에서 PIN 번호만 입력하고 `[PIN 연결 확인]` → `[드라이브에 백업]` / `[드라이브에서 복원]` 사용.
