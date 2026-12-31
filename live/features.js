'use strict';
Object.assign(paths, {
  traceLogo:
    'M5 17V7a2 2 0 1 1 2 2H5m0 4h7a5 5 0 0 0 5-5V6a2 2 0 1 1 2 2h-2M5 14a5 5 0 0 0 5 5h6m4 0a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  chat: 'M8 18H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-7l-5 4zM7 9h10M7 13h6',
  upload: 'M12 16V3m-5 5 5-5 5 5M4 14v6h16v-6',
  down: 'M6 9l6 6 6-6',
  rocket:
    'M9 16l-2-3c1-5 7-11 15-11-1 8-6 13-11 15zM7 12H2l3-5 6-1M12 17v5l5-3 1-7M3 21l3-3m9-9a1 1 0 1 1 0-2 1 1 0 1 1 0 2',
});
let meetingDate = localdate(new Date());
function artwork() {
  return `<svg class="art" viewBox="0 0 305 218" aria-hidden="true">
 <defs><linearGradient id="sheet" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#ccf6df"/></linearGradient>
 <linearGradient id="band" x1="0" x2=".9" y2=".4"><stop stop-color="#83f6b3"/><stop offset="1" stop-color="#31ce99"/></linearGradient>
 <linearGradient id="coin" x1=".25" y1="0" x2=".85" y2="1"><stop stop-color="#e1ff96"/><stop offset="1" stop-color="#92ed68"/></linearGradient>
 <path id="glint" d="M-9 0Q-1-1 0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0"/></defs>
 <g fill="none" stroke="#80efbb" stroke-width=".8" transform="rotate(-18 169 112)">
 <ellipse cx="169" cy="112" rx="144" ry="75" opacity=".22"/><ellipse cx="169" cy="112" rx="123" ry="59" opacity=".55" stroke-dasharray="4 6" class="orbit"/>
 <circle cx="45" cy="109" r="4" fill="#bafd7d"/><circle cx="277" cy="84" r="3" fill="#7bdbad"/></g>
 <g class="float"><g transform="translate(113 40) rotate(11 66 65)">
 <rect x="1" y="10" width="134" height="125" rx="19" fill="#083c33" opacity=".38"/>
 <rect x="1" y="6" width="134" height="121" rx="17" fill="#68b7a0"/><rect x="0" width="134" height="122" rx="17" fill="url(#sheet)" stroke="#b8ffe5"/>
 <path d="M0 18Q0 0 17 0H117Q134 0 134 18V36H0Z" fill="url(#band)"/>
 <path stroke="#007e61" stroke-width="10" stroke-linecap="round" d="M32-5V15M102-5V15"/><path stroke="#f1fff4" stroke-width="8" stroke-linecap="round" d="M30-9V12M100-9V12"/>
 ${Array.from({ length: 15 }, (_, i) => `<rect x="${17 + (i % 5) * 22}" y="${49 + Math.floor(i / 5) * 21}" width="13" height="12" fill="${i === 6 ? '#0ab482' : '#9edfc9'}" rx="3.5"/>`).join('')}</g>
 <g transform="translate(222 151)"><circle r="33" cy="4" fill="#418f51"/><circle r="33" fill="url(#coin)" stroke="#e8ffb2" stroke-width="2"/>
 <path d="M-13 0l9 9 18-20" stroke="#105644" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round" class="tick"/></g></g>
 <g fill="#c9ff8c" class="glint"><use href="#glint" x="87" y="57"/><use href="#glint" transform="translate(268 71) scale(.7)"/><use href="#glint" transform="translate(96 162) scale(.65)"/></g>
 </svg>`;
}
function strength(e) {
  if (actionable(e)) return 'Review needed';
  if (e.human) return 'Confirmed by a person';
  if (e.resolution === 'IGNORED') return 'No edit';
  return (e.op === 'CREATE' && (!e.value.owner || !e.value.deadline)) ||
    e.clarifies ||
    e.reason.includes('Contextual')
    ? 'Context used'
    : 'Direct match';
}
function hero(e) {
  const t = D.tasks.find((t) => t.task_id === e?.target_task_id),
    prior = e?.previous?.[t?.task_id];
  let desc = esc(describe(e, D));
  if (t && e.op === 'SET_DEADLINE' && prior && targets(e).length === 1)
    desc = `${esc(cap(t.title))} <span>·</span> <s>${day(prior.deadline)}</s> ${ico('arrow', 16)} <strong>${day(e.value.deadline)}</strong>`;
  paint(
    'trace',
    `<div class="orb"><div class="over">${ico('spark', 16)} AI trace <i></i> ${e ? 'Message ' + (sel + 1) : 'Ready'}</div>
 <h2>${esc(action(e))}</h2><p>${desc}</p>${e ? b('why', '', 'See reasoning ' + ico('arrow', 15)) : b('samples', 'stack9', 'Explore examples')}</div>`,
  );
}
function conflict(e, i) {
  const t = D.tasks.find((x) => x.task_id === e.related);
  return `<div class="callout"><h3>Which assignment should stand?</h3><p>${esc(cap(e.value.title))} · ${esc(t?.owner || 'Unassigned')} (${day(t?.deadline)}) or ${esc(e.value.owner || 'Unassigned')} (${day(e.value.deadline)})</p><div class="group gap">${['keep', 'replace', 'separate'].map((k, j) => b('resolve:' + i + ':' + k, '', ['Keep original', 'Use update', 'Separate tasks'][j], 'slim')).join('')}</div></div>`;
}
A.resolve = (i, what) => {
  if (!replay) return apply(chat, { ...choices, [D.events[i].event_id]: what });
};
function player() {
  const n = replay?.chat.length ?? chat.length;
  const label = document.querySelector('.projectTitle p');
  if (label)
    label.innerHTML =
      '<i class="live"></i> ' +
      (replay ? 'Replay' : 'Live analysis') +
      ' <span>·</span> ' +
      chat.length +
      ' messages <span>·</span> ' +
      D.tasks.length +
      ' tasks';
  if ($('scrub') && replay && document.querySelector('[data-do="end"]')) {
    $('scrub').value = chat.length;
    $('scrub').style.setProperty('--pos', (100 * chat.length) / n + '%');
    document.querySelector('#player small').textContent = chat.length + ' / ' + n;
    document.querySelector('[data-do="replay"]').innerHTML = replay.playing
      ? ico('pause', 17) + 'Pause'
      : ico('play', 17) + 'Replay';
  } else
    paint(
      'player',
      `${b('replay', replay?.playing ? 'pause' : 'play', replay?.playing ? 'Pause' : 'Replay', 'plain slim')}<input id="scrub" aria-label="Conversation timeline" type="range" min="0" max="${n}" value="${chat.length}" style="--pos:${n ? (100 * chat.length) / n : 0}%"><small>${chat.length} / ${n}</small>${replay ? b('end', 'cancel', '', 'slim plain', 'Return to present') : ''}`,
    );
  $('scrub').oninput = (e) => {
    let v = +e.target.value;
    seek(v, false);
  };
  if (replay)
    for (let el of document.querySelectorAll(
      '.compose input,.compose button,.compose textarea,[data-do^="pick:"],[data-do^="resolve:"]',
    ))
      el.disabled = true;
}
A.end = () => stop();
async function seek(i, autoplay) {
  clearTimeout(timer);
  const saved = replay || { chat, D, sel };
  if (!saved.chat.length) return;
  replay = saved;
  saved.playing = autoplay;
  if (i >= saved.chat.length) {
    stop();
    return;
  }
  const id = ++rev;
  const m = saved.chat.slice(0, i);
  try {
    let result = await run(m, 'current', choices, names);
    if (id !== rev || replay !== saved) return;
    D = result;
    chat = m;
    sel = i - 1;
    redraw();
    player();
    if (autoplay) timer = setTimeout(() => seek(i + 1, true), 1900);
  } catch (err) {
    stop();
    note(err.message);
  }
}
A.replay = () => {
  if (!replay && busy) return;
  if (replay?.playing) {
    clearTimeout(timer);
    replay.playing = false;
    player();
    return;
  }
  return seek(replay ? chat.length + 1 : 1, true);
};
samples.push(
  [
    'Faculty showcase',
    'Omar: Ali slides Friday tak submit karega.',
    'Sara: Report bhi Friday ko due hai.',
    'Omar: Slides Friday nahi, Monday. Ayesha submit karegi.',
  ],
  [
    'Double booking',
    'Zara: Ali will share the prototype by Monday.',
    'Ali: Ali will share the prototype by Monday.',
    'Sara: Sara will share the prototype by Tuesday.',
  ],
  [
    'Free word order',
    'Ali: Kal tak exhibition guide share karna, Hira.',
    'Hira: Uska deadline parson kar do.',
  ],
  [
    'Study group',
    'Sara: Ali will prepare the reading list by Friday.',
    'Ali: Sara will send the practice sheet by Friday.',
    'Sara: Uska deadline kal kar do.',
  ],
  [
    'Design sprint',
    'Ayesha: Main mood board kal tak bhej dungi.',
    'Ali: Ayesha will share the logo by tomorrow.',
    'Omar: Ali will upload the sketches by Tuesday.',
    'Sara: Ali will submit the brief by Tuesday.',
    'Ayesha: Logo is done.',
    'Ali: Cancel the sketches.',
  ],
  [
    'Campus radio',
    'Zara: Hassan will record the intro by next Thursday.',
    'Ali: Main playlist kal tak submit karunga.',
    'Hassan: Intro is done.',
  ],
  [
    'Typos and shorthand',
    'Sara: Hira visual guide kall tak shre karegi',
    'Hira: Sara kl report submit kry gi.',
  ],
  [
    'Last-minute request',
    'Omar: Sara will prepare the tickets by Sunday.',
    'Sara: Give the tickets to Ali.',
    'Omar: Move the tickets to parson.',
  ],
);
samples.push(
  [
    'Two promises, one message',
    'Noor: Ali kal tak presentation bana dega, lekin report Sara Friday ko submit karegi.',
    'Noor: Ali ki presentation Monday tak postpone kar do.',
  ],
  [
    'Urdu script',
    'نور: علی جمعہ تک رپورٹ تیار کرے گا۔',
    'نور: رپورٹ پیر تک منتقل کر دو۔',
    'نور: رپورٹ سارہ کو دے دو۔',
  ],
);
const extras = samples.length;
let libraryReady = false;
A.samples = async () => {
  stop();
  modal('Example library', '<p>Loading conversations…</p>');
  if (!libraryReady) {
    try {
      const deck = await (await fetch('/library')).json();
      if (!libraryReady)
        for (const [i, d] of deck.entries())
          samples.push([
            d.lang + ' · ' + (i + 1),
            ...d.inp.turns.map((t) => (d.inp.speakers[t.speaker_id] || 'Team') + ': ' + t.text),
          ]);
      libraryReady = true;
    } catch {
      note('Using the built-in examples.');
    }
  }
  if (!dlg.open) return;
  modal(
    'Example library',
    `<div class="box"><div class="row"><span class="flex"><b>Classroom walkthrough</b><p>Replay the proposal and return to your own chat.</p></span>${b('demo', 'play', savedDesk ? 'Return' : 'Class demo', 'primary')}</div></div><input class="gap" id="filter"  placeholder="Search ${samples.length} chats, tasks or names" aria-label="Search conversations"><p>Opening a chat replaces this workspace. Export first to save changes.</p><div class="lines gap" id="examples"></div>`,
  );
  const search = $('filter');
  search.oninput = () =>
    paint(
      'examples',
      samples
        .map(([name, ...a], i) =>
          [name, ...a].join(' ').toLowerCase().includes(search.value.trim().toLowerCase())
            ? b(
                'sample:' + i,
                '',
                '<span class="glyph c' +
                  (i % 4) +
                  '">' +
                  ico(i >= extras ? 'book' : 'chat') +
                  '</span><span class="flex"><b>' +
                  esc(name) +
                  '</b><br><small>' +
                  esc(a.at(-1)) +
                  '</small></span>' +
                  ico('right'),
              )
            : '',
        )
        .join('') || '<p>No matching chat.</p>',
    );
  search.oninput();
  search.focus();
};
A.dataInfo = () =>
  modal(
    'Your data',
    `<p>Unsaved chats stay in this tab until reload or replacement. Saved snapshots use SQLite on this app server. Clearing browser data loses your access key. Delete saved copies from Workspace → Saved before leaving a shared computer. The Python tracker processes text on this app’s server in memory. The cloud preview sends selected messages to your workspace. Use the downloadable app on your own computer for local processing. Board questions search the current chat in your browser. Task instructions are sent to the tracker for preview. General chat sends your question and up to three prior exchanges from that tab to a model on the app server. It does not send the task board. General chat stays in this page until you clear it or reload. Avoid sensitive information.</p><p>Use fictional or anonymized conversations with permission. Dictation is optional and may use an online speech service. Files you export can include chat text and names.</p>`,
  );
