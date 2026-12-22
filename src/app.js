const $ = (id) => document.getElementById(id);
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const paths = {
  settings:
    'M3 6h3m4 0h11M3 12h11m4 0h3M3 18h5m4 0h9M10 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M18 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0M12 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  sun: 'M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  moon: 'M21 13A9 9 0 0 1 11 3a7.5 7.5 0 0 0 10 10Z',
  snow: 'M12 2v20M9.5 4 12 6.5 14.5 4M9.5 20l2.5-2.5 2.5 2.5M3.34 7l17.32 10M3.34 17 20.66 7M4 10l3.25-.75L6.5 6M17.5 18l-.75-3.25L20 14M4 14l3.25.75L6.5 18M17.5 6l-.75 3.25L20 10',
  players:
    'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 4a4 4 0 0 1 0 7 M17 14q5 1 5 7',
  history: 'M3 5v5h5 M3.5 9a9 9 0 1 1 .4 7 M12 7v5l3 2',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  collapse: 'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
  check: 'm4 12 5 5 11-11',
  x: 'M5 5l14 14M5 19 19 5',
  cup: 'M6 3h12v6a6 6 0 0 1-12 0Z M6 5H2q0 7 5 7 M18 5h4q0 7-5 7 M12 15v5m-5 1h10',
  volume: 'M3 9h4l5-4v14l-5-4H3Z M16 8q4 4 0 8 M19 5q7 7 0 14',
  muted: 'M3 9h4l5-4v14l-5-4H3Z M16 9l6 6m0-6-6 6',
  timer: 'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M12 14V9 M9 2h6m-3 0v4m6 2 2-2',
  undo: 'M4 9h11a6 6 0 0 1 0 12H9M9 4 4 9l5 5',
  restart: 'M3 3v6h6M3.8 8A9 9 0 1 1 4 16',
  pause: 'M8 5v14m8-14v14',
  play: 'M6 4v16l13-8z',
  flag: 'M5 21V4q3-2 7 0t8 0v10q-4 2-8 0t-7 0',
  dice: 'M6 3h12a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z M8 8h.3M16 16h.3M12 12h.3M8 16h.3M16 8h.3',
  plus: 'M12 4v16M4 12h16',
  star: 'm12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
};
const icon = (n) => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + paths[n] + '"/></svg>';
document
  .querySelectorAll('[data-icon]')
  .forEach((b) => b.insertAdjacentHTML('afterbegin', icon(b.dataset.icon)));
const color = (i) => '--t:var(--tone' + (i % 5) + ');--tile:var(--fill' + (i % 5) + ')';
let appearanceKey = 'quiz.appearance.v2';
const root = document.documentElement;
let light = false,
  festive = false,
  snowEnabled = true;
function snowfall() {
  const layer = $('snowfall');
  layer.hidden = !(festive && snowEnabled);
  if (layer.hidden || layer.childElementCount) return;
  // Separate layers of small, drifting flakes. CSS handles motion without a JS loop.
  for (let i = 0; i < 58; i++) {
    const flake = document.createElement('i'),
      depth = Math.random();
    if (i % 4 === 0) flake.innerHTML = icon('snow');
    flake.style.left = Math.random() * 100 + '%';
    flake.style.opacity = 0.22 + depth * 0.42;
    flake.style.setProperty('--diameter', 1.6 + 3.4 * depth + 'px');
    flake.style.setProperty('--drift', (Math.random() - 0.5) * 130 + 'px');
    flake.style.animationDuration = 24 - depth * 13 + 's';
    flake.style.animationDelay = -Math.random() * 25 + 's';
    layer.append(flake);
  }
}
function courseTheme() {
  appearanceKey = 'quiz.appearance.v2.' + BANK.version;
  festive = BANK.festive;
  try {
    const prefs = JSON.parse(localStorage.getItem(appearanceKey));
    light = prefs?.light === true;
    if (prefs?.defaultFestive === BANK.festive) festive = prefs.festive;
    snowEnabled = prefs?.snowEnabled !== false;
  } catch {}
  appearance();
}
function appearance() {
  root.dataset.theme = light ? 'light' : 'dark';
  root.classList.toggle('festive', festive);
  snowfall();
  const theme = $('theme'),
    snow = $('festive');
  theme.innerHTML = icon(light ? 'moon' : 'sun');
  theme.title = light ? 'Включить тёмную тему' : 'Включить светлую тему';
  theme.setAttribute('aria-label', theme.title);
  snow.setAttribute('aria-pressed', String(festive));
  snow.title = (festive ? 'Выключить' : 'Включить') + ' новогоднее оформление';
}
function updateAppearance() {
  appearance();
  fit();
  try {
    localStorage.setItem(appearanceKey, JSON.stringify({ light, festive, snowEnabled, defaultFestive: BANK.festive }));
  } catch {}
}
$('theme').onclick = () => {
  light = !light;
  updateAppearance();
};
$('festive').onclick = () => {
  festive = !festive;
  updateAppearance();
};
appearance();
const dialog = $('dialog'), sessions = new Map();
let BANK, key, names, total, lastClosed = null;
let state,
  ac,
  master,
  noteTimer,
  warning = false;
