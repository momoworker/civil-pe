# CivilBook v3.7 (2026-12-14) — Cloudflare Worker(/api/sync) 자동배포 통합

## 주요 변경 사항 (v3.6 → v3.7)
1. **Cloudflare Worker 코드 작업 0줄 — 자동배포 완전 통합**
   - `worker.js`, `wrangler.jsonc`, `.assetsignore`를 ZIP 루트에 직접 포함했습니다.
   - 기존 `MOMOFORT 자동배포`가 GitHub(`momoworker/civil-pe`)에 커밋하면 Cloudflare Workers가 `/api/sync` 프록시까지 자동으로 빌드·배포합니다.
2. **내부 파일 비공개 보호 (`.assetsignore`)**
   - `worker.js`, `wrangler.jsonc`, `README.md`, `apps-script/`는 정적 자산 배포에서 자동 제외되어 외부에서 직접 열 수 없습니다.

## 1회 연결 순서 (1분 완료)
1. 기존 **MOMOFORT 자동배포** Apps Script 프로젝트에 `apps-script/civil-pe-sync.gs`를 추가하고, 원하는 PIN 번호(`SYNC_PIN`) 설정 후 **[배포 → 새 배포 → 웹 앱]**(실행: 나, 액세스: 모든 사용자)으로 배포해 URL 복사.
2. **Cloudflare 대시보드 → `civil-pe` → Settings → Variables and Secrets**에 **`GAS_SYNC_URL`**(Secret, 복사한 웹앱 URL) 1개만 추가 후 저장.
3. 학습 홈페이지 **14장 · 백업·복원**에서 PIN 번호만 입력하고 `[PIN 연결 확인]` → `[드라이브에 백업]` / `[드라이브에서 복원]` 사용.
