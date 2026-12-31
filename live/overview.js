'use strict';
Object.assign(paths, {
  blocks: 'M6 3h12v5H6zM3 12h7v9H3zM14 12h7v9h-7z',
  pane: 'M3 4h18v16H3zM9 4v16M6 8h.2M6 12h.2',
  diagonal: 'M6 18 18 6M7 6h11v11',
  shield: 'M12 2l8 3v6q0 7-8 11Q4 18 4 11V5zM8 11l3 3 5-5',
  database:
    'M3 6a9 3.5 0 1 0 18 0a9 3.5 0 1 0-18 0M3 6v12a9 3.5 0 0 0 18 0V6M3 12a9 3.5 0 0 0 18 0',
  fork: 'M5 5v12m0-8q0 4 4 4h9M5 3a2 2 0 1 0 .1 0M19 11a2 2 0 1 0 0 4 2 2 0 1 0 0-4M5 17a2 2 0 1 0 .1 0',
  chevron: 'M14 6l-6 6 6 6',
  report: 'M5 3h10l5 5v13H5zM14 3v6h6M9 13h7M9 17h5',
  translate: 'M2 5h12M7 2v3M3 15q7-1 9-10M5 8q1 4 6 6M12 21l5-12 5 12M14 17h6',
  layers: 'M12 2 2 8l10 5 10-5-10-6zm-10 10 10 5 10-5M2 16l10 5 10-5',
});
let overviewData = null,
  studyFailed = false,
  storyIndex = null,
  chartMetric = 'boards',
  suiteSelected = 'Legacy',
  splitSelected = 'train',
  componentIndex = 0,
  stage = 'current';
const route = (id) =>
  ({ desk: 'workspace', game: 'challenge', lab: 'lab', study: 'research' })[id] || id;
const currentPage = () =>
  tabs.find((t) => route(t[0]) === location.hash.slice(1))?.[0] || 'overview';
const fmt = (n) => n.toLocaleString('en-US'),
  percent = (n, d) => (d ? ((100 * n) / d).toFixed(1).replace(/\.0$/, '') + '%' : '—');
const tones = ['#13886e', '#9383e9', '#ffad65', '#4eaff2'];
const suiteNames = ['Legacy', 'Development', 'Challenge', 'Transfer'];
const suiteLabel = ['Earlier tests', 'Development', 'Challenge', 'Transfer'];
const shortNames = {
  Recency: 'Recency',
  Text: 'Text only',
  Qwen: 'Qwen 0.5B',
  PlanTrace: 'PlanTrace',
};
const stageLabels = { prior: 'Baseline', current: 'Frozen', post: 'After fixes' };
const picker = (choices, sel, key, label) =>
  `<label class="selectBox"><select aria-label="${label}" data-picker="${key}">${Object.entries(
    choices,
  )
    .map(
      ([k, v]) => `<option value="${k}" ${k === String(sel) ? 'selected' : ''}>${esc(v)}</option>`,
    )
    .join('')}</select>${ico('down', 15)}</label>`;
