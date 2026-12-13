import { connectDesktopClient, defineEndpoint, defineStreamEndpoint, createDesktopApi, createSqliteClient } from './netwiv-desktop.js';

const $ = id => document.getElementById(id);
const status = text => $('status').textContent = text;
const report = e => status(e.message || String(e));
const dialog = document.querySelector('dialog');
const nav = document.querySelector('nav');
const action = fn => async event => { try { await fn(event); } catch (e) { report(e); } };
window.addEventListener('unhandledrejection', event => report(event.reason));

const client = await connectDesktopClient();
const call = (id, value = '') => client.invoke(defineEndpoint(id), value);
const [level, initial, mode] = (await call('notes.settings')).split(',');
const stage = Number(level), demo = mode === 'demo';
const locale = sessionStorage.getItem('notes.language') || initial;
const t = (en, ko) => locale === 'ko' ? ko : en;
document.documentElement.lang = locale;
const api = createDesktopApi(client);
const db = stage === 7 ? createSqliteClient(client, 'notesdb') : null;
const text = value => ({kind:'text', text:value});
const samples = [
  t('A weekend by the lake\nTake the early train on Saturday. Meet at the wooden pier before the first boat leaves.\n\nPack for the trail\n•   A light jacket and a flask of coffee\n•   Sketchbook, two pencils and a film camera\n•   The paper map from the station',
    '호숫가에서 보내는 주말\n토요일에는 첫 기차를 타자. 첫 배가 떠나기 전에 나무 선착장에서 만나기로 했다.\n\n산책길에 챙길 것\n•   얇은 겉옷과 보온병에 담은 커피\n•   스케치북, 연필 두 자루와 필름 카메라\n•   역에서 받은 종이 지도'),
  t('Field recordings\nWind in the reeds, water against the dock, the last train at dusk.', '현장 녹음 목록\n갈대밭의 바람, 부두에 닿는 물소리, 해 질 무렵의 마지막 기차.'),
  t('Reading list\nAn atlas of clouds and a pocket guide to birds.', '읽고 싶은 책\n구름 도감과 주머니에 쏙 들어가는 새 관찰 안내서.'),
  t('Studio sketches\nTry a muted green for the notebook cover.', '작업실 스케치\n노트 표지에 차분한 초록빛을 써 보자.'),
  t('Sunday breakfast\nFresh bread, apricot jam and black tea.', '일요일 아침 식사\n갓 구운 빵과 살구 잼, 따뜻한 홍차.'),
  t('Photo walk\nStart at the old lighthouse and follow the coast.', '사진 산책\n오래된 등대에서 출발해 해안선을 따라 걷기.')
];
let current, notes = [], dirty = false, tray, importing;
const newId = () => crypto.getRandomValues(new Uint32Array(4)).join('-');
const value = () => $('title').value.replace(/[\r\n]/g,'') + '\n' + $('body').value;
function label(id, name, min = 1) {
  $(id).hidden = stage < min;
  $(id).textContent = name;
}
label('save',t('Save','저장'),2);
label('settings',t('Settings','설정'),3);
label('language',locale === 'ko' ? 'EN' : '한국어');
label('import',t('Import','가져오기'),4);
label('preview',t('Preview','미리보기'),5);
label('tray',t('Tray','트레이'),6);
label('new',t('＋  New note','＋  새 메모'),7);
label('section',stage === 1 ? t('GETTING STARTED','시작하기') : t('MY NOTES','내 메모'));
label('crumb',stage === 1 ? t('Welcome','환영합니다') : db ? t('Library  /  All notes','보관함  /  모든 메모') : t('Notebook  /  Draft','노트  /  초안'));
$('search').placeholder = t('Search notes…','메모 검색…');
$('search').hidden = !db;
$('title').placeholder = t('Untitled','제목 없음');
$('body').placeholder = t('Start writing…','여기에 메모를 입력하세요…');
$('title').setAttribute('aria-label', t('Title','제목'));
$('body').setAttribute('aria-label', t('Note','메모'));
$('language').onclick = () => {
  if (!dirty) {
    sessionStorage.setItem('notes.language',locale === 'ko' ? 'en' : 'ko');
    location.reload();
  } else status(t('Save before switching language.','언어를 변경하기 전에 저장하세요.'));
};
function render() {
  nav.replaceChildren();
  for (const note of notes) {
    if (!note.content.toLowerCase().includes($('search').value.toLowerCase())) continue;
    const item = document.createElement('button');
    const [title, line] = note.content.split('\n');
    const heading = document.createElement('strong'), snippet = document.createElement('span');
    heading.textContent = title || $('title').placeholder;
    snippet.textContent = line || '';
    item.append(heading,snippet);
    if (note === current) item.className = 'selected';
    item.onclick = () => select(note);
    nav.append(item);
  }
}
function count() {
  $('length').textContent = $('body').value.length + t(' characters','자');
}
function select(note) {
  if (dirty) return status(t('Save the current note first.','먼저 현재 메모를 저장하세요.'));
  current = note;
  const [title,...lines] = note.content.split('\n');
  $('title').value = title;
  $('body').value = lines.join('\n');
  count();
  render();
  status(db ? 'SQLite  ·  ' + notes.length + t(' notes','개 메모') : t('Local file','로컬 파일'));
}
async function store(note) {
  if (db) await db.execute({ sql:'INSERT OR REPLACE INTO notes(id, content) VALUES (?, ?)', parameters:[text(note.id),text(note.content)] });
  else await call('note.save', note.content);
}
async function save() {
  const note = current, content = value();
  $('save').disabled = true;
  try {
    await store({id:note.id,content});
    note.content = content;
    if (current === note) dirty = content !== value();
    render();
    if (!dirty) status(t('✓  Saved locally','✓  저장 완료'));
  } finally { $('save').disabled = false; }
}
$('save').onclick = action(save);
$('editor').oninput = () => { dirty = true; count(); status(t('Unsaved changes','저장하지 않은 변경 사항')); };
$('search').oninput = render;
$('new').onclick = () => {
  if (dirty) return status(t('Save the current note first.','먼저 현재 메모를 저장하세요.'));
  $('search').value = '';
  const note = { id:newId(), content:'\n' };
  notes.unshift(note);
  select(note);
  $('title').focus();
};
const theme = () => document.body.dataset.theme;
function preferences(color,size) {
  document.body.dataset.theme = color;
  document.body.style.setProperty('--size',size+'px');
  localStorage.setItem('notes.theme',color);
  localStorage.setItem('notes.size',size);
}
function panel(title, html) {
  $('panel').innerHTML = '<h2></h2>' + html;
  $('panel').firstChild.textContent = title;
  dialog.showModal();
}
function settings() {
  panel(t('Editor settings','편집기 설정'), `
    <div class="row"><b>${t('Theme','테마')}</b><div><button id="light">${t('Light','밝게')}</button><button id="dark">${t('Dark','어둡게')}</button></div></div>
    <div class="row"><b>${t('Text size','글자 크기')}</b><div><button id="s15">15</button><button id="s17">17</button><button id="s20">20</button></div></div>
    <p>${t('Changes are saved in this WebView profile.','변경 사항은 이 WebView 프로필에 저장됩니다.')}</p>
    <button id="done" class="primary">${t('Done','완료')}</button>`);
  const mark = () => {
    for (const id of ['light','dark','s15','s17','s20'])
      $(id).classList.toggle('selected',id === theme() || id === 's'+localStorage.getItem('notes.size'));
  };
  for (const id of ['light','dark']) $(id).onclick = () => { preferences(id,localStorage.getItem('notes.size')); mark(); };
  for (const size of [15,17,20]) $('s'+size).onclick = () => { preferences(theme(),size); mark(); };
  mark();
  $('done').onclick = () => dialog.close();
}
$('settings').onclick = settings;
async function runImport() {
  if (dirty || importing) return status(t('Save your changes first.','변경 사항을 먼저 저장하세요.'));
  importing = new AbortController();
  panel(t('Import sample notes','예제 메모 가져오기'), `<p id="progress"></p><progress max="6" value="0"></progress>
    <button id="cancel" class="primary">${t('Cancel','취소')}</button>`);
  const stop = () => importing?.abort();
  $('cancel').onclick = stop;
  $('progress').textContent = '0 / 6';
  dialog.oncancel = e => { e.preventDefault(); stop(); };
  try {
    const options = {signal: importing.signal, bufferSize:2};
    for await (const n of client.stream(defineStreamEndpoint('jobs.run'), samples.length, options)) {
      if (importing.signal.aborted) break;
      const note = {id:newId(), content:samples[n-1]};
      if (db) { await store(note); notes.push(note); }
      else {
        const content = current.content + '\n\n' + note.content;
        await store({content});
        current.content = content;
      }
      $('progress').textContent = n+' / 6   ·   '+note.content.split('\n')[0];
      document.querySelector('progress').value = n;
      select(current);
    }
    status(importing.signal.aborted ? t('Import cancelled','가져오기 취소됨') : t('Import complete','가져오기 완료'));
  } catch(e) {
    if (!importing.signal.aborted) throw e;
    status(t('Import cancelled','가져오기 취소됨'));
  } finally { importing = null; dialog.oncancel = null; dialog.close(); }
}
$('import').onclick = action(runImport);
const preview = () => call('notes.preview',locale+'\n'+theme()+'\n'+value());
$('preview').onclick = action(preview);
async function initTray() {
  const menu = [{id:'open',text:t('Show Notes','메모 열기')},{id:'quit',text:t('Quit','종료')}];
  tray = await api.createTray({tooltip:'NetWiv Notes',menu,menuPolicy:'PrimaryAndContext'});
  async function listen() {
    for await (const {itemId} of tray.menuEvents()) {
      await api.window().setVisible(true);
      await api.window().focus();
      if (itemId === 'quit') {
        if (dirty) status(t('Save before quitting.','종료 전에 저장하세요.'));
        else await api.app.exit();
      }
    }
  }
  listen().catch(async error => { await api.window().setVisible(true); $('tray').hidden = true; report(error); });
  $('tray').onclick = () => {
    panel(t('System tray','시스템 트레이'), `<p>${t('Select the Notes icon in the system tray to open its menu.','시스템 트레이에서 Notes 아이콘을 선택하면 메뉴가 열립니다.')}</p>
      <div class="row"><b>${menu[0].text}</b><span>${t('Restore the window','창 다시 표시')}</span></div>
      <div class="row"><b>${menu[1].text}</b><span>${t('Exit the app','앱 종료')}</span></div>
      <button class="primary" id="hide">${t('Hide to tray','트레이로 숨기기')}</button>
      <button id="back">${t('Back','돌아가기')}</button>`);
    $('back').onclick = () => dialog.close();
    $('hide').onclick = action(async () => { dialog.close(); await api.window().setVisible(false); });
  };
}
window.addEventListener('pagehide', () => client.dispose(), {once:true});
if (stage === 1) {
  $('welcome').hidden = false;
  label('intro',t('Enter your name to call the C# greeting endpoint.','이름을 입력해 C# 인사 함수를 호출하세요.'));
  label('send',t('Greet','인사하기'));
  nav.textContent = t('01   ·   First call','01   ·   첫 호출');
  document.querySelector('form').onsubmit = action(async e => {
    e.preventDefault();
    $('reply').textContent = await call('greet',$('name').value);
  });
  status(t('Connected to C#','C# 연결됨'));
  if (demo) document.querySelector('form').requestSubmit();
} else {
  if (stage >= 3) preferences(localStorage.getItem('notes.theme') || (demo && stage === 3 ? 'dark' : 'light'),localStorage.getItem('notes.size') || '17');
  if (db) {
    await db.execute({sql:'CREATE TABLE IF NOT EXISTS notes(id TEXT PRIMARY KEY, content TEXT NOT NULL)'});
    if (demo) for (const [i,content] of samples.entries()) await store({id:String(i),content});
    const rows = await db.query({sql:'SELECT id, content FROM notes ORDER BY rowid DESC'});
    notes = rows.map(row => ({id:row.id.text,content:row.content.text}));
    if (demo) notes.reverse();
  } else {
    notes = [{id:'draft',content:await call('note.load') || samples[0]}];
  }
  if (!notes.length) notes.push({id:newId(),content:samples[0]});
  select(notes[0]);
  $('editor').hidden = false;
  if (stage >= 6) try { await initTray(); } catch(e) { $('tray').hidden = true; report(e); }
  if (demo) {
    if (stage === 2) await save();
    if (stage === 3) settings();
    if (stage === 4) await runImport();
    if (stage === 5) await preview();
    if (stage === 6) $('tray').click();
  }
}
