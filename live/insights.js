'use strict';
let cohort='stress',algorithm='PT05',metric='exact',filterBy='miss',cell=null;
const cohortInfo={
stress:['New language probes · 36','12 families each contain two clear edits and one ambiguous edit. Version 05 solved one extra pair. The difference is uncertain on such a small sample.'],
check:['Original challenge · 84','54 matched chats, 12 no-change controls and 18 freeform chats. This set informed later changes, so use the new probes to judge version 05.'],
en:['English · 144','English versions of the same 144 scenarios as the Roman Urdu slice. Compare the languages separately.'],
roman_urdu:['Roman Urdu · 144','Roman Urdu versions of the same 144 scenarios as the English slice. Spelling and code-switching can change the result.'],
audit:['Earlier audit · 66','An earlier set of constructed examples. Results compare versions 03 and 04.'],
test:['Regression check · 180','The team already inspected these 180 examples. They serve as a regression check.']};
const algNames={Recency:'Title or latest',Text:'Text matching',State:'PlanTrace 04',PT03:'PlanTrace 03',PT04:'PlanTrace 04',PT05:'PlanTrace 05',Qwen:'Qwen 0.5B'};
const measure={exact:['Exact boards','All task IDs, titles, owners, deadlines and statuses must match in creation order.'],pairs:['Paired edits','Both clear edits in a family must have the correct action and target.'],slot_f1:['Field F1','F1 balances precision and recall over the task fields.'],review_recall:['Review recall','Share of ambiguous edits explicitly flagged for review.'],evidence_turn_recall:['Source recall','Share of expected evidence links that point to the right message.']};
const pc=x=>(x*100).toFixed(1)+'%';
function panel(icon,name,contents,addon='',cls=''){
 return '<article class="panel '+cls+'"><div class="phead"><h2>'+ico(icon,19)+name+'</h2>'+addon+'</div><div class="pad">'+contents+'</div></article>'
}
function heading(name,caption,extra=''){
 return '<div class="heading"><div><h1>'+name+'</h1><p class="muted">'+caption+'</p></div><div class="actions">'+extra+'</div></div>'
}
function meter(key,m){
 const ratio=key==='pairs'?m.pairs/m.families:m[key];const fraction=({pairs:m.pairs+' / '+m.families,exact:m.exact_count+' / '+m.chats,review_recall:m.explicit_reviews+' / '+m.ambiguities})[key];
 return [ratio,fraction||ratio.toFixed(3)]
}
function exportStudy(){
 const rows=[];for(const [k,s] of Object.entries(study))for(const [a,d] of Object.entries(s.metrics))rows.push({sample:k,model:algNames[a],...d});
 const fields=[...new Set(rows.flatMap(x=>Object.keys(x)))];
 download('PlanTrace-results.csv',csv([fields,...rows.map(r=>fields.map(k=>r[k]))]),'text/csv;charset=utf-8')
}
function ring(value,primary,caption){
 return '<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="51" pathLength="100"/><circle cx="60" cy="60" r="51" pathLength="100" stroke-dasharray="'+value*100+' 100" transform="rotate(-90 60 60)"/></svg><div><strong>'+primary+'</strong><span>'+caption+'</span></div></div>'
}
function renderCharts(){
 const {metrics,cases}=study[cohort], m=metrics[algorithm];
 const ranks=Object.keys(metrics).sort((a,b)=>meter(metric,metrics[b])[0]-meter(metric,metrics[a])[0]);
 const bars=ranks.map(a=>{
 const [v,amount]=meter(metric,metrics[a]);
 return '<button class="bar" aria-pressed="'+(a===algorithm)+'" data-alg="'+a+'"><b>'+algNames[a]+'</b><div class="track"><i style="width:'+v*100+'%"></i></div><span>'+amount+'</span><strong>'+pc(v)+'</strong></button>'
 }).join('');
 const chip=(label,x)=>'<div class="kpi"><b>'+x+'</b><span>'+label+'</span></div>';
 const select='<select id="cohort" aria-label="Evaluation set">'+opts(Object.fromEntries(Object.entries(cohortInfo).map(([k,v])=>[k,v[0]])),cohort)+'</select>';
 const breakdown='<div class="overview">'+ring(m.exact,pc(m.exact),'Exact boards')+'<div class="kpiList">'+chip('Boards matched',m.exact_count+' / '+m.chats)+chip('Pairs solved',m.pairs+' / '+m.families)+chip('Ambiguities flagged',m.explicit_reviews+' / '+m.ambiguities)+'</div></div>';
 html('charts','<button class="textBtn" id="lessResults">'+ico('left',15)+'Results summary</button>'+heading('Detailed results','Recorded runs on AI-authored conversations',select+btn('scores','download','Results CSV'))+
 '<div class="statGrid">'+panel('stats','Compare models',bars+'<p class="muted micro">'+measure[metric][1]+' Select a bar to inspect a model.</p>','<select id="measure" aria-label="Chart metric">'+opts(Object.fromEntries(Object.entries(measure).map(([k,v])=>[k,v[0]])),metric)+'</select>')+
 panel('pulse',algNames[algorithm],breakdown+'<p class="muted micro">'+(algorithm==='Qwen'?m.valid+' of 84 responses passed the schema check. Invalid predictions count as failures.':cohortInfo[cohort][1])+'</p>','<span class="tag tag-create">'+m.chats+' chats</span>')+'</div>'+
 (cases.length?'<div class="statGrid">'+panel('board','Action matrix','<div id="matrix"></div><p class="muted micro">Rows show expected actions. Columns show predictions. Select a cell to see its messages. Freeform chats have no single focus turn.</p>','<button class="textBtn" id="resetGrid">Reset</button>')+panel('lab','Case explorer','<div id="cases"></div>','<select id="caseFilter" aria-label="Filter cases">'+opts({miss:'Board errors',ok:'Exact boards',all:'All chats'},filterBy)+'</select>')+'</div>':'')+
 panel('settings','When should the tracker ask?',coverageWidget(),'<select id="curveModel" aria-label="Linker in coverage study"><option value="State">PlanTrace 04</option><option value="Text">Text matching</option></select>','curveBox')+
 panel('stats','Training history',training(),'<span class="muted micro">Notebook 04</span>','trainCard')+
 '<div class="callout">'+ico('info',17)+'<span>These internal results describe constructed scenarios. For the separate 12-chat pilot, open Studio 08 and choose Review results. Different sets can share scenarios and should not be added together.</span></div>');
 $('lessResults').onclick=()=>{summaryResults()};
 $('cohort').onchange=e=>{cohort=e.target.value;algorithm=Object.keys(study[cohort].metrics).at(-1);cell=null;filterBy='miss';renderCharts()};
 $('measure').onchange=e=>{metric=e.target.value;renderCharts()};
 $('scores').onclick=exportStudy;
 all('[data-alg]').forEach(x=>x.onclick=()=>{algorithm=x.dataset.alg;cell=null;filterBy='miss';renderCharts()});
 if(cases.length)drawMatrix();
 $('curveModel').onchange=()=>updateCoverage(true);$('limit').oninput=()=>updateCoverage(false);updateCoverage(true);
 all('[data-epoch]').forEach(x=>x.onclick=()=>chooseEpoch(+x.dataset.epoch));chooseEpoch(window.EXPERIMENT.train.chosen);
}
function training(){
 const t=window.EXPERIMENT.train, ys=t.history.map(x=>x.macro_f1).concat(t.frozen_f1),lo=Math.floor(Math.min(...ys)*50)/50,hi=Math.ceil(Math.max(...ys)*50)/50;
 const points=t.history.map((r,i)=>[6+i*88/(t.history.length-1),8+(hi-r.macro_f1)*72/(hi-lo)]);
 const path=points.map(([x,y])=>x*6+','+y*2).join(' '),base=16+144*(hi-t.frozen_f1)/(hi-lo);
 return '<div class="train"><div class="plot"><svg viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="shadePlot" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--chart)" stop-opacity=".23"/><stop offset="1" stop-color="var(--chart)" stop-opacity="0"/></linearGradient></defs><line x1="0" x2="600" y1="'+base+'" y2="'+base+'" stroke="#ce924a" stroke-width="2" stroke-dasharray="6 5"/><polygon points="36,170 '+path+' 564,170" fill="url(#shadePlot)"/><polyline fill="none" stroke="var(--chart)" pathLength="1" stroke-width="3" stroke-linejoin="round" points="'+path+'"/></svg>'+
 points.map(([x,y],i)=>'<button aria-label="Epoch '+(i+1)+', F1 '+ys[i].toFixed(4)+'" data-epoch="'+(i+1)+'" style="left:'+x+'%;top:'+y+'%" title="Macro F1 '+ys[i].toFixed(4)+'"></button><small style="left:'+x+'%">'+(i+1)+'</small>').join('')+'</div><div><h3>Multilingual E5 · action classification</h3><p class="muted">Select an epoch to see development scores on '+t.dev+' examples. The dashed line marks the frozen model’s macro F1 of '+t.frozen_f1.toFixed(3)+'.</p><div id="epochInfo"></div><p class="muted micro">Epoch '+t.chosen+' peaked at '+t.best_f1.toFixed(3)+'. Fine-tuning did not beat the frozen baseline. The lab uses the earlier classifier with a learned task linker and rules.</p></div></div>'
}
function chooseEpoch(n){
 const d=window.EXPERIMENT.train.history[n-1];mark('epoch',String(n));html('epochInfo','<b>Epoch '+n+'</b> &nbsp; Macro F1 <b>'+d.macro_f1.toFixed(3)+'</b> &nbsp; Accuracy <b>'+pc(d.accuracy)+'</b>');
}
const focusLabels={REASSIGN:'Owner',SET_DEADLINE:'Date',NONE:'Keep',REVIEW:'Review',INVALID:'Invalid',CANCEL:'Cancel',CREATE:'New',MULTIPLE:'Multi'};
function drawMatrix(){
 const cs=study[cohort].cases;
 const focus=cs.map(c=>c.runs[algorithm].focus).filter(Boolean);
 const axes=[...new Set(focus.flat())],rows=axes.filter(x=>focus.some(r=>r[0]===x)),cols=axes.filter(x=>focus.some(r=>r[1]===x));
 const vals=rows.map(x=>cols.map(y=>focus.filter(r=>r[0]===x&&r[1]===y).length));const high=Math.max(...vals.flat());
 html('matrix','<div class="heat" style="--cols:'+cols.length+'"><small>Label ↓</small>'+cols.map(y=>'<small>'+focusLabels[y]+'</small>').join('')+
 rows.map((x,i)=>'<small>'+focusLabels[x]+'</small>'+cols.map((y,j)=>{
 const v=vals[i][j],label=focusLabels[x]+' → '+focusLabels[y]+' · '+v;
 return '<button data-pair="'+x+'|'+y+'" aria-label="'+label+'" title="'+label+'" '+(!v?'disabled':'')+' style="--intensity:'+(v?14+v/high*68:0)+'%;--heat:'+(x===y?'var(--chart)':'#f19261')+'" class="'+(v/high>.62&&x===y?'strong':'')+'">'+v+'</button>'
 }).join('')).join('')+'</div>');
 all('[data-pair]').forEach(b=>b.onclick=()=>{cell=b.dataset.pair;filterBy='all';$('caseFilter').value=filterBy;listCases()});
 $('caseFilter').onchange=e=>{filterBy=e.target.value;cell=null;listCases()};
 $('resetGrid').onclick=()=>{cell=null;filterBy='all';$('caseFilter').value='all';listCases()};listCases();
}
function listCases(){
 const rows=study[cohort].cases;
 mark('pair',cell);
 const items=rows.map((c,i)=>[i,c,c.runs[algorithm]]).filter(([i,c,r])=>cell?r.focus?.join('|')===cell:filterBy==='all'||Boolean(r.ok)===(filterBy==='ok'));
 html('cases','<div class="between row caseSub"><span>'+(cell?cell.split('|').map(x=>focusLabels[x]).join(' → '):algNames[algorithm])+'</span><span>'+items.length+' of '+rows.length+'</span></div><div class="caseScroll">'+(items.map(([i,c,r])=>'<button class="menuItem" data-case="'+i+'"><span><small class="mono">'+esc(c.code)+'</small><b>'+esc(c.turns.at(-1)[1])+'</b></span><span class="tag tag-'+(r.ok?'create':'cancel')+'">'+(r.ok?'Exact':r.valid?'Mismatch':'Invalid')+'</span>'+ico('right',15)+'</button>').join('')||'<p class="muted">No cases match this selection.</p>')+'</div>');
 all('[data-case]').forEach(b=>b.onclick=()=>openCase(rows[+b.dataset.case]))
}
function openCase(c){
 const r=c.runs[algorithm],tiles=a=>snapshot(a.map(([title,owner,deadline,status])=>({title,owner,deadline,status})));
 popup('Case · '+c.code,c.turns.map(([s,t])=>'<p class="utter"><b>'+esc(s)+'</b> '+esc(t)+'</p>').join('')+
 '<div class="twins"><div><h3>Expected board</h3>'+tiles(c.expected)+'</div><div><h3>'+algNames[algorithm]+'</h3>'+(r.valid?tiles(r.actual):'<p>The model returned invalid output.</p>')+'</div></div>'+
 (r.focus?'<p class="callout">Expected '+esc(focusLabels[r.focus[0]])+' · '+esc(r.want)+' &nbsp; / &nbsp; Predicted '+esc(focusLabels[r.focus[1]])+' · '+esc(r.target)+'</p>':'')+
 (offline||algorithm==='Qwen'?'':btn('try','play','Replay in lab','primary')),true);
 if($('try'))$('try').onclick=()=>{version=algorithm==='PT05'?'latest':algorithm==='PT03'?'first':'updated';method=algorithm in methods?algorithm:'State';shut();launch('',toList(c.turns),c.roster,'Case '+c.code)}
}