document.addEventListener('change', (e) => {
  if (e.target.dataset.picker) A[e.target.dataset.picker](e.target.value);
});
window.addEventListener('hashchange', () => {
  if (currentPage() !== view && D) {
    dlg.close();
    assistant.close();
    A.view(currentPage());
  }
});
function closeDrawer() {
  document.body.classList.remove('navOpen');
  $('main').inert = false;
  document.querySelector('header').inert = false;
}
A.drawer = () => {
  if (!matchMedia('(max-width: 960px)').matches) {
    document.body.classList.toggle('rail');
    return;
  }
  if (document.body.classList.contains('navOpen')) return closeDrawer();
  document.body.classList.add('navOpen');
  $('main').inert = true;
  document.querySelector('header').inert = true;
  $('nav').querySelector('.chosen')?.focus();
};
window.addEventListener('resize', () => {
  if (innerWidth > 960) closeDrawer();
});
$('side').addEventListener('click', (e) => {
  if (e.target.closest('button')) closeDrawer();
});
function shellHeader() {
  document.body.dataset.page = view;
  paint('logo', ico('traceLogo', 26));
  const label = tabs.find((t) => t[0] === view)?.[2] || 'Overview';
  document.title = label + ' · PlanTrace';
  const item = ([k, i, t]) =>
    `<button data-do="view:${k}" title="${t}" aria-label="${t}" ${view === k ? 'class="chosen" aria-current="page"' : ''}>${ico(i, 19)}<span>${t}</span></button>`;
  paint(
    'nav',
    '<div class="sideLabel">Project</div>' +
      tabs.slice(0, 3).map(item).join('') +
      '<div class="sideLabel">Explore</div>' +
      tabs.slice(3).map(item).join('') +
      '<div class="sideLabel">Resources</div>' +
      b('files', 'folder', '<span>Project files</span>', '', 'Project files') +
      b('dataInfo', 'shield', '<span>Privacy</span>', '', 'Privacy'),
  );
  paint(
    'sidebarEnd',
    `<button class="walk" data-do="demo" aria-label="${savedDesk ? 'Return to your chat' : 'Play classroom demo'}" title="Classroom demo"><span class="walkIcon">${ico(savedDesk ? 'prev' : 'play', 14)}</span><span>${savedDesk ? 'Return to chat' : 'Classroom demo'}</span>${ico('diagonal', 15)}</button>
 <div class="sideFoot"><span class="footMark">${ico('globe', 18)}</span><div><strong>Bilingual NLP</strong><small>English & Roman Urdu</small></div></div>`,
  );
  const present = document.body.classList.contains('present');
  paint(
    'crumbs',
    b('drawer', 'pane', '', 'plain slim', 'Toggle menu') +
      '<span class="crumbRoot">PlanTrace ' +
      ico('right', 14) +
      '</span><b>' +
      label +
      '</b>',
  );
  paint(
    'tools',
    b('palette', 'search', '<span>Search</span><kbd>Ctrl K</kbd>', 'finder', 'Search tools') +
      b(
        'theme',
        document.documentElement.classList.contains('night') ? 'sun' : 'moon',
        '',
        'plain slim',
        'Switch theme',
      ) +
      (present
        ? b(
            'demo',
            savedDesk ? 'prev' : 'play',
            savedDesk ? 'Return' : 'Class demo',
            'slim demoTop',
          )
        : '') +
      b(
        'present',
        'present',
        '<span>' + (present ? 'Exit' : 'Present') + '</span>',
        'slim',
        'Presentation mode',
      ) +
      b('ask', 'spark', '<span>Ask PlanTrace</span>', 'askTop', 'Ask PlanTrace'),
  );
  const active = document.querySelector('#nav .chosen');
  if (active && $('side').clientHeight && active.offsetTop > innerHeight - 70)
    active.scrollIntoView({ block: 'nearest' });
}
const ring = (portion, col) =>
  `<svg class="miniRing" viewBox="0 0 56 56" aria-hidden="true"><circle cx="28" cy="28" r="23" fill="none" stroke="var(--rule)" stroke-width="5"/><circle class="curve" cx="28" cy="28" r="23" fill="none" pathLength="100" stroke="${col}" stroke-linecap="round" stroke-dasharray="${portion * 100} 100" transform="rotate(-90 28 28)" stroke-width="5"/></svg>`;