function pick(a) {
  return a[Math.floor(Math.random() * a.length)];
}
function fresh(players = [], goal = BANK.goal, auto = true, game = 1) {
  return {
    game, active:null, bonuses:[], previous:[], ended:false,
    startedAt: null,
    finishedAt: null,
    groups: deal(BANK, game),
    durations: BANK.levels.map((l) => l.seconds),
    volume: 80,
    players: players.map((name) => ({ name, score: 0 })),
    goal,
    used: [],
    current: null,
    history: [],
    muted: false,
    auto,
  };
}
function note(t) {
  clearTimeout(noteTimer);
  $('alert').textContent = t;
  $('alert').hidden = false;
  noteTimer = setTimeout(() => ($('alert').hidden = true), 2200);
}
function save() {
  sessions.set(key, state);
  try {
    localStorage.setItem(key, JSON.stringify(state));
  } catch (e) {
    if (!warning) note('Браузер не сохранил игру. Не закрывайте вкладку.');
    warning = true;
  }
}
function chooseCourse() {
  modal('Выберите курс', BANKS.map((course, i) =>
    '<button class="course" data-course="' + i + '">' + esc(label(course)) +
    '<small>Вопросов ' + Object.keys(course.questions).length + '</small></button>'
  ).join(''));
  $('dismiss').hidden = !BANK;
  dialog.querySelectorAll('[data-course]').forEach((button) => {
    button.onclick = () => startCourse(BANKS[button.dataset.course]);
  });
}
dialog.oncancel = (e) => { if (!BANK) e.preventDefault(); };
$('courses').onclick = chooseCourse;
function startCourse(course) {
  if (dialog.open) dialog.close();
  BANK = course;
  names = BANK.categories;
  courseTheme();
  key = 'quiz.v5.' + BANK.version;
  state = sessions.get(key);
  try {
    state ??= JSON.parse(localStorage.getItem(key));
  } catch {}
  if (!state || !Array.isArray(state.groups) || state.groups.length !== BANK.groups.length)
    state = fresh();
  total = state.groups.reduce((a, g) => a + g.ids.length, 0);
  $('brand').textContent = $('brand').title = label(BANK);
  document.title = label(BANK) + ' · QuizMandarin';
  $('root').hidden = false;
  $('courses').hidden = BANKS.length === 1;
  render();
  if (state.ended) summary();
}
function remaining(c) {
  return c.until === null ? c.left : Math.max(0, c.until - Date.now());
}
function drawBoard() {
  const m = $('matrix'), levels = BANK.levels, used = new Set(state.used);
  m.style.setProperty('--r', names.length);
  m.style.setProperty('--grid-min', 165 + levels.length * 150 + 'px');
  m.style.setProperty('--n', levels.length);
  let html = '<div class="heading">Тема</div>';
  levels.forEach((level, i) => {
    html += `<div class="heading" data-col="${i}" style="${color(i)}">${level.points}
      <small>${icon('timer')}${state.durations[i]} с</small></div>`;
  });
  names.forEach((name, k) => {
    const sub = BANK.subtitles[k];
    html += `<div class="category" data-row="${k}"><span class="num">${String(BANK.numbers[k]).padStart(2,'0')}</span>
      <div>${esc(name)}${sub ? '<small class="desc">' + esc(sub) + '</small>' : ''}</div></div>`;
    levels.forEach((level, i) => {
      const j = k * levels.length + i, g = state.groups[j], n = g.ids.length;
      const rows = n <= 6 ? 1 : Math.max(2, Math.ceil(n / 8));
      const cols = Math.max(1, Math.ceil(n / rows));
      const buttons = g.ids.map((_, p) => {
        const slot = j + ':' + p, taken = used.has(slot);
        const title = esc(name) + ' · ' + level.points + ' · № ' + (p+1);
        return `<button data-slot="${slot}" title="${title}" class="tile${taken?' used':''}${lastClosed===slot?' last':''}"
          ${taken?'disabled aria-label="Сыгран"':''}>${p+1}</button>`;
      });
      const free = g.ids.reduce((sum, _, p) => sum + !used.has(j + ':' + p), 0);
      const style = color(i) + ';--cols:' + cols + ';--rows:' + rows;
      html += `<div class="tiles${free?'':' done'}" data-group="${j}" style="${style}">`;
      if (free) html += buttons.join('') +
        `<button class="tile dice" data-random="${j}" aria-label="Случайный билет, осталось ${free}"
          title="Случайный билет · осталось ${free}">${icon('dice')}<span>${free}</span></button>`;
      else if (n) html += icon('check') + 'Сыграно';
      html += '</div>';
    });
  });
  m.innerHTML = html;
  lastClosed = null;
}
function highlight(event) {
  const cell = event.target.closest('.tiles');
  $('matrix').querySelectorAll('.focused').forEach(el => el.classList.remove('focused'));
  if (!cell || cell.classList.contains('done')) return;
  const g = state.groups[cell.dataset.group];
  for (const el of [cell, $('matrix').querySelector('[data-row="' + g.k + '"]'),
     $('matrix').querySelector('[data-col="' + g.l + '"]')]) el.classList.add('focused');
}
$('matrix').onpointerover = $('matrix').onfocusin = highlight;
$('matrix').onpointerleave = $('matrix').onfocusout = () =>
  $('matrix').querySelectorAll('.focused').forEach(el => el.classList.remove('focused'));

