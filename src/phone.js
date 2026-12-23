const $ = selector => document.querySelector(selector);
const main = $('main'), nav = $('nav'), search = $('#search'), game = $('#game');
let bank, groups, recent, current;
const sizes = [17, 20, 23];
let size;
try { size = Number(localStorage.getItem('quiz.reading')); } catch {}
if (!sizes.includes(size)) size = sizes[0];
function readingSize() {
  document.documentElement.style.setProperty('--reading', size + 'px');
}
readingSize();
$('#reading').onclick = () => {
  size = sizes[(sizes.indexOf(size) + 1) % sizes.length];
  readingSize();
  try { localStorage.setItem('quiz.reading', size); } catch {}
};

let played = new Set();
function markPlayed(slots) {
  if (slots.length === played.size && slots.every(slot => played.has(slot))) return;
  played = new Set(slots);
  main.querySelectorAll('[data-slot]').forEach(markNumber);
}
function markNumber(node) {
  const used = played.has(node.dataset.slot);
  node.classList.toggle('played', used);
  node.setAttribute('aria-label', node.textContent + (used ? ' · сыгран' : ''));
}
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
  search.hidden = false;
  $('#sounds').hidden = true;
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
  $('#course').selectedIndex = BANKS.indexOf(course);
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
  if (bank.flat && groups.length === 1) return numbers(groups[0]);
  search.value = '';
  screen();
  for (const [k, name] of bank.categories.entries()) {
    const row = add('section', '');
    if (!bank.flat) {
      const title = add('h3', '', row);
      add('span', String(bank.numbers[k]).padStart(2, '0'), title);
      title.append(name);
    }
    const prices = add('div','',row,'prices');
    bank.levels.forEach((level,l) => {
      const g = groups[k * bank.levels.length + l];
      const b = button('', () => numbers(g), prices,'tone' + (l%5));
      b.innerHTML = currency(level.points);
      b.disabled = !g.ids.length;
      b.setAttribute('aria-label', name + ' · ' + level.points + ' 🍊');
    });
  }
  if (recent.length) {
    add('p','Недавние',main,'hint');
    const row = add('div','',main,'recent');
    recent.forEach(({g,pos}) => button(ticketCode(bank,g,pos),()=>show(g,pos),row,'tone'+g.l%5));
  }
}
function back() {
  button(bank.flat && groups.length > 1 ? '‹ Баллы' : '‹ Темы', topics, nav, '');
}
function numbers(g) {
  search.value = '';
  screen(bank.flat ? '' : bank.categories[g.k]);
  if (!bank.flat || groups.length > 1) back();
  add('p', '', main, 'hint').innerHTML = currency(bank.levels[g.l].points) + ' · Номер на табло';
  const grid = add('div', '', main, 'grid');
  const j = groups.indexOf(g);
  g.ids.forEach((_, pos) => {
    const node = button(pos + 1, () => show(g, pos), grid, 'tone'+g.l%5);
    node.dataset.slot = j + ':' + pos;
    markNumber(node);
  });
}
function show(g, pos, bonus = false) {
  search.value = '';
  screen();
  current = {g,pos};
  recent = [current, ...recent.filter(r => r.g !== g || r.pos !== pos)].slice(0,5);
  search.hidden = true;
  button('‹ Вопросы', () => numbers(g), nav, '');
  const card = bank.cards[g.ids[pos]], points = bank.levels[g.l].points;
  add('b', '', nav).innerHTML = currency(points);
  add('span', '№ ' + ticketCode(bank, g, pos), nav);
  if (bonus) {
    add('h2','Счастливый билет!');
    add('div','',main,'answer').innerHTML = currency('+' + points) + ' без ответа. Вопрос остаётся на табло.';
    return;
  }
  richText(add('h2',''),card.q,bank.math);
  if (card.image) {
    const img = add('img','');
    img.src = card.image.url;
    img.alt = card.image.alt;
  }
  const box = add('div', '', main, 'answer');
  add('strong','ОТВЕТ',box);
  richText(add('div','',box),card.a,bank.math);
  if (card.s) richText(add('small',''),card.s,bank.math);
}
function find() {
  const q = search.value.trim().toLowerCase().replaceAll(',', '.');
  if (!q) return topics();
  screen();
  back();
  const matches = [];
  const short = bank.flat && groups.length === 1 && /^\d+$/.test(q);
  const exact = /^\d+\.\d+\.\d+$/.test(q);
  for (const g of groups) g.ids.forEach((id, pos) => {
    const code = ticketCode(bank,g,pos), card = bank.cards[id];
    const found = short ? pos + 1 === Number(q) : code === q;
    const partial = !short && !exact && (
      code.replaceAll('.', '').startsWith(q) || code.startsWith(q) ||
      [card.q, card.a, card.s].some(s => s.toLowerCase().includes(q))
    );
    if (found || partial) matches.push({g, pos, card, code});
  });
  if (!matches.length) add('p','Ничего не найдено');
  if (exact && matches.length === 1 && 10 * (matches[0].pos + 1) > matches[0].g.ids.length) {
    const value = search.value;
    show(matches[0].g,matches[0].pos);
    search.value = value;
  } else {
    for (const {g,pos,card,code} of matches)
      richText(button('', () => show(g,pos)), code+' · '+card.q, bank.math);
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
const picker = $('#course');
for (const course of BANKS)
  picker.add(new Option([course.year, course.title].filter(Boolean).join(' · '), course.version));
picker.disabled = BANKS.length === 1;
picker.onchange = () => openCourse(BANKS[picker.selectedIndex]);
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
