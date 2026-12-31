'use strict';
// Only explicit task instructions reach the preview. A general reply is never executed.
let proposal = null,
  ticket = 0,
  reading = null,
  recording = null;
const taskLine = (t) =>
  [
    cap(t.title),
    t.owner || 'Unassigned',
    day(t.deadline),
    t.status === 'ACTIVE' ? 'Open' : cap(t.status.toLowerCase()),
  ].join(' · ');
function editRequest(q) {
  if (
    /[?؟]/.test(q) ||
    /^(who|what|why|how|when|show|where|which|is|did|does|has|can|could|would|kya|kis|kab)\b/i.test(
      q,
    )
  )
    return false;
  return /^(please )?(move|shift|give|assign|reassign|transfer|cancel|remove|delete|add|create|postpone|mark|complete)\b|\b(will|karega|karegi|dega|degi|kar do|hata do|de do|is done|is complete|ho gaya)\b|[\u0600-\u06ff]/i.test(
    q,
  );
}
function resetProposal() {
  proposal = null;
  ticket++;
}
function previewCard() {
  if (!proposal || chatMode !== 'board') return '';
  if (proposal.loading) return '<div class="proposal">Checking this change…</div>';
  return `<section class="proposal"><div class="over">Review changes</div>
 ${proposal.changes.map((x) => `<div class="diffLine">${x.old ? '<s>' + esc(x.old) + '</s>' : ''}<strong>${esc(x.next)}</strong></div>`).join('')}
 <div class="group">${b('confirmChange', 'check', 'Confirm', 'primary slim') + b('discardChange', 'x', 'Discard', 'slim')}</div></section>`;
}
async function boardReply(q) {
  resetProposal();
  const seq = ticket,
    base = rev;
  dialogue.push({ me: true, text: q });
  const say = (text) => {
    dialogue.push({ text });
    if (chatMode === 'board') botLog();
  };
  if (!editRequest(q)) {
    dialogue.push(...answer(q));
    botLog();
    return;
  }
  if (chat.length >= 45)
    return say('This workspace has 45 messages. Export it and start another chat.');
  proposal = { loading: true };
  botLog();
  const raw = q
    .replace(/^(?:please\s+)?(?:add|create)\s+(?:a\s+)?(?:task\s*)?[:–-]?\s*/i, '')
    .replace(/^postpone (.+?) (?:until|to) (.+)$/i, 'Move $1 to $2')
    .replace(/^mark (.+?) (as )?(?:done|complete|completed)[.!]?$/i, '$1 is done.')
    .replace(/^complete (.+?)[.!]?$/i, '$1 is done.')
    .replace(/^delete /i, 'Cancel ');
  const messages = [...chat, { speaker: speaker.trim() || 'You', text: raw }];
  try {
    const result = await run(messages, 'current', choices, names);
    if (seq !== ticket || base !== rev) return;
    proposal = null;
    const ops = result.events.filter((e) => Number(e.turn_id.slice(1)) === messages.length);
    const intent =
      /^(?:please )?(?:move|shift|give|assign|reassign|transfer|cancel|remove|delete|postpone|mark|complete)\b|\b(?:postpone|hata do|de do)\b/i.test(
        q,
      );
    if (
      !ops.length ||
      ops.some((e) => e.resolution !== 'RESOLVED' || (intent && e.op === 'CREATE'))
    )
      return say(
        'No change made. ' +
          (ops.find(actionable) ? 'I need a clearer task reference. ' : '') +
          'Use an exact task title, for example “Move the ' +
          (openTasks()[0]?.title || 'report') +
          ' to Friday.”',
      );
    const changes = [];
    for (const t of result.tasks) {
      const old = D.tasks.find((a) => a.task_id === t.task_id);
      if (!old || taskLine(old) !== taskLine(t))
        changes.push({ old: old && taskLine(old), next: taskLine(t) });
    }
    if (!changes.length) return say('The board already matches that request.');
    proposal = { changes, messages, base, seq };
    say(
      'I found ' +
        changes.length +
        ' proposed change' +
        (changes.length === 1 ? '' : 's') +
        '. Please check the details before applying.',
    );
  } catch {
    if (seq === ticket) {
      proposal = null;
      say('Could not check this change. The original board is unchanged.');
    }
  }
}
A.discardChange = () => {
  resetProposal();
  dialogue.push({ text: 'Discarded. The board is unchanged.' });
  botLog();
};
A.confirmChange = async () => {
  const p = proposal;
  if (!p || p.loading || busy || p.base !== rev || p.seq !== ticket) return;
  resetProposal();
  const card = assistant.querySelector('.proposal');
  if (card) card.textContent = 'Applying the confirmed change…';
  let done = false;
  await apply(p.messages, choices, names, () => {
    done = true;
  });
  if (!done) {
    dialogue.push({ text: 'Could not apply the change. Check the board and try again.' });
    return botLog();
  }
  dialogue.push({
    text: 'Applied. ' + p.changes.map((c) => c.next).join('\n'),
    ids: [chat.length],
  });
  A.view('desk');
  A.ask();
};
function cancelSpeech() {
  if (reading) window.speechSynthesis?.cancel();
  reading = null;
  if (recording) {
    recording.abort();
    recording = null;
  }
}
function speakText(s) {
  if (!('speechSynthesis' in window)) return;
  if (reading) {
    cancelSpeech();
    return;
  }
  const u = new SpeechSynthesisUtterance(s);
  u.lang = /[\u0600-\u06ff]/.test(s) ? 'ur-PK' : 'en-US';
  reading = u;
  u.onend = u.onerror = () => {
    if (reading === u) reading = null;
  };
  speechSynthesis.speak(u);
}
A.readChat = () => {
  const entries = chatMode === 'board' ? dialogue : generalLog;
  const last = entries.findLastIndex((x) => x.me);
  speakText(
    entries
      .slice(last + 1)
      .map((x) => x.text)
      .join('. '),
  );
};
A.dictate = () => {
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition,
    box = $('question');
  if (!Speech || !box) return;
  if (recording) {
    cancelSpeech();
    return;
  }
  const rec = new Speech();
  recording = rec;
  rec.lang = $('speechLang').value;
  const helper = $('voiceHint');
  helper.textContent = 'Listening…';
  rec.onresult = (e) => {
    if (recording === rec) {
      box.value = e.results[0][0].transcript.slice(0, box.maxLength);
      box.dispatchEvent(new Event('input'));
      box.focus();
      helper.textContent = 'Check the words, then press Send.';
    }
  };
  rec.onerror = () => {
    helper.textContent = 'Microphone unavailable. Type a question instead.';
  };
  rec.onend = () => {
    if (recording === rec) recording = null;
    if (helper.textContent === 'Listening…') helper.textContent = 'No speech recognized.';
  };
  try {
    rec.start();
  } catch {
    rec.onerror();
    recording = null;
  }
};
function voiceTools() {
  const mic = window.SpeechRecognition || window.webkitSpeechRecognition;
  return `<div class="voiceTools">${mic ? b('dictate', 'mic', 'Dictate', 'plain slim') + '<select aria-label="Dictation language" id="speechLang"><option value="en-US">English</option><option value="ur-PK">اردو</option></select>' : ''}
 ${'speechSynthesis' in window ? b('readChat', 'play', 'Read / stop', 'plain slim') : ''}</div><small id="voiceHint">${mic ? 'Speech features may use your browser’s online service.' : ''}</small>`;
}
function brief(roman = false) {
  const work = openTasks(),
    asked = D.events.filter(actionable).length;
  const active = work
    .map((t) => cap(t.title) + ' — ' + who(t) + (t.deadline ? ' · ' + day(t.deadline) : ''))
    .join('\n');
  return (
    (roman
      ? `${work.length} kaam baqi hain. ${asked} faislon ki tasdeeq chahiye.`
      : `${work.length} tasks open. ${asked} decisions need clarification.`) +
    (active ? '\n' + active : '') +
    '\n' +
    (roman ? 'Mukammal' : 'Completed') +
    ' · ' +
    D.tasks.filter((t) => t.status === 'DONE').length +
    '     ' +
    (roman ? 'Mansookh' : 'Cancelled') +
    ' · ' +
    D.tasks.filter((t) => t.status === 'CANCELLED').length
  );
}
let romanBrief = false;
function summaryBox() {
  return `<section class="summaryBox"><div class="row"><div class="over">Meeting summary</div>${b('switchBrief', 'translate', romanBrief ? 'English' : 'Roman Urdu', 'slim')}</div><p>${esc(brief(romanBrief))}</p><div class="group">${b('copyBrief', 'download', 'Save summary', 'slim plain') + ('speechSynthesis' in window ? b('readBrief', 'play', 'Read / stop', 'slim plain') : '')}</div></section>`;
}
A.switchBrief = () => {
  cancelSpeech();
  romanBrief = !romanBrief;
  right();
};
A.copyBrief = () => download('PlanTrace-summary.txt', title + '\n' + brief(romanBrief));
A.readBrief = () => speakText(brief(romanBrief));