function statTiles() {
  const tr = stats.Transfer,
    p = stats.pilot.exact,
    corpus = overviewData.corpus.train;
  const total = suiteNames.reduce((n, k) => n + stats[k].total, 0);
  const sparkBars = (values) =>
    `<span class="microbars" aria-hidden="true">${values.map((n) => `<i style="height:${Math.max(5, (100 * n) / Math.max(...values))}%"></i>`).join('')}</span>`;
  const blocks = `<span class="blocks" aria-hidden="true">${Array.from({ length: p.n }, (_, i) => `<i class="${i >= p.agree ? 'dimmed' : ''}"></i>`).join('')}</span>`;
  const tiles = [
    [
      'database',
      'Training chats',
      fmt(corpus.n),
      fmt(corpus.turns) + ' messages',
      sparkBars(Object.values(corpus.lengths)),
      'corpus',
    ],
    [
      'layers',
      'Evaluation cases',
      fmt(total),
      'Across 4 test sets',
      sparkBars(suiteNames.map((k) => stats[k].total)),
      'sets',
    ],
    [
      'target',
      'Transfer pass rate',
      percent(tr.current, tr.total),
      tr.current + ' of ' + tr.total + ' new chats',
      ring(tr.current / tr.total, 'currentColor'),
      'transfer',
    ],
    [
      'users',
      'Reviewer agreement',
      percent(p.agree, p.n),
      p.agree + ' of ' + p.n + ' pilot chats',
      blocks,
      'review',
    ],
  ];
  return `<div class="statLine">${tiles.map(([icon, label, num, desc, micro, key], i) => `<button data-do="jump:${key}" class="panel statTile tint${i}" title="Explore ${label.toLowerCase()}"><div class="statLabel"><i>${ico(icon, 17)}</i>${label}</div><strong>${num}</strong><small>${desc}</small>${micro}</button>`).join('')}</div>`;
}
function flowArt() {
  const path =
    'M-63 0 Q-70 -5 -60 -11 L-10 -38 Q0 -43 10 -38 L60 -11 Q70 -5 63 0 L11 29 Q0 35 -11 29Z';
  const slab = (y, opacity, fill) =>
    `<g transform="translate(0 ${y})" opacity="${opacity}"><path d="M-66 -6V5Q-66 10-60 13L-10 41Q0 47 10 41L60 13Q66 10 66 5V-6Z" fill="url(#edg)" stroke="#91ffce" stroke-width=".8"/><path d="${path}" fill="${fill}" stroke="#c0ffdd" stroke-width="1.4"/></g>`;
  return `<svg class="engine" aria-hidden="true" viewBox="0 0 240 180">
 <defs><linearGradient id="edg"><stop stop-color="#168d74"/><stop offset=".49" stop-color="#4ccf95"/><stop offset=".5" stop-color="#09916d"/><stop offset="1" stop-color="#076751"/></linearGradient><linearGradient id="jade" x1="0" y1="0" x2=".75" y2="1"><stop stop-color="#d7ffae"/><stop offset=".9" stop-color="#76f4ae"/></linearGradient>
 <radialGradient id="halo"><stop stop-color="#44f5ab" stop-opacity=".46"/><stop offset="1" stop-color="#44f5ab" stop-opacity="0"/></radialGradient></defs>
 <ellipse cx="120" cy="99" rx="119" ry="81" fill="url(#halo)"/>
 <g stroke="#76ffbc" stroke-opacity=".3" fill="none"><ellipse cx="120" cy="121" rx="105" ry="48" stroke-dasharray="4 6" class="orbit"/><ellipse cx="120" cy="121" rx="89" ry="38"/></g>
 <g class="float"><g transform="translate(120 71)">${slab(42, 0.55, '#036b5c')}${slab(21, 0.82, '#0eac7a')}${slab(0, 1, 'url(#jade)')}
 <g transform="matrix(1.64 .91 -1.64 .91 0 -26)" fill="none" stroke="#07543f" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.35"><path d="${paths.traceLogo}"/></g></g></g>
 <path class="glint" fill="#cbff8a" d="M48 23q0 10 10 10-10 0-10 10 0-10-10-10 10 0 10-10M193 16q0 7 7 7-7 0-7 7 0-7-7-7 7 0 7-7M203 107q0 7 7 7-7 0-7 7 0-7-7-7 7 0 7-7"/></svg>`;
}
function waveField() {
  return `<svg class="field" aria-hidden="true" viewBox="0 0 1100 260" preserveAspectRatio="none">${Array.from({ length: 31 }, (_, i) => `<path d="M-50 ${88 + 5 * i} C195 ${325 + i * 2} 330 ${32 + 9 * i} 586 ${158 + 3 * i} S834 ${245 - i * 6} 1160 ${10 + 6 * i}" />`).join('')}</svg>`;
}
function liveFlow() {
  if (!$('flow')) return;
  const i = storyIndex ?? Math.max(0, chat.length - 1),
    r = chat[i];
  if (!r)
    return paint(
      'flow',
      `<div class="emptyFlow"><h2>Trace a message</h2><p>Add a conversation in your workspace to see decisions here.</p>${b('view:desk', 'chat', 'Open workspace')}</div>`,
    );
  const es = events(i),
    e = es.at(-1),
    t = D.tasks.find((t) => targets(e).includes(t.task_id));
  if (!e)
    return paint(
      'flow',
      '<div class="emptyFlow"><p>No event for this message.</p>' +
        b('view:desk', 'chat', 'Open workspace') +
        '</div>',
    );
  const old = e?.previous?.[t?.task_id];
  let describeLine = describe(e, D);
  let text = esc(describeLine);
  if (t && old && e.op === 'SET_DEADLINE')
    text = `<s>${day(old.deadline)}</s> ${ico('arrow', 14)} <strong>${day(e.value.deadline)}</strong>`;
  else if (t && old && e.op === 'REASSIGN')
    text = `<s>${esc(old.owner || 'Unassigned')}</s> ${ico('arrow', 14)} <strong>${esc(e.value.owner)}</strong>`;
  else if (t && e.op === 'CREATE')
    text = esc([e.value.owner || 'Unassigned', day(e.value.deadline)].join(' · '));
  const quote = esc(r.text).replace(
    /\b(Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|kal|jumma|today|tomorrow|parson)\b/gi,
    '<mark>$1</mark>',
  );
  paint(
    'flow',
    `<div class="signalHead"><span class="caps"><i></i>Live NLP pipeline</span>
 <div class="flowControl">${b('cycle:-1', 'chevron', '', '', 'Previous message')}<span>${i + 1} / ${chat.length}</span>${b('cycle:1', 'right', '', '', 'Next message')}${b('rerun', 'restart', 'Replay', 'rerun')}</div></div>
 <div class="lineage">
 <button class="flowTile inputTile" data-do="drill:${i}"><span class="userPic p${tint(r.speaker)}">${esc((r.speaker || '?')[0].toUpperCase())}</span><span><b>${esc(r.speaker || 'Team')}<small>Message ${i + 1}</small></b><span class="bubble">${quote}</span></span></button>
 <div class="relay"><div class="beam"></div>${flowArt()}<div class="beam"></div></div>
 <button class="flowTile outputTile" data-do="drill:${i}"><span class="userPic">${ico(actionable(e) ? 'warn' : e?.op === 'SET_DEADLINE' ? 'date' : 'board', 21)}</span><span><b>${esc(t ? cap(t.title) : action(e))}</b><span class="bubble">${text}</span></span><i>${ico(actionable(e) ? 'info' : 'check', 14)}</i></button></div>
 <div class="stages"><span>Chat message</span><button data-do="drill:${i}">PlanTrace engine ${ico('diagonal', 13)}</button><span>${esc(action(e))}</span></div>`,
  );
}
A.rerun = () => {
  liveFlow();
  if (motion.matches) note('Trace refreshed. Motion is reduced in your browser.');
};
A.cycle = (n) => {
  storyIndex = ((storyIndex ?? chat.length - 1) + Number(n) + chat.length) % chat.length;
  liveFlow();
};
A.drill = (i) => {
  modal(
    'Message ' + (+i + 1) + ' · Decision trace',
    events(+i)
      .map((e) => trace(e, D))
      .join('<hr>') +
      `<div class="group gap">${b('goMessage:' + i, 'chat', 'See in workspace', 'primary')}</div>`,
  );
};
A.goMessage = (i) => {
  dlg.close();
  A.view('desk');
  A.select(i);
};
A.jump = (id) => {
  const node = $(id);
  node?.scrollIntoView({ block: 'start', behavior: motion.matches ? 'instant' : 'smooth' });
  node?.focus({ preventScroll: true });
};
function plotCompare() {
  const metric = {
    boards: ['Exact boards', 84],
    pairs: ['Correct pairs', 18],
    asked: ['Clarifications', 18],
    edits: ['Unsafe edits', 18],
    valid: ['Valid outputs', 84],
  };
  const total = metric[chartMetric][1];
  const explain = {
    boards: 'Exact final boards on 84 earlier chats.',
    pairs: 'Both linked corrections must be right in each pair.',
    asked: 'Asked for clarification on the 18 ambiguous messages.',
    edits: 'Edits on ambiguous messages. Lower is better. Invalid outputs do not count as safe.',
    valid: 'Outputs accepted by the original format checks.',
  };
  const channels = ['Recency', 'Text', 'Qwen', 'PlanTrace'];
  paint(
    'models',
    `<div class="chartTitle"><h2>Model comparison</h2>${picker(Object.fromEntries(Object.entries(metric).map(([k, [lbl]]) => [k, lbl])), chartMetric, 'measure', 'Model metric')}</div><p>${explain[chartMetric]}</p>
 <div class="modelPlot">
 <div class="guides">${[100, 75, 50, 25, 0].map((x) => `<i style="top:${100 - x}%"><span>${x}%</span></i>`).join('')}</div>
 <div class="cols">${channels
   .map((k, i) => {
     const n = stats.comparison[k][chartMetric];
     return `<button data-do="explainModel:${k}" title="${shortNames[k]} · ${n} of ${total}" style="--amt:${(100 * n) / total}%;--color:${['#adbbcf', '#a797f6', '#ffb078', '#18a482'][i]}"><i></i><b>${percent(n, total)}</b><span>${shortNames[k]}</span></button>`;
   })
   .join('')}</div>
 </div><div class="chartFoot">${ico('info', 15)} <span>Earlier scripted set · Qwen returned 15 valid outputs out of 84.</span></div>`,
  );
}
A.measure = (k) => {
  chartMetric = k;
  plotCompare();
  document.querySelector('#models select').focus({ preventScroll: true });
};
A.explainModel = (k) => {
  const m = stats.comparison[k];
  const what = {
    Text: 'Matches the wording to the task text.',
    Recency: 'Uses a unique name when available, then favors the most recent active task.',
    Qwen: 'Qwen 2.5 0.5B generated structured answers for the earlier experiment. Only 15 passed the schema. An invalid output counts as a miss.',
    PlanTrace:
      'The frozen tracker uses the current board, classifier, title ranker, linker and language rules.',
  };
  modal(
    shortNames[k],
    `<p>${what[k]}</p>${meter('Exact boards', m.boards, 84) + meter('Both targets correct', m.pairs, 18) + meter('Requested clarification', m.asked, 18) + meter('Valid outputs', m.valid, 84)}<p>${m.edits} automatic edits on 18 ambiguous messages. The earlier comparisons are archived. These examples were used during development.</p>`,
  );
};
function donut(values) {
  let at = 0,
    total = values.reduce((a, b) => a + b, 0);
  return `<div class="donut"><svg aria-hidden="true" viewBox="0 0 168 168">${values
    .map((v, i) => {
      const start = at;
      at += (100 * v) / total;
      return `<circle cx="84" cy="84" r="70" pathLength="100" transform="rotate(-90 84 84)" fill="none" stroke="${tones[i]}" stroke-width="22" stroke-dashoffset="${-start}" stroke-dasharray="${Math.max(0, (100 * v) / total - 0.48)} 100" />`;
    })
    .join('')}</svg><div><strong>${fmt(total)}</strong><small>test cases</small></div></div>`;
}
function plotSuites() {
  const set = stats[suiteSelected];
  paint(
    'sets',
    `<div class="chartTitle"><h2>Test coverage</h2>${b('view:study', 'diagonal', '', 'plain slim', 'Open research')}</div><p>Scripted cases by test set</p><div class="breakdown">${donut(suiteNames.map((k) => stats[k].total))}
 <div class="legend">${suiteNames.map((k, i) => `<button data-do="suite:${k}" aria-pressed="${k === suiteSelected}"><i style="background:${tones[i]}"></i><span>${suiteLabel[i]}</span><b>${stats[k].total}</b></button>`).join('')}</div></div>
 <div class="chartFoot">${ico('layers', 15)}<span>${suiteLabel[suiteNames.indexOf(suiteSelected)]} · ${set.current} / ${set.total} passed with the frozen tracker.</span></div>`,
  );
}
A.suite = (k) => {
  suiteSelected = k;
  plotSuites();
  document.querySelector('#sets [aria-pressed=true]').focus({ preventScroll: true });
};

