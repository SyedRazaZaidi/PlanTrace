'use strict';
Object.assign(paths, {
  mic: 'M9 6a3 3 0 016 0v6a3 3 0 01-6 0zM5 10v2a7 7 0 0014 0v-2M12 19v3',
  flask: 'M9 3h6M10 3v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3 M8 14h8',
  net: 'M9 5a3 3 0 106 0a3 3 0 10-6 0 M2 18a3 3 0 106 0a3 3 0 10-6 0 M16 18a3 3 0 106 0a3 3 0 10-6 0 M10 8l-4 7M14 8l4 7M8 18h8',
  spark: 'M10 4c1.4 7 2 7.5 8 9-6 1.5-6.6 2-8 9-1.6-7-2-7.5-8-9 6-1.5 6.4-2 8-9ZM19 2v6M16 5h6',
  pause: 'M7 5h3v14H7zM14 5h3v14h-3z',
  send9: 'M12 20V4m-7 7 7-7 7 7',
  stack9: 'M3 7l9-4 9 4-9 4zM3 12l9 4 9-4M3 17l9 4 9-4',
});
const $ = (id) => document.getElementById(id),
  esc = (t) =>
    String(t ?? '').replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    ),
  cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : '—'),
  paint = (id, s) => ($(id).innerHTML = s);
const b = (k, i, s = '', cl = '', title = '') =>
  `<button type="button" data-do="${esc(k)}" class="${cl}" ${title ? 'aria-label="' + esc(title) + '" title="' + esc(title) + '"' : ''}>${i ? ico(i, 17) : ''}${s}</button>`;
const link = (url, name, view = false) =>
  `<a href="${url}" ${view ? 'target="_blank" rel="noopener"' : 'download'}>${ico(view ? 'book' : 'download', 16)}${name}</a>`;
const tint = (n) => Math.abs([...n].reduce((a, c) => a + c.charCodeAt(0), 0)) % 5;
const avatar = (n) =>
  `<span class="avatar c${tint(n || '?')}">${esc((n || '?')[0].toUpperCase())}</span>`;
const motion = matchMedia('(prefers-reduced-motion: reduce)'),
  dlg = $('modal'),
  A = {};
const day = (d) =>
  d?.startsWith('NEXT_')
    ? 'Next ' + day(d.slice(5))
    : {
        MON: 'Monday',
        TUE: 'Tuesday',
        WED: 'Wednesday',
        THU: 'Thursday',
        FRI: 'Friday',
        SAT: 'Saturday',
        SUN: 'Sunday',
        TODAY: 'Today',
        TOMORROW: 'Tomorrow',
        AFTER_TOMORROW: 'Day after tomorrow',
      }[d] || 'No date';
const tabs = [
  ['desk', 'grid', 'Workspace'],
  ['insights', 'stats', 'Insights'],
  ['lab', 'flask', 'AI Lab'],
  ['game', 'cup', 'Challenge'],
  ['study', 'book', 'Research'],
];
const samples = [
  [
    'Product launch',
    'Zara: Ali will prepare the pitch deck by Friday.',
    'Sara: Main brand kit Jumma tak submit karungi.',
    'Ali: Zara will share the budget by Thursday.',
    'Zara: Move the pitch deck to Monday.',
  ],
  [
    'Two Friday deadlines',
    'Omar: Ali will submit the room map by Friday.',
    'Sara: Sara ticket design Friday tak submit karegi.',
    'Omar: Jumma wala kaam hata do.',
  ],
  [
    'Campus festival',
    'Sara: Zara will prepare the poster by Monday.',
    'Zara: Ali guest list Friday tak submit karega.',
    'Omar: Give the poster to Ali.',
    'Ali: Guest list is done.',
  ],
  [
    'A mixed message',
    'Ali: Sara kl report submit kry gi.',
    'Sara: Ali will prepare the slides by tomorrow.',
  ],
  [
    'Unrelated news',
    'Sara: Ali will submit the poster by Sunday.',
    'Sara: Zara safety guide Monday tak submit karegi.',
    'Omar: The Sunday concert was cancelled.',
  ],
  [
    'Change of plans',
    'Sara: Ali will submit the report by Friday.',
    'Omar: Sara will prepare the survey by Thursday.',
    'Ali: Do not cancel the report.',
    'Zara: Cancel the survey.',
  ],
  [
    'Unclear deadline',
    'Sara: Ali will submit the survey by Monday.',
    'Ali: Zara will prepare the timetable by Tuesday.',
    'Sara: Move that one to Saturday.',
  ],
  [
    'Team handoff',
    'Ali: Zara will submit the poster by Monday.',
    'Sara: Give the poster to Ali.',
    'Ali: Poster is done.',
  ],
];
const lines = (text) =>
  text
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean)
    .map((x) => {
      let m = x.match(/^([^:\n]{1,36}):\s*(.+)$/);
      return m ? { speaker: m[1].trim(), text: m[2] } : { speaker: 'You', text: x };
    });
const sample = (i) => lines(samples[i].slice(1).join('\n'));
function roster(messages) {
  const names = new Map(messages.map((m) => [m.speaker.toLowerCase(), m.speaker]));
  for (let { text } of messages) {
    const extra =
      text.match(/,\s*([A-Za-z]{2,25})[.!]?$/)?.[1] ||
      text.match(
        /^(?:by )?(?:tomorrow|today|kal tak|parson tak|on \w+),?\s+([A-Za-z]{2,25})\s+(?:will|please)/i,
      )?.[1] ||
      text.match(/\.\s+([A-Za-z]+) (?:submit|prepare|send|share) kareg/i)?.[1];
    if (
      extra &&
      !names.has(extra.toLowerCase()) &&
      !/^(please|thanks|tomorrow|today|kal|monday|friday)$/i.test(extra)
    )
      names.set(extra.toLowerCase(), cap(extra));
    let n =
      text.match(/\b([a-z]+) (?:ke|ki) (?:zimme|zimmay|zimmedari) hai/i)?.[1] ||
      text.match(/^([a-z]+) (?:is handling|is responsible for|will handle) /i)?.[1] ||
      text.match(
        /^([A-Za-z]{2,25})[ ,]+(?:will\b|(?:\w+ ){0,5}(?:kal|kl|kall|parso[n]?|agli|aglay|aaj|monday|tuesday|wednesday|thursday|friday|saturday|sunday|jumma|budh|somwar|mangal|itwaar|hafta|tomorrow|today)\b.*(?:karega|karegi|submit|dena|kry|krega|kregi|karna|bhej))/i,
      )?.[1] ||
      text.match(/(?:give|assign|transfer).*\bto ([A-Za-z]+)[.!]?$/i)?.[1];
    if (
      n &&
      !/^(the|you|he|she|they|we|main|mai|aliens|kal|kl|tomorrow|today|move|what|that|this|please|can|will|do|it|my|me|our|is|who|cancel)$/i.test(
        n,
      ) &&
      !names.has(n.toLowerCase())
    )
      names.set(n.toLowerCase(), cap(n));
  }
  return [...names.values()];
}
let title = samples[0][0],
  chat = sample(0),
  speaker = 'You',
  names = [],
  draft = '',
  D = null,
  sel = 3,
  board = 'tasks',
  view = 'desk',
  choices = {},
  timer = 0,
  busy = false,
  rev = 0,
  replay = null,
  noteTimer,
  stats = null;