function resource(key,label,icon='download',open=false,cl='soft'){
 const paths={'/review':'PlanTrace-Review.html','/05':'PlanTrace-05-Reader.html','/04':'PlanTrace-04-Reader.html','/01':'earlier/PlanTrace.html','/02':'earlier/PlanTrace-Model-Lab.html'};
 if(!available.includes(key))return '';
 const href=offline?fileURL(key):key;
 return '<a class="btn '+cl+'" href="'+esc(href)+'" '+(open?'target="_blank" rel="noopener"':'download="'+(paths[key]||key.slice(1))+'"')+'>'+ico(icon,15)+label+'</a>'
}
function reviewPage(){
 const parts=[['Training',92,'#229472'],['Development',32,'#9388d7'],['Test',36,'#e89a56']];
 html('study',heading('Earlier review · 05','For the current pilot, select Studio 08 → Review results',resource('/review','Open review form','rise',true,'primary'))+
 '<div class="statGrid">'+panel('users','Planned sample','<div class="overview">'+ring(160/792,'20.2%','Sample share')+'<div><h2>160 decisions</h2><p class="muted">One decision per chat, drawn from 792 original records. Every case comes from a different scenario family.</p></div></div><div class="strip">'+parts.map(([x,n,c])=>'<i style="width:'+n/1.6+'%;background:'+c+'"></i>').join('')+'</div><div class="row between wrap">'+parts.map(([x,n,c])=>'<span class="legend"><em style="background:'+c+'"></em>'+x+' <b>'+n+'</b></span>').join('')+'</div>','<span class="tag tag-review">Pending</span>')+
 panel('review','What reviewers decide','<h3>Which action does the speaker intend?</h3><p class="muted">Mark a creation, reassignment, date change, cancellation or no change. Pick the task in creation order, or request clarification if the target is ambiguous.</p><h3>Can the tracker handle new phrasing?</h3><p class="muted">Use the second part of the form to add original fictional examples. A second reviewer should label the same examples independently.</p>')+'</div>'+
 panel('list','Run a blind audit','<div class="steps">'+[['Work independently','Give two reviewers separate copies of the blank HTML form. Use distinct aliases. Keep the notebook and the model dashboard closed while reviewing.'],['Save both responses','Download the two JSON files. Name them reviewer_A.json and reviewer_B.json. Retain the originals. Use resolution.json for an independent adjudicator if needed.'],['Measure agreement','Choose Two reviews in Notebook 05. Report the number jointly reviewed, agreement and unresolved cases. Keep the new-chat results separate.']].map(([t,s],i)=>'<div><span>0'+(i+1)+'</span><h3>'+t+'</h3><p class="muted">'+s+'</p></div>').join('')+'</div>',resource('/PlanTrace-Review.html','Save form'))+
 '<div class="callout">'+ico('info')+'<span>Only the sample is prepared. No human scores are claimed. Keep personal names, phone numbers and private messages out of the study.</span></div>');
}
function renderFiles(){
 const find=k=>available.find(n=>n.startsWith('/'+k+'_')&&n.endsWith('.ipynb'));
 const row=(n,heading,desc,links)=>!links?'':'<div class="fileRow"><span class="tile a'+(n%4)+'">'+(typeof n==='number'?'0'+n:ico(n,20))+'</span><div><h3>'+heading+'</h3><p class="muted">'+desc+'</p></div><div class="row wrap">'+links+'</div></div>';
 const line=(idx,index,desc,links='')=>row(idx,index,desc,resource('/0'+idx,'Reader','book',true)+resource(find('0'+idx),'Notebook')+links);
 const data=resource('/PlanTrace-05-Data.zip','Input data');
 html('files',heading('Project files','PlanTrace · AIDC 3063 Natural Language Processing',resource('/PlanTrace-08-Results.zip','Download project 08','download',false,'primary')+resource('/backups','Earlier backup','folder',true))+
 '<div class="banner"><div class="bannerArt">'+mesh()+'</div><div><span class="overline">'+(offline?'OFFLINE REPLAY':'CLASSROOM DEMO')+'</span><h2>'+(offline?'60 conversations, ready to play':'Replay version 05 without Wi-Fi')+'</h2><p>'+(offline?'This page includes 540 saved runs. The review form, notebook and input archive are also included. Run python serve.py for new conversations.':'Save the interactive lab as a single HTML file. Replay all 60 conversations, compare trackers and inspect the saved charts in a browser.')+'</p></div>'+(offline?btn('how','lab','Run the app','lime'):resource('/PlanTrace-Replay.html','Save offline replay','download',false,'lime'))+'</div>'+
 panel('book','Notebooks and reports',
 line(8,'External validation and reviewer agreement','Compare domains and explore the 12-chat pilot',resource('/review-summary.csv','Review results CSV')+resource('/PlanTrace-08-Data.zip','Input data')+resource('/PlanTrace-08-Run.zip','Saved run')+resource('/Review-08-12.html','12-chat review form')+resource('/PlanTrace-Review-12.zip','Form ZIP'))+
 line(7,'Robust task tracking','Title learning, spelling variants, safety checks and paired comparisons',resource('/PlanTrace-07-Data.zip','Input data')+resource('/decisions07.csv','Scores CSV')+resource('/PlanTrace-07-Run.zip','Saved run'))+
 line(6,'AI lab','Spelling stress tests and independent review',resource('/Review-06.html','Review form'))+
 line(5,'Evaluation and review','Language probes, error analysis and reviewer agreement',data+resource('/PlanTrace-05-Kit.zip','Full kit'))+
 line(4,'Model optimization','Task selection and multilingual E5 experiment',resource('/PlanTrace-04-Data.zip','Input data')+resource('/PlanTrace-04-Kit.zip','Full kit'))+
 line(3,'End-to-end tracker','Event extraction, task tracking and evaluation',resource('/PlanTrace-Extended.zip','Input data')+resource('/PlanTrace-Report.pdf','03 report','doc',true))+
 line(2,'Model training','Feature comparisons, development scores and error analysis',resource('/PlanTrace-Roman-Urdu.zip','Input data'))+
 line(1,'Data exploration','Cleaning, splits and descriptive statistics',resource('/PlanTrace-Roman-Urdu.zip','Input data'))+
 row('folder','Notebooks 01–03','Initial data, training and end-to-end project files',resource('/PlanTrace-Project.zip','Project 01–03'))+
 row('review','Earlier review · 05','Original offline form for two reviewers',btn('goReviews','review','Review guide')+resource('/PlanTrace-Review.html','Save form')),'','fileCard')+
 '<div class="callout">'+ico('info')+'<span>For Colab, open the .ipynb file and supply its matching data archive when prompted. The reader shows the saved outputs without running any code.</span></div>');
 $('goReviews').onclick=()=>openTab('study');if($('how'))$('how').onclick=offlineInfo;
}

