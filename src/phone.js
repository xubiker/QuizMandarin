const $ = selector => document.querySelector(selector);
const main = $('main'), nav = $('nav'), search = $('#search'), game = $('#game');
let bank, groups, recent, current, linked = false;
function add(tag, text, parent = main, cls = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = cls;
  parent.append(node);
  return node;
}
function button(text, action, parent = main, cls = 'row') {
  const node = add('button', text, parent, cls);
  node.onclick = action;
  return node;
}
function screen(title = '') {
  main.replaceChildren();
  nav.replaceChildren();
  current = null;
  $('#onBoard').hidden = !$('#onBoard').onclick;
  if (title) add('h1', title);
  window.scrollTo(0, 0);
}
function courses() {
  screen('Выберите курс');
  $('header').hidden = search.hidden = true;
  BANKS.forEach(course => button(label(course), () => openCourse(course)));
}
function openCourse(course, n) {
  bank = course;
  document.title = label(course) + ' · QuizMandarin · Ведущий';
  document.documentElement.classList.toggle('festive', course.festive);
  $('header').hidden = search.hidden = false;
  $('#course').textContent = label(course) + (BANKS.length > 1 ? ' ▾' : '');
  $('#course').disabled = BANKS.length === 1 || linked;
  try { n ??= localStorage.getItem('game.' + bank.version); } catch {}
  game.value = n || 1;
  setGame();
}
function setGame() {
  const n = Number(game.value);
  if (!Number.isSafeInteger(n) || n < 1) game.value = 1;
  try { localStorage.setItem('game.' + bank.version, game.value); } catch {}
  recent = [];
  groups = deal(bank, Number(game.value));
  topics();
}
function topics() {
  search.value = '';
  screen();
  for (const [k, name] of bank.categories.entries()) {
    const row = add('section', '');
    const title = add('h3', '', row);
    add('span', String(bank.numbers[k]).padStart(2, '0'), title);
    title.append(name);
    const prices = add('div','',row,'prices');
    bank.levels.forEach((level,l) => {
      const g = groups[k * bank.levels.length + l];
      const b = button(level.points, () => numbers(g), prices,'tone' + (l%5));
      b.disabled = !g.ids.length;
      b.setAttribute('aria-label', name + ' · ' + level.points + ' б.');
    });
  }
  if (recent.length) {
    add('p','Недавние',main,'hint');
    const row = add('div','',main,'recent');
    recent.forEach(({g,pos}) => button(ticketCode(bank,g,pos),()=>show(g,pos),row,'tone'+g.l%5));
  }
}
function back(g) {
  button('‹ Темы', topics, nav, '');
  if (g) button('К номерам', () => numbers(g), nav, '');
}
function numbers(g) {
  search.value = '';
  screen(bank.categories[g.k]);
  back();
  add('p', bank.levels[g.l].points + ' б. · Номер на табло', main, 'hint');
  const grid = add('div', '', main, 'grid');
  g.ids.forEach((id, pos) => button(pos + 1, () => show(g, pos), grid, 'tone'+g.l%5));
}
function show(g, pos, bonus = false) {
  search.value = '';
  screen();
  current = {g,pos};
  recent = [current, ...recent.filter(r => r.g !== g || r.pos !== pos)].slice(0,5);
  back(g);
  const card = bank.cards[g.ids[pos]], points = bank.levels[g.l].points;
  const info = add('p', bank.categories[g.k] + ' · ' + points + ' б. · ', main, 'hint');
  add('b', '№ ' + (pos + 1) + ' (' + ticketCode(bank,g,pos) + ')', info);
  if (bonus) {
    add('h2','Счастливый билет!');
    add('div','+' + points + ' б. без ответа. Вопрос остаётся на табло.',main,'answer');
    return;
  }
  if (!linked && g.bonus?.includes(pos))
    add('p','Если на табло бонус, начислите его без ответа. Ниже вопрос для повторного выбора.',main,'hint');
  richText(add('h2',''),card.q);
  if (card.image) {
    const img = add('img','');
    img.src = card.image.url;
    img.alt = card.image.alt;
  }
  const box = add('div', '', main, 'answer');
  add('strong','ОТВЕТ',box);
  richText(add('div','',box),card.a);
  if (card.s) richText(add('small',''),card.s);
}
function find() {
  const q = search.value.trim().toLowerCase().replaceAll(',', '.');
  if (!q) return topics();
  screen();
  back();
  const matches = [];
  const exact = /^\d+\.\d+\.\d+$/.test(q);
  for (const g of groups) g.ids.forEach((id, pos) => {
    const code = ticketCode(bank,g,pos), card = bank.cards[id];
    if (exact ? code === q : code.replaceAll('.','').startsWith(q) || code.startsWith(q) ||
        [card.q,card.a,card.s].some(s => s.toLowerCase().includes(q))) {
      matches.push({g,pos,card,code});
    }
  });
  if (!matches.length) add('p','Ничего не найдено');
  if (matches.length === 1) {
    const value = search.value;
    show(matches[0].g,matches[0].pos);
    search.value = value;
  } else {
    for (const {g,pos,card,code} of matches)
      button(code+' · '+card.q, () => show(g,pos));
  }
}
let start;
main.ontouchstart = e => { start = e.touches[0]; };
main.ontouchend = e => {
  if (!current || !start || window.getSelection()?.toString()) return;
  const end = e.changedTouches[0], dx = end.clientX-start.clientX;
  if (Math.abs(dx)<65 || Math.abs(end.clientY-start.clientY)>45) return;
  const {g,pos} = current, next = pos - Math.sign(dx);
  if (next>=0 && next<g.ids.length) show(g,next);
};
$('#course').onclick = courses;
game.onchange = setGame;
$('#nextGame').onclick = () => { game.stepUp(); setGame(); };
game.onfocus = () => game.select();
search.oninput = find;
search.onfocus = () => search.select();
let wake;
async function stayAwake() {
  if (!navigator.wakeLock || document.hidden || (wake && !wake.released)) return;
  try { wake = await navigator.wakeLock.request('screen'); } catch {}
}
document.addEventListener('pointerdown',stayAwake);
document.addEventListener('visibilitychange',stayAwake);
if (BANKS.length === 1) openCourse(BANKS[0]);
else courses();
