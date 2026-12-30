'use strict';
const $=n=>document.getElementById(n),all=(n,parent=document)=>Array.from(parent.querySelectorAll(n)),html=(n,v)=>$(n).innerHTML=v,hide=(n,v=true)=>$(n).hidden=v;
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sampleNames=Object.fromEntries(Object.entries(window.EXPERIMENT.catalog).map(([k,v])=>[k,v.title]));
const colors=['#c9f788','#b5c1fa','#ffb58b','#79daba','#f3abca','#7bcbf4','#ffda83'];
const offline=Boolean(window.REPLAYS), {samples,study}=window.EXPERIMENT;
const days={MON:'Monday',TUE:'Tuesday',WED:'Wednesday',THU:'Thursday',FRI:'Friday',SAT:'Saturday',SUN:'Sunday'};
const verbs={CREATE:'New task',CANCEL:'Cancel',REASSIGN:'Reassign',SET_DEADLINE:'Deadline',NONE:'No change'};
const statusLabel={RESOLVED:'Applied',UNRESOLVED:'Needs review',IGNORED:'No change'};
const models={eight:'PlanTrace 08',plus:'PlanTrace 07+',seven:'PlanTrace 07',latest:'PlanTrace 05',updated:'PlanTrace 04',first:'PlanTrace 03'};
const methods={State:'Current board',Text:'Text matching',Recency:'Title or latest'};
const mid=i=>'m'+String(i).padStart(2,'0'),mark=(attr,key)=>all('[data-'+attr+']').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset[attr]===key)));
const btn=(id,icon,title,cl='soft')=>'<button class="btn '+cl+'" id="'+id+'">'+ico(icon,16)+title+'</button>';
const cap=s=>s?s[0].toUpperCase()+s.slice(1):'';
const toList=a=>a.map(([speaker,text])=>({speaker,text}));
const opts=(o,key)=>Object.entries(o).map(([v,t])=>'<option value="'+esc(v)+'" '+(v===key?'selected':'')+'>'+esc(t)+'</option>').join('');
let scene='kickoff',title='',messages=[],people=[],turn=0,selected=0,pred=null,board=[],oldBoard=[],version='eight',method='State',view='cards',playing=false,timer=0,request=0,tab='lab',available=[],toastId=0,backup=null,comparing=0,loading=false;
const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
function toast(text){$('toast').textContent=text;hide('toast',false);clearTimeout(toastId);toastId=setTimeout(()=>hide('toast'),3700)}
function popup(name,body,wide=false){
 stopWalk();
 stop();$('dialogTitle').textContent=name;html('content',body);$('dialog').classList.toggle('wide',wide);
 if(!$('dialog').open)$('dialog').showModal();$('content').scrollTop=0;
}
function shut(){comparing++;challengeToken++;$('dialog').close()}
function avatar(name,sz=''){return '<span aria-hidden="true" class="avatar a'+Math.max(0,people.indexOf(name)%6)+' '+sz+'">'+esc(name?.slice(0,1).toUpperCase()||'?')+'</span>'}
function connected(ok){
 $('online').classList.toggle('bad',!ok);html('online','<em></em>'+(offline?'Offline replay':ok?'Engine online':'Disconnected'));
}
function mesh(side=false){
 const lines=Array.from({length:26},(_,i)=>{
 const x=i/25;
 const d=side?'M-5 '+(10+110*x)+' C80 '+(150-120*x)+',145 '+(20+150*x)+',245 '+(48*x):'M-15 '+(190+54*x)+' C84 '+(60-100*x)+',196 '+(339-90*x)+',325 '+(127+67*x)+' S465 '+(19+151*x)+',568 '+(109-78*x);
 return '<path d="'+d+'" fill="none" stroke="'+(i%6===0?'#aeffbc':'#74e1b5')+'" stroke-width=".8" opacity="'+(side?.32:.23)+'"/>'+(i%8===0?'<path class="drift" style="animation-delay:-'+(i*.3)+'s" d="'+d+'" stroke="#b5efa1" stroke-width="1.3" stroke-dasharray="9 800" fill="none" opacity=".75"/>':'');
 }).join('');
 return '<svg viewBox="0 0 '+(side?'240 142':'545 218')+'" preserveAspectRatio="none" aria-hidden="true">'+lines+'</svg>';
}
function animate(n,cls='arrive'){n.classList.remove(cls);void n.offsetWidth;n.classList.add(cls)}
function openTab(key){
 stopWalk();stop();closeRail();tab=key;markCurrent(key);
 if(key==='lab'&&!messages.length){preset('kickoff');return}
 for(const b of all('[data-tab]')){const on=b.dataset.tab===key;b.setAttribute('aria-current',on?'page':'false');hide(b.dataset.tab,!on);if(on){$('where').textContent=b.textContent;document.title='PlanTrace · '+b.textContent}}
 if(key==='guide'){if(!walkRun)loadGuide(story,step);else renderWalk(false)}
 if(key==='field8')render08();if(key==='lab7')render07();if(key==='library')library();if(key==='charts'){summaryResults()}if(key==='files')renderFiles();if(key==='study')reviewPage();
 if(key==='lab'&&pred)show(false);
 animate($(key));window.scrollTo(0,0)
}
function closeRail(){document.body.classList.remove('menuOpen');hide('shade');$('rail').inert=true;$('hamb').setAttribute('aria-expanded','false')}
function theme(dark){document.documentElement.dataset.theme=dark?'dark':'light';html('theme',ico(dark?'sun':'moon'));$('theme').setAttribute('aria-pressed',String(dark));try{localStorage.setItem('plantrace-theme',dark?'dark':'light')}catch{}}
function present(){
 const on=document.body.classList.toggle('presenting');
 html('present',ico('wide',16)+'<span>'+(on?'Exit presentation':'Present')+'</span>');$('present').setAttribute('aria-pressed',String(on));closeRail();if(on){toast(tab==='guide'||tab==='lab'?'Use the arrow keys to step through messages. Esc exits.':'Press Esc to leave presentation mode.')}else if(tab==='guide')clearTrails()
}
function getTurn(n){return pred.events.filter(e=>e.turn_id===mid(n))}
function stateAt(data,n){
 const map=new Map();
 for(const e of data.events){
   if(+e.turn_id.slice(1)>n||e.resolution!=='RESOLVED')continue;
   let key=e.target_task_id,ref={turn_id:e.turn_id,span:e.span},a=map.get(key);
   if(e.op==='CREATE'){
     a={task_id:key,...e.value,status:'ACTIVE',evidence:{}};map.set(key,a);
     for(const k of ['title','owner','deadline','status'])if(a[k]!=null)a.evidence[k]=ref;
   }else if(a){
     const vals=e.op==='CANCEL'?{status:'CANCELLED'}:e.value;
     for(const [k,v] of Object.entries(vals)){a[k]=v;a.evidence[k]=ref}
   }
 }
 return [...map.values()]
}
async function infer(v=version,m=method){
 if(offline){
  const hit=window.REPLAYS[scene+'/'+v+'/'+m];
  if(!hit)throw Error('This example requires the live Python app.');return hit;
 }
 const r=await fetch('/predict',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({roster:people,messages,version:v,method:m,decisions:v===version&&m===method?choices07:{}})});
 if(!r.ok)throw Error(r.status===400?'Check the roster and message length.':'The tracker is unavailable.');return r.json()
}
async function refresh(pos=messages.length){
 stop();const id=++request;loading=true;$('lab').classList.add('loading');$('lab').setAttribute('aria-busy','true');
 try{
 const data=await infer();if(id!==request)return;
 pred=data;connected(true);turn=0;go(pos,false);
 }catch(e){if(id===request){pred=null;connected(false);$('topic').textContent=title;html('board','<div class="empty">Failed to load predictions.</div>');html('trace','');html('feed',btn('retry','restart','Retry analysis'));$('retry').onclick=()=>refresh(pos);html('pending','');toast(e.message)}}
 finally{if(id===request){loading=false;$('lab').classList.remove('loading');$('lab').removeAttribute('aria-busy')}}
}
function launch(k,chats,roster,topic,keep=false){
 if(!keep)choices07={}; hide("assist07");
 if(!k&&!offline&&messages.length)backup={scene,messages:messages.slice(),people:people.slice(),title};
 pred=null;delete $('pathNav').dataset.k;scene=k;title=topic;people=[...roster];messages=chats;mark('sample',k);
 $('person').innerHTML=people.map(p=>'<option>'+esc(p)+'</option>').join('');setSpeaker();$('message').value='';openTab('lab');return refresh()
}
function preset(k){const [p,c]=samples[k];return launch(k,toList(c),p,sampleNames[k])}
function setSpeaker(){html('avatar',avatar($('person').value,'sm'));$('person').title='Send as '+$('person').value}
function stop(){playing=false;clearTimeout(timer);player()}
function player(){
 html('play',ico(playing?'pause':'play',18));$('play').setAttribute('aria-label',playing?'Pause':'Play conversation');
 $('play').title=(playing?'Pause':turn===messages.length?'Replay':'Play')+' (Space)';
 $('prev').disabled=turn<=1;$('next').disabled=turn>=messages.length;
}
function run(){
 if(!pred||messages.length<2)return;
 if(playing)return stop();if(turn>=messages.length)go(1,false);
 playing=true;player();
 function advance(){if(!playing)return;if(turn<messages.length)go(turn+1,false);
 if(turn>=messages.length)stop();else timer=setTimeout(advance,2450/Number($('speed').value))}
 timer=setTimeout(advance,2450/Number($('speed').value));
}
function go(n,pause=true){
 if(!pred||!Number.isFinite(n))return;if(pause)stop();
 let prior=turn;turn=Math.max(1,Math.min(messages.length,n));selected=turn;board=stateAt(pred,turn);oldBoard=stateAt(pred,turn-1);
 show(prior!==turn);
}
function stamp(e){
 if(!e)return '';
 let type=e.resolution==='UNRESOLVED'?'review':({CREATE:'create',SET_DEADLINE:'deadline',CANCEL:'cancel',REASSIGN:'reassign',NONE:'none'})[e.op];
 return '<span class="tag tag-'+type+'">'+(type==='review'?'Review':verbs[e.op])+'</span>'
}
function focus(n){
 if(n>turn){go(n);return}
 selected=n;const el=$('feed').children[n-1];all('.line').forEach((x,i)=>{x.classList.toggle('chosen',i===n-1);x.setAttribute('aria-pressed',String(i===n-1))});
 if(el){const box=$('feed'),r=el.getBoundingClientRect(),f=box.getBoundingClientRect();if(r.bottom>f.bottom||r.top<f.top)box.scrollTo({top:box.scrollTop+r.top-f.top-10,behavior:motion.matches?'instant':'smooth'})}
 trace()
}
function show(anim=true){
 if(!pred)return;
 $('topic').textContent=title;
 if($('pathNav').dataset.k!==scene){$('pathNav').dataset.k=scene;renderGuide()}
 html('summary','<span>'+ico('lab',15)+messages.length+' messages</span><span>'+ico('users',15)+people.length+' participants</span><span>'+(scene?languages[catalog[scene].lang]:'Custom chat')+'</span>');
 $('lab').classList.toggle('extended',messages.length>6||board.length>3);
 const prev=$('feed').scrollTop;
 html('feed',messages.map(({speaker,text},i)=>{
 const events=i>=turn?[]:getTurn(i+1);const labels=events.filter(e=>e.op!=='NONE');const e=labels[0]||events[0];
 return '<button class="line '+(i>=turn?'future':'')+'" data-msg="'+(i+1)+'">'+avatar(speaker)+'<span class="bubble"><span class="lineHead"><b>'+esc(speaker)+'</b>'+stamp(e)+(labels.length>1?'<small class="extra">+'+(labels.length-1)+'</small>':'')+'<small>'+mid(i+1).toUpperCase()+'</small></span>'+esc(text)+'</span></button>'
 }).join(''));$('feed').scrollTop=prev;
 all('[data-msg]').forEach(b=>b.onclick=()=>{stop();focus(+b.dataset.msg)});
 renderBoard(anim);focus(selected);player();assist07();hide('guard8',version!=='eight');$('to8').onclick=()=>openTab('field8');
 const deltaRow=$('board').querySelector('.changedRow');
 if(deltaRow&&$('board').scrollHeight>$('board').clientHeight){
 const bx=$('board'),top=deltaRow.getBoundingClientRect().top-bx.getBoundingClientRect().top;
 if(top<0||top+deltaRow.offsetHeight>bx.clientHeight)bx.scrollTop+=top-(bx.clientHeight-deltaRow.offsetHeight)/2
 }
 const n=messages.length;$('play').disabled=n<=1;$('range').max=n;$('range').value=turn;$('range').disabled=n<2;
 const pct=i=>(n<=1?100:i*100/(n-1))+'%';
 if($('markers').children.length!==n)html('markers',messages.map((_,i)=>'<b style="left:'+pct(i)+'"></b>').join(''));
 $('markers').style.setProperty('--done',pct(turn-1));
 [...$('markers').children].forEach((b,i)=>{b.className=i===turn-1?'now':i<turn?'past':'';b.hidden=n>22&&i!==turn-1});
 $('progress').textContent=turn+' / '+n;$('model').textContent=models[version]+(method==='State'?'':' · '+method);
 html('note',ico('info',14)+'<span>Click a task to trace its history. Select a message to see its effect.</span>'+(backup&&!scene?'<button class="textBtn" id="undo">Undo edit</button>':''));
 if($('undo'))$('undo').onclick=()=>{const b=backup;backup=null;launch(b.scene,b.messages,b.people,b.title);backup=null};
}
function iconFor(t){
 const k=/slide|deck/i.test(t)?['slides',1]:/video|clip|audio/i.test(t)?['video',2]:/poster|map|illustrat/i.test(t)?['poster',3]:['doc',0];
 return '<span class="tile a'+k[1]+'">'+ico(k[0],21)+'</span>'
}
function activeReviews(){
 const items=pred.events.filter(e=>Number(e.turn_id.slice(1))<=turn);
 return items.filter(e=>e.resolution==='UNRESOLVED'&&!items.some(f=>f.clarifies===e.turn_id&&f.resolution==='RESOLVED'))
}
function renderBoard(anim=false){
 $('count').textContent=board.length;mark('view',view);
 const changed=(t,k)=>t.evidence[k]?.turn_id===mid(turn);
 const field=(t,k,display)=>'<button class="'+(k==='deadline'?'due ':'')+(changed(t,k)?'changed':'')+'" '+(t.evidence[k]?'data-source="'+t.evidence[k].turn_id.slice(1)+'" title="Show source message"':'data-task="'+t.task_id+'"')+'>'+display+'</button>';
 if(!board.length)html('board','<div class="empty">No tasks yet. Try a name, a task title and a weekday.</div>');
 else if(view==='cards')html('board',board.map(t=>{
 const closed=t.status==='CANCELLED';
 return '<div class="task '+(closed?'cancelled ':'')+(anim&&Object.keys(t.evidence).some(k=>changed(t,k))?'changedRow':'')+'">'+iconFor(t.title)+'<div class="taskInfo"><button class="taskTitle" data-task="'+t.task_id+'">'+esc(t.title)+'</button><div class="meta">'+field(t,'owner',avatar(t.owner,'tiny')+esc(t.owner||'Unassigned'))+field(t,'deadline',ico('date',14)+esc(days[t.deadline]||'No date'))+'</div></div><button class="status" data-task="'+t.task_id+'">'+(closed?'Cancelled':'Active')+'</button><button class="icon" data-task="'+t.task_id+'" aria-label="History of '+esc(t.title)+'">'+ico('right')+'</button></div>'
 }).join(''));
 else html('board',[...Object.keys(days),null].map(d=>{
 const a=board.filter(t=>(t.deadline||null)===d);return !a.length?'':'<div class="day"><strong>'+esc(days[d]||'No date')+'</strong><div>'+a.map(t=>'<button data-task="'+t.task_id+'">'+avatar(t.owner,'tiny')+esc(cap(t.title))+(t.status==='CANCELLED'?' (cancelled)':'')+'</button>').join('')+'</div></div>'
 }).join(''));
 all('[data-task]',$('board')).forEach(b=>b.onclick=()=>historyOf(b.dataset.task));all('[data-source]',$('board')).forEach(b=>b.onclick=()=>{stop();focus(+b.dataset.source)});
 const open=activeReviews();html('pending',open.length?'<button class="reviewAlert" id="reviewNow">'+ico('warn')+open.length+' pending '+(open.length===1?'decision':'decisions')+ico('right')+'</button>':'');
 if(open.length)$('reviewNow').onclick=()=>{stop();focus(+open.at(-1).turn_id.slice(1));inspect()};
}
function trace(){
 const ev=getTurn(selected), edits=ev.filter(e=>e.op!=='NONE'),e=edits[0]||ev[0];
 const tasks=stateAt(pred,selected),before=stateAt(pred,selected-1);
 if(!e){html('trace','No action detected');return}
 const entry=tasks.find(t=>t.task_id===e.target_task_id),old=before.find(t=>t.task_id===e.target_task_id);
 let name=entry?cap(entry.title):e.resolution==='UNRESOLVED'?'Needs clarification':'Board unchanged';
 const update=ev=>{
   const t=tasks.find(t=>t.task_id===ev.target_task_id),v=ev.value;
   return ev.resolution==='UNRESOLVED'?'Review needed':ev.op==='CREATE'?cap(v.title):ev.op==='CANCEL'?'Cancelled':ev.op==='SET_DEADLINE'?days[v.deadline]:ev.op==='REASSIGN'?v.owner:'No change'
 };
 const a=({SET_DEADLINE:days[old?.deadline]||'Undated',REASSIGN:old?.owner||'Unassigned',CREATE:'',CANCEL:'Active'})[e.op];
 const group=edits.length>1;
 const groupLabel=t=>{const which=tasks.find(x=>x.task_id===t.target_task_id);return which&&t.op!=='CREATE'?cap(which.title):verbs[t.op]};
 const change=group?'<div class="multi">'+edits.map(t=>'<div>'+esc(groupLabel(t))+ico('arrow',16)+'<b>'+esc(update(t))+'</b></div>').join('')+'</div>':'<div class="delta">'+(a&&entry?'<span>'+esc(a)+'</span>'+ico('arrow',29):'')+'<strong>'+esc(update(e))+'</strong></div>';

 html('trace','<div class="traceLabel"><b>'+esc(group?edits.length+' actions':e.op==='CREATE'?'Task added':name)+'</b><span>·</span>'+esc(group?'Same message':e.op==='SET_DEADLINE'&&entry?'Deadline updated':e.op==='REASSIGN'&&entry?'Owner changed':e.op==='CANCEL'&&entry?'Task cancelled':e.resolution==='UNRESOLVED'?'Check the request':e.op==='NONE'?'No confirmed edit':e.reason)+'</div>'+change+
 '<div class="traceFoot">'+ico('trace',14)+esc(reasonLine(e,group))+'<span class="tail">Message '+String(selected).padStart(2,'0')+'</span></div>');
 animate($('trace'),'traceIn')
}