function modal(t, s) {
  paint(
    'modal',
    `<div class="row paneltop"><h2 id="dialogTitle">${esc(t)}</h2>${b('close', 'x', '', 'plain slim', 'Close')}</div><div class="pad">${s}</div>`,
  );
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0;
}
function note(s) {
  if (dlg.open) {
    let tip = $('modalMsg');
    if (!tip) {
      tip = document.createElement('p');
      tip.id = 'modalMsg';
      tip.setAttribute('role', 'status');
      dlg.lastElementChild.append(tip);
    }
    tip.textContent = s;
    return;
  }
  $('notice').textContent = s;
  clearTimeout(noteTimer);
  noteTimer = setTimeout(() => ($('notice').textContent = ''), 3400);
}
A.close = () => dlg.close();
document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-do]');
  if (!el) return;
  let [k, ...args] = el.dataset.do.split(':');
  try {
    await A[k]?.(...args);
  } catch (error) {
    note(error.message);
  }
});
async function run(messages, version = 'current', decisions = {}, members = []) {
  if (!messages.length) return { tasks: [], events: [], ms: 0 };
  let r = await fetch('/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      version,
      messages,
      decisions,
      roster: [...new Set([...roster(messages), ...members])],
    }),
  });
  if (!r.ok)
    throw Error('Use up to 45 messages of 600 characters each. Check the roster and selections.');
  return r.json();
}
const actionable = (e) => e.resolution === 'UNRESOLVED' && !e.answered,
  targets = (e) => e?.target_ids || [e?.target_task_id].filter(Boolean),
  events = (i) => D.events.filter((e) => Number(e.turn_id.slice(1)) === i + 1),
  focus = () => events(sel).at(-1);
const action = (e) =>
  !e
    ? 'Ready for your chat'
    : e.flag === 'repeat'
      ? 'Duplicate skipped'
      : e.flag === 'conflict' && actionable(e)
        ? 'Conflicting details'
        : e.answered
          ? 'Clarified'
          : actionable(e)
            ? 'Clarification needed'
            : e.resolution === 'IGNORED'
              ? 'No change'
              : {
                  CREATE: 'Task created',
                  SET_DEADLINE: 'Deadline updated',
                  CANCEL: 'Task cancelled',
                  NONE: 'No change',
                  REASSIGN: 'Owner changed',
                  COMPLETE: 'Task completed',
                  REVISE: 'Assignment revised',
                }[e.op] || e.op;
function describe(e, d) {
  if (!e) return 'Add a message to begin.';
  if (targets(e).length > 1) return targets(e).length + ' tasks updated';
  let t = d.tasks.find((t) => t.task_id === e.target_task_id);
  if (!t) return e.reason || action(e);
  let prev = e.previous?.[t.task_id];
  return (
    cap(t.title) +
    (e.op === 'SET_DEADLINE'
      ? ' · ' + day(prev?.deadline) + ' → ' + day(e.value.deadline)
      : e.op === 'REASSIGN'
        ? ' · ' + (prev?.owner || 'Unassigned') + ' → ' + e.value.owner
        : e.op === 'CREATE'
          ? ' · ' + (e.value.owner || 'Unassigned') + ' · ' + day(e.value.deadline)
          : '')
  );
}
async function apply(m = chat, c = choices, n = names, after = null) {
  const id = ++rev;
  busy = true;
  try {
    let result = await run(m, 'current', c, n);
    if (id !== rev) return;
    D = result;
    choices = c;
    clearBot();
    names = n;
    chat = m;
    sel = m.length - 1;
    after?.();
    if (view === 'desk') workspace();
    if (D.events.at(-1)?.op === 'COMPLETE' && D.events.at(-1).resolution === 'RESOLVED') party();
  } catch (err) {
    note(err.message);
    if (!D) paint('main', b('refresh', 'restart', 'Retry', 'primary gap'));
  } finally {
    if (id === rev) busy = false;
  }
}

function party() {
  if (motion.matches) return;
  for (let i = 0; i < 38; i++) {
    let p = document.createElement('i');
    p.className = 'conf c' + (i % 5);
    p.style.cssText =
      '--dx:' +
      (Math.random() - 0.5) * 74 +
      'vw;--dy:' +
      (Math.random() - 0.32) * 82 +
      'vh;background:currentColor';
    document.body.append(p);
    setTimeout(() => p.remove(), 1200);
  }
}
function header() {
  paint('logo', ico('traceLogo', 27));
  paint('nav', tabs.map(([k, i, s]) => b('view:' + k, i, s, k === view ? 'chosen' : '')).join(''));
  paint(
    'tools',
    b(
      'theme',
      document.documentElement.classList.contains('night') ? 'sun' : 'moon',
      '',
      'plain slim',
      'Switch theme',
    ) +
      (savedDesk
        ? b('demo', 'prev', 'Return', 'slim')
        : document.body.classList.contains('present')
          ? b('demo', 'play', 'Class demo', 'slim')
          : '') +
      b(
        'present',
        'present',
        '<span class="hideS">' +
          (document.body.classList.contains('present') ? 'Exit' : 'Present') +
          '</span>',
        'slim',
        'Presentation mode',
      ) +
      b('ask', 'spark', 'Ask PlanTrace', 'askTop'),
  );
}
const heading = (t, desc, options = '') =>
  `<div class="row heading"><div class="flex"><h1>${esc(t)}</h1><p>${desc}</p></div><div class="group">${options}</div></div>`;