function parseChat(raw) {
  const rows = [];
  let skipped = 0,
    last = null;
  const dated =
    /^\[?\d{1,4}[/.\-]\d{1,2}[/.\-]\d{1,4},?\s+(?:at\s+)?\d{1,2}:\d\d(?::\d\d)?\s*(?:[ap]\.?m\.?)?\]?\s*[-–]?\s*/i;
  const timestamped = raw
    .split(/\r?\n/)
    .some((t) => dated.test(t.replace(/[\u200e\u200f]/g, '').trim()));
  for (let line of raw.replace(/[\ufeff\u200e\u200f\u202a-\u202e]/g, '').split(/\r?\n/)) {
    line = line.trim();
    if (!line) continue;
    if (timestamped && !dated.test(line)) {
      if (last) last.text += ' ' + line;
      else skipped++;
      continue;
    }
    const m = line.replace(dated, '').match(/^([^:]{1,36}):\s*(.+)$/);
    if (!m || /^(<media omitted>|.* omitted|this message was deleted|<attached:.*>)$/i.test(m[2])) {
      last = null;
      skipped++;
      continue;
    }
    rows.push((last = { speaker: m[1].trim(), text: m[2].trim() }));
  }
  return { rows, skipped };
}
A.import = () => {
  stop();
  modal(
    'Import a WhatsApp chat',
    `<p>Select a WhatsApp text export without media or a plain text file with one “Name: message” per line. Up to 5 MB.</p><p>The file is parsed in this browser. Only the messages you confirm go to the PlanTrace server. Use consented, anonymized text. Run on your computer for an offline demo.</p>
 <label>Chat file<input type="file" accept=".txt,text/plain" id="wa"></label>${link('/sample.txt', 'Try a sample file')}<div id="preview"></div>`,
  );
  const file = $('wa');
  file.onchange = async () => {
    paint('preview', '');
    const f = file.files[0];
    if (!f) return;
    if (f.size > 5242880 || !f.name.toLowerCase().endsWith('.txt'))
      return note('Choose a .txt file up to 5 MB.');
    const { rows, skipped } = parseChat(await f.text());
    if (!file.isConnected) return;
    if (!rows.length) return note('No messages found. Check the sample format.');
    paint(
      'preview',
      `<p>${rows.length} messages found · ${skipped} system or unsupported lines skipped.</p><label>Conversation name<input id="cname" maxlength="64" value="Imported chat"></label><label>Start at message<input type="number" id="from" min="1" max="${rows.length}" value="${Math.max(1, rows.length - 44)}"></label><label>Review and redact up to 45 messages<textarea rows="6" id="chatEdit"></textarea></label><input type="hidden" id="members"><p>Analyze replaces the current chat. Dates use your chosen meeting date, not file timestamps.</p><div class="gap">${b('start', 'check', 'Analyze selection', 'primary')}</div>`,
    );
    const from = $('from');
    from.oninput = () => {
      const offset = Math.max(0, +from.value - 1);
      $('chatEdit').value = rows
        .slice(offset, offset + 45)
        .map((m) => m.speaker + ': ' + m.text)
        .join('\n');
    };
    from.oninput();
  };
};