function historyOf(id){
 const t=board.find(t=>t.task_id===id);if(!t)return;
 const history=pred.events.filter(e=>e.target_task_id===id&&e.resolution==='RESOLVED'&&+e.turn_id.slice(1)<=turn);
 popup(cap(t.title),' <p class="muted">Select a source to highlight it in the conversation.</p><div class="sources">'+['title','owner','deadline','status'].map(k=>{
 const ref=t.evidence[k];return '<button '+(ref?'data-hit="'+ref.turn_id.slice(1)+'"':'disabled')+'><span>'+cap(k)+'</span><b>'+esc((k==='deadline'?days[t[k]]:t[k])||'Unknown')+'</b><small>'+(ref?ref.turn_id.toUpperCase():'—')+'</small></button>'}).join('')+'</div><h3>Task history</h3>'+history.map(e=>'<button class="historyLink" data-hit="'+e.turn_id.slice(1)+'"><span>'+stamp(e)+'<b>'+esc(e.raw)+'</b></span>'+ico('right')+'</button>').join(''));
 all('[data-hit]').forEach(a=>a.onclick=()=>{shut();focus(+a.dataset.hit)})
}
function inspect(){
 const events=getTurn(selected),t=stateAt(pred,selected);
 popup('Decision details · '+mid(selected).toUpperCase(),events.map(e=>{
 const candidates=Object.entries(e.scores||{}).sort((a,b)=>b[1]-a[1]);
 return '<div class="detail">'+stamp(e)+'<blockquote>“'+esc(e.raw)+'”</blockquote><p><b>'+esc(e.reason)+'</b> · '+esc(statusLabel[e.resolution])+(e.clarifies?' after '+e.clarifies.toUpperCase():'')+'</p><p class="muted">Classifier suggested '+esc(verbs[e.classifier].toLowerCase())+' ('+(100*e.score).toFixed(1)+'%) before rules. Source characters '+(e.span[0]+1)+'–'+e.span[1]+'.</p>'+
 (candidates.length?'<h3>Candidate link scores</h3>'+candidates.map(([k,x])=>'<div class="rating"><span>'+esc(cap(t.find(y=>y.task_id===k)?.title||k))+'</span><div><b style="width:'+x*100+'%"></b></div><strong>'+x.toFixed(3)+'</strong></div>').join('')+'<p class="muted micro">These scores rank tasks. They are not calibrated probabilities. An explicit title or a safety rule can override the ranking.</p>':'')+'</div>'}).join('')+
 (activeReviews().some(e=>+e.turn_id.slice(1)===selected)&&turn===messages.length&&!offline&&board.some(t=>t.status==='ACTIVE')?'<h3>Clarify the task</h3><p class="muted">Choose a task to draft a follow-up message. Check it before sending.</p><div class="row wrap">'+board.filter(t=>t.status==='ACTIVE').map(t=>'<button class="btn soft" data-clarify="'+esc(t.title)+'">'+esc(cap(t.title))+'</button>').join('')+'</div>':''));
 all('[data-clarify]').forEach(b=>b.onclick=()=>{shut();$('message').value='I meant the '+b.dataset.clarify+'.';$('message').focus()})
}
function snapshot(b){
 return b.map(t=>'<div class="snap">'+iconFor(t.title)+'<span><b>'+esc(cap(t.title))+'</b><small>'+esc(t.owner||'Unassigned')+' · '+esc(days[t.deadline]||'Undated')+' · '+esc(t.status.toLowerCase())+'</small></span></div>').join('')||'<p class="muted">No tasks detected.</p>'
}
function compare(){
 if(!pred)return;
 const alt=version==='eight'?'plus':version==='latest'?'updated':'latest';
 popup('Compare trackers','<p>'+(Object.keys(choices07).length?'Your side includes reviewer choices. ':'')+'Same messages through turn '+turn+'. The left side uses your current settings. Change the right side to test an alternative.</p><div class="twins"><div><div class="choiceTitle">'+models[version]+' · '+methods[method]+'</div>'+snapshot(board)+'</div><div><div class="comparisonChoice"><select id="alt" aria-label="Comparison tracker">'+opts(models,alt)+'</select><select id="altLink" aria-label="Comparison linker">'+opts(methods,method)+'</select></div><div id="opponent"></div></div></div><div id="contrast" class="callout" aria-live="polite"></div>',true);
 async function repaint(){
 const token=++comparing;html('opponent','Analyzing…');
 try{
 const result=await infer($('alt').value,$('altLink').value);if(token!==comparing||!$('opponent'))return;
 const v=stateAt(result,turn);html('opponent',snapshot(v));
 const exact=(t,u)=>t&&u&&['title','owner','deadline','status'].every(k=>t[k]===u[k]);
 let diff=0;for(let j=0;j<Math.max(v.length,board.length);j++)if(!exact(v[j],board[j]))diff++;
 const pending=x=>x.events.filter(e=>+e.turn_id.slice(1)<=turn&&e.resolution==='UNRESOLVED').length;
 html('contrast',(diff?diff+' task '+(diff===1?'record differs':'records differ'):'Identical task values')+' at this point. Review decisions so far, including any later clarified, total '+pending(pred)+' on the left and '+pending(result)+' on the right.');
 }catch(e){if($('opponent'))$('opponent').textContent=e.message}
 }
 $('alt').onchange=$('altLink').onchange=repaint;repaint()
}
function settings(){
 popup('Model settings','<form id="config"><label>Tracker version<select id="version">'+opts(models,version)+'</select></label><label>Task selection<select id="method">'+opts(methods,method)+'</select></label><p class="muted">08 checks for unrelated events, questions and negation. 07+ checks for indirect handoffs and unrelated cancellations. Both 07 models learn to find new task titles and read common spelling variants. 05 adds rules for short handoffs and unassigned tasks. The current-board linker uses ownership and deadlines. Text matching relies on earlier wording. The last option picks a named task or the most recent one.</p><button class="btn primary">Apply to conversation</button></form>');
 $('config').onsubmit=ev=>{ev.preventDefault();version=$('version').value;method=$('method').value;choices07={};shut();refresh(turn)}
}
function download(name,body,mime='application/json'){
 const a=document.createElement('a'),u=URL.createObjectURL(new Blob([body],{type:mime}));a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),3000)
}
function csv(rows){
 return '\uFEFF'+rows.map(row=>row.map(v=>{let s=String(v??'');if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}).join(',')).join('\r\n')
}
function exportsMenu(){
 if(!pred)return;
 const recording={title,tracker:models[version],linker:method,roster:people,messages:messages.slice(0,turn),tasks:board,events:pred.events.filter(e=>+e.turn_id.slice(1)<=turn),edits:(pred.transformations||[]).filter(e=>+e.turn_id.slice(1)<=turn),source:offline?'Saved replay':'Local inference'};
 const action=(id,icon,name,desc)=>'<button class="menuItem" id="'+id+'">'+ico(icon,20)+'<span><b>'+name+'</b><small>'+desc+'</small></span>'+ico('right',16)+'</button>';
 popup('Export through message '+turn,'<p>Save the current state and its supporting evidence.</p>'+action('json','download','Full analysis · JSON','Conversation, events, tasks and model settings')+action('csv','board','Task board · CSV','One row per task, including source turns')+action('copy','copy','Copy meeting summary','Task titles, owners, deadlines and pending edits'));
 $('json').onclick=()=>{download('PlanTrace-analysis.json',JSON.stringify(recording,null,2));shut()};
 $('csv').onclick=()=>{download('PlanTrace-tasks.csv',csv([['Task ID','Title','Owner','Deadline','Status','Owner source','Deadline source','Status source'],...board.map(t=>[t.task_id,t.title,t.owner,t.deadline,t.status,...['owner','deadline','status'].map(k=>t.evidence[k]?.turn_id)])]),'text/csv;charset=utf-8');shut()};
 $('copy').onclick=async()=>{
 const value=[title+' · Through message '+turn,...board.map(t=>'- '+cap(t.title)+' — '+(t.owner||'Unassigned')+' · '+(days[t.deadline]||'No deadline')+' · '+t.status.toLowerCase()),...activeReviews().map(e=>'Needs review — '+e.raw)].join('\n');
 try{await navigator.clipboard.writeText(value);shut();toast('Meeting summary copied')}catch{popup('Copy meeting summary','<textarea id="plain" rows="9" readonly>'+esc(value)+'</textarea>');$('plain').select()}
 }
}
function offlineInfo(){
 popup('Analyze your own chat','<p>This file replays stored model results without a server. To analyze new messages, use the Python app included in the project.</p><p>Open the extracted app folder. Run <code>python serve.py</code> and visit <strong>http://127.0.0.1:8014/</strong>. No extra Python packages are required for the app.</p>')
}
function editor(edit=false){
 if(offline)return offlineInfo();
 popup(edit?'Edit conversation':'New conversation','<form id="editor"><div class="row between wrap"><p class="muted compact">Use fictional examples.</p><label class="btn soft" for="import">'+ico('upload',16)+'Import TXT or JSON</label><input id="import" type="file" accept=".txt,.json" hidden></div><label>Chat name<input maxlength="55" id="newTitle" required value="'+esc(edit?title:'New project')+'"></label><label>Participant names, separated by commas<input id="people" maxlength="450" placeholder="Hina, Ali, Sana" value="'+esc(edit?people.join(', '):'')+'"></label><label>One message per line, starting with the sender<textarea id="lines" required rows="7" placeholder="Hina: Ali slides Friday tak submit karega.&#10;Ali: Move the slides to Monday.">'+(edit?esc(messages.map(t=>t.speaker+': '+t.text).join('\n')):'')+'</textarea></label><p class="muted micro">Include everyone mentioned. Up to 45 messages, 600 characters per message. Imports stay in this session.</p><p id="problem" role="alert"></p><button class="btn primary">Analyze chat '+ico('arrow')+'</button></form>');
 $('import').onchange=async ev=>{
 const f=ev.target.files[0];if(!f)return;
 try{if(f.size>500000)throw Error();const body=await f.text();
 $('importGroup')?.remove();
 if(f.name.toLowerCase().endsWith('json')){
 const data=JSON.parse(body),items=data.scenarios||[data];
 if(!Array.isArray(items)||!items.length||items.length>250||items.some(d=>!Array.isArray(d?.messages)||!d.messages.length||d.messages.length>45||!Array.isArray(d.roster||[])||d.messages.some(m=>typeof m?.speaker!=='string'||typeof m?.text!=='string')))throw Error();
 function fillImported(d){
 $('lines').value=d.messages.map(m=>{if(typeof m.speaker!=='string'||typeof m.text!=='string')throw Error();return m.speaker+': '+m.text}).join('\n');$('people').value=(d.roster||[]).join(', ');$('newTitle').value=String(d.title||'Imported chat').slice(0,55)
  }
 fillImported(items[0]);
 if(items.length>1){
 const label=document.createElement('label');label.id='importGroup';label.textContent='Choose a conversation from this file';
 const sel=document.createElement('select');sel.id='chatItem';
 items.forEach((item,i)=>sel.add(new Option((i+1)+' · '+(item.title||'Chat')+(item.language||item.lang?' / '+(item.language||languages[item.lang]||item.lang):''),i)));
 sel.onchange=()=>fillImported(items[+sel.value]);label.append(sel);$('editor').querySelector('.row').after(label)
 }
 }else $('lines').value=body;
 $('problem').textContent=''
 }catch{$('problem').textContent='Choose a speaker-labelled TXT or an exported chat JSON smaller than 500 KB.'}
 };
 $('editor').onsubmit=ev=>{
 ev.preventDefault();
 const rows=$('lines').value.trim().split(/\r?\n/).filter(x=>x.trim()).map(line=>{let i=line.indexOf(':');return i<1?{}:{speaker:line.slice(0,i).trim(),text:line.slice(i+1).trim()}});
 const roster=[...new Set([...$('people').value.split(',').map(x=>x.trim()),...rows.map(r=>r.speaker)].filter(Boolean))];
 if(!rows.length||rows.length>45||rows.some(t=>!t.speaker||!t.text||t.text.length>600)||roster.length>40||roster.some(r=>r.length>36)){$('problem').textContent='Use Name: message on every line. Check the message limits and enter up to 40 names of 36 characters.';return}
 const label=$('newTitle').value.trim()||'Custom conversation';shut();launch('',rows,roster,label)
 }
}
function send(e){
 e.preventDefault();if(offline)return offlineInfo();const text=$('message').value.trim();if(!text)return;
 if(messages.length>=45)return toast('Edit this chat to stay within 45 messages.');
 const msg={speaker:$('person').value,text};
 if(turn<messages.length){
 popup('Continue from message '+turn+'?', '<p>Keep the remaining messages or branch from the selected point. You can undo the most recent edit.</p><div class="row wrap">'+btn('append','plus','Append to end')+btn('branch','trace','Branch here','primary')+'</div>');
 $('append').onclick=()=>add(messages);$('branch').onclick=()=>add(messages.slice(0,turn));return
 }
 add(messages);
 function add(base,confirmed=false){if(!confirmed&&version==='eight'&&$('preview8').checked)return preview08(base,msg,()=>add(base,true));shut();choices07=Object.fromEntries(Object.entries(choices07).filter(([key])=>+key.slice(1,3)<=base.length));launch('',[...base,msg],people,title,true);$('person').value=msg.speaker;setSpeaker()}
}
function choose(){browseChats()}
function init(){
 all('[data-i]').forEach(e=>{e.innerHTML=ico(e.dataset.i)});
 html('sideArt',mesh(true));html('traceArt',mesh());
 $('seeAll').onclick=browseChats;
 html('samples',['kickoff','expo','defense','hack','mehndi','weburdu','failure'].map((key,i)=>'<button data-sample="'+key+'" style="--mark:'+colors[i]+'">'+sampleNames[key]+'</button>').join(''));
 all('[data-sample]').forEach(b=>b.onclick=()=>{sessionList=['kickoff',...keys.filter(k=>k!=='kickoff')];preset(b.dataset.sample)});
 all('[data-tab]').forEach(b=>b.onclick=()=>openTab(b.dataset.tab));
 all('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;if(pred)renderBoard()});
 try{theme(localStorage.getItem('plantrace-theme')==='dark')}catch{theme(false)}
 $('theme').onclick=()=>theme(document.documentElement.dataset.theme!=='dark');$('present').onclick=present;
 $('hamb').onclick=()=>{hide('shade',false);document.body.classList.add('menuOpen');$('rail').inert=false;$('hamb').setAttribute('aria-expanded','true');$('closeRail').focus()};$('shade').onclick=$('closeRail').onclick=closeRail;
 $('choose').onclick=choose;$('person').onchange=setSpeaker;$('send').onsubmit=send;
 $('play').onclick=run;$('prev').onclick=()=>go(turn-1);$('next').onclick=()=>go(turn+1);$('range').oninput=e=>go(+e.target.value);
 $('inspect').onclick=inspect;$('compare').onclick=compare;$('settings').onclick=settings;$('new').onclick=()=>editor(false);$('edit').onclick=()=>editor(true);$('export').onclick=exportsMenu;
 $('dialog').addEventListener('close',challengeButton);$('close').onclick=shut;$('dialog').onclick=e=>{if(e.target===$('dialog')){const box=$('dialog').getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)shut()}};
 document.addEventListener('keydown',e=>{
 if($('dialog').open)return;
 if(e.key==='Escape'){if(document.body.classList.contains('menuOpen')){closeRail();$('hamb').focus()}else if(document.body.classList.contains('presenting'))present();return}
 if(document.body.classList.contains('menuOpen')){
 if(e.key==='Tab'){const z=all('button:not([disabled]),a[href]',$('rail')),last=z.at(-1);if(e.shiftKey&&e.target===z[0]){e.preventDefault();last.focus()}else if(!e.shiftKey&&e.target===last){e.preventDefault();z[0].focus()}}return}
 if(tab==='guide'&&document.activeElement!==$('unit')&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!/INPUT|SELECT|TEXTAREA/.test(e.target.nodeName)){
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();stepTo(step+(e.key==='ArrowLeft'?-1:1))}
 if(e.code==='Space'&&!['A','BUTTON'].includes(e.target.nodeName)){e.preventDefault();toggleWalk()}
 return}
 if(tab!=='lab'||loading||e.metaKey||e.altKey||e.ctrlKey||/INPUT|SELECT|TEXTAREA/.test(e.target.nodeName))return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();go(turn+(e.key==='ArrowLeft'?-1:1))}
 if(e.code==='Space'&&!['A','BUTTON'].includes(e.target.nodeName)){e.preventDefault();run()}
 });
 $('privacy').textContent=offline?'Saved examples · Open the Python app for custom messages':'Use fictional messages. Chats stay in memory for this session.';
 if(offline){$('downloadAll').innerHTML=ico('folder',16)+'Project files';$('message').placeholder='Start the app to type new messages';$('message').disabled=true;$('bundle').removeAttribute('download');$('bundle').href='#';$('bundle').onclick=e=>{e.preventDefault();openTab('files')};$('bundle').querySelector('span').textContent='View project files';available=window.BUNDLED||[]}
 else fetch('/available').then(x=>x.json()).then(x=>{available=x;if(tab==="study")reviewPage();if(!x.includes('/PlanTrace-Portfolio.zip')){let a=$('bundle');a.href=x.includes('/PlanTrace-05-Kit.zip')?'/PlanTrace-05-Kit.zip':'/PlanTrace-05-Data.zip';a.querySelector('span').textContent=x.includes('/PlanTrace-05-Kit.zip')?'Download kit':'Evaluation data'}if(x.includes('/PlanTrace-07.zip')){$('bundle').href='/PlanTrace-07.zip';$('bundle').querySelector('span').textContent='Download project 07'} if(x.includes('/PlanTrace-08-Results.zip')){$('bundle').href='/PlanTrace-08-Results.zip';$('bundle').querySelector('span').textContent='Download project 08'} if(tab==='files')renderFiles();syncLinks07();sync08();$('downloadAll').innerHTML=ico('download',16)+esc($('bundle').querySelector('span').textContent)}).catch(()=>toast('Downloads are unavailable.'));
 buildGuide();openTab('field8');
}
/* Classroom examples use the same inference endpoint as a new chat. */
const catalog=window.EXPERIMENT.catalog, keys=Object.keys(catalog);
const languages={MX:'Roman Urdu + English',RU:'Roman Urdu',EN:'English'};
const domainIcons={Campus:'campus',Sports:'cup',Tech:'bolt',Events:'date',Community:'users',Media:'video',Business:'case',Fieldwork:'map'};
const langShort={MX:'Mixed',RU:'Roman Urdu',EN:'English'};
const topicColors={Campus:1,Tech:3,Events:2,Sports:0,Fieldwork:3,Media:1,Community:0,Business:2};
const memoryKey='plantrace-examples-favourites';
let saved=new Set(),browse={search:'',area:'',lang:'',size:'',skill:'',mode:'all'},pool=keys.slice(),sessionList=['kickoff',...keys.filter(k=>k!=='kickoff')];
const numMessages=k=>samples[k][1].length;
const corpusTotal=keys.reduce((n,k)=>n+numMessages(k),0);
try{saved=new Set(JSON.parse(localStorage.getItem(memoryKey)||'[]').filter(k=>keys.includes(k)))}catch{}
const searchText=Object.fromEntries(keys.map(k=>{let c=catalog[k];return [k,[c.title,c.area,c.hint,languages[c.lang],...c.skills,...samples[k][0],...samples[k][1].flat()].join(' ').toLowerCase()]}));
function favorite(k){
 saved.has(k)?saved.delete(k):saved.add(k);
 try{localStorage.setItem(memoryKey,JSON.stringify([...saved]))}catch{}
 if(tab==='library')drawShelf();
 else if($('favNow')){paintStar($('favNow'),k);toast(saved.has(k)?'Saved to your library':'Removed from saved chats')}
}
function paintStar(b,k){
 b.title=(saved.has(k)?'Remove from saved':'Save')+' · '+catalog[k].title;b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(saved.has(k)));
}
function library(){
 const options=(id,label,values)=>'<select id="by'+id+'" aria-label="'+label+'">'+opts({'':label,...values},browse[id])+'</select>';
 const list=v=>Object.fromEntries(v.map(x=>[x,x]));
 html('library',heading('Scenario library',keys.length+' example chats · '+corpusTotal+' messages · '+Object.keys(domainIcons).length+' settings',btn('pack','download','Export chats')+btn('randomPick','shuffle','Surprise me','primary'))+
 '<div class="banner classHero"><div class="bannerArt">'+mesh()+'</div><div><span class="overline">CLASS CHALLENGE &nbsp; / &nbsp; 12 QUESTIONS</span><h2>What should change next?</h2><p>Read a message, predict the decision, then check what PlanTrace did.</p></div>'+btn('challenge','play','Start challenge','lime')+'</div>'+
 '<div class="shelfTools"><label class="search">'+ico('search')+'<input type="search" id="searchChat" aria-label="Search examples" placeholder="Search messages, titles or people…" value="'+esc(browse.search)+'"></label>'+
 options('area','All settings',list(Object.keys(domainIcons)))+options('lang','All languages',langShort)+options('size','Any length',{short:'Up to 7 messages',medium:'8–14 messages',long:'15+ messages'})+options('skill','All actions',list([...new Set(keys.flatMap(k=>catalog[k].skills))].sort()))+'</div>'+
 '<div class="shelfHead row between wrap"><div class="row wrap" id="modes">'+Object.entries({all:'All chats',pairs:'Language pairs',favorites:'Saved'}).map(([v,n])=>'<button class="filterBtn" data-mode="'+v+'">'+ico({all:'grid',favorites:'star',pairs:'swap'}[v],15)+n+'</button>').join('')+'</div><div class="row"><span class="muted" role="status" id="found"></span><button class="textBtn" id="clearAll">Clear filters</button></div></div><div id="shelf"></div><p class="libFine muted">AI-authored examples for teaching. Task totals and action filters use PlanTrace 05 with current-board selection. The missed handoff comes from the 36-chat study. These demos do not add to benchmark scores.</p>');
 $('searchChat').oninput=e=>{browse.search=e.target.value;drawShelf()};
 for(const n of ['area','lang','skill','size'])$('by'+n).onchange=e=>{browse[n]=e.target.value;drawShelf()};
 all('[data-mode]').forEach(b=>b.onclick=()=>{browse.mode=b.dataset.mode;drawShelf()});
 $('clearAll').onclick=()=>{browse={search:'',area:'',lang:'',size:'',skill:'',mode:'all'};library()};
 $('randomPick').onclick=()=>{let choices=pool.filter(k=>k!==scene);if(!choices.length)choices=pool;if(choices.length)openStory(choices[Math.floor(Math.random()*choices.length)])};
 $('pack').onclick=exportExamples;challengeButton();drawShelf();
}
function challengeButton(){
 if(!$('challenge'))return;
 const resume=answers.length>0&&answers.length<challenges.length;
 $('challenge').innerHTML=ico('play',16)+(resume?'Resume challenge':'Start challenge');
 $('challenge').onclick=()=>quiz(resume?answers.length:0,!resume);
}
function drawShelf(){
 const b=browse;
 const tokens=b.search.trim().toLowerCase().split(/\s+/);
 pool=keys.filter(k=>{
 const c=catalog[k],n=numMessages(k);
 return (!b.area||b.area===c.area)&&(!b.lang||b.lang===c.lang)&&(!b.skill||c.skills.includes(b.skill))&&(!b.size||(n<8?'short':n<15?'medium':'long')===b.size)&&
 (b.mode==='all'||(b.mode==='pairs'?!!c.peer:saved.has(k)))&&tokens.every(t=>searchText[k].includes(t))
 });
 mark('mode',b.mode);$('found').textContent=pool.length+' of '+keys.length;
 $('randomPick').disabled=$('pack').disabled=!pool.length;
 $('pack').title='Download the '+pool.length+' visible chats as JSON or CSV';
 html('shelf',pool.map((k,i)=>{
 const c=catalog[k],n=numMessages(k),lang=langShort[c.lang];
 return '<article class="panel storyCard" style="--delay:'+Math.min(7,i)*24+'ms"><div class="row between"><div class="row kind"><span class="tile a'+topicColors[c.area]+'">'+ico(domainIcons[c.area],17)+'</span>'+c.area+'</div><div class="row"><span class="lang lang'+c.lang+'">'+(c.peer?ico('swap',13):'')+lang+'</span><button class="star icon" data-star="'+k+'">'+ico('star',17)+'</button></div></div>'+
 '<button class="readChat" data-read="'+k+'"><strong>'+esc(c.title)+'</strong><span>'+esc(c.hint)+'</span></button>'+
 '<div class="cardFoot"><span>'+ico('lab',14)+n+' messages</span><span>'+ico('board',14)+c.tasks+' tasks</span><button data-read="'+k+'" class="textBtn" aria-label="Open '+esc(c.title)+' in '+languages[c.lang]+'">Open '+ico('arrow',15)+'</button></div></article>'
 }).join('')||'<div class="panel blank"><h2>'+(b.mode==='favorites'&&!saved.size?'No saved chats yet':'No matching chats')+'</h2><p class="muted">'+(b.mode==='favorites'&&!saved.size?'Use the star on a chat to save it for your presentation.':'Try another name, phrase or language.')+'</p>'+btn('resetSearch','restart','Show all chats')+'</div>');
 all('[data-star]').forEach(x=>{paintStar(x,x.dataset.star);x.onclick=()=>favorite(x.dataset.star)});
 all('[data-read]').forEach(x=>x.onclick=()=>openStory(x.dataset.read));
 if($('resetSearch'))$('resetSearch').onclick=()=>$('clearAll').click();
}
function openStory(k){sessionList=pool.includes(k)?pool.slice():keys.slice();return preset(k)}
function exportExamples(){
 const ch=pool.map(k=>({id:k,title:catalog[k].title,setting:catalog[k].area,language:languages[catalog[k].lang],note:catalog[k].hint,pair:catalog[k].peer,roster:samples[k][0],messages:toList(samples[k][1])}));
 popup('Export '+ch.length+' example '+(ch.length===1?'chat':'chats'),'<p>Save the filtered selection of AI-authored classroom examples. These files contain fictional messages and teaching notes. Use Export inside a chat for its predictions.</p><div class="row wrap">'+btn('jpack','download','JSON collection','primary')+btn('cpack','download','CSV messages')+'</div>');
 $('jpack').onclick=()=>{download('PlanTrace-'+ch.length+'-chats.json',JSON.stringify({purpose:'Classroom examples, AI-authored',scenarios:ch},null,2));shut()};
 $('cpack').onclick=()=>{download('PlanTrace-'+ch.length+'-chats.csv',csv([['Chat ID','Title','Setting','Language','Message','Speaker','Text'],...ch.flatMap(c=>c.messages.map((m,i)=>[c.id,c.title,c.setting,c.language,i+1,m.speaker,m.text]))]),'text/csv;charset=utf-8');shut()}
}
function browseChats(){openTab('library')}
function renderGuide(){
 hide('pathNav',!scene);
 if(!scene)return;
 const c=catalog[scene],list=sessionList.includes(scene)?sessionList:keys,pos=list.indexOf(scene);
 html('pathNav','<button id="shelfBack" class="textBtn">'+ico('grid',16)+'Library</button><div class="guideLine"></div><button id="favNow" class="icon star">'+ico('star',17)+'</button><button id="jump" class="guideBtn">'+ico('history',16)+'Key moments'+ico('down',14)+'</button>'+
 (c.peer?'<button id="seePair" class="guideBtn">'+ico('swap',16)+'Compare languages</button>':'')+
 '<div class="guideEnd"><button class="icon" title="Previous chat" id="prevStory">'+ico('left',16)+'</button><span>'+String(pos+1).padStart(2,'0')+' / '+list.length+'</span><button class="icon" title="Next chat" id="nextStory">'+ico('right',16)+'</button></div>');
 paintStar($('favNow'),scene);$('favNow').onclick=()=>favorite(scene);
 $('shelfBack').onclick=browseChats;$('jump').onclick=jumpMenu;
 if(c.peer)$('seePair').onclick=pairCards;
 $('prevStory').disabled=$('nextStory').disabled=list.length===1;
 $('prevStory').onclick=()=>preset(list[(pos+list.length-1)%list.length]);
 $('nextStory').onclick=()=>preset(list[(pos+1)%list.length])
}
function jumpMenu(){
 const a=messages.map((m,i)=>({m,n:i+1,events:getTurn(i+1)}));
 popup('Key moments · '+title,'<p>'+esc(catalog[scene].hint)+'</p><div class="row wrap jumpFilters">'+['All','Review','Handoffs','Dates','Cancellations','Multiple'].map(x=>'<button class="filterBtn" data-kind="'+x+'">'+x+'</button>').join('')+'</div><div id="jumps"></div>');
 function fill(kind){
 mark('kind',kind);
 const t=a.filter(({events:e})=>kind==='All'||(kind==='Review'?e.some(x=>x.resolution==='UNRESOLVED'||x.clarifies):kind==='Multiple'?e.filter(x=>x.op!=='NONE').length>1:e.some(x=>x.op===({Handoffs:'REASSIGN',Dates:'SET_DEADLINE',Cancellations:'CANCEL'})[kind])));
 html('jumps',t.map(({n,m,events:e})=>'<button class="menuItem jumpRow" data-z="'+n+'"><span><small><b>'+mid(n).toUpperCase()+' · '+esc(m.speaker)+'</b> '+e.map(v=>v.clarifies?'<span class="tag tag-create">Clarified</span>':stamp(v)).join(' ')+'</small>'+esc(m.text)+'</span>'+ico('right',16)+'</button>').join('')||'<p class="muted">This chat has no matching decisions.</p>');
 all('[data-z]').forEach(x=>x.onclick=()=>{shut();go(+x.dataset.z)})
 }
 all('[data-kind]').forEach(b=>b.onclick=()=>fill(b.dataset.kind));fill('All')
}
async function pairCards(){
 const key=scene,c=catalog[scene],n=turn,v=version,m=method,cur=board;
 popup('Language comparison','<p id="pendingPair">Comparing the same scenario through message '+n+'…</p>',true);
 const watch=++comparing;
 try{
 const [roster,lines]=samples[c.peer];
 const alt=offline?window.REPLAYS[c.peer+'/'+v+'/'+m]:await fetch('/predict',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({roster,messages:toList(lines),version:v,method:m})}).then(r=>{if(!r.ok)throw Error('Unavailable');return r.json()});
 if(watch!==comparing||!$('dialog').open||!$('pendingPair')||scene!==key)return;
 const other=stateAt(alt,n),mapped=a=>JSON.stringify(a.map(t=>[t.title.toLowerCase(),t.owner,t.deadline,t.status]));
 const pick=k=>{
 const tags=(k===key?pred:alt).events.filter(e=>e.turn_id===mid(n)).map(e=>stamp(e)+(e.clarifies?' <span class="tag tag-create">Clarified</span>':'')).join(' ');
 return '<div><div class="row between wrap"><h3>'+languages[catalog[k].lang]+'</h3><span>'+tags+'</span></div><blockquote>'+esc(samples[k][1][n-1][1])+'</blockquote>'+snapshot(k===key?cur:other)+'</div>'
 };
 popup('Language comparison','<p>'+esc(title)+' · Message '+n+' · '+models[v]+' · '+methods[m]+'</p><div class="twins">'+pick(key)+pick(c.peer)+'</div><p class="callout">'+(mapped(cur)===mapped(other)?'Both versions produce the same task values at this turn.':'The task boards differ at this turn.')+' Compare earlier messages with the playback controls.</p>'+btn('swapLang','swap','Open '+languages[catalog[c.peer].lang],'primary'),true);
 $('swapLang').onclick=async()=>{shut();await preset(c.peer);if(scene===c.peer)go(n)}
 }catch{if($('pendingPair')&&$('dialog').open)html('content','Unable to load the paired example. Please try again.')}
}