function workspace() {
  if (!D) {
    paint('main', '<p class="pad">Loading the tracker…</p>');
    return;
  }
  paint(
    'main',
    `<div class="row heading worktitle"><div class="projectTitle"><button data-do="samples" class="projectIcon" aria-label="Switch example">${ico('rocket', 25)}</button><div class="flex"><h1><button class="name" data-do="samples">${esc(title)} ${ico('down', 19)}</button></h1><p><i class="live"></i> Live analysis <span>·</span> ${chat.length} messages <span>·</span> ${D.tasks.length} tasks</p></div></div><div class="group">${b('import', 'upload', 'Import chat') + b('export', 'download', 'Export') + b('new', 'plus', 'New chat', 'primary')}</div></div>
 <div class="split workspace"><section class="panel chat"><div class="row paneltop"><h2>${ico('chat', 19)} Conversation</h2><div class="group">${b('samples', 'stack9', 'Examples', 'slim soft') + b('options', 'dots', '', 'plain slim', 'Edit chat')}</div></div>
 
 <div id="thread" class="thread"></div><div id="player"></div><div class="compose"><textarea id="draft" maxlength="600" rows="2" aria-label="New message" placeholder="Write in English or Roman Urdu…">${esc(draft)}</textarea><div class="row"><input id="speaker" value="${esc(speaker)}" placeholder="Speaker" maxlength="36" aria-label="Speaker"><div class="group">${b('voice', 'mic', '', 'plain', 'Dictate') + b('send', 'send9', '', 'primary', 'Send message')}</div></div></div></section>
 <div class="stack"><section class="hero">${artwork()}<div id="trace" aria-live="polite"></div></section><section class="panel"><div class="tabs" id="boardTabs"></div><div class="results" id="out"></div></section></div></div>`,
  );
  $('draft').oninput = (e) => (draft = e.target.value);
  $('draft').onkeydown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      A.send();
    }
  };
  $('speaker').oninput = (e) => (speaker = e.target.value);
  redraw();
  player();
}
function redraw() {
  paint(
    'thread',
    chat
      .map(
        (r, i) =>
          `<button data-do="select:${i}" class="msg ${sel === i ? 'active' : ''}" aria-pressed="${i === sel}">${avatar(r.speaker)}<span class="flex"><span class="row"><b>${esc(r.speaker)}</b><small>${sel === i ? ico('pulse', 15) + ' Selected　' : ''}#${i + 1}</small></span><span class="text">${esc(r.text)}</span></span></button>`,
      )
      .join('') ||
      '<div class="pad"><h3>Start with one task</h3><p>Try “Ali kl report submit kry ga”.</p></div>',
  );
  const t = $('thread'),
    m = t.querySelector('.active');
  if (m) t.scrollTop = Math.max(0, m.offsetTop + m.offsetHeight - t.clientHeight + 10);
  const e = focus();
  hero(e);
  right();
}
function right() {
  paint(
    'boardTabs',
    [
      ['tasks', 'board', 'Task board · ' + D.tasks.length],
      ['graph', 'net', 'Graph'],
      ['minutes', 'doc', 'Minutes'],
    ]
      .map(([k, i, s]) => b('tab:' + k, i, s, k === board ? 'chosen' : ''))
      .join(''),
  );
  if (board === 'graph') return graph();
  if (board === 'minutes') return paint('out', renderMinutes());
  const asks = D.events
    .map((e, i) => {
      if (!actionable(e)) return '';
      let opts = e.options || [];
      if (e.flag === 'conflict') return conflict(e, i);
      return `<div class="callout"><h3>${opts.length ? 'Which task should I ' + ({ CANCEL: 'cancel', SET_DEADLINE: 'move', COMPLETE: 'complete', REASSIGN: 'reassign' }[e.op] || 'update') + '?' : 'More detail needed'}</h3><p>${esc(e.reason)} · Message ${+e.turn_id.slice(1)}</p><div class="group">${opts.map((t) => b('pick:' + i + ':' + t.task_id, '', esc(cap(t.title)) + ' · ' + esc(t.owner || t.task_id))).join('')}${opts.length > 1 ? b('pick:' + i + ':all', '', opts.length === 2 ? 'Both tasks' : 'All listed') : ''}${opts.length ? b('pick:' + i + ':skip', '', 'Keep unchanged') : b('fix:' + e.turn_id.slice(1), 'edit', 'Edit message')}</div></div>`;
    })
    .join('');
  paint(
    'out',
    asks +
      '<div class="list">' +
      (D.tasks
        .map(
          (t, i) =>
            `<button data-do="task:${i}" class="task ${targets(focus()).includes(t.task_id) ? 'active' : ''} ${t.status !== 'ACTIVE' ? 'closed' : ''}"><span class="glyph c${i % 4}">${ico(t.status === 'DONE' ? 'check' : ['slides', 'poster', 'doc', 'folder'][i % 4], 20)}</span><span class="flex"><b>${esc(cap(t.title))}</b><small>${avatar(t.owner)}${esc(t.owner || 'Unassigned')}</small></span><small>${ico('date', 15)} ${t.status === 'ACTIVE' ? day(t.deadline) : cap(t.status.toLowerCase())}</small>${ico('right', 16)}</button>`,
        )
        .join('') || '<p>New tasks will appear here.</p>') +
      '</div>',
  );
}
A.refresh = () => apply();
A.tab = (k) => {
  board = k;
  right();
};
A.select = (i) => {
  if (replay) stop();
  sel = +i;
  redraw();
  if (innerWidth <= 840) $('trace').scrollIntoView({ block: 'center' });
};
A.send = async () => {
  if (replay || busy || !draft.trim()) return;
  await apply(
    [...chat, { speaker: speaker.trim() || 'You', text: draft.trim() }],
    choices,
    names,
    () => {
      draft = '';
      board = 'tasks';
    },
  );
  if ($('draft') && innerWidth > 840) $('draft').focus();
};
A.pick = async (i, k) => {
  if (replay || busy) return;
  let e = D.events[i];
  if (
    e === D.events.at(-1) &&
    Number(e.turn_id.slice(1)) === chat.length &&
    chat.length < 45 &&
    e.options
  ) {
    let t = e.options.find((x) => x.task_id === k),
      reply =
        k === 'skip'
          ? 'Keep all'
          : k === 'all'
            ? 'All'
            : t && e.options.filter((x) => x.title === t.title).length === 1
              ? t.title
              : k;
    return apply([...chat, { speaker: speaker.trim() || 'You', text: reply }]);
  }
  return apply(chat, { ...choices, [e.event_id]: k });
};
function stop() {
  if (!replay) return;
  clearTimeout(timer);
  rev++;
  busy = false;
  ({ chat, D, sel } = replay);
  replay = null;
  if (view === 'desk') workspace();
}