const localfiles={};
function fileURL(key){
 if(!localfiles[key]){
 const [mime,value]=window.EMBEDDED[key];
 const data=Uint8Array.from(atob(value),c=>c.charCodeAt(0));
 localfiles[key]=URL.createObjectURL(new Blob([data],{type:mime}));
 }
 return localfiles[key]
}
function coverageWidget(){
 return '<div class="train"><div><h3>Original challenge · 54 matched chats</h3><p class="muted">Move the slider to keep only higher-ranked edits. The slider uses saved scores from 36 clear and 18 ambiguous turns. It leaves the live tracker unchanged.</p><input id="limit" type="range" aria-label="Include more edits" min="0"><div class="between row muted micro"><span>Stricter</span><b id="cutoff"></b><span>More edits</span></div></div><div id="impact" aria-live="polite"></div></div>'
}
function updateCoverage(reset){
 const data=window.EXPERIMENT.curves[$('curveModel').value],range=$('limit');
 if(reset){range.max=data.length-1;range.value=range.max}
 const r=data[+range.value];
 $('cutoff').textContent='Min. score '+r.cutoff.toFixed(3);
 const stat=(k,a,b,c)=>'<div class="summaryLine"><div class="between row"><span>'+k+' · '+a+' / '+b+'</span><b>'+pc(a/b)+'</b></div><div class="track"><i style="width:'+a*100/b+'%;background:'+c+'"></i></div></div>';
 html('impact',stat('Clear edits applied',r.clear,36,'var(--chart)')+stat('Correct among applied',r.correct,r.n,'#9185d6')+'<p class="muted micro">'+(36-r.clear)+' clear edits deferred · '+(r.n-r.clear)+' ambiguous edits applied</p>')
}
