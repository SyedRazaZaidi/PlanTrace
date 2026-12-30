'use strict';
const v8={page:'results',sample:0,skill:0,deck:[],result:null,token:'',played:[],index:0,human:null,percent:false};
const launch8=(inp,topic)=>{version='eight';method='State';launch('',inp.turns.map(t=>({speaker:inp.speakers[t.speaker_id],text:t.text})),Object.values(inp.speakers),topic)};
const dialogue8=['Sunday concert cancelled.','Cancel the Sunday task.','Woh wala kaam hata do.'];
const demo8=[['Keep both tasks','The concert is unrelated. A shared date alone is too little evidence.','Active'],['Cancel the sketch','Only one task is due on Sunday. The sender explicitly says “task”.','Cancelled'],['Ask which task','“Remove that task” could refer to either one. Wait for clarification.','Review']];
function replay8(){
 version='eight';method='State';launch('',toList([['Zara','Javeria will submit the rehearsal plan by Saturday.'],['Zara','Fahad will prepare the wardrobe sketch by Sunday.'],['Anas',dialogue8[v8.sample]]]),['Zara','Javeria','Fahad','Anas'],'A Sunday mix-up')
}
function sync08(){if($('zip8'))hide('zip8',!available.includes('/PlanTrace-08-Results.zip'));if($('backup8'))hide('backup8',!available.includes('/backups'))}
async function render08(){
 if(!v8.result){
  html('field8','<div class="card7">Opening the evaluation…</div>');
  try{
   const fetch8=async url=>{const res=await fetch(url);if(!res.ok)throw Error();return url.endsWith('txt')?res.text():res.json()};
   const [report,deck,token,ids,pilotResults]=await Promise.all(['/report08.json','/chats08.json','/study08.txt','/pilot08.json','/human08.json'].map(fetch8));
   const pilot=deck.filter(x=>ids.includes(x.id));
   if(pilot.length!==12||new Set(ids).size!==12||!token.startsWith('PT08-12-'))throw Error('Study mismatch');
   const saved=Object.fromEntries(Object.entries(pilotResults).map(([lang,r])=>[lang,{n:r.exact.n,agreed:r.agreed,exact:r.exact.kappa,action:r.action.kappa,low:r.low_confidence,old:r.matches.old,new:r.matches.new,disputed:r.disagreements}]));
   Object.assign(v8,{result:report,deck,token,pilot,saved})
  }catch{
    html('field8',btn('reload8','restart','Retry loading results'));$('reload8').onclick=render08;return
  }
 }
 html('field8','<div class="top7 upper8"><div><div class="tag7">AIDC 3063 &nbsp; / &nbsp; PLANTRACE &nbsp; / &nbsp; 08</div><h1>Validation studio</h1></div><div class="set7"><button id="formTop8" class="btn primary">'+ico('users',16)+'Review results</button><a href="/08" target="_blank" rel="noopener" class="btn soft">'+ico('book',17)+'Notebook 08 '+ico('rise',14)+'</a><a id="zip8" class="btn soft" href="/PlanTrace-08-Results.zip" download>'+ico('download',16)+'Download project 08</a></div></div>'+
 '<div class="scene8"><div class="mesh8">'+mesh()+'</div><div class="intro8"><div class="micro8"><i></i> INTERACTIVE DEMO</div><h2>One date.<br><em>Two meanings.</em></h2><p>Should a cancelled concert take a task off the board? Pick a message to see how the tracker uses the date.</p><button class="btn lime" id="replay8">'+ico('play',15)+'Open live replay</button><button class="btn more8" id="guided8">Guided demo '+ico('arrow',15)+'</button></div>'+
 '<div class="stage8"><div class="tog8">'+['News','Instruction','Ambiguous'].map((t,i)=>'<button data-scene8="'+i+'">'+t+'</button>').join('')+'</div><div id="motion8" aria-live="polite"></div></div></div>'+
 '<div class="switch8"><div class="tabs8">'+[['results','stats','Evidence'],['play','star','Challenge'],['human','users','Human review']].map(([id,icon,l])=>'<button data-page8="'+id+'">'+ico(icon,17)+l+'</button>').join('')+'</div><button class="textBtn" id="history8">Compare earlier models '+ico('arrow',16)+'</button></div>'+
 '<div id="body8"></div><div class="bottom7"><a href="/08_PlanTrace.ipynb" download>Notebook 08 ↓</a><a href="/PlanTrace-08-Data.zip" download>Colab inputs ↓</a><a href="/PlanTrace-08-Run.zip" download>Saved run ↓</a><a href="/backups" id="backup8">Previous backups ↗</a></div>');
 $('guided8').onclick=()=>openTab('guide');$('history8').onclick=()=>openTab('lab7');$('replay8').onclick=replay8;
 all('[data-scene8]').forEach(b=>b.onclick=()=>{v8.sample=+b.dataset.scene8;scene08()});
 all('[data-page8]').forEach(b=>b.onclick=()=>{v8.page=b.dataset.page8;inside8();document.querySelector('.switch8').scrollIntoView({behavior:motion.matches?'instant':'smooth',block:'start'})});
 $('formTop8').onclick=()=>document.querySelector('[data-page8="human"]').click();
 sync08();scene08();inside8()
}
function scene08(){
 const n=v8.sample,[head,text,state]=demo8[n];mark('scene8',String(n));
 html('motion8','<div class="msg8"><b>A</b><div><small>Anas &nbsp;·&nbsp; Team chat</small>'+dialogue8[n]+'</div><span aria-hidden="true">✦</span></div>'+
 '<svg viewBox="0 0 395 45" class="path8" aria-hidden="true"><path d="M80 0 V6 Q80 22 96 22 H290 Q307 22 307 38 V45" fill="none" stroke="#aff0ce" stroke-width="2" stroke-dasharray="5 6"/><circle r="4" fill="#cefa87"><animateMotion dur="2.8s" repeatCount="1" path="M80 0 V6 Q80 22 96 22 H290 Q307 22 307 38 V45"/></circle></svg>'+
 '<div class="tile8 flag8-'+n+'"><div class="task8"><div class="calendar8"><small>SUN</small>'+ico(n===2?'idea':n===1?'x':'board',21)+'</div><div><small>Fahad &nbsp;·&nbsp; Due Sunday</small><b>Wardrobe sketch</b></div><strong>'+state+'</strong></div><div class="why8"><b>'+head+'</b> '+text+'</div></div>');
 animate($('motion8'))
}
function inside8(){
 mark('page8',v8.page);const b=$('body8');b.innerHTML='';
 if(v8.page==='results')results8();else if(v8.page==='play')play8();else reviews8();animate(b)
}
function results8(){
 const d=v8.result,stories=d.new_chats.Both,source=Object.keys(d.components),ctrl=Object.entries(d.controls),sum=k=>ctrl.reduce((s,[name,r])=>s+r[k],0);
 html('body8','<div class="pair7"><article class="card7"><div class="tag7">01 &nbsp; / &nbsp; PUBLIC TEST DATA</div><h2>How well does it read a message?</h2><p>Pick a skill to see its mistakes. Each test uses its own labels.</p><div id="skills8">'+source.map((k,i)=>{
  const r=d.components[k];return '<button data-skill8="'+i+'"><span><b>'+['Roman Urdu · event detection','English · action type','Romanized Urdu · action type'][i]+'</b><small>'+['LORU-ED','MASSIVE','MASSIVE'][i]+' · '+r.n.toLocaleString()+' messages</small></span><strong>'+rate7(r.correct,r.n)+'%</strong><div><i style="width:'+r.correct/r.n*100+'%"></i></div></button>'
 }).join('')+'</div><p>Percent correct on each skill. The two action tests use a separate diagnostic classifier. Urdu commands were automatically romanized.</p></article>'+
 '<article class="card7"><div class="tag7">02 &nbsp; / &nbsp; ERROR EXPLORER</div><div id="matrix8"></div></article></div>'+
 '<article class="card7"><div class="top7"><div><div class="tag7">03 &nbsp; / &nbsp; CONTEXT TEST</div><h2>Can it leave background chatter alone?</h2></div><a href="/controls08.csv" class="btn soft" download>'+ico('download',15)+'Test log</a></div>'+
 '<p>We added each message to one of two task boards. The public datasets label events and intents. Their labels only suggest when the board should stay unchanged.</p><div class="stats7">'+[[sum('n').toLocaleString(),'Background messages'],[sum('old_ask')+' → '+sum('new_ask'),'Reviews · 07+ to 08'],[sum('old_edit')+' → '+sum('new_edit'),'Automatic edits · 07+ to 08'],[sum('new_quiet').toLocaleString(),'No intervention · 08']].map(([v,k])=>'<div><b>'+v+'</b>'+k+'</div>').join('')+'</div>'+
 '<div class="compare8"><div>'+ctrl.map(([k,v])=>'<div class="bar8"><span>'+k+'</span><div><i style="width:'+(100*v.new_quiet/v.n)+'%"></i></div><b>'+rate7(v.new_quiet,v.n)+'%</b></div>').join('')+'<p>Share with no edit or review in version 08</p></div><div class="warn8"><b>Where it still needs help</b><p>Both versions applied nine edits. Turn on message previews in Chat lab to check proposed changes before accepting them.</p>'+btn('guardDemo8','lab','Try preview mode')+'</div></div></article>'+
 '<article class="card7"><div class="top7"><div><div class="tag7">04 &nbsp; / &nbsp; SCRIPTED CHATS</div><h2>How did the full tracker change?</h2></div><select aria-label="Chat language" id="lang8">'+opts({'Both':'Both languages','English':'English','Roman Urdu':'Roman Urdu'},'Both')+'</select></div><div class="compare8"><div id="twins8"></div><div><b>What counts as a pass?</b><p>The final board must match and the tracker must ask for clarification at the right time. These 48 authored examples use 12 starting boards. Human review is a separate step.</p><button class="textBtn" id="playLink8">Play a round '+ico('arrow',15)+'</button></div></div></article>');
 $('guardDemo8').onclick=()=>{$('preview8').checked=true;v8.sample=0;replay8();$('message').value='Cancel the Sunday task.';$('message').focus()};
 $('playLink8').onclick=()=>document.querySelector('[data-page8=play]').click();
 $('lang8').onchange=()=>{const v=d.new_chats[$('lang8').value];html('twins8',['old','new'].map((k,i)=>'<div class="bar8"><span>PlanTrace '+(i?'08':'07+')+'</span><div><i style="background:'+(i?'var(--chart)':'#9186dc')+';width:'+100*v[k].strict/v[k].n+'%"></i></div><b>'+v[k].strict+' / '+v[k].n+'</b></div>').join('')+'<p>Correct task boards and review decisions</p>')};
 $('lang8').onchange();
 all('[data-skill8]').forEach(b=>b.onclick=()=>{v8.skill=+b.dataset.skill8;matrix8()});matrix8()
}
function matrix8(){
 mark('skill8',String(v8.skill));let k=Object.keys(v8.result.components)[v8.skill],d=v8.result.components[k],labels=v8.skill?['Set','Query','Remove']:['No event','Event'],n=labels.length;
 html('matrix8','<h2>'+k+'</h2><p>Rows show the source label. Columns show the prediction.</p><div class="mode8"><b>'+d.correct+' / '+d.n+' correct · F1 '+d.f1.toFixed(3)+'</b><button class="textBtn" id="unit8">Show '+(v8.percent?'counts':'row %')+'</button></div><div class="matrix8" style="--cols:'+n+'"><span></span>'+labels.map(x=>'<b>'+x+'</b>').join('')+d.matrix.map((row,i)=>'<b>'+labels[i]+'</b>'+row.map((v,j)=>'<button data-cell8="'+i+','+j+'" class="'+(i===j?'ok8':'')+'" aria-label="'+labels[i]+' predicted '+labels[j]+', '+v+'">'+(v8.percent?rate7(v,row.reduce((s,x)=>s+x,0))+'%':v)+'</button>').join('')).join('')+'</div><div class="caption8" id="cell8" role="status"></div>');
 const info=(i,j)=>html('cell8','<b>'+d.matrix[i][j]+' messages</b> · '+labels[i]+' → '+labels[j]+(i===j?' · Correct classification':' · Prediction error'));
 $('unit8').onclick=()=>{v8.percent=!v8.percent;matrix8()};
 all('[data-cell8]').forEach(b=>b.onfocus=b.onmouseenter=b.onclick=()=>info(...b.dataset.cell8.split(',')));
 const errors=d.matrix.flatMap((row,i)=>row.map((v,j)=>({v:v*(i!==j),i,j}))).sort((a,b)=>b.v-a.v);info(errors[0].i,errors[0].j)
}
function actions8(x){
 let [a,b]=x.titles;return {keep:'Keep both unchanged',ask:'Ask for clarification',drop1:'Cancel '+a,drop2:'Cancel '+b,move1:'Move the date of '+a,move2:'Move the date of '+b,give1:'Reassign '+a,give2:'Reassign '+b}
}
function messages8(x){
 return x.inp.turns.map((t,i)=>'<div class="'+(i===2?'active7':'')+'"><b>'+esc(t.speaker_id)+'</b>'+esc(t.text)+'</div>').join('')
}
function play8(){
 if(!v8.order)v8.order=Array.from({length:v8.deck.length},(_,i)=>i);
 if(v8.index<v8.played.length)v8.played.length=v8.index;
 const x=v8.deck[v8.order[v8.index]],names=actions8(x),score=v8.played.slice(0,v8.index).filter(Boolean).length;
 const end=v8.index>=6;
 html('body8','<article class="card7"><div class="top7"><div><div class="tag7">CLASSROOM CHALLENGE &nbsp; / &nbsp; PRACTICE ONLY</div><h2>'+(end?'Round complete':'What would you change?')+'</h2></div><div class="score8">'+ico('star',17)+score+' / 6 &nbsp; <span>'+Array.from({length:6},(_,i)=>'<i class="'+(i<v8.played.length?v8.played[i]?'win8':'lose8':'')+'"></i>').join('')+'</span></div></div>'+
 (end?'<div class="end8"><h2>'+score+' of 6 decisions matched the key.</h2><p>Each round draws from 48 scripted chats. These responses never count toward human evaluation.</p>'+btn('round8','restart','New round','primary')+'</div>':
 '<div class="caseGrid7"><div class="speakers7"><div class="tag7">'+(v8.index+1)+' OF 6 &nbsp; / &nbsp; '+x.lang.toUpperCase()+'</div>'+messages8(x)+'</div><div><div class="choices8">'+Object.entries(names).map(([k,n])=>'<button data-choice8="'+k+'">'+esc(n)+'</button>').join('')+'</div><div id="feedback8" aria-live="polite"><p>Choose the action for the last message. This is a practice game. Blind reviewers should use the separate offline form first.</p></div></div></div>')+'</article>');
 if(end){$('round8').onclick=()=>{v8.index=0;v8.played=[];for(let i=v8.order.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[v8.order[i],v8.order[j]]=[v8.order[j],v8.order[i]]}play8()};return}
 const choose=k=>{
  const good=k===x.action;v8.played.push(good);
  document.querySelector('.score8').innerHTML=ico('star',17)+v8.played.filter(Boolean).length+' / 6 &nbsp;<span>'+Array.from({length:6},(_,i)=>'<i class="'+(i<v8.played.length?v8.played[i]?'win8':'lose8':'')+'"></i>').join('')+'</span>';
  all('[data-choice8]').forEach(b=>{b.disabled=true;b.classList.toggle('right8',b.dataset.choice8===x.action);b.classList.toggle('wrong8',b.dataset.choice8===k&&!good)});
  html('feedback8','<div class="caption8"><b>'+(good?'Correct · ':'Expected · ')+esc(names[x.action])+'</b><br>PlanTrace 08 · '+esc(x.new.reason)+'</div><div class="set7">'+btn('continue8','arrow',v8.index===5?'See score':'Next chat','primary')+btn('live8','play','Replay')+'</div>');
  animate($('feedback8'));$('continue8').onclick=()=>{v8.index++;play8()};$('live8').onclick=()=>launch8(x.inp,'Challenge · '+x.lang);
 };
 all('[data-choice8]').forEach(b=>b.onclick=()=>choose(b.dataset.choice8))
}

