// Only serve.py sets data-quiz-role. Local files make no requests.
(() => {
  const role = document.documentElement.dataset.quizRole;
  if (!role) return;

  // One ticket per open question and sound. Never replay a command after reconnecting.
  let question, ticket;
  function audioStatus() {
    if (!state?.current?.id || state.pausedAt || state.ended) return;
    if (state.muted || !state.volume) return 'muted';
    return ac?.state === 'running' ? 'ready' : 'locked';
  }

  if (role === 'board') {
    // Restored questions may precede the first gesture required by the browser.
    document.addEventListener('click', () => {
      if (audioStatus() === 'locked') sound('prepare');
    });
  }

  function snapshot() {
    if (!state) return {};
    const audio = audioStatus();
    if (question !== state.current || audio !== 'ready') ticket = undefined;
    question = state.current;
    if (audio === 'ready' && !ticket) ticket = crypto.getRandomValues(new Uint32Array(3)).join('-');
    const review = dialog.open && !!$('reviewCard');
    const c = review ? lastQuestion() : state.current;
    return {
      version: BANK.version, game: state.game, slot: c?.slot, bonus: !!c && !c.id,
      audio, ticket, used: state.used, review, paused: !!state.pausedAt || (!!c?.id && !review && c.until === null),
      seconds: c?.id && !review ? Math.ceil(remaining(c) / 1000) : null,
    };
  }

  function connection(online) {
    const badge = $('connection');
    if (online === undefined && badge.dataset.link === 'up') online = false;
    const status = online ? 'up' : online === false ? 'lost' : 'idle';
    if (badge.dataset.link === status) return;
    badge.hidden = false;
    badge.dataset.link = status;
    badge.title = online ? 'Телефон подключён' : status === 'lost' ? 'Связь с телефоном потеряна' : 'Телефон не подключён';
    badge.setAttribute('aria-label', badge.title);
  }

  let last = '', displayed, latest, linked = false, browsing = false, sending = false;
  function drawSounds() {
    const bar = $('#sounds');
    bar.hidden = !linked || !current || current !== displayed || !latest.audio || !!latest.review;
    if (bar.hidden) return;
    const hints = {muted:'Звук на компьютере выключен', locked:'Нажмите на табло, чтобы разрешить звук'};
    $('#soundHint').textContent = hints[latest.audio] || '';
    for (const button of bar.querySelectorAll('button')) button.disabled = sending || !latest.ticket;
  }
  if (role === 'phone') {
    $('#sounds').onclick = async event => {
      const button = event.target.closest('button');
      if (!button || button.disabled || !latest.ticket || sending) return;
      sending = true;
      drawSounds();
      try {
        const reply = await post({sound:button.dataset.sound, ticket:latest.ticket}, 1000);
        if (!reply.accepted) $('#soundHint').textContent = 'Сигнал не отправлен';
      } catch {
        follow({});
      } finally {
        setTimeout(() => { sending = false; drawSounds(); }, 450);
      }
    };
    $('#course').addEventListener('change', () => {
      browsing = true;
      last = '';
      follow(latest || {});
    });
  }
  function follow(view) {
    // Clock ticks and scorekeeping must leave manual navigation alone.
    latest = view;
    const course = BANKS.find(candidate => candidate.version === view.version);
    if (bank === course) browsing = false;
    const manual = browsing && !!course;
    const {seconds, paused, used, audio, ticket, ...card} = view;
    const clock = $('#liveClock');
    const time = seconds == null ? '' : clockText(seconds);
    clock.textContent = manual ? '' : view.review ? 'Повтор' : paused ? ('Пауза ' + time).trim() : time;
    clock.hidden = !clock.textContent;
    $('#gameLabel').hidden = !clock.hidden;
    clock.className = paused ? '' : timerStage(seconds);
    markPlayed(manual ? [] : used || []);
    const key = JSON.stringify(card);
    if (key === last) return drawSounds();
    $('#sounds').hidden = true;
    last = key;
    linked = !!course && !manual;
    $('#nextGame').hidden = game.disabled = linked;
    const live = $('#onBoard');
    live.hidden = true;
    live.onclick = null;
    if (!course) {
      $('#status').textContent = view.version ? 'Обновите оба файла викторины' : 'Нет связи с табло · доступен поиск';
      return;
    }
    $('#status').textContent = '';
    if (manual) {
      live.textContent = 'На табло · ' + label(course);
      live.hidden = false;
      live.onclick = () => {
        browsing = false;
        last = '';
        follow(latest);
      };
      return;
    }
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
      drawSounds();
      live.hidden = true;
    };
    live.onclick();
  }

  async function post(data, timeout = 3500) {
    const response = await fetch(location.pathname, {
      method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(data), signal: AbortSignal.timeout(timeout),
    });
    if (!response.ok) throw Error();
    return response.json();
  }

  async function poll() {
    const sent = performance.now();
    try {
      const data = role === 'board' ? snapshot() : {};
      const reply = await post(data);
      if (role === 'phone') follow(reply);
      else {
        connection(reply.phone);
        if (reply.sound && data.ticket && data.ticket === ticket) {
          ticket = undefined;
          if (question === state.current && audioStatus() === 'ready' && performance.now() - sent < 1000)
            sound(reply.sound);
        }
      }
    } catch {
      if (role === 'phone') follow({});
      else {
        ticket = undefined;
        connection(false);
      }
    }
    setTimeout(poll, role === 'board' ? 250 : 350);
  }
  poll();
})();
