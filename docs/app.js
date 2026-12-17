'use strict';
const endpoint = 'https://script.google.com/macros/s/AKfycbwewS_TI15BHNsVhjOmstCIwVxDV_zbKviftLEBBAhAG-ENMaa-6yxyk_wif8JD4_hr3w/exec';
const $ = id => document.getElementById(id);
const role = document.body.dataset.role;
let token = '', editKey = '', items = [], current = 0, ticker, poll;
const message = text => {
  $('message').textContent = text;
  $('message').hidden = !text;
};

async function request(action, fields = {}) {
  let response;
  try {
    const res = await fetch(endpoint, {
      method:'POST', credentials:'omit', referrerPolicy:'no-referrer',
      body:JSON.stringify({app:'winter26',role,token,action,...fields}),
      signal:AbortSignal.timeout(25000)
    });
    response = await res.json();
  } catch {
    throw new Error('서버 응답을 확인하지 못했어요. 연결을 확인하고 다시 시도해 주세요.');
  }
  if (!response.ok) {
    if (response.code === 'PASSWORD' && role === 'input') {
      throw new Error('워크숍 참가자용 비밀번호가 맞는지 확인해 주세요. 영문 대소문자를 구분합니다.');
    }
    if (response.code === 'AUTH') location.reload();
    throw Object.assign(new Error(response.message), {code:response.code});
  }
  return response;
}

async function busy(button, job) {
  const label = button.textContent;
  button.disabled = true;
  button.textContent = '잠시만요…';
  message('');
  try { await job(); }
  catch (err) { message(err.message); }
  finally {
    button.disabled = false;
    if (button.textContent === '잠시만요…') button.textContent = label;
  }
}

$('exit').onclick = () => location.reload();
function revealPassword(visible) {
  $('password').type = visible ? 'text' : 'password';
  $('showPass').textContent = visible ? '숨기기' : '보기';
}
if ($('showPass')) $('showPass').onclick = () => revealPassword($('password').type === 'password');
$('login').onsubmit = event => {
  event.preventDefault();
  busy($('login').querySelector('.primary'),async()=>{
    if ($('showPass')) revealPassword(false);
    const value = $('password').value;
    const password = role === 'input' ? value.trim() : value;
    if (!password) throw new Error('비밀번호를 입력해 주세요.');
    const result = await request('login',{password});
    token = result.token;
    $('password').value = '';
    $('login').hidden = true;
    $('exit').hidden = false;
    if (role === 'input') {
      for (const name of result.names) $('name').add(new Option(name,name));
      $('writer').hidden = false;
      $('name').focus();
    } else {
      $('welcome').hidden = true;
      $('host').hidden = false;
      refresh(result);
      poll = setTimeout(sync,5000);
    }
  });
};

const storageKey = () => 'gb-winter26-edit-' + $('name').selectedIndex;
function remember() {
  try { localStorage.setItem(storageKey(),editKey); } catch {}
}
function createKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>v.toString(16).padStart(2,'0')).join('').toUpperCase();
}
function showEntry(line,order) {
  $('unlock').hidden = $('receipt').hidden = true;
  $('writer').hidden = $('entry').hidden = false;
  $('line').value = line;
  $('line').oninput();
  $('save').textContent = order ? '수정 저장하기' : '제출하기';
}
async function loadEntry(key) {
  const name = $('name').value;
  $('entry').hidden = $('unlock').hidden = true;
  message('');
  if (!name) return;
  $('name').disabled = true;
  message('내 글을 확인하고 있어요…');
  try {
    const data = await request('read',{name,key});
    editKey = data.order ? key : createKey();
    if (data.order) remember();
    message('');
    showEntry(data.line,data.order);
  } catch (err) {
    $('unlock').hidden = err.code !== 'LOCKED';
    message(err.message);
    if (err.code !== 'LOCKED') $('name').value = '';
  } finally { $('name').disabled = false; }
}
$('name').onchange = () => {
  $('code').value = '';
  let key;
  try { key = localStorage.getItem(storageKey()); } catch {}
  loadEntry(key);
};
$('unlock').onsubmit = e => {
  e.preventDefault();
  loadEntry($('code').value.replace(/[\s-]/g,'').toUpperCase());
};
$('line').oninput = () => {
  $('count').textContent = $('line').value.length + ' / 60';
  $('save').disabled = !$('line').value.trim();
};
$('entry').onsubmit = event => {
  event.preventDefault();
  const name = $('name').value, line = $('line').value.trim();
  if (!line || !name) return;
  busy($('save'),async()=>{
    $('name').disabled = $('line').disabled = true;
    remember();
    try {
      const data = await request('save',{name,line,key:editKey});
      $('writer').hidden = true;
      $('receipt').hidden = false;
      $('position').textContent = name + ' · ' + data.order + '번째 소개';
      $('sent').textContent = data.line;
      $('key').textContent = editKey.match(/.{4}/g).join('-');
      $('edit').onclick = () => showEntry(data.line,data.order);
    } catch (err) {
      if (err.code === 'LOCKED') {
        $('entry').hidden = true;
        $('unlock').hidden = false;
      }
      throw err;
    } finally { $('name').disabled = $('line').disabled = false; }
  });
};