// Ask PlanTrace answers from the current board and its evidence only.
const assistant = $('assistant');
assistant.addEventListener('close', cancelSpeech);
let dialogue = [],
  lastTasks = [];
function clearBot() {
  resetProposal();
  dialogue = [];
  lastTasks = [];
  drafts.board = '';
  if (assistant.open && chatMode === 'board') assistant.close();
}
const who = (t) => t.owner || 'Unassigned',
  openTasks = () => D.tasks.filter((t) => t.status === 'ACTIVE');
const refs = (t) => [...new Set(Object.values(t.evidence).map((e) => Number(e.turn_id.slice(1))))];
function answer(question) {
  const q =
    ' ' +
    question
      .toLowerCase()
      .replace(/[’']s\b/g, '')
      .replace(/[^\p{L}\d]+/gu, ' ')
      .trim() +
    ' ';
  const has = (w) => q.includes(' ' + w.toLowerCase() + ' ');
  let ru =
    /\b(kya|hai|hain|kaun|kon|kis|kab|kaam|ka|ki|kisko|batao|kitne|kal|parson|jumma|aaj|badla|hua)\b/.test(
      q,
    );
  const row = (t) => {
    const due = day(t.deadline),
      owner = who(t),
      task = cap(t.title),
      status = t.status === 'ACTIVE' ? '' : ' · ' + t.status.toLowerCase();
    let text = task + ' · ' + owner + ' · ' + due + status;
    if (t.status === 'ACTIVE' && /\b(who|kiska|kis|kon|kaun|responsible)\b/.test(q) && t.owner)
      text = ru
        ? task + ' ' + owner + ' ke zimme hai.'
        : owner + ' owns the ' + task.toLowerCase() + '.';
    if (t.status === 'ACTIVE' && /\b(when|kab|due|deadline)\b/.test(q) && t.deadline)
      text = ru
        ? task + ' ki deadline ' + due + ' hai.'
        : task + ' is due ' + due + ' (' + owner + ').';
    return { text, ids: refs(t) };
  };
  const trace = (e) => ({ text: action(e) + ' — ' + describe(e, D), ids: [+e.turn_id.slice(1)] });
  let tasks = D.tasks;
  let matches = tasks.filter((t) => has(t.title)),
    owners = tasks.filter((t) => t.owner && has(t.owner));
  let dates = {
    today: 'TODAY',
    tomorrow: 'TOMORROW',
    kal: 'TOMORROW',
    aaj: 'TODAY',
    parson: 'AFTER_TOMORROW',
    jumma: 'FRI',
    peer: 'MON',
    budh: 'WED',
    mangal: 'TUE',
    jumeraat: 'THU',
    itwaar: 'SUN',
    hafta: 'SAT',
  };
  for (let d of ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']) dates[day(d).toLowerCase()] = d;
  let date = Object.keys(dates).find(has);
  const requested = has('day after tomorrow')
    ? 'AFTER_TOMORROW'
    : date && (has('next') ? 'NEXT_' : '') + dates[date];
  if (/\b(cancel|remove|edit|move|delete|assign|hata|change the|reschedule|create)\b/.test(q))
    return [
      { text: 'I only read this board. To change a task, send an instruction in Conversation.' },
    ];
  if (
    /\b(unclear|pending questions|conflict|conflicts|clarification|unresolved|questions|ambiguous)\b/.test(
      q,
    )
  ) {
    let asked = D.events.filter(actionable);
    return asked.length
      ? asked.map((e) => ({ text: e.raw + ' — ' + e.reason, ids: [+e.turn_id.slice(1)] }))
      : [{ text: 'There are no open questions.' }];
  }
  let follow =
    /\b(it|they|their|its|those|uska|uski|woh|that one|aur kab|and when|kab hai)\b/.test(q) &&
    lastTasks.length;
  if (
    !matches.length &&
    !owners.length &&
    !date &&
    !follow &&
    /\b(who owns|what is|what are|when is|kiska|ka kya|ka kaam|ki deadline)\b/.test(q) &&
    !has('who owns what') &&
    !has('what is due') &&
    !has('what are the tasks')
  )
    return [{ text: 'I could not match a name or task. Try the full title from your task board.' }];
  if (matches.length) tasks = matches;
  else if (owners.length) tasks = owners;
  else if (follow) tasks = tasks.filter((t) => lastTasks.includes(t.task_id));
  if (/\b(changed|changes|updated|why|history|badla|badli|moved|updates)\b/.test(q)) {
    const edits = D.events.filter(
      (e) =>
        e.resolution === 'RESOLVED' &&
        e.op !== 'CREATE' &&
        targets(e).some((id) => tasks.some((t) => t.task_id === id)),
    );
    lastTasks = edits.flatMap(targets);
    return edits.length
      ? edits.map(trace)
      : [{ text: 'I found no recorded changes to those tasks.' }];
  }
  if (/\b(busiest|most|workload|load|zyada)\b/.test(q)) {
    const counts = workload(openTasks()).sort((a, b) => b[1].length - a[1].length);
    return counts.length
      ? counts.map(([n, g]) => ({
          text:
            n +
            ' · ' +
            g.length +
            (ru ? ' baqi kaam' : ' open') +
            ' — ' +
            g.map((t) => cap(t.title)).join(', '),
          ids: g.flatMap(refs),
        }))
      : [{ text: 'No open tasks.' }];
  }
  if (requested) tasks = tasks.filter((t) => t.deadline === requested);
  const status = /\b(done|finished|completed|mukammal)\b/.test(q)
    ? 'DONE'
    : /\b(cancelled|canceled|dropped)\b/.test(q)
      ? 'CANCELLED'
      : /\b(open|pending|left|active|remaining|baqi|due)\b/.test(q) || date
        ? 'ACTIVE'
        : null;
  if (status) tasks = tasks.filter((t) => t.status === status);
  if (
    !matches.length &&
    !owners.length &&
    !follow &&
    !date &&
    !status &&
    !/\b(summary|summarize|summarise|overview|all|deadlines|tasks|kaam|plan|board|who owns what|responsibilities)\b/.test(
      q,
    )
  )
    return [
      {
        text: ru
          ? 'Task ka naam ya team member ka naam likhein. Misal: Ali ka kya kaam hai?'
          : 'I can look up a task, its owner, deadlines or changes. Try “Who owns what?” or use a task name from the board.',
      },
    ];
  lastTasks = tasks.map((t) => t.task_id);
  if (!tasks.length)
    return [
      {
        text: ru
          ? 'Is board par aisa koi kaam nahi mila.'
          : 'I found no matching tasks on this board.',
      },
    ];
  return [
    {
      text: ru
        ? tasks.length === 1
          ? 'Board par aik kaam mila.'
          : 'Board par ' + tasks.length + ' kaam mile.'
        : tasks.length + ' matching task' + (tasks.length === 1 ? '' : 's') + ' on this board.',
    },
    ...tasks.map(row),
  ];
}
// Board and general questions keep separate histories and separate inference paths.
let chatMode = 'board',
  modelStatus = null,
  generating = null;
const generalLog = [],
  drafts = { board: '', general: '' };
const prompts = {
  board: ['What changed?', 'Who owns what?', 'Kal kya due hai?', 'Workload'],
  general: ['What is NLP?', 'How does rain form?', 'Explain overfitting with an example.'],
};
function replyHtml(text) {
  return esc(text).replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
}
function botLog() {
  const body = $('botLog');
  const rows = chatMode === 'board' ? dialogue : generalLog;
  body.innerHTML = rows
    .map(
      (r) =>
        `<div class="${r.me ? 'me' : 'botReply'}"><span>${r.me ? esc(r.text) : replyHtml(r.text)}</span>${r.ids?.length ? '<div class="group">' + [...new Set(r.ids)].map((i) => b('cite:' + i, '', 'Message ' + i, 'slim')).join('') + '</div>' : ''}${r.pending ? '<i class="thinking" aria-label="Generating answer"></i>' : ''}${r.note ? '<small>' + esc(r.note) + '</small>' : ''}</div>`,
    )
    .join('');
  body.insertAdjacentHTML('beforeend', previewCard());
  body.scrollTop = body.scrollHeight;
}
function showBot() {
  const general = chatMode === 'general';
  const ready = !general || modelStatus?.available;
  const pending = general && generating;
  const intro = !modelStatus
    ? 'Checking for a local model…'
    : ready
      ? 'Ask a question about a topic, get a study tip or explore an idea. I can follow up on recent questions here. I can’t see your task board or browse the web.'
      : 'General chat needs an optional local model. Open GENERAL_CHAT.md in the project download for setup. This board works without it.';
  if (general && !generalLog.some((r) => r.me))
    generalLog.splice(0, generalLog.length, { text: intro });
  if (!general && !dialogue.length)
    dialogue.push({
      text:
        'Ask me about “' +
        title +
        '” in English or Roman Urdu. Try “Move the ' +
        (openTasks()[0]?.title || 'report') +
        ' to Friday” or ask for the source of a task.',
    });
  assistant.innerHTML = `<div class="paneltop row"><h2>${ico('spark')} Ask PlanTrace</h2><div class="group">${b('wipe', 'restart', '', 'slim plain', 'Clear this chat') + b('hideBot', 'x', '', 'slim plain', 'Close assistant')}</div></div>
 <div class="botModes" role="group" aria-label="Answer source">
 <button data-do="botMode:board" aria-pressed="${!general}">${ico('stack9', 16)}This board</button>
 <button data-do="botMode:general" aria-pressed="${general}">${ico('globe', 16)}General chat</button></div>
 <div class="botSource">${general ? (ready ? esc(modelStatus.model) + ' · No web access' : 'Local language model') : 'Current board · Confirm changes before applying'}</div>
 <div id="botLog" role="log" aria-live="polite"></div>
 <div class="botInput">${
   ready
     ? `<div class="group">${prompts[chatMode].map((v, i) => b('prompt:' + i, '', v, 'slim soft')).join('')}</div>
 <form id="botForm"><input id="question" placeholder="${general ? 'Ask a general question…' : 'Ask about this chat…'}" aria-label="Your question" maxlength="${general ? 1200 : 220}" autocomplete="off">
 ${pending ? b('stopReply', 'pause', 'Stop', 'primary') : '<button type="submit" class="primary" aria-label="Ask">' + ico('send9') + '</button>'}</form>${voiceTools()}
 <small>${general ? 'Only this Q&A goes to the app server. AI can make mistakes.' : 'Review proposed edits before applying them.'}</small>`
     : b('botMode:board', 'stack9', 'Ask about this board', 'soft')
 }</div>`;
  if (!assistant.open) assistant.showModal();
  botLog();
  if (!ready) return;
  const input = $('question');
  input.value = drafts[chatMode];
  input.oninput = () => {
    drafts[chatMode] = input.value;
  };
  if (pending) {
    assistant.querySelectorAll('.botInput .group button').forEach((el) => (el.disabled = true));
  } else input.focus();
  $('botForm').onsubmit = (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q || pending) return;
    drafts[chatMode] = '';
    input.value = '';
    if (general) return askGeneral(q);
    boardReply(q);
    input.focus();
  };
}
A.ask = () => {
  if (!D) return;
  stop();
  if (dlg.open) dlg.close();
  showBot();
};
A.botMode = async (mode) => {
  cancelSpeech();
  chatMode = mode;
  showBot();
  if (mode === 'general' && !modelStatus?.available) {
    try {
      const response = await fetch('/chat-status');
      if (!response.ok) throw Error();
      modelStatus = await response.json();
    } catch {
      modelStatus = { available: false };
    }
    if (assistant.open && chatMode === mode) showBot();
  }
};
async function askGeneral(question) {
  const controller = new AbortController();
  generating = controller;
  const history = generalLog
    .filter((r) => r.complete)
    .slice(-6)
    .map((r) => ({ role: r.me ? 'user' : 'assistant', content: r.text.slice(0, 1800) }));
  history.push({ role: 'user', content: question });
  const user = { text: question, me: true },
    reply = { text: '', pending: true };
  generalLog.push(user, reply);
  showBot();
  const visible = () => assistant.open && chatMode === 'general' && controller === generating;
  let ended = false;
  try {
    const response = await fetch('/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history }),
      signal: controller.signal,
    });
    if (!response.ok) {
      reply.note = (await response.json()).error || 'Please try again.';
      return;
    }
    const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      const lines = (buffer + value).split('\n');
      buffer = lines.pop();
      for (const line of lines) {
        if (!line) continue;
        const event = JSON.parse(line);
        if (event.text) reply.text += event.text;
        if (event.truncated) reply.note = 'Length limit reached. Ask a follow-up to continue.';
        if (event.error) reply.note = event.error;
        if (event.done) ended = true;
      }
      if (visible()) {
        const log = $('botLog'),
          nearEnd = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
        log.lastElementChild.querySelector('span').innerHTML = replyHtml(reply.text);
        if (nearEnd) log.scrollTop = log.scrollHeight;
      }
    }
    if (ended && reply.text.trim()) user.complete = reply.complete = true;
    else if (!reply.note) reply.note = 'No complete answer received. Please try again.';
  } catch (e) {
    reply.note = controller.signal.aborted
      ? 'Reply stopped.'
      : 'Connection interrupted. Please try again.';
  } finally {
    reply.pending = false;
    const repaint = visible();
    if (generating === controller) generating = null;
    if (repaint) showBot();
  }
}
A.stopReply = () => generating?.abort();
A.wipe = () => {
  cancelSpeech();
  if (chatMode === 'board') resetProposal();
  drafts[chatMode] = '';
  if (chatMode === 'general') {
    A.stopReply();
    generating = null;
    generalLog.length = 0;
  } else {
    dialogue = [];
    lastTasks = [];
  }
  showBot();
};
A.prompt = (i) => {
  $('question').value = prompts[chatMode][i];
  $('botForm').requestSubmit();
};
A.hideBot = () => assistant.close();
A.cite = (i) => {
  assistant.close();
  A.view('desk');
  A.inspect(i);
};