const challenges=[
 ['proposal',3,'Which task changes?',1,['Both tasks move to Monday','Only the slides move to Monday with Ayesha','Only the report goes to Ayesha'],'The title points to the slides. The handoff in the same message refers to them. The report stays on Friday.'],
 ['weburdu',3,'What should the tracker do first?',2,['Move the Home Page to Tuesday','Move the Help Page to Tuesday','Ask which Friday task the speaker means'],'Both pages are due on Jumma. The abbreviated “wla” gives no way to distinguish them.'],
 ['cameraru',4,'Which task does Budh identify?',0,['Shot List','Promo Clip','Neither task'],'Budh means Wednesday. Only the Shot List has that deadline. Mangal is its new day.'],
 ['marketru',3,'Should the order board change?',2,['Cancel the Order List','Cancel the Stock Report','Leave the board unchanged'],'The speaker is quoting what someone wrote. No decision has been confirmed in this chat.'],
 ['studygroup',4,'Who takes over Revision Notes?',1,['Arham','Fatima','Arfa'],'“Main karungi” refers to the speaker. Fatima wrote this message.'],
 ['foodru',5,'What does this clarification resolve?',0,['Cancel the Token Sheet','Reassign the Menu Board','Create a new task'],'The previous turn asked for cancellation. “Mera matlab” supplies the missing target.'],
 ['data',4,'Which task gets an owner?',2,['Label Guide','Audit Notes','Error List'],'Thursday identifies the previously unassigned Error List. Umer claims it.'],
 ['billing',5,'What moves to Wednesday?',0,['Deposit Receipt','Client Invoice','Both tasks'],'The cancelled invoice is excluded. Only the receipt is still active.'],
 ['hack',17,'Why might this transfer need review?',1,['Rayan is not a participant','Eman owns two active tasks','The deadline is missing'],'Both the Search Index and Error Report belong to Eman at this point. The current owner alone cannot identify the target.'],
 ['tailor',5,'What happens to the Fitting Plan?',2,['Its deadline moves to Thursday','It is cancelled','Uzair becomes its owner'],'The date change belongs to the Design Sketch. The second instruction hands the Fitting Plan to Uzair.'],
 ['expo',38,'How many tasks should this one message cancel?',1,['One','Two','Every active task'],'The verb applies to both the Judge Badges and the Welcome Desk. The rest of the plan remains active.'],
 ['failure',4,'What does Noman intend?',0,['Take over the Welcome Panel','Take over Visitor Badges','Create a third task'],'Only the Welcome Panel is due on Tuesday. PlanTrace 05 fails to apply this handoff. Its pattern for “job is mine starting today” is too narrow.']
];
let challengeToken=0,answers=[];
async function quiz(i,reset=false){
 if(reset)answers=[];
 const [k,n,q,right,choices,why]=challenges[i],seq=++challengeToken;
 const [people,lines]=samples[k],msg=lines[n-1];
 popup('Class challenge · '+(i+1)+' / '+challenges.length,'<p id="pendingQuiz">Loading the conversation…</p>',true);
 try{
 let run;
 if(offline)run=window.REPLAYS[k+'/latest/State'];
 else{const r=await fetch('/predict',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({roster:people,messages:toList(lines),version:'latest',method:'State'})});if(!r.ok)throw Error('Prediction unavailable');run=await r.json()}
 if(seq!==challengeToken||!$('dialog').open||!$('pendingQuiz'))return;
 const before=stateAt(run,n-1),after=stateAt(run,n);
 const outcomes=run.events.filter(e=>e.turn_id===mid(n)).map(e=>{
 const label=cap(after.find(t=>t.task_id===e.target_task_id)?.title||'');
 if(e.resolution==='UNRESOLVED')return 'Asked for review';
 if(e.op==='NONE')return 'No change';
 return label+' '+({SET_DEADLINE:'→ '+days[e.value.deadline],REASSIGN:'→ '+e.value.owner,CANCEL:'cancelled',CREATE:'added'})[e.op]
 }).join(' · ');
 const shown=answers[i]!==undefined;
 html('content','<div class="quizProgress">'+challenges.map((r,t)=>'<i class="'+(t===i?'here':answers[t]!==undefined?(answers[t]===r[3]?'yes':'no'):'')+'"></i>').join('')+'</div><div class="quizGrid"><div class="prior"><small>'+esc(catalog[k].title)+' · Before '+mid(n).toUpperCase()+'</small>'+snapshot(before)+'</div><div><p class="muted micro">'+esc(lines[n-2][0])+' · '+esc(lines[n-2][1])+'</p><blockquote><b>'+esc(msg[0])+'</b> '+esc(msg[1])+'</blockquote><h3>'+esc(q)+'</h3><div class="answers">'+choices.map((s,j)=>'<button data-pick="'+j+'" class="'+(shown?(j===right?'win':j===answers[i]?'miss':''):'')+'" '+(shown?'disabled':'')+'><span>'+'ABC'[j]+'</span>'+esc(s)+(shown&&j===right?ico('check',16):'')+'</button>').join('')+'</div></div></div>'+
 (shown?'<div class="feedback"><b>'+(answers[i]===right?'Correct':'Expected answer · '+'ABC'[right])+'</b> '+esc(why)+'<p><b>PlanTrace 05</b> &nbsp; '+esc(outcomes)+'</p></div>':'')+
 '<div class="row between wrap quizFoot"><div class="row"><button id="qPrev" class="icon" title="Previous question" '+(!i?'disabled':'')+'>'+ico('left')+'</button><span class="muted micro">'+(answers.length?'Your score · '+answers.filter((v,j)=>v===challenges[j][3]).length+' / '+answers.length:'12 questions')+'</span></div><div class="row wrap">'+(shown?btn('qReplay','lab','Open at '+mid(n).toUpperCase())+btn('qNext',i===11?'stats':'arrow',i===11?'See results':'Next question','primary'):'<small class="muted">Select an answer to reveal the decision.</small>')+'</div></div>');
 if(shown&&$('content').scrollHeight>$('content').clientHeight)$('content').scrollTop=$('content').scrollHeight;
 all('[data-pick]').forEach(a=>a.onclick=()=>{if(answers[i]===undefined){answers[i]=+a.dataset.pick;quiz(i)}});
 $('qPrev').onclick=()=>quiz(i-1);
 if(shown){
 $('qNext').onclick=()=>i===11?finishQuiz():quiz(i+1);
 $('qReplay').onclick=async()=>{shut();version='latest';method='State';sessionList=keys.slice();await preset(k);if(scene===k)go(n)}
 }
 }catch(e){if(seq===challengeToken&&$('dialog').open&&$('pendingQuiz')){html('content','This example is unavailable. '+btn('retryQuiz','restart','Try again'));$('retryQuiz').onclick=()=>quiz(i)}}
}
function finishQuiz(){
 const total=answers.filter((v,i)=>v===challenges[i][3]).length;
 popup('Class challenge · results','<div class="overview">'+ring(total/answers.length,total+' / '+answers.length,'Your answers')+'<div><h3>Review your decisions</h3><p class="muted">This score reflects your choices on teaching examples. It is separate from the model evaluation.</p>'+btn('again','restart','Play again','primary')+'</div></div><h3>Open a question</h3>'+challenges.map(([k,n,q,correct],j)=>'<button class="menuItem" data-q="'+j+'"><span><b>'+esc(catalog[k].title)+'</b><small>'+esc(q)+'</small></span><span class="tag tag-'+(correct===answers[j]?'create':'review')+'">'+(correct===answers[j]?'Correct':'Review')+'</span>'+ico('right',14)+'</button>').join(''));
 $('again').onclick=()=>quiz(0,true);all('[data-q]').forEach(b=>b.onclick=()=>quiz(+b.dataset.q))
}