function drawScores() {
  let p = $('players');
  p.className = state.players.length ? '' : 'empty';
  p.innerHTML =
    state.players
      .map((s, i) => {
        const done = s.score >= state.goal;
        const selected = state.active === i;
        return `<div class="player${done?' won':''}" data-active="${selected}">
          <button class="pick" data-person="${i}" aria-pressed="${selected}" title="Выбрать игрока · ${esc(s.name)}">
            <span class="topline"><span>${esc(s.name)}</span>${done?icon('cup'):''}</span>
            <b>${s.score}</b>
          </button>
          <button class="adjust" data-adjust="${i}" title="Изменить счёт · ${esc(s.name)}"
            aria-label="Изменить счёт · ${esc(s.name)}">±</button>
          <i style="--accent:var(--tone${i%5});width:${Math.min(100,100*s.score/state.goal)}%"></i>
        </div>`;
      })
      .join('') ||
    '<span class="sub">Для начала укажите имена игроков</span><button class="primary" id="add">' +
      icon('players') +
      'Добавить игроков</button>';
  $('goal').innerHTML = icon('flag') + '<span>Порог</span><b>' + state.goal + '</b>';
  $('undo').disabled = !state.history.length || state.ended;
  $('results').hidden = !!state.current || !state.players.length;
  $('setup').disabled = $('goal').disabled = $('rulesMenu').disabled = state.ended;
  $('matrix').inert = $('players').inert = state.ended;
  $('counter').innerHTML = 'Сыграно <b>' + state.used.length + '</b> / ' + total;
  $('quick').hidden = !state.current;
  $('hint').hidden = !!state.current || !state.players.length || state.ended;
  $('hint').textContent = state.finishedAt ? 'Все вопросы сыграны' : state.active === null
    ? 'Выберите игрока по имени или клавишей 1–9'
    : 'Выберите номер или нажмите на кубик';
  if (state.current) {
    const value = BANK.levels[state.current.l].points;
    $('correct').textContent = (state.current.id?'Верно':'Бонус') + ' +' + value;
    $('half').textContent = 'Частично +' + Math.round(value / 2);
    $('half').hidden = $('wrong').hidden = !state.current.id;
    for (const action of ['correct','half','wrong']) $(action).disabled = state.active === null;
    $('manual').textContent = state.active === null ? 'Выбрать игрока' : '± Вручную';
  }
  $('mute').innerHTML = icon(state.muted ? 'muted' : 'volume');
  $('mute').title = state.muted ? 'Включить звук' : 'Выключить звук';
}
function drawCard() {
  const c = state?.current;
  if (!c) return;
  const lev = BANK.levels[c.l],
    q = BANK.questions[c.id],
    lucky = !q;
  $('card').setAttribute('style', color(c.l));
  $('qid').textContent = '№ ' + (c.pos+1);
  const g = state.groups[c.k * BANK.levels.length + c.l];
  $('reference').textContent = lucky ? '' : ticketLabel(BANK,g,c.pos,state.game).split(' · ').slice(1).join(' · ');
  $('cat').textContent = names[c.k];
  $('price').textContent = lev.points + ' б.';
  $('questionArea').innerHTML = lucky
    ? '<div class="lucky">' +
      icon('star') +
      '</div><h1 style="--size:clamp(24px,3.5vw,58px)">Счастливый билет!</h1><div style="font-size:clamp(20px,2.7vw,50px);color:var(--lime)">+' +
      lev.points +
      ' б. без ответа</div><small class="sub">Вопрос останется на табло</small>'
    : '<h1></h1>';
  if (q) {
    richText($('questionArea').firstElementChild, q);
    const media = BANK.images[c.id];
    if (media) {
      const img = document.createElement('img');
      img.alt = media.alt;
      img.onload = fit;
      img.src = media.url;
      $('questionArea').append(img);
    }
  }
  $('timers').hidden = $('track').hidden = lucky;
  $('spacer').hidden = !lucky;
  $('closeCard').innerHTML = icon('check') + (lucky ? 'Закрыть билет' : 'Закрыть вопрос');
  fit();
  tick();
}
function fit() {
  const c = state?.current;
  if (!c || !c.id) return;
  const h = $('questionArea').querySelector('h1');
  if (!h) return;
  let size = Math.max(20, Math.floor(Math.min(innerWidth * 0.035, innerHeight * 0.063, 70)));
  const calc = () => h.style.setProperty('--size', size + 'px');
  calc();
  while (size > 20 && document.getElementById('root').scrollHeight > innerHeight + 1) {
    size = Math.max(20, size - 2);
    calc();
  }
}
function updateDuration() {
  if (!state) return;
  const end = state.finishedAt ?? Date.now();
  const seconds = Math.max(0, Math.floor((end - (state.startedAt ?? end)) / 1000));
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60];
  if (seconds >= 3600) parts.unshift(Math.floor(seconds / 3600));
  const value = parts.map((part) => String(part).padStart(2, '0')).join(':');
  const display = $('duration');
  if (display.textContent !== value) display.textContent = value;
}
function render() {
  updateDuration();
  $('game').textContent = 'Игра ' + state.game;
  $('courses').disabled = !!state.current;
  $('card').hidden = !state.current;
  $('stage').hidden = !!state.current;
  drawScores();
  if (state.current) drawCard();
  else drawBoard();
  save();
}
function openSlot(slot) {
  if (state.ended || state.current || state.used.includes(slot)) return;
  if (!state.players.length) {
    setup();
    return;
  }
  const [j, pos] = slot.split(':').map(Number),
    g = state.groups[j],
    bonus = (g.bonus || []).filter(p => p === pos).length > state.bonuses.filter(s => s === slot).length,
    id = bonus ? null : g.ids[pos],
    ms = state.durations[g.l] * 1000;
  state.startedAt ??= Date.now();
  state.current = {
    slot,
    pos,
    id,
    k: g.k,
    l: g.l,
    duration: state.durations[g.l],
    left: ms,
    until: id && state.auto ? Date.now() + ms : null,
  };
  render();
}
$('matrix').onclick = (e) => {
  let b = e.target.closest('button');
  if (!b || b.disabled) return;
  if (b.dataset.slot) return openSlot(b.dataset.slot);
  let j = b.dataset.random,
    free = state.groups[j].ids.map((_, p) => j + ':' + p).filter((s) => !state.used.includes(s));
  const unseen = free.filter(slot => !state.previous.includes(state.groups[j].ids[slot.split(':')[1]]));
  if (free.length) openSlot(pick(unseen.length ? unseen : free));
};
function selectPlayer(i) {
  if (!state.players[i] || state.ended) return;
  state.active = state.active === i ? null : i;
  drawScores();
  save();
  fit();
}
function closeTicket(result = null) {
  const c = state.current;
  if (!c || state.ended) return;
  const i = state.active, person = state.players[i], value = BANK.levels[c.l].points;
  if (result && !person) return note('Сначала выберите игрока');
  const delta = {correct:value, half:Math.round(value/2), wrong:0}[result];
  const entry = {
    type:'close', day:new Date().toDateString(), i, result, prev:person?.score,
    c:{...c, left:remaining(c), until:null},
    text: (c.id ? ticketCode(BANK,c,c.pos) : 'Бонус') + ' · ' + names[c.k],
  };
  if (result) {
    person.score += delta;
    entry.text += ' · ' + person.name + ' +' + delta;
    if (!state.muted && state.volume) sound(result === 'wrong' ? 'no' :
      person.score >= state.goal && entry.prev < state.goal ? 'win' : 'yes', $(result));
  } else if (!state.muted && state.volume) sound('close');
  if (c.id) {
    state.used.push(c.slot);
    lastClosed = c.slot;
  } else state.bonuses.push(c.slot);
  state.history.push(entry);
  state.current = null;
  if (state.used.length === total) state.finishedAt = Date.now();
  render();
  if (result) note(person.name + ' · +' + delta + ' · ' + person.score + ' б.');
  if (state.finishedAt) summary();
}
$('closeCard').onclick = () => closeTicket();
for (const action of ['correct','half','wrong']) $(action).onclick = () => closeTicket(action);
$('manual').onclick = () => {
  if (state.active !== null) return score(state.active);
  modal('Кто отвечает?', state.players.map((person,i) =>
    '<button class="course" data-select="'+i+'">'+esc(person.name)+'</button>').join(''));
  dialog.querySelectorAll('[data-select]').forEach(b=>b.onclick=()=>{
    dialog.close();
    selectPlayer(Number(b.dataset.select));
  });
};