function workload(tasks) {
  let map = new Map();
  for (let t of tasks) {
    let key = who(t);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(t);
  }
  return [...map];
}
function schedule(open) {
  return open
    .map((t) => [dateFor(t, meetingDate), t])
    .filter(([d]) => d)
    .sort((a, b) => a[0].localeCompare(b[0]));
}
const pretty = (d) => d.slice(0, 4) + '-' + d.slice(4, 6) + '-' + d.slice(6);
function extendedMinutes(rows, open) {
  if (!open.length) return rows;
  rows.push(['s', 'Responsibilities']);
  for (let [n, g] of workload(open))
    rows.push(['p', n + ' · ' + g.map((t) => cap(t.title)).join(', ')]);
  const entries = schedule(open);
  if (entries.length) {
    rows.push(['s', 'Upcoming deadlines'], ['p', 'Based on the meeting date ' + meetingDate]);
    for (let [d, t] of entries) rows.push(['p', pretty(d) + ' · ' + cap(t.title) + ' — ' + who(t)]);
  }
  return rows;
}
function insights() {
  const pending = openTasks(),
    done = D.tasks.filter((t) => t.status === 'DONE').length,
    entries = schedule(pending),
    groups = workload(pending);
  const peak = Math.max(1, ...groups.map((x) => x[1].length)),
    count = D.tasks.length;
  const cells = Array.from({ length: 14 }, (_, i) => {
    let d = new Date(meetingDate + 'T12:00');
    d.setDate(d.getDate() + i);
    const stamp = localdate(d).replaceAll('-', ''),
      due = entries.filter(([v]) => v === stamp).length;
    return b(
      'dateTasks:' + stamp,
      '',
      '<small>' +
        d.toLocaleString('en', { weekday: 'short' }) +
        '</small><strong>' +
        d.getDate() +
        '</strong><small>' +
        due +
        ' due</small>',
      'heat heat' + Math.min(3, due),
      pretty(stamp) + ' · ' + due + ' due',
    );
  }).join('');
  paint(
    'main',
    heading(
      'Insights',
      esc(title) + ' · Workload and deadlines',
      b('export', 'download', 'Export minutes') + b('view:desk', 'arrow', 'Workspace', 'primary'),
    ) +
      `<div class="kpis">${[
        ['Open tasks', pending.length, 'list'],
        ['Completed', done, 'check'],
        ['Cancelled', count - done - pending.length, 'cancel'],
        ['Need review', D.events.filter(actionable).length, 'warn'],
      ]
        .map(
          ([label, n, icon], i) =>
            `<section class="panel"><span class="glyph c${i}">${ico(icon)}</span><div><small>${label}</small><h2>${n}</h2></div></section>`,
        )
        .join('')}</div>
 <div class="split"><section class="panel pad"><div class="over">Team workload</div><h2>Open tasks by owner</h2><p>Counts show assignments, not hours or effort.</p>
 ${groups.map(([n, t], i) => `<button data-do="byOwner:${i}" class="barRow">${avatar(n)}<span class="flex">${esc(n)}<span class="track"><i style="width:${(100 * t.length) / peak}%"></i></span></span>${t.length}</button>`).join('') || '<p>No active assignments.</p>'}
 <h3 class="gap">Decision timeline</h3><div class="lines gap">${D.events.map((e) => b('cite:' + Number(e.turn_id.slice(1)), 'history', '<span class="flex">' + esc(action(e)) + '<br><small>' + esc(describe(e, D)) + '</small></span>' + ico('right'))).join('')}</div></section>
 <section class="panel pad"><div class="over">Deadline calendar</div><h2>Next two weeks</h2><label>Meeting date<input type="date" value="${meetingDate}" id="meeting"></label><div class="heats">${cells}</div><p>Darker cells have more tasks. Select a date to see its assignments. “Next” means the following calendar week starting Monday.</p><h3 class="gap">Upcoming</h3><div class="lines gap">${entries.map(([d, t]) => b('task:' + D.tasks.indexOf(t), 'date', pretty(d) + ' · ' + esc(cap(t.title)))).join('') || '<p>No dated tasks.</p>'}</div><p>${pending.length - entries.length} open without dates</p></section></div>`,
  );
  $('meeting').onchange = (e) => {
    if (e.target.value) {
      meetingDate = e.target.value;
      insights();
    }
  };
}
function showTasks(label, list) {
  modal(
    label,
    '<div class="lines">' +
      (list
        .map((t) =>
          b(
            'task:' + D.tasks.indexOf(t),
            'doc',
            esc(cap(t.title) + ' · ' + who(t) + ' · ' + day(t.deadline)),
          ),
        )
        .join('') || '<p>No tasks due.</p>') +
      '</div>',
  );
}
A.dateTasks = (d) =>
  showTasks(
    pretty(d),
    schedule(openTasks())
      .filter((a) => a[0] === d)
      .map((a) => a[1]),
  );
