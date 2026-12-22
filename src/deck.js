// The same course and game number must give identical tickets on both devices.
const label = (course) => (course.title + ' ' + course.year).trim();
function deal(course, game) {
  if (game === 1) return course.groups;
  let seed = parseInt(course.version.slice(0, 8), 16) ^ Math.imul(game, 0x9e3779b9);
  function index(n) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return Math.floor((seed / 4294967296) * n);
  }
  const groups = course.groups.map((g) => ({ ...g, bonus: [], ids: g.ids.slice() }));
  course.levels.forEach((level, i) => {
    const pool = groups.filter((g) => g.l === i && g.ids.length);
    const slots = pool.flatMap(g => g.ids.map((_, pos) => [g, pos]));
    for (let j = 0; j < level.bonus; j++) {
      const end = slots.length - (j % slots.length) - 1;
      const at = index(end + 1);
      const [g, pos] = slots[at];
      g.bonus.push(pos);
      [slots[at], slots[end]] = [slots[end], slots[at]];
    }
  });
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
function ticketLabel(course, group, pos, game) {
  const id = group.ids[pos];
  let text = '№ ' + (pos + 1) + ' · Код ' + ticketCode(course, group, pos);

  if (game > 1) {
    const original = course.groups.find((g) => g.k === group.k && g.l === group.l);
    text += ' · PDF ' + ticketCode(course, original, original.ids.indexOf(id));
  }
  return text;
}

function richText(target, value) {
  target.replaceChildren();
  for (const chunk of value.split(/(\*\*[^*]+\*\*|`[^`]+`)/g)) {
    const n = chunk.startsWith('**') && chunk.endsWith('**') ? 2 :
      chunk.startsWith('`') && chunk.endsWith('`') ? 1 : 0;
    if (!n) target.append(chunk);
    else {
      const tag = document.createElement(n === 2 ? 'strong' : 'code');
      tag.textContent = chunk.slice(n, -n);
      target.append(tag);
    }
  }
}