function reviewPair8(docs){
 if(docs.length!==2)throw Error('Select two different completed exports.');
 const [a,b]=docs.map(d=>{
  if(d?.study!==v8.token||d.complete!==true||typeof d.alias!=='string'||!/^[a-zA-Z0-9_-]{2,24}$/.test(d.alias)||!Array.isArray(d.answers)||d.answers.length!==v8.pilot.length)throw Error('Use two completed 12-chat exports. Older 48-chat files and drafts cannot be used.');
  const values=new Map();
  for(let v of d.answers){
   if(!v||typeof v.choice!=='string'||!Object.hasOwn(actions8(v8.pilot[0]),v.choice)||!['high','low'].includes(v.confidence)||values.has(v.id)||!v8.pilot.some(x=>x.id===v.id))throw Error('Invalid or repeated item in the review.');
   values.set(v.id,v)
  }return {name:d.alias.toLowerCase(),values}
 });
 if(a.name===b.name)throw Error('The two reviewers must have distinct aliases.');
 const agree=(rows,action)=>{
  let left={},right={},same=0;
  for(const row of rows){const [u,v]=[row.a,row.b].map(t=>action?t.replace(/[12]$/,''):t);left[u]=(left[u]||0)+1;right[v]=(right[v]||0)+1;same+=u===v?1:0}
  const expected=Object.keys(left).reduce((s,c)=>s+left[c]*(right[c]||0),0)/rows.length**2;
  return expected===1?null:(same/rows.length-expected)/(1-expected)
 };
 let rows=v8.pilot.map(x=>({id:x.id,lang:x.lang,a:a.values.get(x.id).choice,b:b.values.get(x.id).choice,low:[a,b].some(doc=>doc.values.get(x.id).confidence==='low'),old:x.old.action,new:x.new.action}));
 return Object.fromEntries(['Both','English','Roman Urdu'].map(label=>{
  const group=rows.filter(t=>label==='Both'||label===t.lang),common=group.filter(t=>t.a===t.b);
  return [label,{n:group.length,agreed:common.length,exact:agree(group,false),action:agree(group,true),low:group.filter(t=>t.low).length,
   old:common.filter(t=>t.a===t.old).length,new:common.filter(t=>t.a===t.new).length,disputed:group.filter(t=>t.a!==t.b).map(t=>t.id)}]
 }))
}
function reviews8(){
 const current=v8.human||v8.saved;
 const original=!v8.human;
 const title=original?'Submitted pilot':'Local comparison';
 const savedLink=original?'<a class="btn primary" href="/PlanTrace-08-Review.pdf" download>'+ico('download',15)+'One-page PDF</a><a class="btn soft" href="/review-summary.csv" download>'+ico('download',15)+'Summary CSV</a>':'';
 html('body8','<article class="card7 studyCard"><div class="top7"><div><div class="tag7">08 &nbsp; / &nbsp; '+title.toUpperCase()+'</div><h2>Where did the reviews agree?</h2></div><div class="set7"><select id="hrLang8" aria-label="Reviewer subset">'+opts({'Both':'Both languages','English':'English','Roman Urdu':'Roman Urdu'},'Both')+'</select><button id="paper8" class="btn soft">Print report</button></div></div>'+
 '<div id="reviewStats8"></div><div class="set7 reportTools">'+savedLink+btn('saveAnalysis8','download','Summary JSON')+(original?'':btn('clearReview8','x','Restore saved pilot'))+'</div></article>'+
 '<div class="pair7"><article class="card7"><div class="tag7">COLLECT RESPONSES</div><h2>Run another blind review</h2><p>Give only the blank form to two bilingual volunteers. Each reader should work independently on the same 12 conversations without seeing model outputs or the saved findings.</p><div class="set7 reportTools"><a class="btn primary" href="/Review-08-12.html" download>'+ico('download',15)+'Download review form</a><a class="btn soft" href="/PlanTrace-Review-12.zip" download>Form ZIP ↓</a></div></article>'+
 '<article class="card7"><div class="tag7">OPTIONAL &nbsp; / &nbsp; LOCAL ONLY</div><h2>Compare a new pair</h2><p>Files stay in this browser. A local comparison leaves the saved pilot unchanged.</p><label class="drop8">'+ico('folder',23)+'<b>Select two completed JSON files</b><input type="file" multiple id="reviews8" accept=".json"></label><div id="reviewInfo8" role="status"></div></article></div>');
 $('hrLang8').onchange=()=>{
   const lang=$('hrLang8').value,r=current[lang],fmt=t=>t===null?'Undefined':t.toFixed(3),pct=(a,n)=>n?rate7(a,n)+'%':'—';
   const win=(n,name)=>'<div class="prMeter"><b>'+name+'</b><div class="prTrack"><i style="width:'+(r.agreed?100*n/r.agreed:0)+'%"></i></div><strong>'+(r.agreed?n+' / '+r.agreed:'—')+'</strong></div>';
   const bars=Array.from({length:r.n},(_,i)=>'<i class="'+(i<r.agreed?'yes':'no')+'"></i>').join('');
   const disputed=r.disputed.map(id=>v8.pilot.find(x=>x.id===id)).filter(Boolean);
   const example=original&&lang!=='English'?'<div class="prExample"><b>Why the Friday task matters</b><p>“Jumma wala kaam hata do” means “Remove the Friday task.” Both responses chose the room map. The ticket design was also due Friday. Both versions asked for clarification, matching the scripted key but differing from the shared judgment.</p></div>':'';
   const caption=original?'All four disputed chats in the overall pilot had at least one unsure rating. The eight agreed chats had none.':'Disputed chats are excluded before comparing model decisions.';
   html('reviewStats8','<p>'+esc(lang==='Both'?'Both languages':lang)+' · '+r.n+' conversations · '+(2*r.n)+' judgments</p>'+
   '<div class="reviewGrid"><div class="prSide"><span>Exact agreement</span><strong>'+pct(r.agreed,r.n)+'</strong><div class="prBlocks">'+bars+'</div><div class="prLegend"><span>'+r.agreed+' agreed</span><span>'+r.disputed.length+' disputed</span></div></div>'+
   '<div class="prSide"><span>Model matches on shared decisions</span>'+win(r.old,'07+')+win(r.new,'08')+'<p>'+(r.agreed?(r.old===r.new?'Both versions matched '+pct(r.old,r.agreed)+' of shared decisions.':'07+ matched '+pct(r.old,r.agreed)+' and 08 matched '+pct(r.new,r.agreed)+'.')+' This checks the action and target only.':'No shared decisions to score.')+'</p></div></div>'+
   '<div class="stats7">'+[[r.agreed+' / '+r.n,'Same action and target'],[fmt(r.exact),'Cohen’s κ · action + target'],[fmt(r.action),'Cohen’s κ · action only'],[r.low,'Chats with an unsure rating']].map(([a,b])=>'<div><b>'+a+'</b>'+b+'</div>').join('')+'</div>'+
   '<p>κ adjusts for agreement expected by chance. This small pilot uses scripted chats. The files cannot confirm independent completion.</p>'+example+
   '<details id="disputed8"><summary>'+r.disputed.length+' disputed chats excluded from model scoring</summary><p>'+caption+'</p><div class="prCases">'+disputed.map(x=>'<div class="prOne"><small>'+esc(x.lang)+' · '+esc(x.id)+'</small><b>'+esc(x.inp.turns[2].text)+'</b><span>'+esc(x.inp.turns[0].text)+' '+esc(x.inp.turns[1].text)+'</span></div>').join('')+'</div></details>');
 };
 $('hrLang8').onchange();
 $('paper8').onclick=()=>{const details=$('disputed8'),prev=details.open;details.open=true;document.body.classList.add('printReviewer');try{window.print()}finally{document.body.classList.remove('printReviewer');details.open=prev}};
 $('saveAnalysis8').onclick=()=>download('PlanTrace-08-12-agreement.json',JSON.stringify({study:v8.token,source:title,distinctChats:12,responseFiles:2,summary:current},null,2));
 if($('clearReview8'))$('clearReview8').onclick=()=>{v8.human=null;reviews8()};
 $('reviews8').onchange=async e=>{
  try{
   const files=[...e.target.files];
   if(files.length!==2||files.some(f=>f.size>200000))throw Error('Choose two completed review files below 200 KB each.');
   const reviewed=reviewPair8(await Promise.all(files.map(async f=>JSON.parse(await f.text()))));
   v8.human=reviewed;reviews8();document.querySelector('.studyCard').scrollIntoView({block:'start'});
  }catch(e){$('reviewInfo8').textContent=e instanceof SyntaxError?'Invalid JSON. Use the files from the review form.':e.message}
 }
}