A.sample = (i) => {
  dlg.close();
  apply(sample(i), {}, [], () => {
    title = samples[i][0];
    speaker = 'You';
    draft = '';
    board = 'tasks';
  });
};
function editor(fresh) {
  stop();
  modal(
    fresh ? 'New conversation' : 'Conversation settings',
    `<label>Name<input id="cname" maxlength="64" value="${fresh ? '' : esc(title)}" placeholder="Project meeting"></label><label>Additional participant names<input id="members" value="${fresh ? '' : esc(names.join(', '))}" placeholder="Ali, Sara, Omar"></label><label>One message per line<textarea id="chatEdit" rows="7" placeholder="Zara: Ali will prepare the slides by Friday.">${fresh ? '' : esc(chat.map((r) => r.speaker + ': ' + r.text).join('\n'))}</textarea></label><p>Applying this replaces the current chat and clears manual overrides. Export anything you need first.</p><div class="group gap">${b('start', 'check', fresh ? 'Start chat' : 'Apply edits', 'primary') + (fresh ? '' : b('undo', 'prev', 'Undo last message'))}</div>`,
  );
}
A.new = () => editor(true);
A.options = () => editor(false);
A.fix = (i) => {
  sel = +i - 1;
  editor(false);
  const t = $('chatEdit'),
    start = t.value
      .split('\n')
      .slice(0, sel)
      .reduce((a, x) => a + x.length + 1, 0);
  t.focus();
  t.setSelectionRange(start, start + t.value.split('\n')[sel].length);
};
A.start = async () => {
  if ($('from') && !$('chatEdit').value.trim()) return note('Select a range with messages.');
  let m = lines($('chatEdit').value),
    n = $('members')
      .value.split(',')
      .map((x) => x.trim())
      .filter(Boolean),
    t = $('cname').value.trim();
  await apply(m, {}, n, () => {
    dlg.close();
    title = t || 'Project meeting';
    board = 'tasks';
    draft = '';
    speaker = 'You';
  });
};
A.undo = () => {
  dlg.close();
  apply(
    chat.slice(0, -1),
    Object.fromEntries(Object.entries(choices).filter(([k]) => +k.slice(1, 3) < chat.length)),
  );
};