// Browser capability for deliberately saved snapshots. It is never included in exports.
async function snapshots(action = 'list', data = {}) {
  let key = localStorage.getItem('plantrace-key');
  if (!key) {
    key = Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) =>
      x.toString(16).padStart(2, '0'),
    ).join('');
    localStorage.setItem('plantrace-key', key);
  }
  const r = await fetch('/saved', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, key, ...data }),
  });
  if (!r.ok)
    throw Error('Unable to open or save this snapshot. Check the name and the 30-save limit.');
  return r.json();
}
function showSaves(list, notice = '') {
  modal(
    'Saved workspaces',
    `<p>Save this conversation, roster, calendar date and corrections on this app server. Only this browser profile has the key. Export a backup before clearing browser storage.</p>
 <label>Snapshot name<input maxlength="64" id="saveTitle" value="${esc(title)}"></label><div class="group gap">${b('snapshot', 'plus', 'Save a copy', 'primary')}</div><p role="status">${esc(notice)}</p>
 <div class="over gap">Your snapshots · ${list.length} / 30</div><div class="lines">
 ${list.map((x) => `<div class="row snap"><div class="flex"><strong>${esc(x.title)}</strong><small>${new Date(x.stamp).toLocaleString()}</small></div><div class="group">${b('restoreSave:' + x.id, '', 'Open', 'slim') + b('deleteSave:' + x.id, '', 'Delete', 'slim')}</div></div>`).join('') || '<p>No saved workspaces yet.</p>'}</div>`,
  );
}
A.snapshots = async () => {
  stop();
  showSaves((await snapshots()).list);
};
A.snapshot = async () => {
  const name = $('saveTitle').value.trim();
  if (!name || !chat.length) return note('Enter a name and at least one message.');
  const r = await snapshots('save', {
    state: { title: name, roster: names, messages: chat, decisions: choices, date: meetingDate },
  });
  showSaves(r.list, 'Saved a copy.');
};
A.deleteSave = (id) =>
  modal(
    'Delete this snapshot?',
    `<p>This permanently removes the saved copy. Your open board stays as it is.</p><div class="group">${b('removeSnapshot:' + id, '', 'Delete', 'primary') + b('snapshots', '', 'Back')}</div>`,
  );
