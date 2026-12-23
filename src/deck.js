const mandarin = '<svg class="coin" viewBox="-26 -13 52 50" aria-hidden="true"><use href="#fruit"/></svg>';
const currency = value => value + mandarin;

function levelChance(course, state, level) {
  const limit = course.levels[level].bonus;
  if (!limit) return 0;
  const won = state.bonuses.filter(slot => state.groups[slot.split(':')[0]].l === level);
  return won.length < limit ? course.bonusChance : 0;
}

// The same course and game number must give identical tickets on both devices.
const label = (course) => (course.title + ' ' + course.year).trim();
function deal(course, game) {
  if (game === 1) return course.groups;
  let seed = parseInt(course.version.slice(0, 8), 16) ^ Math.imul(game, 0x9e3779b9);
  function index(n) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  }
  const groups = course.groups.map(g => ({ ...g, ids: g.ids.slice() }));
  for (const { ids } of groups) {
    for (let i = ids.length - 1; i > 0; --i) {
      const j = index(i + 1);
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
  }
  return groups;
}

// Internal IDs follow Markdown order. Players and hosts use the dealt position.
function ticketCode(course, group, pos) {
  return [course.numbers[group.k], group.l + 1, pos + 1].join('.');
}

function clockText(seconds) {
  return seconds ? Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0') : 'Время вышло';
}
function timerStage(seconds) {
  return seconds == null || seconds > 15 ? '' : seconds > 5 ? 'warning' : 'ending';
}

function richText(target, value, math) {
  target.replaceChildren();
  for (const chunk of value.split(/(`[^`]+`|\$\$[^$]+\$\$|\$[^$\n]+\$|\*\*[^*]+\*\*)/g)) {
    if (Object.hasOwn(math, chunk)) {
      const {url, width, height, depth} = math[chunk];
      const img = new Image();
      img.className = chunk.startsWith('$$') ? 'formula block' : 'formula';
      img.alt = chunk.replaceAll('$', '');
      img.style.width = width + 'em';
      img.style.aspectRatio = width + ' / ' + height;
      img.style.verticalAlign = -depth + 'em';
      img.src = url;
      target.append(img);
      continue;
    }
    const n = chunk.startsWith('**') && chunk.endsWith('**') ? 2 :
      chunk.startsWith('`') && chunk.endsWith('`') ? 1 : 0;
    if (!n) target.append(chunk);
    else {
      const tag = document.createElement(n === 2 ? 'strong' : 'code');
      if (n === 2) richText(tag, chunk.slice(2, -2), math);
      else tag.textContent = chunk.slice(1, -1);
      target.append(tag);
    }
  }
}
