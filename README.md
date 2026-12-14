# 토목시공기술사 학습 스튜디오 — CivilBook v3.5

## v3.5 업데이트 내역 (2026-12-14)
- **구글 드라이브 PIN 백업·복원 (`assets/drive-sync.js` + `apps-script/civil-pe-sync.gs`)**:
  - 14장에 **구글 드라이브 PIN 동기화** 패널 추가: Apps Script 웹앱 URL과 본인만의 4~8자리 PIN 번호로 학습 진도·노트·암기 기록(`civil_pe_cloud_backup.json`) 및 12장 스샷 보관함(`civil_pe_cloud_shots.json`)을 내 구글 드라이브에 직접 백업·복원할 수 있습니다.
  - **학습 시 자동 백업** 옵션 지원(전 챕터 연동, 3.5초 디바운스 자동 동기화).
  - 푸터 안내 문구를 구글 드라이브 PIN 동기화 바로가기로 갱신했습니다.
  - Apps Script 서버 측 PIN 검증 + `LockService` 동시성 보호 + 무차별 대입 지연(600ms) 적용.