const caption = (str) => `<div class="chartFoot">${ico('info', 15)}<span>${str}</span></div>`;
function plotTransfer() {
  const pairs = Object.entries(overviewData.paired);
  paint(
    'transfer',
    `<div class="chartTitle"><h2>Bilingual transfer</h2>${picker(stageLabels, stage, 'stage', 'Evaluation stage')}</div><p>The same 16 scenarios in two languages. Select a tile to inspect the chat.</p>
 <div class="heatGrid">${Object.entries(stats.Transfer.groups)
   .map(
     ([lang, g]) =>
       `<div class="row"><b>${lang}</b><span>${g[stage]} / ${g.total}</span></div><div class="matrixLine">${pairs.map(([name, p], j) => `<button data-do="pairInfo:${j}:${lang}" title="${lang} · ${name}" aria-label="${lang} · ${name} · ${p[lang][stage] ? 'pass' : 'miss'}" class="${p[lang][stage] ? 'hit' : 'miss'}">${ico(p[lang][stage] ? 'check' : 'x', 14)}</button>`).join('')}</div>`,
   )
   .join('')}</div>
 <div class="row keys"><span><i></i> Pass</span><span><i></i> Miss</span><b>${pairs.filter(([, p]) => Object.values(p).every((v) => v[stage])).length} / 16 pairs correct</b></div>
 ${caption(stage === 'post' ? 'Rechecked after inspecting errors. These chats are now familiar.' : 'Written after the tracker was frozen. These chats are synthetic.')}`,
  );
}
A.stage = (k) => {
  stage = k;
  plotTransfer();
  document.querySelector('#transfer select').focus({ preventScroll: true });
};
A.pairInfo = (i, lang) => {
  const [name, p] = Object.entries(overviewData.paired)[+i],
    r = p[lang],
    describeBoard = (board) =>
      board.map((t) => t.map((x) => x || '—').join(' · ')).join(' / ') || 'No tasks';
  modal(
    cap(name) + ' · ' + lang,
    `<div class="box">${r.messages.map((q) => '<p>' + esc(q) + '</p>').join('')}</div><h3 class="gap">Expected</h3><p>${esc(describeBoard(r.expected))}</p><h3 class="gap">Frozen prediction</h3><p>${esc(describeBoard(r.actual))}</p><p>${esc(r.reason)}</p><div class="levels">${Object.entries(
      stageLabels,
    )
      .map(
        ([k, t]) =>
          `<span class="pill ${r[k] ? 'hit' : 'miss'}">${t} · ${r[k] ? 'Pass' : 'Miss'}</span>`,
      )
      .join(
        '',
      )}</div>${b('pairInfo:' + i + ':' + (lang === 'English' ? 'Roman Urdu' : 'English'), 'translate', 'View the other language')}`,
  );
};
function plotCorpus() {
  const c = overviewData.corpus[splitSelected],
    tags = Object.entries({ en: 'English', roman_urdu: 'Roman Urdu', mixed: 'Mixed' });
  paint(
    'corpus',
    `<div class="chartTitle"><h2>Language mix</h2>${picker({ train: 'Training', dev: 'Development' }, splitSelected, 'dataset', 'Dataset split')}</div><p>${fmt(c.turns)} annotated messages across ${fmt(c.n)} chats</p>
 <div class="segments">${tags.map(([k, n], i) => `<span style="width:${(100 * c.languages[k]) / c.turns}%;background:${tones[i]}" title="${n} · ${c.languages[k]}"></span>`).join('')}</div>
 <div class="legend">${tags.map(([k, n], i) => `<div><i style="background:${tones[i]}"></i><span>${n}</span><small>${fmt(c.languages[k])}</small><b>${percent(c.languages[k], c.turns)}</b></div>`).join('')}</div>
 <div class="chartFoot">${b('labels', 'database', 'View operation labels ' + ico('right', 14), 'plain slim')}</div>`,
  );
}
A.dataset = (k) => {
  splitSelected = k;
  plotCorpus();
  document.querySelector('#corpus select').focus({ preventScroll: true });
};
A.labels = () => {
  const c = overviewData.corpus[splitSelected],
    count = Object.values(c.ops).reduce((a, b) => a + b, 0);
  modal(
    'Annotated operations',
    `<p>${fmt(count)} operations in the ${splitSelected === 'train' ? 'training' : 'development'} split. A message can contain several operations or none.</p>${Object.entries(
      c.ops,
    )
      .map(([k, n]) =>
        meter(
          {
            CREATE: 'New task',
            SET_DEADLINE: 'Deadline change',
            CANCEL: 'Cancellation',
            REASSIGN: 'Owner change',
          }[k],
          n,
          count,
        ),
      )
      .join('')}<h3 class="gap">Messages per conversation</h3>${Object.entries(c.lengths)
      .map(([k, n]) => meter(k + ' messages', n, c.n, true))
      .join('')}`,
  );
};
const testLabel = (v) => ({ 0: 'Other', 1: 'Event' })[v] || cap(v);
function plotComponent() {
  const tests = overviewData.components;
  const [name, x] = Object.entries(tests)[componentIndex];
  const labels = x.classes.map(testLabel),
    max = Math.max(...x.matrix.flat());
  paint(
    'components',
    `<div class="chartTitle"><h2>Confusion matrix</h2>${picker(Object.keys(tests), componentIndex, 'matrix', 'External test')}</div><p>${fmt(x.correct)} of ${fmt(x.n)} correct · Macro F1 ${x.f1.toFixed(3)}</p>
 <div class="matrix" style="--cols:${labels.length}"><small>Actual ↓<br>Predicted →</small>${labels.map((l) => '<b>' + esc(l) + '</b>').join('')}
 ${x.matrix.map((row, i) => `<b>${labels[i]}</b>${row.map((v, j) => `<button title="${labels[i]} predicted as ${labels[j]}" data-do="cell:${i}:${j}" style="--shade:${Math.round(10 + (85 * v) / max)}%;--cell:${i === j ? '#0d8066' : '#ea9565'};color:${v / max > 0.53 ? 'white' : 'var(--ink)'}">${v}</button>`).join('')}`).join('')}</div>
 ${caption('External ' + (name.includes('events') ? 'LORU-ED event' : 'MASSIVE intent') + ' classification. Scores apply to one component only.')}`,
  );
}
A.matrix = (k) => {
  componentIndex = +k;
  plotComponent();
  document.querySelector('#components select').focus({ preventScroll: true });
};
A.cell = (i, j) => {
  const [name, x] = Object.entries(overviewData.components)[componentIndex],
    v = x.matrix[i][j],
    total = x.matrix[i].reduce((a, b) => a + b, 0);
  modal(
    name,
    `<h2>${testLabel(x.classes[i])} → ${testLabel(x.classes[j])}</h2>${meter('Share of the true class', v, total)}<p>${i === j ? 'Correct label.' : 'Classification error.'} This cell counts ${v} of the ${total} examples labeled “${testLabel(x.classes[i])}”. Rows are the reference classes. Columns are the classifier predictions.</p>`,
  );
};
function visualReview() {
  const p = stats.pilot;
  return `<div class="chartTitle"><h2>Human review</h2>${link('/review.pdf', 'Report')}</div><p>Two judgments per chat · earlier pilot</p><div class="reviewDots">${Array.from({ length: p.exact.n }, (_, i) => `<span class="${i < p.agreed ? 'hit' : 'miss'}">${ico(i < p.agreed ? 'check' : 'x', 16)}</span>`).join('')}</div>
 <div class="row keys"><span><i></i>${p.agreed} agreed</span><span><i></i>${p.exact.n - p.agreed} disputed</span></div><div class="reviewText"><strong>${p.exact.kappa}</strong><p>Cohen’s κ measures agreement on the action and target after allowing for chance.</p></div>
 ${caption('Both earlier trackers matched 7 of the 8 shared decisions. The final build has no independent human score.')}`;
}

