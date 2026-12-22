// Only serve.py sets data-quiz-role. Local files make no requests.
(() => {
  const role = document.documentElement.dataset.quizRole;
  if (!role) return;

  function snapshot() {
    if (!state) return {};
    const c = state.current;
    return {version: BANK.version, game: state.game, slot: c?.slot, bonus: !!c && !c.id};
  }

  let last = '', displayed;
  function follow(view) {
    const key = JSON.stringify(view);
    if (key === last) return;
    last = key;
    const course = BANKS.find(candidate => candidate.version === view.version);
    linked = !!course;
    $('#nextGame').hidden = game.disabled = linked;
    $('#course').disabled = linked || BANKS.length === 1;
    const live = $('#onBoard');
    live.hidden = true;
    live.onclick = null;
    if (!course) {
      $('#status').textContent = view.version ? 'Обновите оба файла викторины' : 'Нет связи с табло · доступен поиск';
      return;
    }
    $('#status').textContent = '';
    if ($('header').hidden || bank !== course || Number(game.value) !== view.game)
      openCourse(course, view.game);
    if (!view.slot) {
      // Keep the host's manual search or another card open when the board closes.
      if (displayed && current === displayed) topics();
      displayed = null;
      return;
    }
    const [j, pos] = view.slot.split(':').map(Number);
    const group = groups[j];
    live.textContent = 'На табло · ' + ticketCode(bank, group, pos);
    live.onclick = () => {
      search.blur();
      show(group, pos, view.bonus);
      displayed = current;
      live.hidden = true;
    };
    live.onclick();
  }

  async function poll() {
    try {
      const response = await fetch(location.pathname, {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(role === 'board' ? snapshot() : {}),
        signal: AbortSignal.timeout(3500),
      });
      if (!response.ok) throw Error();
      const reply = await response.json();
      if (role === 'phone') follow(reply);
    } catch {
      if (role === 'phone') follow({});
    }
    setTimeout(poll, role === 'board' ? 250 : 350);
  }
  poll();
})();
