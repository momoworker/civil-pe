/**
 * CivilBook — 구글 드라이브 PIN 백업·복원 전용 Apps Script (civil-pe-sync.gs)
 *
 * [설치 방법 — 1분 완료]
 * 1. Apps Script 프로젝트('MOMOFORT 자동배포')에서 [파일 +] → 스크립트 이름: civil-pe-sync
 * 2. 아래 코드 전체를 그대로 붙여넣고, SYNC_PIN 값을 본인만의 4~8자리 숫자로 변경 후 저장(Ctrl+S)
 * 3. 우측 상단 [배포] → [새 배포] → 유형: [웹 앱]
 *    - 다음 사용자 권한으로 실행: 나(본인 계정)
 *    - 액세스 권한이 있는 사용자: 모든 사용자
 *    → [배포] 클릭 후 생성된 웹앱 URL(https://script.google.com/macros/s/.../exec) 복사
 * 4. 학습 홈페이지 [14장 · 백업·복원]의 '구글 드라이브 PIN 동기화' 칸에 URL과 PIN 입력 후 [연결 테스트]
 */

const CIVIL_SYNC_CFG = {
  // ▼ 본인만 아는 4~8자리 PIN 번호로 꼭 변경하세요! (예: '4829' 또는 '202701')
  SYNC_PIN: '1410',

  // 백업 파일이 저장될 구글 드라이브 폴더 ID ('토목시공기술사_웹_백데이터')
  FOLDER_ID: '1qYKWyg-HW78cLJ2DRpEZouYK7Ic5BMfw',

  // 드라이브에 생성·갱신될 파일명
  STUDY_FILENAME: 'civil_pe_cloud_backup.json',
  SHOTS_FILENAME: 'civil_pe_cloud_shots.json',
};

function doGet() {
  return civilSyncJson_({
    ok: true,
    service: 'CivilBook Google Drive PIN Sync',
    version: 'v1.0',
    message: '정상 동작 중입니다. 학습 홈페이지 14장에서 URL과 PIN을 입력해 사용하세요.',
  });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) {
    return civilSyncJson_({ ok: false, error: '다른 기기에서 동기화 중입니다. 잠시 후 다시 시도해 주세요.' });
  }

  try {
    const raw = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    const req = JSON.parse(raw);
    const inputPin = String(req.pin || '').trim();
    const expectedPin = String(
      PropertiesService.getScriptProperties().getProperty('CIVIL_SYNC_PIN') || CIVIL_SYNC_CFG.SYNC_PIN
    ).trim();

    if (!inputPin || inputPin !== expectedPin) {
      Utilities.sleep(600); // 무차별 대입 지연
      return civilSyncJson_({ ok: false, error: 'PIN 번호가 일치하지 않습니다.' });
    }

    const folder = DriveApp.getFolderById(CIVIL_SYNC_CFG.FOLDER_ID);
    const action = String(req.action || 'ping');
    const kind = String(req.kind || 'study');
    const fileName = kind === 'shots' ? CIVIL_SYNC_CFG.SHOTS_FILENAME : CIVIL_SYNC_CFG.STUDY_FILENAME;

    if (action === 'ping') {
      const studyFile = civilSyncFindFile_(folder, CIVIL_SYNC_CFG.STUDY_FILENAME);
      const shotsFile = civilSyncFindFile_(folder, CIVIL_SYNC_CFG.SHOTS_FILENAME);
      return civilSyncJson_({
        ok: true,
        folderName: folder.getName(),
        studyUpdatedAt: studyFile ? studyFile.getLastUpdated().toISOString() : null,
        shotsUpdatedAt: shotsFile ? shotsFile.getLastUpdated().toISOString() : null,
      });
    }

    if (action === 'save') {
      if (!req.payload) {
        return civilSyncJson_({ ok: false, error: '저장할 백업 데이터가 비어 있습니다.' });
      }
      const content = JSON.stringify(req.payload);
      let file = civilSyncFindFile_(folder, fileName);
      if (file) {
        file.setContent(content);
      } else {
        file = folder.createFile(fileName, content, MimeType.PLAIN_TEXT);
      }
      return civilSyncJson_({
        ok: true,
        fileName: fileName,
        bytes: content.length,
        updatedAt: file.getLastUpdated().toISOString(),
      });
    }

    if (action === 'load') {
      const file = civilSyncFindFile_(folder, fileName);
      if (!file) {
        return civilSyncJson_({ ok: true, payload: null, updatedAt: null });
      }
      const payload = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
      return civilSyncJson_({
        ok: true,
        payload: payload,
        updatedAt: file.getLastUpdated().toISOString(),
      });
    }

    return civilSyncJson_({ ok: false, error: '지원하지 않는 요청입니다: ' + action });
  } catch (err) {
    return civilSyncJson_({ ok: false, error: '서버 처리 오류: ' + String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}

function civilSyncFindFile_(folder, fileName) {
  const it = folder.getFilesByName(fileName);
  let latest = null;
  while (it.hasNext()) {
    const f = it.next();
    if (!latest || f.getLastUpdated().getTime() > latest.getLastUpdated().getTime()) {
      latest = f;
    }
  }
  return latest;
}

function civilSyncJson_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