async function sync() {
  try { refresh(await request('list')); }
  catch { $('live').textContent = '연결 재시도 중 · 마지막 화면 유지'; }
  finally { poll = setTimeout(sync,5000); }
}
function refresh(data) {
  $('live').textContent = '●  실시간  ·  ' + data.items.length + ' / ' + data.total + '명 제출';
  if (items.length && JSON.stringify(items) === JSON.stringify(data.items)) return;
  const selected = items[current]?.name;
  items = data.items;
  current = Math.max(0,items.findIndex(i=>i.name===selected));
  $('queue').replaceChildren(...items.map((i,n)=>new Option(i.order + '. ' + i.name,n)));
  if (!items.length) $('queue').add(new Option('제출 대기 중',''));
  $('queue').disabled = !items.length;
  draw();
}
function fit() {
  const words = $('words');
  if (!words.clientWidth) return;
  let size = 6.4;
  words.style.fontSize = size + 'cqw';
  while (size > 1.5 && (words.scrollHeight > words.clientHeight + 1 || words.scrollWidth > words.clientWidth + 1)) {
    size -= 0.12;
    words.style.fontSize = size + 'cqw';
  }
}
function draw() {
  const item = items[current];
  $('waiting').hidden = !!item;
  $('slide').hidden = !item;
  $('number').textContent = item ? String(current+1).padStart(2,'0') + '  /  ' + String(items.length).padStart(2,'0') : '';
  $('prev').disabled = !current;
  $('next').disabled = current >= items.length - 1;
  if (item) {
    $('queue').selectedIndex = current;
    $('who').textContent = item.name;
    $('words').textContent = item.line;
    fit();
    document.fonts.ready.then(fit);
  }
}
new ResizeObserver(fit).observe($('stage'));
function moveTo(index) {
  if (index < 0 || index >= items.length) return;
  current = index;
  draw();
}
$('prev').onclick = () => moveTo(current-1);
$('next').onclick = () => moveTo(current+1);
$('queue').onchange = () => moveTo($('queue').selectedIndex);
$('auto').onchange = () => {
  clearInterval(ticker);
  if ($('auto').checked) ticker = setInterval(()=>{if(items.length>1) moveTo((current+1)%items.length);},10000);
};

const projector = $('projector');
function closeStage() {
  if (document.fullscreenElement) document.exitFullscreen();
  projector.classList.remove('expanded');
}
$('open').onclick = async()=>{
  projector.classList.add('expanded');
  try { await projector.requestFullscreen(); }
  catch { /* Keep the tab-filling layout if native fullscreen is unavailable. */ }
  $('open').blur();
};
projector.ondblclick = () => {
  if (projector.classList.contains('expanded')) closeStage();
};
document.onfullscreenchange = () => {
  if (!document.fullscreenElement) projector.classList.remove('expanded');
};
document.onkeydown = event=>{
  if ($('host').hidden) return;
  if (event.key === 'Escape') closeStage();
  if (event.target.matches('input,select,textarea') && !projector.classList.contains('expanded')) return;
  if (['ArrowRight','PageDown','ArrowLeft','PageUp'].includes(event.key)) {
    event.preventDefault();
    moveTo(current + (['ArrowRight','PageDown'].includes(event.key) ? 1 : -1));
  }
};