function results() {
  const closed = state.history.filter(a => a.type === 'close' && a.c.id);
  return state.players.map((p,i) => {
    const replies = closed.filter(a => a.i === i);
    return {...p, count:replies.length, pass:p.score >= state.goal,
      topics:names.map((_,k) => replies.filter(a => a.c.k === k).length)};
  });
}
function exportCsv() {
  const rows = [['Курс','Игра','Время','Участник','Баллы','Порог','Результат','Вопросов',...names],
    ...results().map(p => [label(BANK),state.game,$('duration').textContent,p.name,p.score,state.goal,
      p.pass?'Зачёт':'Ниже порога',p.count,...p.topics])];
  const field = v => '"' + String(v).replace(/^(?=\s*[=+@-])/, "'").replaceAll('"','""') + '"';
  const csv = rows.map(row => row.map(field).join(';')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  link.download = 'Итоги-' + label(BANK) + '-' + state.game + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href),1000);
}
function summary() {
  updateDuration();
  const rows = results().map(p => `<div><strong>${esc(p.name)}</strong>
    <span>Вопросов ${p.count}</span><b class="${p.pass?'passed':''}">${p.score} б. ${p.pass?'✓':''}</b></div>`).join('');
  const counts = names.map((name,k) => {
    const n = state.groups.filter(g=>g.k===k).reduce((a,g)=>a+g.ids.length,0);
    const played = state.used.filter(slot=>state.groups[slot.split(':')[0]].k===k).length;
    return '<div>'+esc(name)+'<b>'+played+' / '+n+'</b></div>';
  }).join('');
  modal(state.ended ? 'Игра завершена' : 'Итоги игры', `
    <p>${$('duration').textContent} · Вопросов ${state.used.length} из ${total} · Порог ${state.goal} б.</p>
    <div class="summary">${rows}</div>
    <details><summary>По темам</summary><div class="summary">${counts}</div></details>
    <div class="actions"><button id="csv">Скачать CSV</button>
    <button id="finish" class="primary">${state.ended ? 'Продолжить' : 'Завершить игру'}</button></div>`);
  $('csv').onclick = exportCsv;
  $('finish').onclick = () => {
    if (state.ended) {
      if (state.startedAt && state.used.length < total) state.startedAt += Date.now() - state.finishedAt;
      state.ended = false;
      if (state.used.length < total) state.finishedAt = null;
      dialog.close();
    } else {
      state.ended = true;
      state.finishedAt ??= Date.now();
      summary();
    }
    render();
  };
}
$('results').onclick = summary;
function toggleMenu(open) {
  $('panel').hidden = !open;
  $('menu').setAttribute('aria-expanded',String(open));
}
$('menu').onclick = () => toggleMenu($('panel').hidden);
document.addEventListener('click',e => {
  if (!e.target.closest('#menu')) toggleMenu(false);
});
$('rulesMenu').onclick = () => $('goal').click();
$('keys').onclick = () => modal('Клавиши', '<p>1–9　Выбрать игрока</p><p>Пробел　Пауза или пуск</p><p>Enter　Засчитать и закрыть</p><p>Esc　Закрыть без начисления</p><p>⌘ / Ctrl + Z　Отменить действие</p><p>F　Полный экран</p>');