function cues(t) {
  const ur =
    /\b(kal|kl|kall|aaj|main|mai|tak|tk|karega|karegi|jumma|mangal|hata|kry|krega|kaam|wala|wali|kardo|kar|bhej|nahi|bana|karo|dono|rehne|doosra|pehla|karungi)\b/i.test(
      t,
    );
  const en =
    /\b(the|will|by|until|tomorrow|today|to|can|please|is|should|was|move|give|that|my|i|we|do not)\b/i.test(
      t,
    );
  return ur ? (en ? 'Mixed English and Roman Urdu' : 'Roman Urdu') : en ? 'English' : 'Uncertain';
}
function trace(e, d) {
  if (!e) return '<p>No event detected.</p>';
  const task = d.tasks.find((x) => targets(e).includes(x.task_id)),
    title = e.value.title || task?.title,
    owner = e.value.owner,
    deadline = e.value.deadline;
  let terms = (title || '').toLowerCase().split(' ');
  const quote = e.raw
    .split(/(\b[\w'-]+\b)/)
    .map((w) => {
      let a = w.toLowerCase(),
        k =
          owner?.toLowerCase() === a
            ? 0
            : terms.includes(a) && a
              ? 1
              : /^(mon(day)?|tue(sday)?|wed(nesday)?|thu(rsday)?|fri(day)?|sat(urday)?|sun(day)?|tomorrow|tmrw|today|kal|kl|kall|aaj|parson|parso|agli|aglay|jumma|mangal|somwar|budh|jumeraat|hafta|itwaar)$/i.test(
                    a,
                  )
                ? 2
                : /^(move|send|submit|hata|share|prepare|done|cancel|finish|give|not|nahi|complete|remove|shift)$/i.test(
                      a,
                    )
                  ? 3
                  : -1;
      return k < 0 ? esc(w) : '<mark class="c' + k + '">' + esc(w) + '</mark>';
    })
    .join('');
  let steps = [
    ['Evidence strength', strength(e) + ' · rule-based indicator, not a probability'],
    ['Language clues', cues(e.raw) + ' · word-based estimate'],
    ['Read as', e.read_as || e.raw],
    ['Initial classifier', e.classifier || 'No label'],
    [
      'Task and people',
      [
        title && cap(title),
        owner && 'Owner ' + owner,
        deadline && day(deadline),
        e.clarifies && 'Reply to ' + e.clarifies,
      ]
        .filter(Boolean)
        .join(' · ') || 'No new task fields',
    ],
    [action(e), e.reason],
  ];
  return `<div class="box quote">${quote}</div><p class="thin"><mark class="c0">Person</mark>　<mark class="c1">Task</mark>　<mark class="c2">Date</mark>　<mark class="c3">Cue</mark></p><div>${steps.map(([a, v], i) => `<div class="step" style="animation-delay:${i * 0.09}s"><span class="glyph c${i % 4}">${i + 1}</span><div class="flex"><b>${esc(a)}</b><p>${esc(v)}</p></div></div>`).join('')}</div><p class="thin">Highlights show matching words. The final decision also uses the active board and context rules. The language estimate does not select a model.</p>`;
}
A.why = () => {
  const i = sel;
  stop();
  sel = i;
  redraw();
  modal(
    'Message ' + (sel + 1) + ' · decision trace',
    events(sel)
      .map((e) => trace(e, D))
      .join('<hr>') +
      '<div class="group gap">' +
      b('fix:' + (sel + 1), 'edit', 'Edit message') +
      b('simulate', 'flask', 'Try a change', 'primary') +
      '</div>',
  );
};
A.task = (i) => {
  let t = D.tasks[i];
  if (!t) return;
  modal(
    cap(t.title),
    `<div class="row box">${avatar(t.owner)}<b class="flex">${esc(t.owner || 'Unassigned')}</b>${day(t.deadline)} · ${esc(t.status)}</div><h3 class="gap">Source messages</h3><div class="lines gap">${D.events
      .filter((e) => targets(e).includes(t.task_id))
      .map((e) =>
        b(
          'inspect:' + e.turn_id.slice(1),
          '',
          '<span><b>' + esc(action(e)) + '</b><br>' + esc(e.raw) + '</span>',
        ),
      )
      .join('')}</div>`,
  );
};
A.inspect = (i) => {
  dlg.close();
  A.select(+i - 1);
  A.why();
};
function graph() {
  if (!D.tasks.length) return paint('out', '<p>Add a task to connect an owner to a deadline.</p>');
  paint(
    'out',
    '<div class="row"><small>Drag nodes. Select a task or link for evidence.</small>' +
      b('tab:graph', 'restart', '', 'plain slim', 'Reset layout') +
      '</div><div class="graph" id="graph"><svg id="edges" aria-hidden="true"></svg></div>',
  );
  const box = $('graph'),
    nodes = [],
    edges = [],
    group = new Map(),
    n = D.tasks.length;
  box.style.height = Math.max(215, 76 * n + 34) + 'px';
  function node(label, c, key, i) {
    let id = c + '-' + key;
    if (group.has(id)) {
      const v = group.get(id);
      v.rows.push(i);
      return v;
    }
    const el = document.createElement('button');
    el.className = 'node' + (c === 1 ? ' mid' : '');
    el.textContent = label;
    const o = { el, rows: [i], c, x: 0, y: 0, dx: 0, dy: 0 };
    box.append(el);
    nodes.push(o);
    group.set(id, o);
    let drag = null,
      ignore = false;
    el.onpointerdown = (e) => {
      drag = [e.clientX - o.dx, e.clientY - o.dy, e.clientX, e.clientY];
      ignore = false;
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove = (e) => {
      if (!drag) return;
      if (Math.hypot(e.clientX - drag[2], e.clientY - drag[3]) > 4) ignore = true;
      if (ignore) {
        o.dx = e.clientX - drag[0];
        o.dy = e.clientY - drag[1];
        draw();
      }
    };
    el.onpointercancel = el.onpointerup = () => (drag = null);
    el.onclick = (e) => {
      if (ignore && e.detail) {
        ignore = false;
        return;
      }
      if (o.rows.length === 1) return A.task(i);
      modal(
        label,
        '<div class="lines">' +
          o.rows.map((j) => b('task:' + j, 'doc', esc(cap(D.tasks[j].title)))).join('') +
          '</div>',
      );
    };
    return o;
  }
  function edge(a, b, i) {
    let path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.onclick = () => A.task(i);
    $('edges').append(path);
    edges.push({ a, b, path, i });
  }
  D.tasks.forEach((t, i) => {
    let a = node(t.owner || 'Unassigned', 0, t.owner, i),
      m = node(cap(t.title), 1, t.task_id, i),
      z = node(day(t.deadline), 2, t.deadline, i);
    edge(a, m, i);
    edge(m, z, i);
    if (t.status !== 'ACTIVE') {
      m.el.classList.add('closed');
      m.el.textContent += ' · ' + t.status;
    }
  });
  function draw() {
    let w = box.clientWidth,
      h = box.clientHeight;
    for (let c = 0; c < 3; c++) {
      let col = nodes.filter((x) => x.c === c);
      col.forEach((v, i) => {
        v.el.style.width = w * (c === 1 ? 0.35 : 0.245) + 'px';
        v.x = Math.max(0, Math.min(w - v.el.offsetWidth, [0.005, 0.325, 0.75][c] * w + v.dx));
        v.y = Math.max(
          0,
          Math.min(
            h - v.el.offsetHeight,
            ((i + 0.5) * h) / col.length - v.el.offsetHeight / 2 + v.dy,
          ),
        );
        v.el.style.left = v.x + 'px';
        v.el.style.top = v.y + 'px';
      });
    }
    for (let { a, b, path, i } of edges) {
      let x = a.x + a.el.offsetWidth,
        y = a.y + a.el.offsetHeight / 2,
        z = b.x,
        v = b.y + b.el.offsetHeight / 2,
        m = (x + z) / 2;
      path.setAttribute('d', `M${x} ${y} C${m} ${y},${m} ${v},${z} ${v}`);
      path.style.opacity = D.tasks[i].status === 'ACTIVE' ? 1 : 0.22;
    }
  }
  draw();
  if (window.ResizeObserver) {
    let watcher = new ResizeObserver(() => {
      if (!box.isConnected) watcher.disconnect();
      else draw();
    });
    watcher.observe(box);
  }
}
function minutes() {
  let open = D.tasks.filter((x) => x.status === 'ACTIVE'),
    asks = D.events.filter(actionable);
  let rows = [
    ['h', title + ' · Meeting minutes'],
    [
      'p',
      chat.length +
        ' messages · ' +
        D.tasks.length +
        ' tasks · ' +
        open.length +
        ' active · ' +
        asks.length +
        ' open questions',
    ],
    [
      'p',
      'Participants · ' +
        [
          ...new Set(
            chat.map((x) => x.speaker).concat(D.tasks.map((x) => x.owner).filter(Boolean)),
          ),
        ].join(', '),
    ],
  ];
  for (let [key, head] of [
    ['ACTIVE', 'Pending work'],
    ['DONE', 'Completed'],
    ['CANCELLED', 'Cancelled'],
  ]) {
    let a = D.tasks.filter((t) => t.status === key);
    if (a.length) {
      rows.push(['s', head]);
      for (let t of a)
        rows.push([
          'p',
          cap(t.title) + ' — ' + (t.owner || 'Unassigned') + ' · ' + day(t.deadline),
        ]);
    }
  }
  rows.push(['s', 'Open questions']);
  if (!asks.length) rows.push(['p', 'No unresolved tracker decisions.']);
  for (let e of asks) rows.push(['p', '“' + e.raw + '” — ' + e.reason]);
  let changes = D.events.filter((e) => e.resolution === 'RESOLVED' && e.op !== 'CREATE');
  if (changes.length) {
    rows.push(['s', 'Decision history']);
    for (let e of changes)
      rows.push(['p', action(e) + ' · ' + describe(e, D) + ' — “' + e.raw + '”']);
  }
  return extendedMinutes(rows, open);
}
function renderMinutes() {
  return (
    '<div class="lines">' +
    minutes()
      .map(([tag, text]) => {
        let k = { h: 'h2', s: 'h3', p: 'p' }[tag];
        return '<' + k + '>' + esc(text) + '</' + k + '>';
      })
      .join('') +
    '</div>'
  );
}
function download(name, body, type = 'text/plain;charset=utf-8') {
  let a = document.createElement('a');
  a.href = URL.createObjectURL(body instanceof Blob ? body : new Blob([body], { type }));
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 45000);
}
const localdate = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
function dateFor(t, date) {
  let d = new Date(date + 'T12:00:00');
  if (!Number.isFinite(d.valueOf())) throw Error('Select a valid meeting date.');
  let next = t.deadline?.startsWith('NEXT_');
  let idx = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].indexOf(
    next ? t.deadline.slice(5) : t.deadline,
  );
  let shift =
    t.deadline === 'TODAY'
      ? 0
      : t.deadline === 'TOMORROW'
        ? 1
        : t.deadline === 'AFTER_TOMORROW'
          ? 2
          : idx < 0
            ? null
            : next
              ? 7 + ((idx + 6) % 7) - ((d.getDay() + 6) % 7)
              : (7 + idx - d.getDay()) % 7;
  if (shift === null) return null;
  d.setDate(d.getDate() + shift);
  return localdate(d).replaceAll('-', '');
}
function csv(x) {
  let s = String(x ?? '');
  return '"' + (/^\s*[=+\-@]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"';
}
function icstext(v) {
  return String(v)
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n|\r/g, '\\n')
    .replace(/[,;]/g, (s) => '\\' + s);
}
function fold(line) {
  const enc = new TextEncoder();
  let part = '',
    pieces = [];
  for (let ch of line) {
    if (enc.encode(part + ch).length > 74) {
      pieces.push(part);
      part = ' ';
    }
    part += ch;
  }
  return pieces.concat(part).join('\r\n');
}
function calendar(d, date) {
  let a = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PlanTrace//TaskBoard//EN'],
    n = 0;
  for (let t of d.tasks) {
    if (t.status !== 'ACTIVE') continue;
    let when = dateFor(t, date);
    if (!when) continue;
    n++;
    a.push(
      'BEGIN:VEVENT',
      'UID:' +
        (crypto.randomUUID?.() || [...crypto.getRandomValues(new Uint32Array(4))].join('-')) +
        '@plantrace.local',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z',
      'DTSTART;VALUE=DATE:' + when,
      'SUMMARY:' + icstext(cap(t.title) + ' · ' + (t.owner || 'Unassigned')),
      'END:VEVENT',
    );
  }
  if (!n) throw Error('No active tasks have a supported deadline.');
  return a.concat('END:VCALENDAR', '').map(fold).join('\r\n');
}
A.export = () => {
  stop();
  modal(
    'Export meeting notes',
    `<div class="lines">${b('save:pdf', 'doc', 'Print or save as PDF') + b('save:word', 'book', 'Word document (.docx)') + b('save:csv', 'grid', 'Task table (.csv)') + b('save:json', 'trace', 'Full trace (.json)')}</div><label>Meeting date<input type="date" id="date" value="${meetingDate}"></label><p>Calendar entries include active tasks with dates. A weekday means its next occurrence including the selected day. Future commitments interpret “kal” as tomorrow. Next means the following Monday–Sunday week. Parson means the day after tomorrow.</p><div class="gap">${b('save:ics', 'date', 'Calendar (.ics)', 'primary')}</div>`,
  );
};
A.save = async (kind) => {
  if (kind === 'pdf') {
    paint('print', renderMinutes());
    dlg.close();
    window.print();
    return;
  }
  if (kind === 'word') {
    const r = await fetch('/minutes.docx', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rows: minutes() }),
    });
    if (!r.ok) throw Error('Word export unavailable.');
    download('PlanTrace-Minutes.docx', await r.blob());
  }
  if (kind === 'csv')
    download(
      'PlanTrace-Tasks.csv',
      '\ufeff' +
        [
          ['Task', 'Owner', 'Deadline', 'Status'],
          ...D.tasks.map((t) => [t.title, t.owner, day(t.deadline), t.status]),
        ]
          .map((r) => r.map(csv).join(','))
          .join('\r\n'),
      'text/csv;charset=utf-8',
    );
  if (kind === 'json')
    download(
      'PlanTrace-Trace.json',
      JSON.stringify({ title, messages: chat, names, choices, analysis: D }, null, 2),
      'application/json',
    );
  if (kind === 'ics') download('PlanTrace.ics', calendar(D, $('date').value), 'text/calendar');
  dlg.close();
};
let listening = null;
A.voice = () => {
  stop();
  let ready = window.SpeechRecognition || window.webkitSpeechRecognition;
  modal(
    'Dictate a message',
    `<p>${ready ? 'Your browser may process speech online. Use a practice sentence without private information. Check the transcript before sending.' : 'Speech recognition is unavailable here. Use keyboard dictation or type the transcript below.'}</p><label>Recognition language <select id="spoken"><option value="en-PK">English · Pakistan</option><option value="en-US">English · US</option><option value="ur-PK">Urdu · Pakistan</option></select></label><div class="wave" id="sound">${Array.from({ length: 36 }, (_, i) => '<i style="animation-delay:-' + ((i * 17) % 36) / 40 + 's"></i>').join('')}</div><p id="speech" role="status">Listening indicator · Urdu script needs manual romanization.</p><label>Transcript<textarea id="transcript" maxlength="600">${esc(draft)}</textarea></label><div class="group">${ready ? b('listen', 'mic', 'Start / stop') : ''}${b('useVoice', 'check', 'Use transcript', 'primary')}</div>`,
  );
};
function stopVoice() {
  if (listening) {
    let rec = listening;
    listening = null;
    rec.abort();
  }
  $('sound')?.classList.remove('active');
}
dlg.addEventListener('close', stopVoice);
A.listen = () => {
  if (listening) return listening.stop();
  const rec = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
  listening = rec;
  rec.lang = $('spoken').value;
  rec.interimResults = true;
  rec.onstart = () => {
    if (rec === listening) {
      $('speech').textContent = 'Listening…';
      $('sound').classList.add('active');
    }
  };
  rec.onresult = (e) => {
    if (rec === listening)
      $('transcript').value = Array.from(e.results, (r) => r[0].transcript)
        .join(' ')
        .slice(0, 600);
  };
  rec.onerror = (e) => {
    if (rec === listening)
      $('speech').textContent = 'Speech unavailable · ' + e.error + '. You can type instead.';
  };
  rec.onend = () => {
    if (rec === listening) {
      listening = null;
      $('sound').classList.remove('active');
      if ($('speech').textContent === 'Listening…')
        $('speech').textContent = 'Check the transcript.';
    }
  };
  try {
    rec.start();
  } catch (e) {
    stopVoice();
    note(e.message);
  }
};
A.useVoice = () => {
  let v = $('transcript').value;
  if (/[\u0600-\u06ff]/.test(v))
    return note('Please convert the Urdu transcript to Latin letters first.');
  draft = v.trim();
  dlg.close();
  $('draft').value = draft;
  $('draft').focus();
};

