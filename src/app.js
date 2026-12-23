const $ = (id) => document.getElementById(id);
const esc = (x) =>
  String(x).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const paths = {
  edit: 'M4 16 16.5 3.5a2.8 2.8 0 0 1 4 4L8 20l-5 1zM14 6l4 4',
  phone: 'M7 2h10q2 0 2 2v16q0 2-2 2H7q-2 0-2-2V4q0-2 2-2M11 18h2',
  mic: 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 11v1a7 7 0 0 0 14 0v-1M12 19v3',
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
let BANK, key, names, total;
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
dialog.oncancel = (e) => { if (!BANK || state?.pausedAt) e.preventDefault(); };
$('courses').onclick = chooseCourse;
function startCourse(course) {
  stopCelebration();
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
  if (state.pausedAt) pauseGame();
  else if (state.ended) summary();
}
function remaining(c) {
  return c.until === null ? c.left : Math.max(0, c.until - (state.pausedAt ?? Date.now()));
}
function drawBoard() {
  const lastClosed = state.used.at(-1);
  const m = $('matrix'), levels = BANK.levels, used = new Set(state.used);
  m.classList.toggle('flat', !!BANK.flat);
  m.style.setProperty('--r', names.length);
  m.style.setProperty('--grid-min', 165 + levels.length * 150 + 'px');
  m.style.setProperty('--n', levels.length);
  let html = '<div class="heading">Тема</div>';
  levels.forEach((level, i) => {
    html += `<div class="heading" data-col="${i}" style="${color(i)}"><span>${currency(level.points)}</span>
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
        const title = esc(name) + ' · ' + level.points + ' · № ' + ticketCode(BANK, g, p);
        return `<button data-slot="${slot}" title="${title}" class="tile${taken?' used':''}${lastClosed===slot?' last':''}"
          ${taken?'disabled aria-label="Сыгран"':''}>${p+1}</button>`;
      });
      const free = g.ids.reduce((sum, _, p) => sum + !used.has(j + ':' + p), 0);
      const style = color(i) + ';--cols:' + cols + ';--rows:' + rows;
      html += `<div class="tiles${free?'':' done'}" data-group="${j}" style="${style}">`;
      if (free) html += buttons.join('') +
        `<button class="tile dice" data-random="${j}" aria-label="Случайный билет, осталось ${free}"
          title="Случайный билет · осталось ${free}">${icon('dice')}</button>`;
      else if (n) {
        const last = g.ids.findIndex((_, pos) => lastClosed === j + ':' + pos);
        html += icon('check') + (last < 0 ? 'Сыграно' : 'Сыграно · № ' + ticketCode(BANK, g, last));
      }
      html += '</div>';
    });
  });
  m.innerHTML = html;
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

// Rewind the same journal as Undo. Each change takes one step on every chart.
function scoreCharts() {
  const changes = state.history.filter(a => a.type === 'score' || (a.type === 'close' && a.result));
  if (!changes.length) return [];
  const scores = state.players.map(p => p.score);
  const points = scores.map(score => [[changes.length, score]]);
  let peak = Math.max(1, ...scores);
  for (let x = changes.length; x > 0; x--) {
    const {i, prev} = changes[x - 1];
    points[i].push([x, scores[i]], [x - 1, prev]);
    scores[i] = prev;
    peak = Math.max(peak, prev);
  }
  return points.map((line, i) => {
    if (line.length === 1) return '';
    line.push([0, scores[i]]);
    const path = line.map(([x, y]) => x + ',' + (peak - y)).join(' ');
    return `<svg class="trend" viewBox="0 0 ${changes.length} ${peak}" preserveAspectRatio="none" aria-hidden="true">
      <polyline points="${path}" vector-effect="non-scaling-stroke"/>
    </svg>`;
  });
}

function balancePlayers() {
  const panel = $('players'), count = panel.childElementCount;
  if (!count || panel.classList.contains('empty')) return;
  const css = getComputedStyle(panel);
  const gap = parseFloat(css.columnGap);
  const width = panel.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
  const min = innerWidth <= 750 ? 105 : innerWidth <= 1040 ? 125 : 148;
  const capacity = Math.max(1, Math.floor((width + gap) / (min + gap)));
  const columns = Math.ceil(count / Math.ceil(count / capacity));
  panel.style.setProperty('--player-width', Math.floor((width + gap) / columns - gap - 1) + 'px');
}
window.addEventListener('resize', balancePlayers);

function drawScores() {
  if (state.players[state.active]?.score >= state.goal) {
    // Credit the current answer even after the winner leaves the rotation.
    if (state.current) state.current.respondent = state.active;
    state.active = null;
  }
  const charts = scoreCharts();
  const p = $('players');
  p.className = state.players.length ? '' : 'empty';
  p.innerHTML =
    state.players
      .map((s, i) => {
        const done = s.score >= state.goal;
        const selected = state.active === i;
        return `<div class="player${done?' won':''}" data-active="${selected}" style="--accent:var(--tone${i%5})">
          <button class="pick" data-person="${i}" aria-pressed="${selected}" ${done?'disabled':''} title="${esc(s.name)} · ${done?'Зачёт':'До победы ' + (state.goal - s.score) + ' 🍊'}">
            <span class="topline">${selected ? icon('mic') : ''}<span>${esc(s.name)}</span>${done?icon('cup'):''}</span>
            <span class="scoreline"><b>${s.score}</b>${mandarin}${charts[i] || ''}</span>
          </button>
          <button class="adjust" data-adjust="${i}" title="Изменить счёт · ${esc(s.name)}"
            aria-label="Изменить счёт · ${esc(s.name)}">${icon('edit')}</button>
          <i style="width:${Math.min(100,100*s.score/state.goal)}%"></i>
        </div>`;
      })
      .join('') ||
    '<span class="sub">Для начала укажите имена игроков</span><button class="primary" id="add">' +
      icon('players') +
      'Добавить игроков</button>';
  balancePlayers();
  $('goal').innerHTML = '<span>Порог</span><b>' + currency(state.goal) + '</b>';
  const last = state.history.at(-1);
  const undo = $('undo');
  undo.hidden = undo.disabled = !last || state.ended || (last.type === 'close' && !!state.current);
  const action = last?.type === 'score' ? 'Вернуть счёт' : 'Открыть снова';
  undo.querySelector('span').textContent = action;
  undo.title = last ? action + ' · ' + last.text + ' (Ctrl/⌘+Z)' : action;
  $('results').hidden = !!state.current || !state.players.length;
  $('setup').disabled = $('goal').disabled = $('rulesMenu').disabled = state.ended;
  $('matrix').inert = $('players').inert = state.ended;
  $('counter').innerHTML = 'Сыграно <b>' + state.used.length + '</b> / ' + total;
  $('quick').hidden = !state.current;
  $('hint').hidden = !!state.current || !state.players.length || state.ended;
  $('hint').textContent = state.finishedAt ? 'Все вопросы сыграны'
    : state.players.every(p => p.score >= state.goal) ? 'Все участники достигли порога'
    : state.active === null
    ? 'Выберите игрока по имени или клавишей 1–9'
    : 'Выберите номер или нажмите на кубик';
  $('mute').innerHTML = icon(state.muted ? 'muted' : 'volume');
  $('mute').title = state.muted ? 'Включить звук' : 'Выключить звук';
}
function fillQuestion(area, c) {
  richText(area.firstElementChild, BANK.questions[c.id], BANK.math);
  const media = BANK.images[c.id];
  if (media) {
    const img = new Image();
    img.alt = media.alt;
    img.onload = fit;
    img.src = media.url;
    area.append(img);
  }
}
function lastQuestion() {
  return state.history.findLast(a => a.type === 'close' && a.c.id)?.c;
}
$('review').onclick = () => {
  const c = lastQuestion();
  if (!c || state.current) return;
  modal('Повтор · ' + ticketCode(BANK, c, c.pos),
    '<div id="reviewCard"><h2></h2></div><div class="actions"><button id="backToBoard" class="primary">К табло</button></div>');
  fillQuestion($('reviewCard'), c);
  $('backToBoard').onclick = () => dialog.close();
};

function pauseGame() {
  state.pausedAt ??= Date.now();
  save();
  tick();
  modal('Перерыв', '<p>Время игры · ' + $('duration').textContent +
    '</p><button class="primary" id="resumeGame">Продолжить игру</button>');
  $('dismiss').hidden = true;
  $('resumeGame').focus();
  $('resumeGame').onclick = () => {
    const elapsed = Date.now() - state.pausedAt;
    state.startedAt += elapsed;
    if (state.current?.until) state.current.until += elapsed;
    delete state.pausedAt;
    dialog.close();
    render();
  };
}
$('breakGame').onclick = pauseGame;

function drawCard() {
  const c = state?.current;
  if (!c) return;
  const lucky = !c.id, points = BANK.levels[c.l].points;
  $('card').setAttribute('style', color(c.l));
  $('qid').textContent = '№ ' + ticketCode(BANK, c, c.pos);
  $('cat').textContent = BANK.flat ? '' : names[c.k];
  $('price').innerHTML = currency(points);
  $('price').setAttribute('aria-label', 'Стоимость — ' + points);
  $('questionArea').innerHTML = lucky
    ? '<div class="lucky">' +
      mandarin +
      '</div><h1 style="--size:clamp(24px,3.5vw,58px)">Счастливый билет!</h1><div style="font-size:clamp(20px,2.7vw,50px);color:var(--lime)">+' +
      currency(points) +
      ' без ответа</div><small class="sub">Вопрос останется на табло</small>'
    : '<h1></h1>';
  if (!lucky) fillQuestion($('questionArea'), c);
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
  if (BANK.questions[c.id].length > 100) size = Math.floor(size * .94);
  const calc = () => h.style.setProperty('--size', size + 'px');
  calc();
  while (size > 20 && document.getElementById('root').scrollHeight > innerHeight + 1) {
    size = Math.max(20, size - 2);
    calc();
  }
}
function updateDuration() {
  if (!state) return;
  const end = state.finishedAt ?? state.pausedAt ?? Date.now();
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
  $('breakGame').hidden = !state.startedAt || !!state.finishedAt;
  $('review').hidden = !!state.current || !state.used.length;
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
  if (!state.muted && state.volume) sound('prepare');
  const [j, pos] = slot.split(':').map(Number),
    g = state.groups[j],
    bonus = Math.random() < levelChance(BANK, state, g.l),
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
  if (!state.players[i] || state.players[i].score >= state.goal || state.ended) return;
  state.active = state.active === i ? null : i;
  drawScores();
  save();
  fit();
}
$('quick').querySelectorAll('[data-sound]').forEach(button => {
  button.onclick = () => sound(button.dataset.sound, button);
});
$('closeCard').onclick = () => {
  const c = state.current;
  if (!c || state.ended) return;
  const entry = {
    type:'close', day:new Date().toDateString(), i:c.respondent ?? state.active,
    c:{...c, left:remaining(c), until:null},
    text: (c.id ? ticketCode(BANK,c,c.pos) : 'Бонус') + ' · ' + names[c.k],
  };
  if (!state.muted && state.volume && !fanfare) sound('close');
  if (c.id) {
    state.used.push(c.slot);
  } else state.bonuses.push(c.slot);
  state.history.push(entry);
  state.current = null;
  if (state.used.length === total) state.finishedAt = Date.now();
  render();
  if (state.finishedAt) summary();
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
  const charts = scoreCharts();
  const standings = results().map((p,i) => ({...p, i})).sort((a,b) => b.score - a.score);
  const passed = standings.filter(p => p.pass).length;
  const rows = standings.map(p => `<div style="--accent:var(--tone${p.i%5})">
    <strong>${p.pass ? icon('cup') + ' ' : ''}${esc(p.name)}</strong>${charts[p.i] || '<i></i>'}
    <span>Вопросов ${p.count}</span><b class="${p.pass?'passed':''}">${currency(p.score)}</b></div>`).join('');
  const counts = names.map((name,k) => {
    const n = state.groups.filter(g=>g.k===k).reduce((a,g)=>a+g.ids.length,0);
    const played = state.used.filter(slot=>state.groups[slot.split(':')[0]].k===k).length;
    return '<div>'+esc(name)+'<b>'+played+' / '+n+'</b></div>';
  }).join('');
  modal(state.ended ? 'Игра завершена' : 'Итоги игры', `
    <p class="totals"><strong>${icon('cup')} Зачёт получили ${passed} из ${standings.length}</strong>
    ${$('duration').textContent} · Вопросов ${state.used.length} из ${total} · Порог ${currency(state.goal)}</p>
    <div class="summary standings">${rows}</div>
    <details><summary>По темам</summary><div class="summary">${counts}</div></details>
    <div class="actions"><button id="csv">Скачать CSV</button>
    <button id="finish" class="primary">${state.ended ? 'Продолжить' : 'Завершить игру'}</button></div>`);
  if ((state.ended || state.used.length === total) && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    dialog.querySelectorAll('.standings > div').forEach((badge, i) =>
      badge.animate([{transform:'scale(.96)',opacity:.2},{transform:'scale(1.015)'},{transform:'scale(1)',opacity:1}],
        {duration:550,delay:Math.min(i,8)*70}));
  }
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
$('keys').onclick = () => modal('Клавиши', '<p id="keyHelp">Y / Н　Верно · звук</p><p>N / Т　Неверно · звук</p><p>1–9　Выбрать игрока</p><p>Пробел　Пауза или пуск</p><p>Enter　Изменить счёт отвечающего</p><p>Esc　Закрыть вопрос</p><p>⌘ / Ctrl + Z　Отменить действие</p><p>F　Полный экран</p><p>?　Удерживайте для подсказки</p>');

function tick() {
  updateDuration();
  const c = state?.current;
  if (!c || !c.id) return;
  const ms = remaining(c),
    n = Math.ceil(ms / 1000),
    running = c.until !== null;
  $('clock').textContent = clockText(n);
  $('clockrow').className = 'flex clockrow ' + timerStage(n);
  $('clockrow').classList.toggle('pulse', running && !state.pausedAt && n > 0 && n <= 5);
  if (!n && running) {
    c.left = 0;
    c.until = null;
    save();
    if (!state.muted && state.volume) sound('timeout');
  }
  $('run').style.width = ms / ((c.duration ?? state.durations[c.l]) * 10) + '%';
  $('startTimer').hidden = c.until !== null;
  $('restart').hidden = c.until === null;
}
function toggleTimer() {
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
}
$('startTimer').onclick = toggleTimer;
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
  dialog.removeAttribute('style');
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
function rememberPlayed() {
  const today = new Date().toDateString();
  const played = new Set(state.day === today ? state.played : []);
  for (const a of state.history)
    if (a.type === 'close' && a.c.id && a.day === today) played.add(a.c.id);
  state.played = [...played];
  state.day = today;
}
function confirmReset(people, fromSetup = false) {
  modal(
    'Начать новую игру?',
    '<p>Билеты перемешаются, счёт, время игры и история обнулятся. Без синхронизации выберите на телефоне «Игра ' + (state.game + 1) + '».</p>' +
      '<p>Участники — <b>' +
      esc(people.join(', ')) +
      '</b>. Порог — ' +
      currency(state.goal) +
      '</p>' +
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
    stopCelebration();
    rememberPlayed();
    state = {
      ...fresh(names, state.goal, state.auto, state.game + 1),
      day:state.day, played:state.played,
      previous: $('priority').checked ? state.played : [],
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
    ? confirmReset(state.players.map(p => p.name))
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
      currency(state.goal) +
      '</p>' +
      '<div id="err" class="warn"></div><div class="actions">' +
      (initial ? '' : '<button id="reset">Новая игра</button>') +
      '<button class="primary" id="apply">' +
      (initial ? 'Начать' : 'Сохранить') +
      '</button></div>',
  );
  function apply(reset) {
    const people = readPlayers($('names'));
    if (!people) {
      $('err').textContent = 'Укажите разные имена до 42 символов.';
      return;
    }
    if (!reset && people.length < old.length) {
      $('err').textContent =
        'Чтобы убрать участника, начните новую игру. Остальные баллы и билеты тоже сбросятся.';
      return;
    }
    if (reset && !initial) return confirmReset(people, true);
    state.players = people.map((name, i) => ({ name, score: old[i]?.score || 0 }));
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
        currency(l.points) +
        '<input type="number" required min="1" max="3600" data-time="' +
        i +
        '" value="' +
        state.durations[i] +
        '"></label>',
    )
    .join('');
  modal(
    'Настройки',
    '<form id="rules"><label>Порог ' + mandarin + '<input id="target" type="number" required min="1" max="999999999" value="' +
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
    if (state.goal !== +$('target').value) stopCelebration();
    state.goal = +$('target').value;
    state.auto = $('auto').checked;
    state.durations = times.map((t) => +t.value);
    state.volume = +volume.value;
    if (state.volume && !state.muted) sound('prepare');
    snowEnabled = $('snowSwitch').checked;
    dialog.close();
    updateAppearance();
    render();
  };
};
function animateScore(i, prev, next) {
  const card = document.querySelector(`[data-person="${i}"]`);
  const amount = card.querySelector('b');
  document.getElementById('delta' + i)?.remove();
  const badge = document.createElement('div');
  badge.id = 'delta' + i;
  const rect = card.getBoundingClientRect();
  badge.className = 'scoreChange ' + (next > prev ? 'yes' : 'no');
  badge.innerHTML = currency((next > prev ? '+' : '−') + Math.abs(next - prev));
  badge.style.left = rect.left + rect.width / 2 + 'px';
  badge.style.top = Math.max(44, rect.top) + 'px';
  badge.setAttribute('role','status');
  document.body.append(badge);
  setTimeout(() => badge.remove(), 1100);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const chart = card.querySelector('.trend');
  if (chart) {
    const count = chart.viewBox.baseVal.width;
    chart.animate([{clipPath:'inset(-2px ' + (100/count) + '% -2px -2px)'}, {clipPath:'inset(-2px)'}], 420);
  }
  const start = performance.now();
  function frame(now) {
    if (!card.isConnected) return;
    const t = Math.min(1, Math.max(0, (now - start) / 420));
    amount.textContent = Math.round(next + (prev - next) * (1 - t) ** 3);
    if (t < 1) requestAnimationFrame(frame);
  }
  frame(start);
}
function placeScoreMenu() {
  if (!dialog.open || !$('pointsForm')) return;
  const anchor = document.querySelector(`[data-adjust="${$('pointsForm').dataset.player}"]`);
  const rect = anchor.closest('.player').getBoundingClientRect();
  const left = rect.left + rect.width / 2 - dialog.offsetWidth / 2;
  const question = $('questionArea').lastElementChild;
  const belowText = state.current && question ? question.getBoundingClientRect().bottom + 6 : 8;
  const top = Math.max(belowText, rect.top - dialog.offsetHeight - 8);
  dialog.style.left = Math.max(8, Math.min(left, innerWidth - dialog.offsetWidth - 8)) + 'px';
  dialog.style.top = Math.max(8, Math.min(top, innerHeight - dialog.offsetHeight - 8)) + 'px';
}
window.addEventListener('resize', placeScoreMenu);
dialog.addEventListener('click', e => {
  if (e.target !== dialog || !$('pointsForm')) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
});
function score(i) {
  const person = state.players[i];
  const base = BANK.levels[state.current?.l ?? 0].points;
  const won = person.score >= state.goal;
  const half = Math.round(base / 2);
  const choices = won ? [-base] : [base, -base];
  if (!won && state.current?.id && half < base) choices.unshift(half);
  const buttons = choices.map(d =>
    `<button class="${d > 0 ? 'yes' : 'no'}${d === (won ? -base : base) ? ' price' : ''}"
       data-delta="${d}">${d > 0 ? '+' : '−'}${Math.abs(d)}</button>`).join('');
  modal(person.name,
    `<div class="scorer">${buttons}</div>
     <button id="otherScore">Другой счёт…</button>
     <form id="pointsForm" data-player="${i}" hidden>
       <input id="custom" aria-label="Поправка со знаком" type="number" step="1" required
         value="${won ? -base : base}" ${won ? 'max="-1"' : ''}>
       <button type="submit" class="primary">Применить</button>
     </form>`);
  dialog.querySelector('h2').insertAdjacentHTML('afterend', '<span id="next"></span>');
  function change(d) {
    if (won && d >= 0) return;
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
      wasActive: state.active === i,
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
    animateScore(i, prev, next);
    save();
    if (prev < state.goal && next >= state.goal) celebrate(i);
    if (next < state.goal && winner === i) stopCelebration();
  }
  const preview = d => {
    $('next').innerHTML = currency(person.score + ' → ' + Math.max(0, person.score + d));
  };
  const input = $('custom');
  input.oninput = () => preview(Number(input.value));
  for (const b of dialog.querySelectorAll('[data-delta]')) {
    b.onclick = () => change(+b.dataset.delta);
    b.onmouseenter = b.onfocus = () => preview(+b.dataset.delta);
    b.onmouseleave = b.onblur = input.oninput;
  }
  input.oninput();
  placeScoreMenu();
  $('otherScore').onclick = () => {
    $('otherScore').hidden = true;
    $('pointsForm').hidden = false;
    placeScoreMenu();
    input.focus();
    input.select();
  };
  dialog.querySelector('.price').focus({preventScroll:true});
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
    // Saved games from earlier versions could award points on close.
    if (a.result) state.players[a.i].score = a.prev;
    if (!a.c.id) state.bonuses.pop();
    state.used = state.used.filter((s) => s !== a.c.slot);
  } else {
    const player = state.players[a.i];
    if (player.score >= state.goal && a.prev < state.goal) {
      if (winner === a.i) stopCelebration();
      if (a.wasActive && state.active === null) state.active = a.i;
      if (state.current?.respondent === a.i) delete state.current.respondent;
    }
    player.score = a.prev;
  }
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
      ($('undo').disabled ? 'disabled' : '') +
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
  if (!state.muted && state.volume) sound('prepare');
  if (state.muted && ac) {
    fanfare = null;
    ac.close();
    ac = null;
  }
  drawScores();
  save();
};
let winner = null, celebrationTimer, fanfare;
function stopCelebration() {
  clearTimeout(celebrationTimer);
  winner = null;
  fanfare?.disconnect();
  fanfare = null;
  $('victory').hidden = true;
  $('confetti').replaceChildren();
}
function celebrate(i) {
  stopCelebration();
  winner = i;
  const player = state.players[i];
  $('winner').innerHTML = esc(player.name) + ' · ' + currency(player.score) + ' · Зачёт!';
  $('victory').hidden = false;
  if (!state.muted && state.volume) sound('win');
  celebrationTimer = setTimeout(stopCelebration, 6200);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const colors = ['#ff972e', '#ffce45', '#33cc9b', '#7caaff', '#ff648e', '#ae85ff'];
  for (let n = 0; n < 108; n++) {
    const piece = document.createElement('i');
    const side = n % 2, direction = side ? -1 : 1;
    piece.style.left = side ? '100%' : '0';
    if (festive && n % 5 === 0) {
      piece.className = n % 4 < 2 ? 'star' : 'flake';
      if (piece.className === 'flake') piece.innerHTML = icon('snow');
    } else piece.style.background = pick(colors);
    $('confetti').append(piece);
    const range = direction * (12 + Math.random() * 65);
    const rise = 50 + Math.random() * 48;
    const spin = direction * (460 + Math.random() * 720);
    // Ballistic arc with a flutter as each paper strip tumbles.
    const frames = Array.from({length: 25}, (_, k) => {
      const t = k / 24;
      const x = range * (1 - (1 - t) ** 2) + 2 * Math.sin(13 * t);
      const y = 42 * t * t - 4 * rise * t * (1 - t);
      return {
        transform: `translate(${x}vw,${y}vh) rotate(${spin*t}deg) rotateX(${spin*1.6*t}deg)`,
        opacity: Math.min(1, (1 - t) * 6),
      };
    });
    piece.animate(frames, {duration: 2700 + Math.random()*1600, delay: Math.random()*850, fill:'both'});
  }
}
function lightGarland() {
  if (!festive || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const wire = document.querySelector('.garland');
  wire.animate([{opacity:.38}, {opacity:1, offset:.15}, {opacity:1, offset:.85}, {opacity:.38}], 1350);
  wire.querySelector('svg').animate(['100% 0', '0% 0'].map(maskPosition => ({
    maskPosition,
    maskImage: 'linear-gradient(90deg,#0005 34%,#000 50%,#0005 66%)',
    maskSize: '250% 100%',
    filter: 'brightness(1.4) drop-shadow(0 0 4px #ffdc78)',
  })), 1350);
}
function sound(type, button, volume = state.volume) {
  if (type === 'yes' && state.current && !dialog.open) lightGarland();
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
    if (type === 'prepare') return;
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
      if (type === 'win' && len > .4) {
        g.gain.exponentialRampToValueAtTime(vol * .52, t + len * .65);
      }
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g);
      g.connect(output);
      o.start(t);
      o.stop(t + len + 0.01);
    }
    if (type === 'timeout') {
      tone(880, 0, .18, .09);
      tone(660, .14, .36, .1);
      return;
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
    if (type === 'win') {
      if (!button) {
        fanfare?.disconnect();
        fanfare = output;
      }
      // A brass call, a rising answer and a sustained C-major cadence.
      const pitch = midi => 440 * 2 ** ((midi - 69) / 12);
      for (const [beat, length, ...chord] of [
        [0, .65, 55, 67], [.75, .25, 67], [1, .7, 60, 72], [1.75, .25, 72],
        [2, 1.7, 48, 60, 67, 76], [4, .65, 53, 65, 69, 77], [4.75, .25, 76],
        [5, 1, 55, 62, 71, 74], [6, .5, 67], [6.5, .5, 71], [7, .5, 74],
        [7.5, .5, 77], [8, 1.6, 48, 60, 67, 76, 79], [10, 1.7, 43, 59, 67, 74],
        [12, 5, 36, 48, 60, 64, 67, 72, 76, 84],
      ]) {
        const t = beat * .32;
        for (const midi of chord) {
          const f = pitch(midi), gain = .13 / Math.sqrt(chord.length);
          tone(f, t, length * .32 + .36, gain, 'triangle');
          tone(f * 2.003, t, length * .22 + .24, gain * .36);
          tone(f * 3, t, .19, gain * .19);
        }
        if (beat % 2 === 0) tone(115, t, .45, .15, 'sine', 48);
      }
    }
    if (!button) return;
    button.classList.add('playing');
    setTimeout(() => button.classList.remove('playing'), type === 'win' ? 6000 : 720);
  } catch {
    note('Звук недоступен в этом браузере');
  }
}
let heldHelp;
function releaseHelp() {
  if (heldHelp && $('keyHelp')) dialog.close();
  heldHelp = null;
}
window.addEventListener('blur', releaseHelp);
document.addEventListener('keyup', e => { if (heldHelp === e.code) releaseHelp(); });
document.addEventListener('keydown', (e) => {
  if ((e.key === '?' || (e.shiftKey && e.code === 'Slash')) && state && !dialog.open && !e.repeat) {
    e.preventDefault();
    toggleMenu(false);
    $('keys').click();
    heldHelp = e.code;
    return;
  }
  if (!state || dialog.open || e.repeat || e.altKey || e.target.matches?.('input,textarea,select')) return;
  if (e.metaKey || e.ctrlKey) {
    if (e.code === 'KeyZ' && !e.shiftKey) { e.preventDefault(); $('undo').click(); }
    return;
  }
  if (e.key === 'Escape' && !$('panel').hidden) return toggleMenu(false);
  if (e.code === 'KeyF') return $('fs').click();
  if (/^[1-9]$/.test(e.key)) { selectPlayer(Number(e.key)-1); return; }
  if (!state.current) return;
  if (e.code === 'KeyY' || e.code === 'KeyN') {
    e.preventDefault();
    sound(e.code === 'KeyY' ? 'yes' : 'no');
    return;
  }
  if (e.code === 'Space' && state.current.id) { e.preventDefault(); toggleTimer(); }
  if (e.key === 'Escape') { e.preventDefault(); $('closeCard').click(); }
  if (e.key === 'Enter' && !(e.target.closest?.('button') && e.target.matches(':focus-visible'))) {
    e.preventDefault();
    if (state.active !== null) score(state.active);
    else note('Нажмите на карандаш рядом с именем игрока');
  }
});
if (BANKS.length > 1) chooseCourse();
else startCourse(BANKS[0]);
