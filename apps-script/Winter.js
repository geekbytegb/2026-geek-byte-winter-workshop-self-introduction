// Extension for the existing bound Geek Byte script. Supply the roster privately.
const WINTER_NAMES = [];
const WINTER_SHEET = '겨울 한마디';

function winterSheet_() {
  const book = book_();
  let sheet = book.getSheetByName(WINTER_SHEET);
  if (!sheet) {
    sheet = book.insertSheet(WINTER_SHEET);
    sheet.getRange(1, 1, 1, 6).setValues([['순서','이름','나를 한마디로 표현하면?','최초 제출','마지막 수정','수정 코드 서명']])
      .setBackground('#17385c').setFontColor('#ffffff').setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 65);
    sheet.setColumnWidth(3, 480);
    sheet.setColumnWidths(4, 2, 170);
    sheet.getRange('D2:E').setNumberFormat('yyyy-mm-dd hh:mm:ss');
    sheet.hideColumns(6);
    SpreadsheetApp.flush();
  }
  return sheet;
}

function setupWinter() {
  const properties = PropertiesService.getScriptProperties();
  withLock_(() => {
    if (!properties.getProperty('WINTER_INPUT_PASSWORD'))
      properties.setProperty('WINTER_INPUT_PASSWORD', Utilities.getUuid().replace(/-/g,'').slice(0,12));
    winterSheet_();
  });
}

function winterSession_(q) {
  const properties = PropertiesService.getScriptProperties();
  const input = properties.getProperty('WINTER_INPUT_PASSWORD');
  const screen = properties.getProperty('SCREEN_PASSWORD');
  if (!WINTER_NAMES.length || !input || !screen || input === screen)
    fail_('SETUP','멤버 명단과 두 화면의 서로 다른 비밀번호를 확인해 주세요.');
  const role = q.role;
  if (role !== 'input' && role !== 'screen') fail_('AUTH','다시 입장해 주세요.');
  const password = role === 'input' ? input : screen;
  const sign = payload => signature_('winter26|' + role + '|' + payload + '|' + password);
  if (q.action === 'login') {
    withLock_(() => {
      const cache = CacheService.getScriptCache(), key = 'winter-fail-' + role;
      const count = Number(cache.get(key) || 0);
      if (count >= 35) fail_('RATE','5분 후 다시 시도해 주세요.');
      if (typeof q.password !== 'string' || q.password.length > 256 || !same_(signature_(q.password),signature_(password))) {
        cache.put(key,String(count + 1),300);
        fail_('PASSWORD','비밀번호를 다시 확인해 주세요.');
      }
      cache.remove(key);
    });
    const payload = (Date.now() + SESSION_TTL) + '.' + Utilities.getUuid();
    return payload + '.' + sign(payload);
  }
  const [expires,id,mac,extra] = String(q.token||'').split('.');
  if (!mac || extra !== undefined || !isId_(id) || !/^\d{13}$/.test(expires) || +expires <= Date.now() ||
      !same_(mac,sign(expires + '.' + id))) fail_('AUTH','다시 입장해 주세요.');
  return q.token;
}

function winter_(q) {
  const token = winterSession_(q);
  const role = q.role;
  if (q.action === 'login') q.action = role === 'screen' ? 'list' : 'names';
  requireRole_(role, q.action === 'list' ? 'screen' : 'input');
  if (q.action === 'names') return { token, names:WINTER_NAMES };
  if (!['list','read','save'].includes(q.action)) fail_('INVALID','잘못된 요청입니다.');
  if (role === 'input' && !WINTER_NAMES.includes(q.name)) fail_('INVALID','명단에서 본인 이름을 선택해 주세요.');
  return withLock_(() => {
    const sheet = winterSheet_();
    const rows = sheet.getLastRow() > 1 ? sheet.getRange(2,1,sheet.getLastRow()-1,6).getValues() : [];
    if (role === 'screen') return { token, items:rows.filter(r=>WINTER_NAMES.includes(r[1]) && r[2])
      .sort((a,b)=>a[0]-b[0]).map(([order,name,line])=>({order,name,line:String(line)})), total:WINTER_NAMES.length };
    const index = rows.findIndex(r=>r[1]===q.name);
    const row = rows[index];
    const valid = typeof q.key === 'string' && /^[A-F0-9]{16}$/.test(q.key);
    const sig = valid ? signature_('winter|' + q.name + '|' + q.key) : '';
    if (row && (!valid || !same_(sig,String(row[5]))))
      fail_('LOCKED','이미 제출한 이름입니다. 처음 작성한 기기를 사용하거나 수정 코드를 입력해 주세요.');
    if (q.action === 'read') return row ? {line:String(row[2]), order:row[0]} : {line:'', order:0};
    if (!valid) fail_('INVALID','수정 코드를 확인해 주세요.');
    const line = field_(q.line,60,true);
    const now = new Date();
    const order = row ? row[0] : 1 + Math.max(0,...rows.map(r=>Number(r[0])||0));
    const target = index < 0 ? sheet.getLastRow()+1 : index+2;
    sheet.getRange(target,3).setNumberFormat('@');
    sheet.getRange(target,1,1,6).setValues([[order,q.name,sheetText_(line),row ? row[3] : now,now,sig]]);
    SpreadsheetApp.flush();
    return {order,line};
  });
}