let lab = 'pair',
  prefix = [],
  left = 'Ali will submit the report by Friday.',
  rightText = 'Ali will submit the report by Monday.',
  labToken = 0;
const shape = (d) =>
  JSON.stringify([
    d.tasks.map((t) => [t.title.toLowerCase(), t.owner, t.deadline, t.status]),
    d.events.filter(actionable).length,
  ]);
const concise = (d) =>
  d.tasks
    .map((t) => [cap(t.title), t.owner || 'Unassigned', day(t.deadline), t.status].join(' · '))
    .join('\n') || 'No tasks';
function diff(a, b) {
  const words = new Set(b.toLowerCase().split(/\W+/));
  return a
    .split(/(\b\w+\b)/g)
    .map((x) =>
      /\w/.test(x) && !words.has(x.toLowerCase())
        ? '<mark class="c0">' + esc(x) + '</mark>'
        : esc(x),
    )
    .join('');
}
function tableBoard(d) {
  let e = d.events.at(-1);
  return `<div class="large">${esc(action(e))}</div><div class="boardText gap">${esc(concise(d))}</div><p>${esc(e?.reason || '')}</p>`;
}
function meter(title, value, total, alt = false) {
  return `<div class="row thin"><b>${esc(title)}</b><span>${value} / ${total} · ${((100 * value) / total).toFixed(1)}%</span></div><div class="track"><i class="${alt ? 'before' : ''}" style="width:${(100 * value) / total}%"></i></div>`;
}
A.simulate = () => {
  dlg.close();
  prefix = chat.slice(0, sel);
  left = chat[sel].text;
  rightText = left.replace(/\b(friday|thursday|jumma|saturday)\b/i, 'Monday');
  if (rightText === left) rightText = left.replace(/\bMonday\b/i, 'Tuesday');
  if (rightText === left) rightText = left + ' Please confirm.';
  lab = 'pair';
  A.view('lab');
};
const labKinds = [
  ['pair', 'What if?'],
  ['variants', 'Roman Urdu'],
  ['compare', 'Model comparison'],
];
function labView() {
  let ex =
    lab === 'pair'
      ? `<div class="group gap">${b('preset:0', '', 'Change date', 'slim') + b('preset:1', '', 'Change owner', 'slim') + b('preset:2', '', 'Negate', 'slim')}</div>`
      : '';
  paint(
    'main',
    heading('AI Lab', 'Change the wording and inspect what the tracker does.') +
      `<section class="panel pad"><div class="group">${labKinds.map(([k, t]) => b('lab:' + k, '', t, k === lab ? 'chosen' : '')).join('')}</div>${ex}<div id="labForm"></div><div id="labOutput" class="gap" aria-live="polite"></div></section>`,
  );
  let help = prefix.length
    ? '<p>Replaying ' + prefix.length + ' earlier messages for context.</p>'
    : '';
  let variants = [
    'Ali kal report submit karega',
    'Ali kl report submit kry ga',
    'Ali kall reprt submit krega',
    'Ali will submit report kal',
    'Ali will submit the report tomorrow',
  ];
  paint(
    'labForm',
    help +
      (lab === 'pair'
        ? `<div class="compare"><label>Original<textarea id="original" maxlength="600">${esc(left)}</textarea></label><label>Revision<textarea id="variant" maxlength="600">${esc(rightText)}</textarea></label></div>`
        : lab === 'variants'
          ? `<label>One equivalent sentence per line<textarea id="variant" rows="5">${variants.join('\n')}</textarea></label>`
          : `<label>One chat, two trackers<textarea id="variant" rows="4">${esc('Zara: Kal tak event map share karna, Sara.')}</textarea></label>`) +
      b('runLab', 'play', 'Run comparison', 'primary'),
  );
  A.runLab().catch((e) => note(e.message));
}
A.lab = (k) => {
  lab = k;
  prefix = [];
  left = 'Ali will submit the report by Friday.';
  rightText = left.replace('Friday', 'Monday');
  labView();
};
A.preset = (i) => {
  prefix = [];
  left = 'Ali will submit the report by Friday.';
  rightText = [
    left.replace('Friday', 'Monday'),
    left.replace('Ali', 'Sara'),
    left.replace('will', 'will not'),
  ][i];
  labView();
};
A.runLab = async () => {
  const id = ++labToken,
    k = lab;
  let msg = $('variant').value.trim();
  if (!msg) throw Error('Enter a comparison.');
  const out = $('labOutput');
  out.innerHTML = 'Running the tracker…';
  if (k === 'variants') {
    let rows = msg
      .split('\n')
      .map((x) => x.trim())
      .filter(Boolean);
    if (rows.length < 2 || rows.length > 12) {
      out.innerHTML = 'Use 2 to 12 lines.';
      return;
    }
    let ds = await Promise.all(
      rows.map((v) => run([{ speaker: 'Omar', text: v }], 'current', {}, names)),
    );
    if (id !== labToken) return;
    const same = ds.filter((d) => shape(d) === shape(ds[0])).length;
    out.innerHTML =
      meter('Same board and open-question count as line 1', same, ds.length) +
      '<p>Consistency includes the reference line. Matching predictions can all be wrong.</p><div class="lines gap">' +
      ds
        .map(
          (d, i) =>
            `<div class="box"><div class="row"><b>${esc(rows[i])}</b><span class="${shape(d) === shape(ds[0]) ? 'good' : 'violet'}">${i === 0 ? 'Reference' : shape(d) === shape(ds[0]) ? 'Matches' : 'Different'}</span></div><p>${esc(concise(d))} · ${esc(action(d.events.at(-1)))}</p></div>`,
        )
        .join('') +
      '</div>';
    return;
  }
  let msg1 = k === 'pair' ? $('original').value.trim() : msg;
  if (!msg1) {
    out.innerHTML = 'Enter the original sentence.';
    return;
  }
  if (k === 'pair') {
    left = msg1;
    rightText = msg;
  }
  const input = (t) =>
    k === 'pair'
      ? [...prefix, { speaker: prefix.length ? chat[sel]?.speaker || 'Omar' : 'Omar', text: t }]
      : lines(t);
  const [d, e] = await Promise.all([
    run(input(msg1), k === 'pair' ? 'current' : 'baseline', {}, names),
    run(input(msg), 'current', {}, names),
  ]);
  if (id !== labToken) return;
  const render = (label, txt, d) =>
    `<div class="box"><div class="over">${label}</div><p class="boardText">${txt}</p><div class="gap">${tableBoard(d)}</div></div>`;
  out.innerHTML = `<h3>${shape(d) === shape(e) ? 'Same board and open-question count' : 'The result changed'}</h3><div class="compare" id="side">${render(k === 'pair' ? 'Original' : 'Baseline', k === 'pair' ? diff(msg1, msg) : '', d)}${render(k === 'pair' ? 'Revision' : 'PlanTrace', k === 'pair' ? diff(msg, msg1) : '', e)}</div><label>Focus on either side<input type="range" min="30" max="70" value="50" id="splitter"></label>`;
  $('splitter').oninput = () => {
    let v = +$('splitter').value,
      s = $('side');
    if (innerWidth > 570) s.style.gridTemplateColumns = v + 'fr ' + (100 - v) + 'fr';
    [...s.children].forEach((o, i) => o.classList.toggle('focal', i ? v < 48 : v > 52));
  };
};
const levels = [
  ['Easy', 'Sara: Ali will submit the budget by Friday.'],
  ['Medium', 'Omar: Sara kl report submit kry gi.'],
  ['Hard', samples[5].slice(1).join('\n')],
  ['Expert', samples[1].slice(1).join('\n')],
  ['Teacher’s chat', ''],
];
let level = 0,
  correct = 0,
  missed = 0,
  rounds = [],
  challengeId = 0;