async function preview08(base,msg,accept){
 const cutoff=base.length+1;
 const id=++v8.pending;
 popup('Preview a message','<p id="pending8">Checking the proposed changes…</p>');
 try{
 const resp=await fetch('/predict',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({version:'eight',method,roster:people,messages:[...base,msg],decisions:Object.fromEntries(Object.entries(choices07).filter(([key])=>+key.slice(1,3)<cutoff))})});
 if(!resp.ok)throw Error();
 const p=await resp.json();
 if(id!==v8.pending||!$('pending8')||!$('dialog').open)return;
 const change=p.events.filter(e=>e.turn_id===mid(cutoff));
 html('content','<p>'+esc(msg.text)+'</p>'+change.map(e=>'<div class="caption8"><b>'+esc(verbs[e.op])+' · '+esc(e.resolution==='RESOLVED'?'Proposed':statusLabel[e.resolution])+'</b><br>'+esc(e.reason)+'</div>').join('')+'<h3>Board if accepted</h3>'+p.tasks.map(t=>'<div class="proposal8">'+esc([t.title,t.owner||'Unassigned',days[t.deadline]||'No date',t.status].join(' · '))+'</div>').join('')+'<div class="set7">'+btn('accept8','arrow','Apply message','primary')+btn('decline8','x','Keep current board')+'</div>');
 $('accept8').onclick=accept;$('decline8').onclick=()=>{shut();$('message').focus();toast('Board unchanged. The message is still a draft.')}
 }catch{if($('pending8'))$('pending8').textContent='Preview unavailable. The board has not changed.'}
}
v8.pending=0;
