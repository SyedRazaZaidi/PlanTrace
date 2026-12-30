'use strict';
let choices07={}, records07, report07, suite07='followup', metric07='strict', base07='07', filter07='fixed', cursor07=0;
const suites07={
 followup:['Follow-up','48 new endings on 12 task lists. Written after 07+ was frozen. Each list tests a handoff, a cancellation, a vague request and an unrelated message.'],
 varied:['Varied chats','48 scripted chats, including familiar titles. The train cancellation error on this set helped us design 07+.'],
 spelling:['Spelling','288 spelling checks introduced in Notebook 06. These guided development and measure whether the fixes still work.'],
 fresh:['New titles','96 targeted chats with lowercase task names. Version 05 struggled to create the tasks, so this test mostly measures title detection.'],
 roman_urdu:['Roman Urdu','144 earlier Roman Urdu cases. They share scenarios with English and informed 07+ repairs.'],
 en:['English','144 earlier English cases. They share scenarios with Roman Urdu and informed 07+ repairs.'],
 stress:['Stress tests','36 earlier language probes, including the indirect handoff that motivated version 07.'],
 check:['Original checks','84 earlier challenge cases, used to check that familiar examples still work.']
};
function syncLinks07(){
 if(!$('zip07'))return;
 hide('zip07',!available.includes('/PlanTrace-07.zip'));hide('back07',!available.includes('/backups'))
}
function replay07(c){
 const input=c.inp;
 version='plus';method='State';
 launch('',input.turns.map(t=>({speaker:input.speakers[t.speaker_id]||'',text:t.text})),Object.values(input.speakers),suites07[c.suite][0]+' · '+c.id)
}
function try07(){
 version='plus';method='State';
 launch('',toList([['Rida','Ali will submit the survey by Fri.'],['Ali','Sara will prepare the budget by Mon.'],['Sara','Woh wala kaam hata do.']]),['Rida','Ali','Sara'],'Which task should we cancel?')
}
function assist07(){
 let box=$('assist07');
 box.hidden=true;
 if(!['eight','plus','seven'].includes(version)||!pred)return;
 let ev=pred.events.filter(e=>+e.turn_id.slice(1)<=turn),edits=(pred.transformations||[]).filter(t=>+t.turn_id.slice(1)<=turn).flatMap(t=>t.edits),
 pending=ev.filter(e=>e.options&&!e.human&&!ev.some(b=>b.clarifies===e.turn_id&&b.resolution==='RESOLVED')),
 manual=ev.filter(e=>e.human),last=ev.filter(e=>['eight','plus'].includes(version)&&e.resolution==='RESOLVED'&&!e.human&&e.op!=='CREATE'&&e.turn_id===mid(turn));
 const line=(e,ask)=>'<div class="q7"><div><b>'+(ask?'Which task?':'Check this edit')+'</b> · '+esc(verbs[e.op])+' <span>“'+esc(e.raw)+'”</span></div><div class="set7">'+(ask?e.options.map(o=>'<button class="btn primary" data-review="'+e.event_id+'" data-answer="'+o.task_id+'">'+esc(o.title)+' · '+esc(o.owner||o.task_id)+'</button>').join(''):'')+'<button class="btn soft" data-review="'+e.event_id+'" data-answer="skip">'+(ask?'Keep both unchanged'.replace('both ',e.options.length===2?'both ':''):'Reject this edit')+'</button></div></div>';
 box.innerHTML=(edits.length?'<div class="norm7">'+ico('idea',17)+' Read as '+edits.slice(0,6).map(t=>'<span>'+esc(t.from)+' → <b>'+esc(t.to)+'</b></span>').join('')+(edits.length>6?' +'+(edits.length-6):'')+'</div>':'')+
 pending.map(e=>line(e,true)).join('')+last.map(e=>line(e,false)).join('')+(manual.length?'<div class="norm7">'+ico('review')+manual.length+' reviewer choice'+(manual.length===1?'':'s')+' applied in this chat only. <button id="reset07" class="textBtn">Undo all choices</button></div>':'');
 box.hidden=!box.innerHTML;
 all('[data-review]',box).forEach(b=>b.onclick=()=>{
   if(loading)return;
   const index=ev.findIndex(e=>e.event_id===b.dataset.review);
   for(const e of pred.events.slice(index))delete choices07[e.event_id];
   choices07[b.dataset.review]=b.dataset.answer;refresh(turn)
 });
 if($('reset07'))$('reset07').onclick=()=>{choices07={};refresh(turn)}
}
const rate7=(a,b)=>+(100*a/b).toFixed(1),signed7=n=>(n>0?'+':'')+n;
async function render07(){
 if(report07)return draw07();
 html('lab7','<p class="muted">Reading the saved model comparisons…</p>');
 try{
  const [a,b]=await Promise.all(['/metrics07.json','/cases07.json'].map(p=>fetch(p).then(r=>r.json())));
  report07=a;records07=b;draw07()
 }catch(e){html('lab7','<p>Could not load the saved scores.</p>'+btn('again7','restart','Retry'));$('again7').onclick=render07;console.error(e)}
}
function draw07(){
 const group=report07[suite07],prev=group[base07],current=group['07+'],n=current.n,m=metric07,delta=current[m]-prev[m];
 const pretty={'05':'Version 05','05 + spelling':'05 + spelling','07 no ranker':'07 without title model','07':'Version 07','07+':'Version 07+'};
 const bar=(key,label,a,n)=>'<div class="vrow7"><span>'+label+'</span><div><i class="'+key+'" style="width:'+100*a/n+'%"></i></div><b>'+a+'<small> / '+n+'</small></b></div>';
 const ring=(v,r,c)=>'<circle cx="117" cy="117" r="'+r+'" fill="none" stroke="#d6ffef20" stroke-width="14"/><circle class="arc7" cx="117" cy="117" r="'+r+'" stroke="'+c+'" pathLength="100" stroke-dasharray="'+100*v/n+' 100" stroke-linecap="'+(v?'round':'butt')+'" stroke-width="14" fill="none" transform="rotate(-90 117 117)"/>';
 const what=m==='strict'?'Correct chats':'Correct boards';
 html('lab7',
 '<div class="top7"><div><span class="tag7">PLANTRACE &nbsp; / &nbsp; NLP STUDIO</span><h1>Model lab</h1></div><div class="set7"><a class="btn soft" href="/07" target="_blank" rel="noopener">'+ico('book',17)+'Notebook 07'+ico('rise',14)+'</a><a id="zip07" class="btn primary" href="/PlanTrace-07.zip" download>'+ico('download',16)+'Download project 07</a></div></div>'+
 '<div class="hero7"><div class="mesh7">'+mesh()+'</div><div class="lead7"><div class="tag7"><i></i> VERSION 07+ &nbsp; / &nbsp; '+suites07[suite07][0].toUpperCase()+'</div><h2>From group chat<br>to a reliable task list<span>.</span></h2><p>Track who does what and when in English and Roman Urdu. Watch the tracker pause when two tasks fit the same message.</p><div class="set7">'+btn('try07','lab','Try a live chat','lime')+'<button class="btn plain7" id="walk07">Guided demo '+ico('arrow',16)+'</button></div></div>'+
 '<div class="meter7"><svg viewBox="0 0 234 234" role="img" aria-label="'+what+' '+current[m]+' of '+n+'">'+ring(current[m],103,'#cbf887')+ring(prev[m],80,'#abacf8')+'<text x="117" y="121" fill="white" text-anchor="middle" font-size="35" font-weight="700" letter-spacing="-1.5">'+rate7(current[m],n)+'%</text><text x="117" y="144" fill="#d3ebdc" text-anchor="middle" font-size="13">Version 07+</text></svg><div class="key7"><div>'+what+'</div><div><i></i>07+ <b>'+current[m]+' / '+n+'</b></div><div><i></i>'+base07+' <b>'+prev[m]+' / '+n+'</b></div><strong>'+signed7(delta)+' correct</strong></div></div></div>'+
 '<div class="controls7"><label>Test set<select id="suite07">'+opts(Object.fromEntries(Object.entries(suites07).map(([k,[v]])=>[k,v+' · '+report07[k]['07'].n])),suite07)+'</select></label><label>Compare 07+ with<select id="base07">'+opts({'07':'Version 07','05':'Version 05'},base07)+'</select></label><label>Count<select id="metric07">'+opts({strict:'Board + review',board:'Board only'},m)+'</select></label><div class="set7"><a class="btn soft" href="/decisions07.csv" download>'+ico('download',15)+'All scores</a><button id="print07" class="btn soft">Print report</button></div></div>'+
 '<p class="expl7">'+ico('info',17)+'<span>'+suites07[suite07][1]+' '+(m==='strict'?'A pass needs the right tasks and the right decision to ask for help, with no automatic edit when help is required.':'Only the final titles, owners, days and statuses count. The review decision is ignored.')+'</span></p>'+
 (suite07==='followup'&&base07==='07'&&m==='strict'?'<div class="note7"><span><b>+31.25 percentage points</b> · 95% paired bootstrap interval +20.8 to +43.8 points across 12 scripted task lists.</span><button id="miss07" class="textBtn">Inspect the one error '+ico('arrow',15)+'</button></div>':'')+
 '<div class="pair7"><article class="card7"><div class="tag7">01 &nbsp; / &nbsp; COMPARISON</div><h2>What improved?</h2><p>'+what+' out of '+n+' · same inputs for every version</p>'+
 Object.keys(pretty).sort((a,b)=>['05','05 + spelling','07 no ranker','07','07+'].indexOf(a)-['05','05 + spelling','07 no ranker','07','07+'].indexOf(b)).map(k=>bar(k==='07+'?'now7':k===base07?'then7':'',pretty[k],group[k][m],n)).join('')+
 '<details><summary>How the versions differ</summary><p>05 is the earlier tracker. Spelling adds common variants. The next row adds reference rules. Version 07 also learns task names from context. 07+ handles more indirect requests and ignores some travel updates.</p></details></article>'+
 '<article class="card7"><div class="tag7">02 &nbsp; / &nbsp; LANGUAGE</div><h2>English and Roman Urdu</h2><p>Earlier matched scenarios · separate from the test selector</p>'+
 ['en','roman_urdu'].map(key=>'<div class="lang7">'+suites07[key][0]+'</div>'+[base07,'07+'].map(k=>bar(k==='07+'?'now7':'then7','Version '+k,report07[key][k][m],144)).join('')).join('')+
 '<p class="small7">These examples helped refine 07+. The scores show how well the fixes work on familiar cases.</p></article></div>'+
 '<article class="card7 explore7"><div class="top7"><div><div class="tag7">03 &nbsp; / &nbsp; CASE EXPLORER</div><h2>See the actual decision</h2></div><div class="set7"><select id="filter07" aria-label="Filter cases"></select><button class="btn soft" id="backcase7" aria-label="Previous case">'+ico('left',16)+'</button><button class="btn soft" id="nextcase7" aria-label="Next case">'+ico('arrow',16)+'</button></div></div><div id="case7"></div></article>'+
 '<article class="card7"><div class="tag7">04 &nbsp; / &nbsp; REVIEW CHECK</div><h2>Did it know when to ask?</h2><p>Version 07+ · '+suites07[suite07][0]+' · measured before any human correction</p><div class="stats7">'+[[current.tp+' / '+current.ask,'Necessary reviews flagged'],[current.review-current.tp,'Unnecessary reviews'],[current.unsafe,'Edits when review was required'],[current.p95+' ms','95th percentile per chat']].map(([a,b])=>'<div><b>'+a+'</b>'+b+'</div>').join('')+'</div><p>Timing depends on the machine. All examples are scripted. A human evaluation is still needed.</p></article>'+
 '<div class="bottom7"><button id="history7">Earlier results ↗</button><a href="/07_PlanTrace.ipynb" download>Notebook 07 ↓</a><a href="/PlanTrace-07-Data.zip" download>Colab inputs ↓</a><a href="/06">Lab 06 ↗</a><a id="back07" href="/backups">Previous backup ↗</a></div>');
 syncLinks07();
 if($('miss07'))$('miss07').onclick=()=>{filter07='miss';cursor07=0;cases07();document.querySelector('.explore7').scrollIntoView({block:'start',behavior:motion.matches?'instant':'smooth'})};
 $('history7').onclick=()=>openTab('charts');$('try07').onclick=try07;$('walk07').onclick=()=>openTab('guide');$('print07').onclick=()=>window.print();
 $('suite07').onchange=e=>{suite07=e.target.value;reset7()};$('base07').onchange=e=>{base07=e.target.value;reset7()};
 $('metric07').onchange=e=>{metric07=e.target.value;reset7()};
 function reset7(){cursor07=0;filter07='fixed';draw07()}
 cases07()
}

