# CivilBook v4.2 (2026-12-20) — 수기답안 94건 확장 (원본 60종 직결)

## 주요 변경 사항 (v4.1 → v4.2)

1. **12장 수기답안 샘플 92건 → 94건 확장 (+2건)**
   - `수기답안_추가자료_20261219.md` 기반 신규 Instagram `@safety__han` 손글씨 서브노트 릴 2건 반영 (`hw-93`, `hw-94`):
     - **사업관리** (`hw-93`, 시공관리·사업관리): `https://www.instagram.com/reel/DhGBeg8x6f7/`
     - **불연속면·터널** (`hw-94`, 터널·암반): `https://www.instagram.com/reel/DhF93BcyYw3/`
   - 추후 해당 릴의 답안지 캡처 PDF가 드라이브에 추가되면 `pdfUrl` 직결 버튼(`PDF 바로보기 ↗`)으로 바로 연동 가능합니다.
2. **통합 검색 인덱스 & 메타 표기 일괄 갱신**
   - `data/archive.js`, `data/bank.js`, `data/search-index.js`에 신규 2건 및 검색 키워드(`사업관리`, `불연속면`, `터널`) 반영
   - 홈(`index.html`), 목차(`assets/book-shell.js`), 12장(`chapters/12-handwritten-notes.html`), 백업/동기화 버전 표기(`v4.2`) 통일
3. **기존 기능 및 저장 데이터 100% 유지**
   - `worker.js` CORS 허용 및 `assets/drive-sync.js` GitHub Pages(`*.github.io`) PIN 동기화 자동 우회 유지
   - 기존 `localStorage` 학습 진도·SRS·서술 연습·개인 노트·스샷 보관함·PIN 동기화 설정 키 그대로 유지

## 현재 수록 현황 (v4.2)
- 기출문제 은행: 제63~140회 2,418문항
- 핵심 개념·서브노트: 129주제 / 웹 서브노트: 188건
- 실전 수기답안 샘플: **94건** (구글 드라이브 원본 직결 60종 — PDF 52종 + JPG 8종 16장)
- 유튜브 무료 강의: 195편 / 건설신기술 NET: 777건 / 개정 피드: 31건 / 트렌드 카드: 28건 / CSI 사고사례: 39,305건

## 배포 방법
1. `civil-pe-sitebook-v4.2-20261220.zip` 압축을 해제해 GitHub 저장소 루트에 그대로 덮어쓰고 push합니다.
2. Cloudflare Workers(`civil-pe.chulsung80.workers.dev`)와 GitHub Pages(`momoworker.github.io/civil-pe`)가 함께 최신화되며, 두 주소 모두에서 동일 PIN으로 클라우드 동기화가 동작합니다.