// Each lesson pairs a real sample with a short, human-readable explanation.
// Model events alone supply the task list. Notes never enter inference.
const lessons={
 proposal:{name:'Class presentation',frames:[
  ['Ali will submit the slides by Friday.', 'A task for Ali', 'Hina gives Ali the slides. “Friday tak” means “by Friday.”','Ali|slides|Friday tak'],
  ['The report is also due on Friday.', 'Two tasks, one deadline', 'The report is also due Friday. Hina hasn’t said who will write it.','|Report|Friday'],
  ['The slides are due Monday instead of Friday. Ayesha will submit them.', 'Only the slides change', 'Ayesha takes over the slides and gets until Monday. The report is still due Friday.','Ayesha|Slides|Monday']
 ]},
 kickoff:{name:'Which Friday task?',frames:[
  ['Ali will submit the slides by Friday.','The first assignment','Ali is responsible for the slides. The phrase “Friday tak” sets the deadline.','Ali|slides|Friday tak'],
  ['','A separate video task','Sana has a different job and a different deadline. The slides stay with Ali.','Sana|Demo Video|Monday'],
  ['Hina is responsible for the research poster. It’s due Thursday.','A third assignment','“Hina ke zimmay” tells us Hina is responsible for the poster.','Hina|Research Poster|Thursday'],
  ['','A new person for the slides','Ayesha takes over from Ali. Nobody has changed the Friday deadline.','Ayesha|slides|'],
  ['Move the Friday task to Wednesday.','The deadline identifies the task','Only the slides were due Friday. “Budh” means Wednesday, so PlanTrace moves that deadline and leaves the other two alone.','||Budh']
 ]},
 weburdu:{name:'When to ask for help',frames:[
  ['Hasan is responsible for the home page. It’s due Friday.','A first deadline','“Jumma” means Friday. Hasan has the home page.','Hasan|Home Page|Jumma'],
  ['Sana is responsible for the help page. It’s due Friday.','Two Friday tasks','Both pages are due Friday. Only the task name or the person can tell them apart.','Sana|Help Page|Jumma'],
  ['Move the Friday task to Tuesday.','Which page does Amna mean?','Both tasks fit. PlanTrace flags this request for review and waits before changing either deadline.','||'],
  ['Which one?','Still waiting','Hasan asks for clarification. His question gives no new task or deadline.','||'],
  ['Only the home page.','Now the request is clear','Amna names the home page. PlanTrace applies her earlier request to move it to Tuesday.','|Home Page|'],
  ['Don’t cancel the help page.','The help page stays','“Mat krna” means “don’t do it.” The word “cancel” appears, but Sana wants to keep the task.','|Help Page|'],
  ['Amna has taken over the home page.','A new person takes over','The home page moves from Hasan to Amna. It is still due Tuesday.','Amna|Home Page|']
 ]},
 webeng:{name:'The same chat in English',frames:[
  ['','The first deadline','Hasan has one task, the home page. It is due Friday.','Hasan|Home Page|Friday'],
  ['','Two Friday tasks','The help page is a second task. It has the same deadline as the home page.','Sana|Help Page|Friday'],
  ['','Which task should move?','Both tasks fit. PlanTrace flags the request for review and keeps both deadlines in place.','||'],
  ['','A follow-up question','No task has been named yet. The request stays open.','||'],
  ['','The missing detail arrives','Amna names the home page. The earlier request to move the deadline to Tuesday can now be applied.','|Home Page|'],
  ['','The help page stays','“Do not” changes the meaning of “cancel.” The help page remains on the list.','|Help Page|'],
  ['','A new person takes over','Amna takes over from Hasan. The deadline is still Tuesday.','Amna|Home Page|']
 ]}
};
let story='proposal',step=1,walkRun=null,walkID=0,auto=false,autoTimer=0,inFlight=0;
const lessonsKeys=Object.keys(lessons);
const fieldNames=['owner','title','deadline'];
const fieldColors={owner:'#8561d2',title:'#0c9575',deadline:'#d48519'};
function markCurrent(page){
 document.body.dataset.page=page;
 all('[data-dest]').forEach(b=>b.setAttribute('aria-current',b.dataset.dest===page||(page==='study'&&b.dataset.dest==='files')?'page':'false'));
}
function buildGuide(){
 $('unit').innerHTML=opts(Object.fromEntries(lessonsKeys.map(k=>[k,lessons[k].name])),story);
 $('unit').onchange=()=>{loadGuide($('unit').value);$('unit').blur()};
 $('retryLesson').onclick=()=>loadGuide(story);
 $('learn').onclick=explain;
 $('inLab').onclick=openWalkInLab;
 $('autoDemo').onclick=toggleWalk;
 $('allExamples').onclick=()=>openTab('library');
 $('downloadAll').onclick=()=>$('bundle').click();
 $('gBack').onclick=()=>stepTo(step-1);
 $('gNext').onclick=walkNext;
 $('homeMark').onclick=()=>openTab('field8');
 all('[data-dest]').forEach(b=>b.onclick=()=>openTab(b.dataset.dest));
 window.addEventListener('resize',clearTrails,{passive:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopWalk()});
}
async function loadGuide(k,at=1){
 stopWalk();const id=++walkID;
 story=k;step=at;walkRun=null;
 $('unitName').textContent=lessons[k].name;$('unit').value=k;
 $('gLesson').setAttribute('aria-busy','true');
 hide('lessonError');hide('gLesson',false);
 $('autoDemo').disabled=true;
 const [roster,pairs]=samples[k];
 try{
 let r;
 if(offline)r=window.REPLAYS[k+'/latest/State'];
 else {
 const res=await fetch('/predict',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({roster,messages:toList(pairs),version:'latest',method:'State'})});
 if(!res.ok)throw Error('Connection');
 r=await res.json();
 }
 if(id!==walkID)return;
 if(!r?.events?.length)throw Error('Missing prediction');
 walkRun=r;
 $('autoDemo').disabled=false;
 renderWalk(true)
 }catch(err){
 if(id===walkID){hide('gLesson');hide('lessonError',false);console.warn('Walkthrough could not load',err)}
 }finally{if(id===walkID)$('gLesson').removeAttribute('aria-busy')}
}
function explain(){
 popup('How PlanTrace works','<p>PlanTrace reads the conversation one message at a time. It keeps a list of tasks and remembers which message supplied each detail.</p><div class="howSteps">'+[
 ['lab','Read the message','A classifier and language rules look for an assignment, a date change, a handoff or a cancellation. Questions can leave the list unchanged.'],
 ['target','Find the right task','The tracker checks task names, people and current deadlines. “Friday wala kaam” means the task due on Friday. If two tasks fit, it can ask for clarification.'],
 ['board','Update the task list','Only the affected details change. In the chat lab, select a task to see the messages behind it.']].map(([i,t,p],j)=>'<div><span class="tile a'+[1,2,0][j]+'">'+ico(i,21)+'</span><div><b>'+(j+1)+'. '+t+'</b><p class="muted">'+p+'</p></div></div>').join('')+'</div><p class="callout">Try the “When to ask for help” example. Both pages are due on Friday, so the tracker needs more information.</p><div class="row wrap">'+btn('openQuestion','lab','Try that example','primary')+btn('gotIt','check','Got it')+'</div>');
 $('gotIt').onclick=shut;$('openQuestion').onclick=()=>{shut();loadGuide('weburdu',3)}
}
async function openWalkInLab(){
 const target=step,k=story;
 stopWalk();version=offline?'latest':'eight';method='State';sessionList=lessonsKeys.slice();
 await preset(k);
 if(scene===k&&tab==='lab'&&pred)go(target)
}
function syncWalk(){
 const atEnd=step===numMessages(story);
 html('autoDemo',ico(auto?'pause':atEnd?'restart':'play',17)+(auto?'Pause':atEnd?'Replay demo':step===1?'Play demo':'Continue demo'));
 $('autoDemo').setAttribute('aria-pressed',String(auto));
 $('gBack').disabled=step===1;
 html('gNext',(atEnd?(story===lessonsKeys.at(-1)?'First example':'Next example'):'Next message')+ico('arrow',18));
}
function clearTrails(){
 inFlight++;
 document.querySelectorAll('.tokenFlight').forEach(el=>el.remove())
}
function stopWalk(){
 clearTimeout(autoTimer);auto=false;clearTrails();
 if($('autoDemo')&&walkRun)syncWalk()
}
function stepTo(n){
 stopWalk();
 if(!walkRun)return;
 const old=step;step=Math.max(1,Math.min(n,numMessages(story)));
 renderWalk(old!==step)
}
function walkNext(){
 if(!walkRun)return;
 if(step===numMessages(story)){loadGuide(lessonsKeys[(lessonsKeys.indexOf(story)+1)%lessonsKeys.length]);return}
 stepTo(step+1)
}
function toggleWalk(){
 if(!walkRun)return;
 if(auto)return stopWalk();
 if(step===numMessages(story))stepTo(1);
 auto=true;syncWalk();
 const advance=()=>{
 if(!auto||tab!=='guide')return;
 step++;if(step===numMessages(story))auto=false;
 renderWalk(true);
 if(auto)autoTimer=setTimeout(advance,5200)
 };
 autoTimer=setTimeout(advance,4600);
}
function markWords(text,clues){
 const regions=clues.split('|').map((w,i)=>({w,i,p:w?text.indexOf(w):-1})).filter(t=>t.p>=0).sort((a,b)=>a.p-b.p);
 let last=0,output='';
 for(const {w,i,p} of regions){
 if(p<last)continue;
 output+=esc(text.slice(last,p))+'<mark class="word w-'+fieldNames[i]+'" data-word="'+fieldNames[i]+'">'+esc(w)+'</mark>';
 last=p+w.length;
 }
 return output+esc(text.slice(last))
}
function renderWalk(move=false){
 if(!walkRun)return;
 clearTrails();
 const chapter=lessons[story],pairs=samples[story][1],length=pairs.length;
 const tasks=stateAt(walkRun,step),prev=stateAt(walkRun,step-1);
 const [meaning,point,note,words]=chapter.frames[step-1];
 const events=walkRun.events.filter(e=>e.turn_id===mid(step));
 const ids=new Set(events.filter(e=>e.resolution==='RESOLVED').map(e=>e.target_task_id));
 const ask=events.some(e=>e.resolution==='UNRESOLVED')||(['weburdu','webeng'].includes(story)&&step===4);
 const feed=$('gChat'),old=feed.scrollTop;
 $('unitName').textContent=chapter.name;$('unit').value=story;
 $('readCount').textContent=story==='webeng'?'English':'Roman Urdu + English';
 $('taskTotal').textContent=tasks.length+' task'+(tasks.length!==1?'s':'');
 $('stepWord').textContent='Message '+step+' of '+length;
 const start=length>3?Math.max(0,Math.min(step-2,length-3)):0;
 const visible=pairs.slice(start,start+3);
 html('gChat',visible.map(([s,t],i)=>{
  const n=start+i+1,c=n===step,idx=samples[story][0].indexOf(s);
  return '<button class="gMsg '+(c?'reading':n>step?'unread':'pastMsg')+'" data-goto="'+n+'" aria-current="'+(c?'step':'false')+'"><span class="gSpeaker a'+Math.max(0,idx%4)+'">'+esc(s.slice(0,1))+'</span><span class="msgContent"><span class="senderName">'+esc(s)+'<small>'+String(n).padStart(2,'0')+'</small></span><span class="original">'+(c?markWords(t,words):esc(t))+'</span>'+(c&&meaning?'<span class="meaning">'+ico('globe',14)+esc(meaning)+'</span>':'')+'</span></button>'
 }).join(''));
 feed.scrollTop=old;
 all('[data-goto]',feed).forEach(b=>b.onclick=()=>stepTo(+b.dataset.goto));
 const taskRow=t=>{
 const earlier=prev.find(a=>a.task_id===t.task_id);
 const active=ids.has(t.task_id);
 const fmt=(x,k)=>k==='deadline'?(days[x]||'No date'):k==='title'?cap(x):(x||'Unassigned');
 const part=k=>{
 const changed=earlier&&earlier[k]!==t[k],hot=active&&(changed||!earlier||k==='title');
 return '<span class="gValue '+(hot?'hot ':'')+'col-'+k+'" '+(active?'data-to="'+k+'"':'')+'>'+(changed?'<s>'+esc(fmt(earlier[k],k))+'</s>':'')+'<span class="word '+(hot&&t[k]?'w-'+k:'')+(t[k]?'':' vacant')+'">'+esc(fmt(t[k],k))+'</span></span>'
 };
 return '<div class="gTask '+(active?'fresh':'')+'" role="row">'+['title','owner','deadline'].map(k=>'<div role="cell">'+part(k)+'</div>').join('')+'</div>';
 };
 html('gTable','<div role="table" aria-label="Tasks after message '+step+'"><div class="gLabels" role="row"><span role="columnheader">'+ico('list',15)+'Task</span><span role="columnheader">'+ico('user',15)+'Who</span><span role="columnheader">'+ico('date',15)+'Due</span></div>'+tasks.map(taskRow).join('')+'</div>');
 $('why').classList.toggle('ask',ask);
 html('why','<div class="whyIcon">'+ico(ask?'warn':'idea',20)+'</div><div><b>'+esc(point)+'</b><p>'+esc(note)+'</p></div>');
 html('gSteps',pairs.map((_,i)=>'<button title="Message '+(i+1)+'" aria-label="Show message '+(i+1)+'" aria-current="'+(i+1===step?'step':'false')+'" class="'+(i+1<=step?'complete':'')+'" data-step="'+(i+1)+'"></button>').join(''));
 all('[data-step]',$('gSteps')).forEach(x=>x.onclick=()=>stepTo(+x.dataset.step));
 syncWalk();
 if(!move||motion.matches||tab!=='guide')return;
 animate($('bridge'),'signalMove');animate($('why'),'guideReveal');
 const tick=inFlight;
 setTimeout(()=>{if(tick===inFlight&&tab==='guide')sendWords()},160)
}
function sendWords(){
 if(motion.matches||window.innerWidth<800)return;
 const root=$('lessonPanels'),box=root.getBoundingClientRect();
 const el=document.createElementNS('http://www.w3.org/2000/svg','svg');
 el.setAttribute('class','tokenFlight');el.setAttribute('aria-hidden','true');el.setAttribute('viewBox','0 0 '+box.width+' '+box.height);
 let j=0;
 for(const w of all('[data-word]',$('gChat'))){
 const k=w.dataset.word,target=$('gTable').querySelector('[data-to="'+k+'"] .word');
 if(!target)continue;
 const from=w.getBoundingClientRect(),to=target.getBoundingClientRect();
 const x=from.left+from.width/2-box.left,y=from.top-box.top+from.height/2,tx=to.left+to.width/2-box.left,ty=to.top-box.top+to.height/2;
 const d='M'+x+' '+y+' C'+(x+100)+' '+(y-60)+','+(tx-100)+' '+(ty-60)+','+tx+' '+ty;
 const a=document.createElementNS(el.namespaceURI,'path');
 a.setAttribute('d',d);a.setAttribute('pathLength','100');a.setAttribute('stroke',fieldColors[k]);a.setAttribute('fill','none');
 a.style.animationDelay=(j++*95)+'ms';el.append(a)
 }
 if(j){root.append(el);setTimeout(()=>el.remove(),1250)}
}