function cases07(){
 const pass=(x,k)=>metric07==='strict'?x.predictions[k].correct:JSON.stringify(x.predictions[k].tasks.map(t=>[t[0].trim().toLowerCase(),...t.slice(1)]))===JSON.stringify(x.want.map(t=>[t[0].trim().toLowerCase(),...t.slice(1)]));
 const rows=records07.filter(x=>x.suite===suite07);
 const groups={fixed:rows.filter(x=>pass(x,'07+')&&!pass(x,base07)),miss:rows.filter(x=>!pass(x,'07+')),lost:rows.filter(x=>pass(x,base07)&&!pass(x,'07+')),ask:rows.filter(x=>x.ask),all:rows};
 const labels={fixed:'Improved',miss:'07+ errors',lost:'Regressions',ask:'Needs review',all:'All cases'};
 if(!groups[filter07].length)filter07='all';
 $('filter07').innerHTML=Object.keys(groups).map(k=>'<option value="'+k+'" '+(k===filter07?'selected':'')+(groups[k].length?'':' disabled')+'>'+labels[k]+' · '+groups[k].length+'</option>').join('');
 $('filter07').onchange=e=>{filter07=e.target.value;cursor07=0;cases07()};
 const list=groups[filter07],L=list.length;
 cursor07=(cursor07+L)%L;
 const x=list[cursor07];
 $('backcase7').disabled=$('nextcase7').disabled=L===1;
 $('backcase7').onclick=()=>{cursor07--;cases07()};$('nextcase7').onclick=()=>{cursor07++;cases07()};
 const task=t=>t.map((v,i)=>esc(i===2?days[v]||'No date':i===3?(v==='ACTIVE'?'Active':'Cancelled'):v||'Unassigned')).join(' · ');
 const row=(v,label,gold=false)=>'<div class="out7"><b>'+label+'</b>'+(gold?'':'<span class="'+(pass(x,v)?'pass7':'fail7')+'">'+(pass(x,v)?'Pass':'Miss')+'</span>')+
 '<div>'+((gold?x.want:x.predictions[v].tasks).map(t=>'<div>'+task(t)+'</div>').join('')||'No tasks')+'</div><small>'+((gold?x.ask:x.predictions[v].review)?'Ask for clarification':'No review')+(gold?'':x.predictions[v].reason?' · '+esc(x.predictions[v].reason):'')+'</small></div>';
 html('case7','<div class="caseGrid7"><div class="speakers7"><div class="tag7">CHAT '+(cursor07+1)+' OF '+L+' &nbsp; / &nbsp; '+esc(x.id)+'</div>'+x.inp.turns.map(t=>'<div class="'+(x.focus===t.turn_id?'active7':'')+'"><b>'+esc(x.inp.speakers[t.speaker_id]||'Unknown')+'</b> '+esc(t.text)+'</div>').join('')+btn('replay7','play','Replay in chat lab','primary')+'</div><div>'+row('','Expected',true)+row(base07,'Version '+base07)+row('07+','Version 07+')+'</div></div>');
 $('replay7').onclick=()=>replay07(x);animate($('case7'))
}