function tick() {
  updateDuration();
  const c = state?.current;
  if (!c || !c.id) return;
  const ms = remaining(c),
    n = Math.ceil(ms / 1000),
    running = c.until !== null;
  $('clock').textContent = n
    ? Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
    : 'Время вышло';
  $('clockrow').classList.toggle('ending', n <= 10);
  $('run').style.width = ms / ((c.duration ?? state.durations[c.l]) * 10) + '%';
  const action = running && ms ? 'pause' : 'play';
  if ($('pause').dataset.action !== action) {
    $('pause').dataset.action = action;
    $('pause').innerHTML = icon(action);
    $('pause').title = action === 'pause' ? 'Пауза' : 'Запустить';
  }
}
$('pause').onclick = () => {
  const c = state?.current;
  if (!c || !c.id) return;
  const n = remaining(c);
  if (c.until !== null && n) {
    c.left = n;
    c.until = null;
  } else {
    c.left = n || (c.duration ?? state.durations[c.l]) * 1000;
    c.until = Date.now() + c.left;
  }
  tick();
  save();
};
$('restart').onclick = () => {
  const c = state?.current;
  if (!c || !c.id) return;
  c.left = (c.duration ?? state.durations[c.l]) * 1000;
  c.until = Date.now() + c.left;
  tick();
  save();
};
setInterval(tick, 200);
window.addEventListener('resize', fit);
function modal(title, body) {
  if (dialog.open) dialog.close();
  dialog.innerHTML =
    '<div class="flex"><h2>' +
    esc(title) +
    '</h2><div class="grow"></div><button id="dismiss" class="bare" title="Закрыть">' +
    icon('x') +
    '</button></div>' +
    body;
  $('dismiss').onclick = () => dialog.close();
  dialog.showModal();
}
function readPlayers(field) {
  const people = field.value
    .split(/\n/)
    .map((n) => n.trim())
    .filter(Boolean);
  return people.length && people.every((n) => n.length <= 42) && new Set(people).size === people.length
    ? people
    : null;
}
function playedToday() {
  const date = new Date().toDateString();
  if (state.day !== date) return [];
  return state.played || [];
}
function rememberPlayed() {
  const played = state.history.filter(a => a.type === 'close' && a.c.id && a.day === new Date().toDateString()).map(a=>a.c.id);
  state.played = [...new Set([...playedToday(), ...played])];
  state.day = new Date().toDateString();
}
function confirmReset(people, goal, auto, fromSetup = false) {
  modal(
    'Начать новую игру?',
    '<p>Билеты перемешаются, счёт, время игры и история обнулятся. На телефоне выберите «Игра ' + (state.game + 1) + '».</p>' +
      '<p>Участники — <b>' +
      esc(people.join(', ')) +
      '</b>. Порог — ' +
      goal +
      ' баллов.</p>' +
      (fromSetup
        ? ''
        : '<label><input type="checkbox" id="changeGroup"> Сменить участников</label>' +
          '<label id="roster" hidden>По одному имени на строке<textarea rows="4" id="replacement" placeholder="Анна&#10;Иван&#10;Мария"></textarea></label>') +
      '<label><input type="checkbox" id="priority"> Кубик сначала выбирает вопросы, которые ещё не играли сегодня</label>' +
      '<div class="warn" id="resetError" role="alert"></div>' +
      '<div class="actions"><button id="back">Отмена</button><button id="accept" class="primary">Начать заново</button></div>',
  );
  if (!fromSetup)
    $('changeGroup').onchange = () => {
      $('roster').hidden = !$('changeGroup').checked;
      $('resetError').textContent = '';
      if (!$('roster').hidden) $('replacement').focus();
    };
  $('back').onclick = () => dialog.close();
  $('accept').onclick = () => {
    const names = $('changeGroup')?.checked ? readPlayers($('replacement')) : people;
    if (!names) {
      $('resetError').textContent = 'Укажите разные имена до 42 символов.';
      return;
    }
    rememberPlayed();
    state = {
      ...fresh(names, goal, auto, state.game + 1),
      day:state.day, played:state.played,
      previous: $('priority').checked ? playedToday() : [],
      muted: state.muted,
      durations: state.durations,
      volume: state.volume,
    };
    clearTimeout(noteTimer);
    $('alert').hidden = true;
    dialog.close();
    render();
  };
}
$('newGame').onclick = () =>
  state.players.length
    ? confirmReset(
        state.players.map((p) => p.name),
        state.goal,
        state.auto,
      )
    : setup();