A.removeSnapshot = async (id) =>
  showSaves((await snapshots('delete', { id })).list, 'Snapshot deleted.');
A.restoreSave = (id) =>
  modal(
    'Open this snapshot?',
    `<p>The saved conversation will replace your open board. Save any unfinished work first.</p><div class="group">${b('loadSnapshot:' + id, 'folder', 'Open snapshot', 'primary') + b('snapshots', '', 'Back')}</div>`,
  );
A.loadSnapshot = async (id) => {
  const { state: s } = await snapshots('load', { id });
  await apply(s.messages, s.decisions, s.roster, () => {
    meetingDate = s.date || localdate(new Date());
    title = s.title;
    draft = '';
    speaker = 'You';
    board = 'tasks';
    dlg.close();
  });
  if (!dlg.open) A.view('desk');
};

// Interactive results use the same artifacts as the last three notebooks.
let benchmark = null,
  audit = null,
  selectedTest = 'en',
  metricType = 'f1';
function experimentCard() {
  if (!benchmark || !audit) return '';
  const x = benchmark.models[selectedTest],
    ext = audit.external;
  return `<section class="panel plot finalPlots" id="finalPlots">
 <div><div class="row"><h2>Multilingual models</h2><div class="group">
 ${picker({ en: 'English', roman_urdu: 'Roman Urdu', check: 'Challenge' }, selectedTest, 'testSplit', 'Test language')}
 ${picker({ f1: 'Macro F1', accuracy: 'Accuracy' }, metricType, 'testMetric', 'Score')}</div></div>
 <p>First operation in ${benchmark.counts[selectedTest]} messages · five possible labels</p>
 <div class="modelRows">${Object.entries(x)
   .map(
     ([key, m], i) =>
       `<button data-do="confusion:${key}"><span>${esc(key)}</span><i><em style="--fill:${['#94a7bc', '#9e8cde', '#ffaf67', '#13977a'][i]};width:${m[metricType] * 100}%"></em></i><strong>${(100 * m[metricType]).toFixed(1)}%</strong></button>`,
   )
   .join('')}</div>
 <p>PlanTrace uses a roster and conversation history. The frozen encoders and character baseline see the current message only. Select a bar to inspect errors.</p></div>
 <div><div class="row"><h2>Unrelated questions</h2>${b('auditFacts', 'diagonal', '', 'slim plain', 'Open evaluation details')}</div>
 <p>External CLINC150 validation · English</p><div class="auditBlock"><strong>${ext.unchanged}<small> / ${ext.n}</small></strong><b>boards unchanged</b><p>${ext.asked} requests for clarification</p></div>
 ${b('auditFacts', 'flask', 'Explore the tests', 'slim soft')}</div></section>`;
}
function replot(label) {
  $('finalPlots').outerHTML = experimentCard();
  document.querySelector('[aria-label="' + label + '"]')?.focus({ preventScroll: true });
}
A.testSplit = (v) => {
  selectedTest = v;
  replot('Test language');
};
A.testMetric = (v) => {
  metricType = v;
  replot('Score');
};
A.confusion = (key) => {
  const names = ['Cancel', 'Create', 'None', 'Owner', 'Date'];
  const m = benchmark.models[selectedTest][key];
  modal(
    key +
      ' · ' +
      (selectedTest === 'en' ? 'English' : selectedTest === 'check' ? 'Challenge' : 'Roman Urdu'),
    `<p>Rows show the reference label. Columns show the prediction. Correct results run along the diagonal.</p>
 <div class="matrixWrap"><table class="opGrid"><thead><tr><th>Actual ↓</th>${names.map((v) => '<th>' + v + '</th>').join('')}</tr></thead>
 <tbody>${m.matrix.map((r, i) => '<tr><th>' + names[i] + '</th>' + r.map((v, j) => '<td class="' + (i === j ? 'goodCell' : v ? 'badCell' : '') + '">' + v + '</td>').join('') + '</tr>').join('')}</tbody></table></div>
 <p>Accuracy ${(m.accuracy * 100).toFixed(1)}% · Macro F1 ${m.f1.toFixed(3)}</p><p>These are scripted messages. Multiple events in one message have the same operation label.</p>${link('/messages.csv', 'Download per-message predictions')}`,
  );
};
A.auditFacts = () =>
  modal(
    'How reliable is the tracker?',
    `<div class="over">External negative controls</div><h2>${audit.external.unchanged} / ${audit.external.n} unchanged</h2><p>Each English question followed two existing tasks. We checked for accidental edits. This cannot measure how well the tracker detects real assignments.</p>
 <div class="box gap"><b>Example · ${esc(audit.outcomes[0].intent)}</b><p>${esc(audit.outcomes[0].question)}</p></div>
 <h3 class="gap">What happens when a component is removed?</h3>
 <p>Known transfer cases after repairs. A tied score here does not establish that a feature is unnecessary.</p>
 ${Object.entries(audit.ablation)
   .map(([k, v]) => meter(k, v, audit.transfer_n))
   .join('')}
 <h3 class="gap">Confidence check</h3><p>On the two language test sets the correctness Brier score changed from ${benchmark.brier.raw.toFixed(4)} to ${benchmark.brier.adjusted.toFixed(4)} after grouping first-pass predictions by development score. Lower is better.</p>
 <p>${audit.scenarios} of ${audit.scenario_n} scripted command checks passed. Independent human evaluation of this release remains open.</p>`,
  );
function inspector(d, e) {
  if (d !== D || !d.analysis) return '';
  const i = +e.turn_id.slice(1) - 1,
    a = d.analysis[i];
  if (!a) return '';
  const unsupported = /[\u0600-\u06ff]/.test(chat[i]?.text) || events(i).length !== 1;
  const bin = benchmark?.bins.find((x) => a.score >= x.low && a.score < x.high);
  const line = unsupported
    ? 'No reliability estimate for this script or a multi-event message.'
    : bin?.estimate
      ? `${bin.hit} of ${bin.n} development messages in this score range were classified correctly. Smoothed estimate ${(100 * bin.estimate).toFixed(1)}%.`
      : 'Insufficient development examples.';
  return `<section class="inspectTokens"><div class="over">Message analysis · ${a.words.length} tokens</div>
 <div class="tokenRow" dir="auto">${a.words.map((v, j) => `<span style="animation-delay:${Math.min(18, j) * 30}ms">${esc(v)}</span>`).join('')}</div>
 <b>First pass · ${esc(a.label)}</b><p>${line} This estimate applies to the raw message label only. Rules and task linking can change the final result.</p></section>`;
}