A.byOwner = (i) => {
  let [n, g] = workload(openTasks())[i];
  showTasks(n, g);
};
A.inspect = (i) => {
  dlg.close();
  if (view !== 'desk') A.view('desk');
  A.select(+i - 1);
  A.why();
};

let misses = [],
  available = [];
function studyView() {
  if (!stats) return paint('main', '<p>Loading saved evidence…</p>');
  paint(
    'main',
    heading(
      'Research',
      'English benchmark · Roman Urdu and mixed-language task tracking',
      b('files', 'folder', 'Project files') +
        link('/talk', 'Class presentation', true) +
        link('/PlanTrace.pptx', 'PowerPoint with notes') +
        link('/PlanTrace-Report.pdf', 'Final report') +
        link('/final-run.zip', 'Saved final results') +
        link('/guide', 'Demo guide and viva', true) +
        available
          .filter((k) => /^\/1[123]_/.test(k))
          .sort()
          .map((k, i) =>
            link(k, ['Transformer comparison', 'Conversational tracking', 'Final evaluation'][i]),
          )
          .join('') +
        link('/final-inputs.zip', 'Shared data for the final notebooks') +
        link('/study', 'Read the study', true),
    ) +
      `<div class="split">
 <section class="panel pad"><div class="over">Board and clarification checks</div><h2>How often did the tracker get both right?</h2>
 <div id="numbers"></div><hr><h3>Where it missed</h3><p>The locked run missed these messages. Select one to see the expected and predicted tasks.</p>
 <div class="lines gap">${misses.map((r, i) => b('failure:' + i, 'search', esc(JSON.parse(r.messages).at(-1)))).join('')}</div></section>
 <section class="panel pad"><div class="over">Target selection</div><h2>Can one cue change the right task?</h2><p>Both corrections must link to the right task in each pair. The 18 pairs are familiar development cases.</p>
 ${Object.entries(stats.comparison)
   .map(([m, d]) =>
     meter(
       {
         Qwen: 'Qwen 2.5 · 0.5B',
         Text: 'Text only',
         Recency: 'Most recent',
         PlanTrace: 'PlanTrace',
       }[m],
       d.pairs,
       18,
       m !== 'PlanTrace',
     ),
   )
   .join('')}
 <p>Three saved baselines use the same 84 chats. Only 15 Qwen responses passed the format checks. Invalid outputs count as misses. The PlanTrace run uses the frozen tracker.</p>
 <hr><div class="over">Earlier pilot</div><h2>What did the reviewers agree on?</h2>
 ${meter('Same action and target', stats.pilot.agreed, stats.pilot.exact.n)}
 <p>Two sets of judgments on 12 scripted conversations. Both earlier trackers matched 7 of the 8 shared decisions. The pilot does not evaluate the current app.</p>
 <div class="gap">${link('/review.pdf', 'Pilot report')}</div></section></div>`,
  );
  A.group('Transfer');
}
A.group = (k) => {
  const t = stats[k],
    fresh = k === 'Transfer';
  paint(
    'numbers',
    `<div class="levels">${['Transfer', 'Development', 'Challenge', 'Legacy'].map((name) => b('group:' + name, '', name, 'slim ' + (k === name ? 'chosen' : ''))).join('')}</div>
 ${meter('Baseline', t.prior, t.total, true) + meter('Frozen tracker', t.current, t.total)}
 <p>${fresh ? 'These 16 English and 16 Roman Urdu chats were written after freezing the tracker. They are scripted, with no independent human labels.' : 'Previously seen scripted cases. These are regression checks.'}</p>
 ${
   fresh
     ? Object.entries(t.groups)
         .map(([key, v]) => meter(key, v.current, v.total))
         .join('')
     : ''
 }
 <div class="box gap"><b>After fixes · ${t.post} / ${t.total}</b><p>Rechecking known cases verifies the patches. Use the frozen result to discuss performance on new wording.</p></div>`,
  );
};
A.failure = (i) => {
  const r = misses[i];
  modal(
    'Inspect a missed case',
    `<div class="box">${esc(JSON.parse(r.messages)[0])}</div><p>Speaker · Noor</p>${[
      ['Expected', r.expected],
      ['Frozen prediction', r.actual],
      ['After the fix', r.post_board],
    ]
      .map(
        ([label, board]) =>
          '<h3 class="gap">' +
          label +
          '</h3><p>' +
          esc(
            JSON.parse(board)
              .map((x) => x.join(' · '))
              .join(', ') || 'No task created',
          ) +
          '</p>',
      )
      .join('')}<p>${esc(r.reason)}</p>`,
  );
};
A.files = () =>
  modal(
    'Project files',
    `<div class="lines">${available.includes('/PlanTrace.zip') ? link('/PlanTrace.zip', 'Complete PlanTrace project') : ''}${
      link('/talk', 'Class presentation', true) +
      link('/PlanTrace.pptx', 'PowerPoint with notes') +
      link('/PlanTrace-Report.pdf', 'Final report') +
      link('/final-run.zip', 'Saved final results') +
      link('/guide', 'Demo guide and viva', true) +
      available
        .filter((k) => /^\/1[123]_/.test(k))
        .sort()
        .map((k, i) =>
          link(k, ['Transformer comparison', 'Conversational tracking', 'Final evaluation'][i]),
        )
        .join('') +
      link('/final-inputs.zip', 'Shared data for the final notebooks') +
      link('/study', 'Read the study', true) +
      link('/notebook.ipynb', 'Colab notebook') +
      link('/inputs.zip', 'Colab inputs') +
      link('/run.zip', 'Saved experiment') +
      link('/experiment.csv', 'Predictions and references') +
      link('/sample.txt', 'Sample chat') +
      link('/review.csv', 'Blank independent review sheet')
    }</div><details class="gap"><summary>Earlier research notebooks</summary><div class="lines gap">${available
      .filter((k) => /^\/0\d_/.test(k))
      .sort()
      .map((k, i) =>
        link(
          k,
          [
            'Data preparation',
            'Model training',
            'Task tracking',
            'Optimization',
            'Evaluation',
            'Spelling',
            'Title ranking',
            'Validation',
            'Dialogue',
          ][i],
        ),
      )
      .join('')}</div></details>`,
  );