function setup() {
  const old = state.players,
    initial = !old.length,
    values = old.map((p) => p.name).join('\n');
  modal(
    initial ? 'Начать игру' : 'Игроки',
    (initial ? '' : '<p>Счёт сохраняется по строкам. Добавляйте имена в конце.</p>') +
      '<label>По одному имени в строке<textarea id="names" rows="5" placeholder="Анна&#10;Иван&#10;Мария">' +
      esc(values) +
      '</textarea></label>' +
      '<p>Порог — ' +
      state.goal +
      ' б.</p>' +
      '<div id="err"  class="warn"></div><div class="actions">' +
      (initial ? '' : '<button id="reset">Новая игра</button>') +
      '<button class="primary" id="apply">' +
      (initial ? 'Начать' : 'Сохранить') +
      '</button></div>',
  );
  function apply(reset) {
    const people = readPlayers($('names')),
      goal = state.goal,
      auto = state.auto;
    if (!people) {
      $('err').textContent = 'Укажите разные имена до 42 символов.';
      return;
    }
    if (!reset && people.length < old.length) {
      $('err').textContent =
        'Чтобы убрать участника, начните новую игру. Остальные баллы и билеты тоже сбросятся.';
      return;
    }
    if (reset && !initial) return confirmReset(people, goal, auto, true);
    state.players = people.map((name, i) => ({ name, score: old[i]?.score || 0 }));
    state.goal = goal;
    state.auto = auto;
    dialog.close();
    render();
  }
  $('apply').onclick = () => apply(false);
  if (!initial) $('reset').onclick = () => apply(true);
  $('names').onkeydown = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      apply(false);
    }
  };
  if (initial) $('names').focus();
}
$('setup').onclick = setup;
$('goal').onclick = () => {
  const timers = BANK.levels
    .map(
      (l, i) =>
        '<label>' +
        l.points +
        ' б.<input type="number" required min="1" max="3600" data-time="' +
        i +
        '" value="' +
        state.durations[i] +
        '"></label>',
    )
    .join('');
  modal(
    'Настройки',
    '<form id="rules"><label>Проходной балл<input id="target" type="number" required min="1" max="999999999" value="' +
      state.goal +
      '"></label>' +
      '<fieldset><legend>Время на ответ, с</legend><div class="times">' +
      timers +
      '</div>' +
      '<label><input id="auto" type="checkbox" ' +
      (state.auto ? 'checked' : '') +
      '> Запускать таймер при открытии</label>' +
      '<small>Время изменится со следующего вопроса.</small></fieldset>' +
      '<label class="loudness">Громкость <output id="percent">' +
      state.volume +
      '%</output><input id="volume" type="range" min="0" max="100" value="' +
      state.volume +
      '"></label>' +
      '<div class="soundbar samples"><button type="button" class="yes" data-test="yes">Верно</button><button type="button" class="no" data-test="no">Неверно</button><button type="button" class="win" data-test="win">Фанфары</button></div>' +
      '<label><input id="snowSwitch" type="checkbox" ' +
      (snowEnabled ? 'checked' : '') +
      '> Падающий снег в новогодней теме</label>' +
      '<div class="actions"><button id="defaults" type="button">По умолчанию</button><button class="primary" id="saveRules">Сохранить</button></div></form>',
  );
  const volume = $('volume'),
    times = Array.from(dialog.querySelectorAll('[data-time]'));
  volume.oninput = () => {
    $('percent').textContent = volume.value + '%';
  };
  dialog
    .querySelectorAll('[data-test]')
    .forEach((b) => (b.onclick = () => sound(b.dataset.test, b, +volume.value)));
  $('defaults').onclick = () => {
    $('target').value = BANK.goal;
    times.forEach((t, i) => (t.value = BANK.levels[i].seconds));
    $('auto').checked = $('snowSwitch').checked = true;
    volume.value = 80;
    volume.oninput();
  };
  $('rules').onsubmit = (e) => {
    e.preventDefault();
    if (!$('rules').reportValidity()) return;
    state.goal = +$('target').value;
    state.auto = $('auto').checked;
    state.durations = times.map((t) => +t.value);
    state.volume = +volume.value;
    snowEnabled = $('snowSwitch').checked;
    dialog.close();
    updateAppearance();
    render();
  };
};
function score(i) {
  let person = state.players[i],
    levels = BANK.levels.map((l) => l.points),
    base = state.current ? BANK.levels[state.current.l].points : levels[0];
  const buttons = (sign) =>
    levels
      .map(
        (n) =>
          '<button class="' +
          (sign === 1 ? 'yes' : 'no') +
          '" data-delta="' +
          sign * n +
          '">' +
          (sign === 1 ? '+' : '−') +
          n +
          '</button>',
      )
      .join('');
  modal(
    person.name,
    '<p>Сейчас ' +
      person.score +
      ' из ' +
      state.goal +
      ' баллов. Быстрые кнопки меняют счёт сразу.</p><div class="scorer">' +
      buttons(1) +
      buttons(-1) +
      '</div><form id="pointsForm"><label>Своя поправка со знаком, например 50 или −25<input id="custom" type="number" step="1" required value="' +
      base +
      '"></label><div class="actions"><span class="grow" id="next"></span><button type="submit" class="primary">Применить</button></div></form>',
  );
  function change(d) {
    if (!Number.isSafeInteger(d) || !Number.isSafeInteger(person.score + d)) return;
    let prev = person.score,
      next = Math.max(0, prev + d);
    dialog.close();
    if (prev === next) {
      note('Счёт не изменился');
      return;
    }
    state.history.push({
      type: 'score',
      i,
      prev,
      text:
        person.name +
        ' · ' +
        prev +
        ' → ' +
        next +
        (state.current ? ' · ' + (state.current.id ? ticketCode(BANK, state.current, state.current.pos) : 'бонус') : ''),
    });
    person.score = next;
    drawScores();
    fit();
    save();
    if (prev < state.goal && next >= state.goal) note(person.name + ' набирает ' + next + ' баллов!');
  }
  dialog.querySelectorAll('[data-delta]').forEach((b) => (b.onclick = () => change(+b.dataset.delta)));
  $('custom').oninput = () =>
    ($('next').textContent = 'Итого ' + Math.max(0, person.score + Number($('custom').value)));
  $('custom').oninput();
  $('custom').select();
  $('pointsForm').onsubmit = (e) => {
    e.preventDefault();
    change(Number($('custom').value));
  };
}
$('players').onclick = (e) => {
  let b = e.target.closest('button');
  if (!b || state.ended) return;
  if (b.id === 'add') return setup();
  if (b.dataset.adjust !== undefined) score(Number(b.dataset.adjust));
  else selectPlayer(Number(b.dataset.person));
};
function undo() {
  if (state.ended) return;
  let a = state.history.at(-1);
  if (!a) return;
  if (a.type === 'close' && state.current) {
    note('Сначала закройте текущий билет');
    return;
  }
  if (a.type === 'close') {
    state.finishedAt = null;
    state.current = a.c;
    if (a.result) state.players[a.i].score = a.prev;
    if (!a.c.id) state.bonuses.pop();
    state.used = state.used.filter((s) => s !== a.c.slot);
  } else state.players[a.i].score = a.prev;
  state.history.pop();
  render();
  note('Отменено · ' + a.text);
}
$('undo').onclick = undo;
$('log').onclick = () => {
  modal(
    'История игры',
    '<p>Последние действия показаны первыми.</p><div class="hist">' +
      (state.history
        .slice()
        .reverse()
        .map((a) => '<div>' + esc(a.text) + '</div>')
        .join('') || 'Здесь появятся изменения счёта и закрытые билеты.') +
      '</div><div class="actions"><button id="undoLog" ' +
      (state.history.length ? '' : 'disabled') +
      '>Отменить последнее</button></div>',
  );
  $('undoLog').onclick = () => {
    dialog.close();
    undo();
  };
};
$('fs').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    note('Включите полный экран через меню браузера');
  }
};
document.addEventListener('fullscreenchange', () => {
  $('fs').innerHTML = icon(document.fullscreenElement ? 'collapse' : 'expand');
  fit();
});
$('mute').onclick = () => {
  state.muted = !state.muted;
  if (state.muted && ac) {
    ac.close();
    ac = null;
  }
  drawScores();
  save();
};
function sound(type, button, volume = state.volume) {
  if (!volume) {
    note('Громкость установлена на ноль');
    return;
  }
  if (state.muted) {
    note('Звук выключен');
    return;
  }
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      // A single compressor controls peaks when multiple notes overlap.
      master = ac.createDynamicsCompressor();
      master.threshold.value = -12;
      master.knee.value = 6;
      master.ratio.value = 10;
      master.attack.value = 0.002;
      master.release.value = 0.14;
      master.connect(ac.destination);
    }
    ac.resume();
    const output = ac.createGain();
    output.gain.value = (volume / 100) * 2.7;
    output.connect(master);
    const now = ac.currentTime + 0.02;
    function tone(f, start, len, vol = 0.13, wave = 'sine', to = 0) {
      const o = ac.createOscillator(),
        g = ac.createGain(),
        t = now + start;
      o.type = wave;
      o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g);
      g.connect(output);
      o.start(t);
      o.stop(t + len + 0.01);
    }
    if (type === 'close') {
      tone(660, 0, 0.10, 0.085);
      tone(440, 0.07, 0.16, 0.075);
      return;
    }
    if (type === 'yes') {
      tone(659, 0, 0.43);
      tone(988, 0.12, 0.65);
      tone(1318, 0.13, 0.48, 0.045);
    }
    if (type === 'no') {
      // Original two-note buzzer. Slight detuning and short attacks give it an edge.
      for (const [start, f, len] of [
        [0, 196, 0.19],
        [0.16, 147, 0.5],
      ]) {
        tone(f, start, len, 0.16, 'sawtooth', f * 0.85);
        tone(f * 1.025, start, len, 0.1, 'square', f * 0.87);
        tone(f * 0.5, start, len, 0.21, 'triangle', f * 0.43);
      }
    }
    if (type === 'win')
      [
        [392, 0, 0.21],
        [392, 0.15, 0.21],
        [523, 0.3, 0.4],
        [659, 0.54, 0.42],
        [784, 0.78, 0.29],
        [1046.5, 0.98, 1.75],
        [784, 0.98, 1.7],
        [659, 0.98, 1.55],
        [523, 0.98, 1.7],
      ].forEach(([f, s, d]) => {
        tone(f, s, d, 0.13, 'triangle');
        tone(f / 2, s, d, 0.067);
        tone(f * 2, s, d * 0.75, 0.024);
      });
    button.classList.add('playing');
    setTimeout(() => button.classList.remove('playing'), type === 'win' ? 2400 : 720);
  } catch {
    note('Звук недоступен в этом браузере');
  }
}
document.addEventListener('keydown', (e) => {
  if (!state || dialog.open || e.repeat || e.altKey || e.target.matches?.('input,textarea,select')) return;
  if (e.metaKey || e.ctrlKey) {
    if (e.code === 'KeyZ' && !e.shiftKey) { e.preventDefault(); $('undo').click(); }
    return;
  }
  if (e.key === 'Escape' && !$('panel').hidden) return toggleMenu(false);
  if (e.code === 'KeyF') return $('fs').click();
  if (/^[1-9]$/.test(e.key)) { selectPlayer(Number(e.key)-1); return; }
  if (!state.current) return;
  if (e.code === 'Space' && state.current.id) { e.preventDefault(); $('pause').click(); }
  if (e.key === 'Escape') { e.preventDefault(); $('closeCard').click(); }
  if (e.key === 'Enter' && !(e.target.closest?.('button') && e.target.matches(':focus-visible'))) {
    e.preventDefault(); (state.active === null ? $('manual') : $('correct')).click();
  }
});
if (BANKS.length > 1) chooseCourse();
else startCourse(BANKS[0]);
