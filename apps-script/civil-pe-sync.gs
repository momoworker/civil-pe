/**
 * CivilBook — 구글 드라이브 PIN 백업·복원 전용 Apps Script (civil-pe-sync.gs v1.1)
 * MOMOFORT 동일 방식: Cloudflare Worker(/api/sync)가 GAS_SYNC_URL Secret으로 중계
 *
 * [설치 방법]
 * 1. Apps Script에서 새 프로젝트 생성(또는 기존 프로젝트에 추가) 후 아래 코드 전체 붙여넣기
 * 2. 프로젝트 설정 → 스크립트 속성(Script Properties)에 SYNC_PIN 추가 (또는 아래 SYNC_PIN 수정)
 * 3. [배포] → [새 배포] → 유형: [웹 앱]
 *    - 다음 사용자 권한으로 실행: 나(본인 계정)
 *    - 액세스 권한이 있는 사용자: 모든 사용자
 *    → 생성된 웹앱 URL 복사
 * 4. Cloudflare Workers(civil-pe) → Settings → Variables and Secrets → Secret 추가:
 *    - GAS_SYNC_URL = 복사한 웹앱 URL
 *    - (선택) SYNC_PIN = 동일한 PIN 번호
 */

const CIVIL_SYNC_CFG = {
  // Script Properties에 'SYNC_PIN' 또는 'CIVIL_SYNC_PIN'을 설정하면 해당 값이 우선합니다.
  SYNC_PIN: '1410',

  // 백업 파일이 저장될 구글 드라이브 폴더 ID ('토목시공기술사_웹_백데이터')
  FOLDER_ID: '1qYKWyg-HW78cLJ2DRpEZouYK7Ic5BMfw',

  // 드라이브에 생성·갱신될 파일명
  STUDY_FILENAME: 'civil_pe_cloud_backup.json',
  SHOTS_FILENAME: 'civil_pe_cloud_shots.json',
};

function civilSyncExpectedPin_() {
  const props = PropertiesService.getScriptProperties();
  return String(
    props.getProperty('SYNC_PIN') ||
    props.getProperty('CIVIL_SYNC_PIN') ||
    CIVIL_SYNC_CFG.SYNC_PIN
  ).trim();
}

function doGet(e) {
  const params = (e && e.parameter) ? e.parameter : {};
  const inputPin = String(params.pin || '').trim();

  // PIN 없이 브라우저로 직접 열어 상태만 확인할 때
  if (!inputPin) {
    return civilSyncJson_({
      ok: true,
      service: 'CivilBook Google Drive PIN Sync',
      version: 'v1.1',
      message: '정상 동작 중입니다. Cloudflare Worker Secrets(GAS_SYNC_URL)에 이 URL을 등록하세요.',
    });
  }

  if (inputPin !== civilSyncExpectedPin_()) {
    Utilities.sleep(600);
    return civilSyncJson_({ ok: false, error: 'PIN 번호가 일치하지 않습니다.' });
  }

  try {
    const folder = DriveApp.getFolderById(CIVIL_SYNC_CFG.FOLDER_ID);
    const action = String(params.action || 'load');
    const kind = String(params.kind || 'study');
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

    const file = civilSyncFindFile_(folder, fileName);
    if (!file) {
      return civilSyncJson_({ ok: true, found: false, fileName: fileName, payload: null });
    }
    const content = file.getBlob().getDataAsString('UTF-8');
    return civilSyncJson_({
      ok: true,
      found: true,
      fileName: fileName,
      updatedAt: file.getLastUpdated().toISOString(),
      payload: JSON.parse(content),
    });
  } catch (err) {
    return civilSyncJson_({ ok: false, error: '드라이브 읽기 오류: ' + err.message });
  }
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

    if (!inputPin || inputPin !== civilSyncExpectedPin_()) {
      Utilities.sleep(600);
      return civilSyncJson_({ ok: false, error: 'PIN 번호가 일치하지 않습니다.' });
    }

    const folder = DriveApp.getFolderById(CIVIL_SYNC_CFG.FOLDER_ID);
    const action = String(req.action || 'save');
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
      const jsonText = JSON.stringify(req.payload);
      let file = civilSyncFindFile_(folder, fileName);
      if (file) {
        file.setContent(jsonText);
      } else {
        file = folder.createFile(fileName, jsonText, MimeType.PLAIN_TEXT);
      }
      return civilSyncJson_({
        ok: true,
        action: 'save',
        kind: kind,
        fileName: fileName,
        updatedAt: file.getLastUpdated().toISOString(),
        bytes: Utilities.newBlob(jsonText).getBytes().length,
      });
    }

    if (action === 'load') {
      const file = civilSyncFindFile_(folder, fileName);
      if (!file) {
        return civilSyncJson_({ ok: true, found: false, fileName: fileName, payload: null });
      }
      const content = file.getBlob().getDataAsString('UTF-8');
      return civilSyncJson_({
        ok: true,
        found: true,
        fileName: fileName,
        updatedAt: file.getLastUpdated().toISOString(),
        payload: JSON.parse(content),
      });
    }

    return civilSyncJson_({ ok: false, error: '지원하지 않는 요청(action)입니다.' });
  } catch (err) {
    return civilSyncJson_({ ok: false, error: '드라이브 처리 오류: ' + err.message });
  } finally {
    lock.releaseLock();
  }
}

function civilSyncFindFile_(folder, name) {
  const it = folder.getFilesByName(name);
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