function reasonLine(e,group){
 if(group)return 'One message contains several changes';
 if(e.clarifies)return 'A later message clarified the task';
 if(e.resolution==='UNRESOLVED')return 'More information is needed';
 if(e.op==='NONE')return 'No task was edited';
 if(e.op==='CREATE')return 'New task found in the chat';
 return ({'Current deadline':'Matched by the current due date','Explicit task title':'The message names the task','Current owner':'Matched by the person in charge','Only remaining task':'Only one task is still active','Same message as the deadline edit':'The date and person changed together','Distinctive title words':'Matched by words in the task name'})[e.reason]||'Matched using the conversation';
}
function summaryResults(){
 const m=study.stress.metrics.PT05,baseline=study.stress.metrics.State;
 const wrong=study.stress.cases.filter(c=>!c.runs.PT05.ok);
 const cards=study.stress.cases.map((c,i)=>'<button class="resDot '+(c.runs.PT05.ok?'pass':'fail')+'" data-probe="'+i+'" title="Example '+(i+1)+' · '+(c.runs.PT05.ok?'Matched':'Missed')+'" aria-label="Open example '+(i+1)+', '+(c.runs.PT05.ok?'matched':'missed')+'" style="--wait:'+i*12+'ms">'+ico(c.runs.PT05.ok?'check':'x',15)+'</button>').join('');
 html('charts',heading('How well did it work?','Each square is one AI-written test conversation.',btn('seeMore','stats','Detailed results'))+
 '<div class="statGrid explainResults">'+panel('board','Did the entire task list match?','<div class="scoreBig"><b>'+m.exact_count+'</b> of '+m.chats+' chats</div><p>Every task had to match the answer key, including its name, assigned person, deadline and status.</p><div class="resMap">'+cards+'</div><div class="keyrow"><span>'+ico('check',15)+' '+m.exact_count+' matched</span><span>'+ico('x',15)+' '+wrong.length+' missed</span></div><p class="muted micro">Select a square to compare the expected list with the prediction.</p>')+
 panel('lab','Where did it struggle?','<blockquote>“The Tuesday job is mine starting today.”</blockquote><p>Noman means he’ll take over the welcome panel. PlanTrace asks for help and leaves Kamran in charge.</p><p>The two missed handoffs use the same wording. In one, the task is due Tuesday. In the other, it’s due Friday.</p>'+btn('seeMistake','lab','See the missed handoff','primary')+'<div class="cutLine"><h3>When should it ask for help?</h3><p>When a message could refer to more than one task. PlanTrace asked for clarification in <b>'+m.explicit_reviews+' of '+m.ambiguities+'</b> ambiguous cases.</p></div>')+'</div>'+
 '<div class="callout">'+ico('info',18)+'<span>Version 05 matched '+m.exact_count+' lists and version 04 matched '+baseline.exact_count+' on the same 36 examples. These examples came from 12 scenarios. Independent human review is still pending.</span></div>');
 $('seeMore').onclick=()=>{renderCharts()};
 $('seeMistake').onclick=()=>{version='latest';method='State';openStory('failure')};
 all('[data-probe]').forEach(b=>b.onclick=()=>{cohort='stress';algorithm='PT05';openCase(study.stress.cases[+b.dataset.probe])})
}

init();