function score() {
  return `<div class="row"><div><small>Accepted</small><div class="big good">${correct}</div></div><div><small>Teacher caught</small><div class="big">${missed}</div></div><div><small>Rounds</small><div class="big">${rounds.length}</div></div></div>`;
}
function gameView() {
  challengeId++;
  paint(
    'main',
    heading(
      'Teacher vs AI',
      'Let the class judge the final board before revealing the evidence.',
      b('resetGame', 'restart', 'Reset score'),
    ) +
      `<div class="split"><section class="panel pad"><div class="over">Round ${rounds.length + 1}</div><div class="levels">${levels.map(([n], i) => b('level:' + i, '', n, 'slim ' + (level === i ? 'chosen' : ''))).join('')}</div>
 <label>Conversation<textarea rows="7" id="testchat" placeholder="Omar: Give the class your hardest example.">${esc(levels[level][1])}</textarea></label>
 <label>Predict the last decision<select id="guess"><option value="">Choose a prediction or skip</option><option value="CREATE">Add a task</option><option value="SET_DEADLINE">Move a deadline</option><option value="REASSIGN">Change the owner</option><option value="CANCEL">Cancel</option><option value="COMPLETE">Mark complete</option><option value="ASK">Ask for clarification</option><option value="NONE">Keep the board</option></select></label>
 ${b('solve', 'play', 'Reveal prediction', 'primary')}<p>Each round accepts one classroom vote. Scores stay separate from evaluation results.</p></section>
 <section class="panel pad"><div id="scores">${score()}</div><div id="solution" class="gap" aria-live="polite"><div class="box">Predict who owns each task, when it is due and whether clarification is needed.</div></div></section></div>`,
  );
}
A.level = (i) => {
  level = +i;
  gameView();
};
A.resetGame = () => {
  rounds = [];
  correct = 0;
  missed = 0;
  level = 0;
  gameView();
};
A.solve = async () => {
  let t = $('testchat').value.trim();
  if (!t) return note('Enter a chat first.');
  let id = ++challengeId,
    d = await run(lines(t), 'current', {}, names);
  if (id !== challengeId || !$('solution')) return;
  $('testchat').readOnly = true;
  document.querySelector('[data-do="solve"]').disabled = true;
  const e = d.events.at(-1);
  const guess = $('guess');
  guess.disabled = true;
  const predicted = actionable(e) ? 'ASK' : e.resolution === 'RESOLVED' ? e.op : 'NONE';
  const caption = guess.value
    ? '<p class="box">' +
      (predicted === guess.value
        ? 'You and PlanTrace agree.'
        : 'Different predictions. Check the source message together.') +
      ' Your pick · ' +
      esc(guess.selectedOptions[0].textContent) +
      '</p>'
    : '';
  paint(
    'solution',
    caption +
      `<div class="box orb">${tableBoard(d)}</div><div id="vote" class="group gap">${b('vote:yes', 'check', 'Accept', 'primary') + b('vote:no', 'x', 'Found an error')}</div><details class="gap"><summary>Inspect the last decision</summary>${trace(e, d)}</details>`,
  );
  A.vote = (verdict) => {
    if (!id || id !== challengeId || !$('vote')) return;
    id = 0;
    rounds.push({ level, verdict });
    if (verdict === 'yes') correct++;
    else missed++;
    paint('scores', score());
    paint('vote', b('level:' + ((level + 1) % 5), 'arrow', 'Next challenge', 'primary'));
    party();
  };
};
A.friday = () => {
  A.view('desk');
  A.sample(1);
};
A.theme = () => {
  document.documentElement.classList.toggle('night');
  header();
};
A.present = () => {
  document.body.classList.toggle('present');
  header();
};
A.palette = () => {
  let items = [
    ...tabs.map(([k, i, n]) => ['view:' + k, i, n]),
    ['friday', 'date', 'Try two Friday tasks'],
    ['demo', 'play', savedDesk ? 'Return to chat' : 'Class demo'],
    ['ask', 'spark', 'Ask PlanTrace'],
    ['files', 'folder', 'Project files'],
    ['present', 'present', 'Toggle presentation'],
    ['theme', 'moon', 'Change theme'],
  ];
  if (view === 'desk' && D)
    items.push(
      ['samples', 'stack9', 'Examples'],
      ['new', 'plus', 'New conversation'],
      ['export', 'download', 'Export minutes'],
    );
  modal(
    'Quick commands',
    '<input id="term" placeholder="Search tools…" aria-label="Find a tool"><div id="commands" class="lines gap"></div>',
  );
  const f = $('term');
  f.oninput = () =>
    paint(
      'commands',
      items
        .filter(([, i, n]) => n.toLowerCase().includes(f.value.toLowerCase()))
        .map(([k, i, n]) => b('cmd:' + k, i, n))
        .join(''),
    );
  f.onkeydown = (e) => {
    if (e.key === 'Enter') $('commands').querySelector('button')?.click();
  };
  f.oninput();
  f.focus();
};
A.cmd = (k, ...args) => {
  dlg.close();
  return A[k](...args);
};
A.view = (id) => {
  if (!D) return;
  stop();
  labToken++;
  challengeId++;
  view = id;
  header();
  ({ desk: workspace, insights: insights, lab: labView, game: gameView, study: studyView })[view]();
  window.scrollTo(0, 0);
};
document.addEventListener('keydown', (e) => {
  if ($('assistant').open) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    stopVoice();
    A.palette();
  }
  if (e.key === 'Escape' && !dlg.open) {
    if (replay) stop();
    else if (document.body.classList.contains('present')) A.present();
  }
});