function livePlot() {
  const series = [];
  let created = 0,
    active = 0;
  chat.forEach((m, i) => {
    for (const e of events(i)) {
      if (e.resolution !== 'RESOLVED') continue;
      if (e.op === 'CREATE') {
        created++;
        active++;
      } else if (['CANCEL', 'COMPLETE'].includes(e.op)) active -= targets(e).length;
    }
    series.push(active);
  });
  if (!series.length)
    return (
      '<h2>Conversation history</h2><p>No chat yet.</p>' + b('view:desk', 'chat', 'Open workspace')
    );
  const max = Math.max(1, created),
    n = series.length;
  const points = [0, ...series].map((v, i) => [(i * 600) / n, 140 - (v / max) * 127]);
  const line = points.map(([x, y], i) => (i ? 'H' + x + 'V' + y : 'M0 ' + y)).join(' ');
  return `<div class="chartTitle"><h2>Open tasks over time</h2>${b('view:insights', 'diagonal', '', 'plain slim', 'Team insights')}</div><p>${esc(title)} · ${n} messages · ${active} open</p>
 <div class="timePlot"><svg viewBox="0 0 600 150" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="fall" x2="0" y2="1"><stop stop-color="#29c484" stop-opacity=".4"/><stop offset="1" stop-color="#29c484" stop-opacity=".025"/></linearGradient></defs>
 ${[13, 76, 140].map((y) => `<path d="M0 ${y}H600" stroke="var(--rule)" stroke-dasharray="7 5"/>`).join('')}
 <path d="${line}V140H0Z" fill="url(#fall)"/><path d="${line}" fill="none" stroke="var(--sea)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke" class="draw" pathLength="1"/></svg>
 ${points
   .slice(1)
   .map(
     ([x, y], i) =>
       `<button class="spot" data-do="drill:${i}" style="left:${x / 6}%;top:${y / 1.5}%" title="Message ${i + 1} · ${series[i]} open">${n < 10 ? '<b>' + series[i] + '</b>' : ''}</button>`,
   )
   .join(
     '',
   )}</div><div class="row"><small>Start</small><small>Message ${n}</small></div>${caption('Select a point to see the message and the decision it triggered.')}`;
}
const chapters = [
  ['Data preparation', 'Inspect the two languages and check the training split.'],
  ['Training', 'Fit classifiers and compare their predictions.'],
  ['Task tracking', 'Follow decisions in chronological order.'],
  ['Optimization', 'Compare target selection and ambiguous edits.'],
  ['Evaluation', 'Compare held-out results and inspect mistakes.'],
  ['Spelling', 'Explore Roman Urdu shorthand and alternate spellings.'],
  ['Title ranking', 'Learn which words name the task.'],
  ['Validation', 'Study external labels and the small human pilot.'],
  ['Dialogue', 'Follow clarifications and short assignments.'],
  ['Transfer', 'Compare matched scenarios and audit the fixes.'],
  ['Transformers', 'Compare multilingual BERT and XLM-R with two classifiers.'],
  ['Commands', 'Check confirmed changes and Urdu-script evidence.'],
  ['Final audit', 'Check unrelated questions and remove one component at a time.'],
];
A.chapter = (i) => {
  const [label, desc] = chapters[i];
  const url = available.find((p) => p.startsWith('/' + String(+i + 1).padStart(2, '0') + '_'));
  modal(
    label,
    `<p>${desc}</p><div class="group gap">${url ? link(url, 'Download notebook') : ''} ${+i === 9 ? link('/study', 'Read study', true) : ''}</div>`,
  );
};
function overviewPage() {
  if (!D || !stats || !overviewData) {
    paint(
      'main',
      studyFailed
        ? '<p>Study unavailable. ' + b('view:desk', 'chat', 'Open workspace') + '</p>'
        : '<div class="pad"><p>Loading project results…</p></div>',
    );
    return;
  }
  storyIndex = Math.max(0, chat.length - 1);
  const count = Object.values(overviewData.repair).reduce((s, x) => s + x.n - x.before, 0);
  const panel = (id, content = '') =>
    `<section tabindex="-1" class="panel plot" id="${id}">${content}</section>`;
  paint(
    'main',
    `<div class="row heading intro"><div class="flex"><h1>Project overview</h1><p>From bilingual conversations to a traceable task board.</p></div>
 <div class="group">${(available.includes('/PlanTrace.zip') ? link('/PlanTrace.zip', 'Download ZIP') : '') + link('/talk', 'Slides', true) + b('report', 'download', 'Export', '') + b('view:desk', '', 'Open workspace ' + ico('arrow', 17), 'primary')}</div></div>
 <section class="signal">${waveField()}<div id="flow"></div></section>
 ${statTiles()}
 <div class="charts">${
   panel('models') +
   panel('sets') +
   panel('transfer') +
   panel('corpus') +
   panel('recent', livePlot()) +
   panel('review', visualReview()) +
   panel('components') +
   panel(
     'fixes',
     `<h2>Errors repaired</h2><p>${count} previously missed development checks</p><div class="repairs">${Object.entries(
       overviewData.repair,
     )
       .map(
         ([k, r]) =>
           `<div><div class="row"><b>${k === 'Free order' ? 'Word order' : k}</b><small>${r.before} → ${r.after} of ${r.n}</small></div><div class="segments"><span style="width:${(100 * r.before) / r.n}%;background:var(--sea)"></span><span style="width:${(100 * (r.after - r.before)) / r.n}%;background:#b4a0fc"></span></div></div>`,
       )
       .join(
         '',
       )}</div><div class="row keys"><span><i></i>Already correct</span><span><i style="background:#b4a0fc"></i>Recovered</span></div>${caption('Known checks verify the fixes. The transfer test measures fresh wording.')}`,
   )
 }</div>
 ${experimentCard()}<section class="panel plot journey"><div class="chartTitle"><h2>Research journey</h2>${b('files', 'folder', 'Project files', 'slim')}</div><p>Follow the work from the data to the final test. Select a stage for its notebook.</p><div class="chapterLine">${chapters.map(([label], i) => b('chapter:' + i, '', `<span>${i + 1}</span>${label}`)).join('')}</div></section>`,
  );
  liveFlow();
  plotCompare();
  plotSuites();
  plotTransfer();
  plotCorpus();
  plotComponent();
}
A.report = () =>
  modal(
    'Export project results',
    `<div class="lines">${b('printVisuals', 'report', 'Print overview or save as PDF') + link('/experiment.csv', 'Case-level predictions') + link('/run.zip', 'Saved experiment') + link('/study', 'Open research report', true)}</div><p>The overview includes the current conversation. Use a practice chat for presentations.</p>`,
  );
A.printVisuals = () => {
  dlg.close();
  document.body.classList.add('printOverview');
  window.print();
};
window.addEventListener('afterprint', () => document.body.classList.remove('printOverview'));