document.addEventListener('change', (e) => {
  if (e.target.id === 'date' && e.target.value) meetingDate = e.target.value;
});

Promise.all(
  ['/metrics', '/misses', '/available', '/visuals', '/benchmark', '/audit'].map((p) =>
    fetch(p).then((r) => r.json()),
  ),
)
  .then((data) => {
    [stats, misses, available, overviewData, benchmark, audit] = data;
    if (view === 'overview' && D) overviewPage();
    if (view === 'study') studyView();
  })
  .catch(() => {
    studyFailed = true;
    if (view === 'overview') overviewPage();
    note('Study files unavailable. Please reload.');
  });

let savedDesk = null;
view = currentPage();
header();
paint('main', '<p class="pad">Opening PlanTrace…</p>');
apply().then(() => {
  if (D && view !== 'desk' && view !== 'overview') A.view(view);
});
A.demo = async () => {
  if (busy || !D) return;
  if (dlg.open) dlg.close();
  stop();
  if (savedDesk) {
    ({
      chat,
      D,
      sel,
      title,
      board,
      draft,
      speaker,
      names,
      choices,
      meetingDate,
      dialogue,
      lastTasks,
    } = savedDesk);
    savedDesk = null;
    A.view('desk');
    return;
  }
  const prior = {
    chat,
    D,
    sel,
    title,
    board,
    draft,
    speaker,
    names,
    choices,
    meetingDate,
    dialogue,
    lastTasks,
  };
  if (view !== 'desk') A.view('desk');
  await apply(sample(8), {}, [], () => {
    savedDesk = prior;
    title = samples[8][0];
    speaker = 'You';
    draft = '';
    board = 'tasks';
    header();
  });
  if (savedDesk) A.replay();
};
