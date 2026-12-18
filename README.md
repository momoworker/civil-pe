# CivilBook v4.1 (2026-12-18) — 수기답안 92건(원본 60종 직결) & GitHub Pages PIN 동기화 지원

## 주요 변경 사항 (v4.0 → v4.1)
1. **GitHub Pages(`momoworker.github.io/civil-pe/`) PIN 동기화 자동 연결**
   - `worker.js`에 `https://momoworker.github.io` CORS 허용 추가
   - `assets/drive-sync.js`가 `*.github.io` 접속을 자동 감지해 `https://civil-pe.chulsung80.workers.dev/api/sync` 프록시로 중계 — 이제 GitHub Pages와 Cloudflare Workers 어느 주소로 접속해도 동일한 PIN으로 구글 드라이브 백업·복원이 바로 동작합니다.
2. **12장 수기답안 샘플 66건 → 92건 확장 (+26건) & 원본 직결 34종 → 60종 (+26종)**
   - **Instagram `@safety__han` 신규 PDF 18건 직결 (`hw-67`~`hw-84`)**: 고유동콘크리트, 철근 이음종류, 수정CBR, 교량 가조립, 도로 아스팔트, 숏크리트, 하천, 터널 3건, 스마트건설, 상하수도, 콘크리트 측압, 콘크리트, 댐, 어스앵커, 쉴드TBM, 교량 BMS
   - **Instagram `@bansulsa_p.e_civil` 원본 JPG 16장(8문항) 쪽별 직결 (`hw-85`~`hw-92`)**: 우기시 보강토 옹벽(3쪽), 기존제방 200년 홍수빈도 추가단면(3쪽), 도심지 지장물 흙막이(3쪽), 비점오염원 처리시설(3쪽), 부잔교(1쪽), 콘크리트 감수제(1쪽), 기성말뚝 건전도·연직도(1쪽), 터널 천단 지보재(1쪽)
   - 카드 내 **`1쪽 보기 ↗ · 2쪽 보기 ↗ · 3쪽 보기 ↗`** 다중 JPG 버튼 및 **`원본 확보분만 (60)`** 통합 필터 적용

## 배포 방법 (Cloudflare Workers + GitHub Pages 동시 반영)
1. `civil-pe-sitebook-v4.1-20261218.zip` 압축을 해제해 GitHub 저장소 루트에 그대로 덮어쓰고 push합니다.
2. Cloudflare Workers가 `worker.js` CORS 업데이트와 정적 파일을 자동 배포하며, GitHub Pages도 함께 갱신되어 두 주소 모두에서 PIN 동기화가 정상 동작합니다.
