# CivilBook · 토목시공기술사 학습 스튜디오 v3.0 (멀티파일 전면 개편)

`SiteBook` 스타일의 교과서형 멀티파일 정적 사이트 구조로 전면 개편한 **토목시공기술사 학습 스튜디오 v3.0**입니다.

## 폴더 구조
```text
├── index.html                  # 00 홈 · 학습 로드맵 (히어로 CPM 시뮬레이터 + 5부 지도 + 14개 챕터)
├── .nojekyll                   # GitHub Pages 정적 호스팅 호환
├── assets/
│   ├── book-shell.css          # 라이트(#f5f6f7/#c2410c) · 다크(#0f1113/#ffa94d) 디자인 시스템
│   ├── book-shell.js           # 상단 고정 바, 읽기 진행 바, 340px 목차 드로어, 통합 실시간 검색, 100분 타이머
│   ├── simulators.js           # 토목시공 인터랙티브 시뮬레이터 5종 엔진
│   └── chapter-renderers.js    # 14개 챕터별 인터랙티브 뷰 렌더러
├── chapters/                   # 01~14장 개별 HTML (필요한 data/*.js만 선택 로드)
│   ├── 01-concepts.html        # 핵심 개념·서브노트·SVG 도해·개인 노트
│   ├── 02-exam-bank.html       # 기출문제 은행 (제63~140회 · 2,418문항 · 랜덤 모의고사)
│   ├── 03-exam-standard.html   # 2027 시험일정 · 합격률 · 최근 15회 빈출 키워드
│   ├── 04-practice.html        # SRS 플래시카드 · 4지선다 퀴즈 · 서술 연습장
│   ├── 05-answer-strategy.html # 22줄 답안지 & 100분 시간 배분 전략
│   ├── 06-interview.html       # 구술 면접 대비 (45문항 · 132~140회 복기)
│   ├── 07-simulators.html      # 토목시공 인터랙티브 시뮬레이터 5종
│   ├── 08-formulas-glossary.html # 공식(67) · 암기법(50) · 용어사전(290)
│   ├── 09-standards-laws.html  # KCS·KDS(1,339) · 법령(437) · 안전·품질 점검주기표(45)
│   ├── 10-revisions-trends.html # 최근 개정 피드(27) · 2026 트렌드·정책·품질요약표(15)
│   ├── 11-newtech-cases.html   # 건설신기술 NET(776) · CSI 사고사례
│   ├── 12-handwritten-notes.html # 수기답안(41) · 웹 서브노트(188)
│   ├── 13-lectures-cafes.html  # 유튜브 강의(171) · 네이버 카페(15)
│   └── 14-progress-backup.html # 내 학습 현황 · 8주 히트맵 · JSON 백업/복원
└── data/                       # 8개 경량 JS 데이터 모듈 (HTTP/HTTPS 및 오프라인 file:// 모두 동작)
```

## GitHub 저장소(`momoworker/civil-pe`) 배포 방법
1. `civil-pe-sitebook-v3.0-20261214.zip` 압축을 풉니다.
2. 압축 해제된 폴더 안의 파일(`index.html`, `.nojekyll`, `assets/`, `chapters/`, `data/`, `README.md`)을 `momoworker/civil-pe` 저장소 루트(`main` 브랜치)에 업로드(커밋·푸시)합니다.
3. GitHub Pages 또는 Cloudflare Workers에서 그대로 정적 서빙되며, 기존 `v2.x`와 동일한 `localStorage` 키를 사용하므로 같은 도메인에서 기존 학습 진도·노트·테마 설정이 그대로 이어집니다.
