'use strict';
const {qs:Q,docs:D,cues:C,focus:F,days,names,sets,chapters,start,pairs,notes,core}=COURSE;
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const root=$('#app'), layer=$('#layer'), letters='ABCDE', STORAGE='pystudy.zh.1';
const all=Array.from({length:508},(_,i)=>i+1), more=core.course, ids=[...all,...more];
const selected=[...core.mandatory,...core.optional], mainIds=new Set(selected);
const sideNames=['编程与基础','机器学习与 AI'];
const sides=core.groups.map(side=>side.flatMap(g=>g.ids));
const domains=core.groups.flat(), sectionOf=new Map(domains.flatMap((g,j)=>g.ids.map(n=>[n,j])));
const topicIcons=['code','text','branch','box','code','layers','file','review','laptop','spark'];
const blank=()=>({study:studyBlank(),record:{},saved:[],draft:{},runs:{},last:'',day:0,tab:0,side:0,read:{},lastDoc:'',today:'',attempts:0,large:false});
let state=blank(), writable=true;
try{Object.assign(state,JSON.parse(localStorage.getItem(STORAGE)||'{}'))}catch{writable=false}
let stack=[{v:'home'}],dialog='',confirmAction='',toastTimer;
const topView=()=>stack[stack.length-1];
const focusOf=n=>F[Q[n].focus];
function studyRefs(n){
 const q=Q[n],list=[C[q.ref]];
 for(const key of focusOf(n).links){
  const other=C[key];
  if(!list.some(a=>a[2]===other[2]&&a[3]===other[3]))list.push(other)
 }
 return list
}
const byPage=(n,c,page=0)=>C[Q[n].ref].length===4&&studyRefs(n).some(a=>a[2]===c&&(!page||a[3]===page));
const refName=n=>C[Q[n].ref][4]?'题库补充':Q[n].ext?'课件延伸':'对应课件';
const e=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const act=(action,html,cls='',props='')=>`<button type="button" class="${cls}" data-do="${action}" ${props}>${html}</button>`;
const ico=(a,i,label,cls='',solid=false)=>act(a,icon(i,23,solid),'icon '+cls,`aria-label="${label}" title="${label}"`);
const goRight=icon('right',18), source=n=>n>508?'自测 '+(n-508):'原题 '+n;
const qtype=n=>Q[n].key==='_'?([118,119].includes(n)?'编程':'填空'):n===481?'判断':Q[n].key.length>1?'多选':'单选';
const rec=n=>state.record[n], wrong=()=>ids.filter(n=>rec(n)?.ok===false), count=l=>l.filter(n=>rec(n)).length, mastered=l=>l.filter(n=>rec(n)?.ok).length;
const percent=(x,n)=>n?Math.round(100*x/n):0;
const bar=(x,n,cls='')=>`<div class="bar ${cls}"><i style="width:${n?100*x/n:0}%"></i></div>`;
const pill=(i,cls='')=>`<span class="glyph ${cls}">${icon(i)}</span>`;
const noteStorage=()=>writable?'':'<p class="notice">本机存储不可用，进度只能保留到应用关闭。</p>';
function persist(){
 try{localStorage.setItem(STORAGE,JSON.stringify(state));writable=true}
 catch{writable=false;toast('进度暂时无法写入本机，请勿关闭应用')}
}
function toast(msg){
 let t=$('#toast');t.textContent=msg;t.hidden=false;
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,1800);
}
function nav(v){
 return `<nav class="dock"><div>${[['home','home','练习'],['library','book','课件'],['review','review','复盘']].map(([k,i,t])=>act('tab:'+k,icon(i,23)+t,k===v?'active':'',k===v?'aria-current="page"':'')).join('')}</div></nav>`
}
function header(title,right='',back=true,extra=''){
 return `<header class="top ${back?'inner':''}">${back?ico('back','back','返回'):''}<h1>${title}</h1>${right}${extra}</header>`
}
function push(v,p={}){if(dialog)hide();topView().y=window.scrollY;stack.push({v,...p});render()}
function tab(v){if(dialog)hide();stack=[{v}];render()}
function back(){
 if(dialog){hide();return true}
 if(stack.length>1){
  const old=stack.pop(),p=topView();
  if(old.v==='quiz'&&p.v==='quiz'&&!p.k.startsWith('view')){state.last=p.k;persist()}
  render(p.y||0);return true
 }
 if(topView().v!=='home'){tab('home');return true}
 return false
}
window.androidBack=back;
function show(html,what,full=false){
 if(!dialog)topView().focus=document.activeElement;
 dialog=what;layer.hidden=false;root.inert=true;
 document.body.classList.add('blocked');
 layer.className=full?'full':'';
 layer.innerHTML=`<article class="${full?'imagepage':'sheet'}" role="dialog" aria-modal="true">${html}</article>`;
 layer.querySelector('button')?.focus({preventScroll:true});codeHints()
}
function hide(){
 const update=dialog==='slide'&&topView().v==='work';
 dialog='';root.inert=false;layer.hidden=true;layer.innerHTML='';document.body.classList.remove('blocked');
 if(update)return render(scrollY);
 topView().focus?.focus({preventScroll:true});
 if(clockReady)queueMicrotask(studyWake)
}
const sheetHead=(title)=>`<div class="sheetHead"><h2>${title}</h2>${ico('close','close','关闭')}</div>`;
function confirmDo(msg,label,action){
 confirmAction=action;show(sheetHead(label)+`<p>${msg}</p><div class="actions">${act('close','取消','soft')+act('confirm',label,'primary')}</div>`,'confirm')
}
function render(y=0){
 if(dialog)hide();const p=topView();document.documentElement.classList.toggle('large',state.large);
 if(writable)$('#toast').hidden=true;
 root.innerHTML=({home,plan,work:stepWork,review,library,quiz,search,doc,result,about,labIndex,lab,focusList,guide,coverage})[p.v](p);
 codeHints();
 window.scrollTo(0,y);
 if(p.v==='search'){
  fillSearch();if(!p.term)$('#keyword').focus({preventScroll:true});
  if(y)window.scrollTo(0,y)
 }
 scheduleStudyClock()
}
const types={
 starter:['入门 12 题',start,'spark'],bank:['全部原题',all,'layers'],lastyear:['“去年”专练',chapters[9][1],'calendar'],
 multi:['多选题',selected.filter(n=>Q[n].key.length>1),'card'],written:['填空与编程',selected.filter(n=>Q[n].key==='_'),'pen'],
 compare:['相似题对照',pairs,'link'],flags:['易混与勘误',all.filter(n=>Q[n].flag),'light'],extra:['课件自测',more,'book'],
 original:['精选原题',core.original,'layers'],supplement:['新增课件题',more.filter(n=>n>544),'book'],
 optional:['七天选练',core.optional,'spark'],main:['均衡题库',selected,'layers']
};
const focusMain=F.map(g=>g.ids.filter(n=>mainIds.has(n)));
const hasOriginal=F.map(g=>g.ids.some(n=>n<=508));
function group(k){
 if(types[k])return types[k];
 if(k.startsWith('point')){
  const j=+k.slice(5);
  return [F[j].title,focusMain[j],'book']
 }
 if(k.startsWith('focus')){
  const f=F[+k.slice(5)];
  return [f.title,f.ids,'book']
 }
 if(k==='wrong')return ['错题重练',wrong(),'mark'];
 if(k==='fav')return ['我的收藏',state.saved,'star'];
 if(k==='new')return ['主练未做题',selected.filter(n=>!rec(n)),'layers'];
 if(k==='random')return ['均衡 20 题',balancedRound(10),'roll'];
 if(k==='repair')return ['查漏补缺 10 题',balancedRound(5,true),'light'];
 const i=+k.slice(1);
 if(k[0]==='b')return [domains[i].title,domains[i].ids,topicIcons[i]||'spark'];
 if(k[0]==='t')return [names[i],sets[i],topicIcons[i]];
 if(k[0]==='d')return [days[i][1],days[i][2],'calendar'];
 if(k[0]==='c')return [chapters[i][0],chapters[i][1],'file'];
 if(k[0]==='x'){const doc=D[k.slice(1)];return [doc.name+'自测',doc.extra,'book']}
 return [state.runs[k]?.name||'专项练习',state.runs[k]?.list||[],'code']
}
function sample(list,n){
 const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a.slice(0,n)
}
// Within each half, spread questions over different topics. Draw new questions
// before repeats, and prefer daily exercises to unattempted mock questions.
function balancedRound(amount,repair=false){
 const seen=focusMain.map(group=>group.some(rec));
 const rank=n=>{
  const a=rec(n);
  if(!a)return repair?2:0;
  if(!a.ok)return repair?0:1;
  if(state.saved.includes(n)||study().first[n]===false||study().help[n])return repair?1:2;
  return 3
 };
 const halves=sides.map(pool=>{
  const byTopic=new Map(),round=[];
  const eligible=pool.filter(n=>repair||Q[n].key!=='_');
  for(const n of sample(eligible,eligible.length)){
   const k=sectionOf.get(n);
   if(!byTopic.has(k))byTopic.set(k,[]);
   byTopic.get(k).push(n)
  }
  const priority=n=>rank(n)*4+2*Number(!study().mock&&mockIds.has(n))+Number(seen[Q[n].focus]);
  const buckets=[...byTopic.values()];
  for(const l of buckets)l.sort((a,b)=>priority(a)-priority(b));
  while(round.length<amount){
   const ready=buckets.filter(l=>l.length);
   const best=Math.min(...ready.map(l=>priority(l[0])));
   const candidates=ready.filter(l=>priority(l[0])===best);
   for(const l of sample(candidates,candidates.length)){
    round.push(l.shift());if(round.length===amount)break
   }
  }
  return round
 });
 return halves[0].flatMap((n,j)=>[n,halves[1][j]])
}
const item=(action,title,sub,left='',right=goRight,cls='')=>act(action,`${left}<span class="rowText"><b>${title}</b>${sub?`<small>${sub}</small>`:''}</span>${right}`,'row '+cls);
function groupRow(k,i,sub=''){
 const [title,l,ic]=group(k),done=count(l);
 const suffix=`<span class="qty">${done?`<b>${done}</b> / `:''}${l.length} 题</span>${goRight}`;
 return item('set:'+k,title,sub||(done?bar(done,l.length):''),pill(ic,'tone'+(i%5)),suffix)
}
function latest(){const s=state.runs[state.last];return s&&!s.finished?s:null}
function scopeInfo(){
 const n=count(selected),pass=mastered(selected);
 show(sheetHead('均衡题库 · '+selected.length+' 题')+`<div class="rules">
 <p>从 508 道原题中精选 148 道，保留 ${core.originalTopics} 个原题考点。再配 132 道课件自测，其中 96 道为本版新增。原卷和自测分开编号。</p>
 <h3>两个方向各 140 题</h3>
 <p>编程与基础包括 Python、计算机基础和数据处理。机器学习与 AI 包括模型评估、语言、视觉、大模型、智能体、具身智能、AIGC 和伦理。按教学主题分组，实际考试比例以老师通知为准。</p>
 <h3>怎么练</h3>
 <p>七天安排 256 题必做、24 题选练。均衡 20 题从两个方向各抽 10 道客观题，优先未做题。查漏补缺各抽 5 道，先练错题和标星、看过提示的题。</p>
 <p>主练已做 ${n} 道，最近答对或自评掌握 ${pass} 道。原卷区保留全部 508 道原题和对照图，未选入的题不计入主练进度。</p>
 </div>`+act('set:repair','查漏补缺 10 题'+goRight,'primary wide')+act('close','知道了','plain wide'),'scope')
}
function coverage({original=false,mode=0}){
 const metrics=focusMain.map((l,i)=>{
  const done=count(l),err=done-mastered(l);
  return {i,l,done,err,order:err?0:!done?1:done<l.length?2:3}
 });
 const seen=metrics.filter(m=>m.done).length,miss=metrics.filter(m=>m.err).length;
 const block=metrics.filter(m=>hasOriginal[m.i]===original);
 const choices=[['全部',block],['未练',block.filter(m=>!m.done)],['有错题',block.filter(m=>m.err)]];
 const rows=choices[mode][1].slice().sort((a,b)=>a.order-b.order||b.err-a.err||
  sectionOf.get(a.l[0])-sectionOf.get(b.l[0])||a.i-b.i);
 const list=rows.map(({i,l,done,err})=>{
  const g=domains[sectionOf.get(l[0])],ready=done===l.length&&!err;
  const text=err?'错 '+err+' 题':!done?'未练':ready?'已练完':'练过';
  return item('guide:'+i,e(F[i].title),e(g.title)+' · 已练 '+done+' / '+l.length+' 题',
   pill(err?'replay':ready?'check':original?'code':'book',err?'tone3':ready?'good':original?'tone0':'tone1'),
   '<span class="qty '+(err?'badInk':ready?'goodInk':'')+'">'+text+'</span>'+goRight)
 }).join('');
 return `<div class="page coverage">${header('查漏补缺',ico('scope','info','题库范围'))}
 <section class="coverageHead"><div class="flex"><h2>练过 ${seen} / ${metrics.length} 个考点</h2><small>${miss} 个有错题</small></div>
 ${bar(seen,metrics.length)}
 <p>主练中每个考点提交过一题就算练过。优先重练错题和标星题，其次补未练的考点。</p>
 ${act('set:repair','查漏补缺 10 题 · 两边各 5 题'+goRight,'primary wide')}</section>
 <div class="switch">${[false,true].map((v,j)=>act('coverageTab:'+j,(v?'原题考点 ':'课件补充 ')+hasOriginal.filter(t=>t===v).length,original===v?'selected':'',`aria-pressed="${original===v}"`)).join('')}</div>
 <div class="pointFilters">${choices.map(([t,l],j)=>act('coverageMode:'+j,t+' '+l.length,j===mode?'on':'',`aria-pressed="${j===mode}"`)).join('')}</div>
 ${list?'<div class="rows">'+list+'</div>':empty(mode===1?'这一组都练过了':'这一组暂无错题','可以回看讲解，或换一组练习。','coverageMode:0','查看全部考点')}
 </div>`
}
function sideSwitch(){
 return `<div class="directions" role="group" aria-label="选择主练方向">${sides.map((l,j)=>{
  const n=count(l),active=state.side===j;
  return act('side:'+j,`<strong>${sideNames[j]}</strong><span><b>${n}</b> / ${l.length} 题</span>${bar(n,l.length)}`,'side'+(active?' active':'')+(j?' ai':''),`aria-pressed="${active}"`)
 }).join('')}</div>`
}
function catalog(){
 const rows=keys=>'<div class="rows">'+keys.map((k,j)=>groupRow(k,j)).join('')+'</div>';
 if(state.tab===1)return `<p class="rangeHint">完整保留 508 道原题和原卷图，按原题号搜索。</p>`+rows(['bank',...chapters.map((_,j)=>'c'+j)]);
 if(state.tab===2)return `<h3>主练专项</h3>`+rows(['starter','written','multi','original','extra','supplement','optional','main'])+`<h3>原卷拓展</h3>`+rows(['lastyear','compare','flags',...sets.map((_,j)=>'t'+j)]);
 return sideSwitch()+rows(core.groups[state.side].map(g=>'b'+domains.indexOf(g)))
}
function home(){
 const i=dayNow();
 const shortcut=(i,name,a,t)=>act(a,pill(i,'tone'+t)+'<span>'+name+'</span>','shortcut');
 return `<div class="page base">
 ${header('<span class="brand"><span>&gt;_</span>机考练习簿</span>',ico('search','search','搜索题目或课件'),false)}
 ${noteStorage()}
 ${planHero(i)}
 <div class="quick">${shortcut('light','查漏补缺','coverage',0)+shortcut('roll','均衡 20 题','set:random',2)+shortcut('calendar','七天计划','plan',1)+shortcut('mark','错题 '+wrong().length,'set:wrong',3)}</div>
 <section class="catalog">
 <div class="flex heading"><h2>均衡题库</h2>${act('scope',`主练已做 ${count(selected)} / ${selected.length} ${icon('info',16)}`,'quiet')}</div>
 <div class="switch">${['按专题','原卷','专项练'].map((t,j)=>act('filter:'+j,t,j===state.tab?'selected':'',`aria-pressed="${j===state.tab}"`)).join('')}</div>
 ${catalog()}</section>
 ${act('about','关于题库与判分'+goRight,'helpLink')}
 </div>${nav('home')}`
}
function review(){
 const n=count(selected),good=mastered(selected),err=wrong(),a=ids.filter(id=>rec(id)).sort((a,b)=>rec(b).at-rec(a).at);
 const daily=state.today===new Date().toDateString()?state.attempts:0;
 const mistakes=domains.map((g,i)=>[i,g.ids.filter(n=>rec(n)?.ok===false)]).filter(t=>t[1].length).sort((a,b)=>b[1].length-a[1].length);
 const old=Object.entries(state.runs).filter(([,r])=>r.legacy&&!r.finished&&r.list.some(id=>!r.results[id]));
 return `<div class="page base">${header('复盘',ico('about','info','关于和设置'),false)}
 ${noteStorage()}
 <section class="summary"><div class="flex"><small>主练进度</small>${act('scope','范围说明'+goRight,'quiet')}</div><div class="num">${n} <span>/ ${selected.length} 题</span></div>${bar(n,selected.length)}
 <div class="stats"><span><b>${good}</b>已答对 / 自评掌握</span><span><b>${count(more)}<small> / ${more.length}</small></b>课件自测</span><span><b>${daily}</b>今日作答</span></div></section>
 <div class="rows">
 ${item('set:repair','查漏补缺 10 题','两边各 5 题 · 优先错题和薄弱点',pill('light','tone1'))}
 ${item('set:wrong','错题重练','重新答对就移出，含原卷和课件自测',pill('mark','tone3'),err.length+goRight)}
 ${item('set:fav','我的收藏','做题时点星标留存',pill('star','tone2'),state.saved.length+goRight)}
 ${item('set:new','主练未做题','按七天的顺序补齐',pill('layers'),(selected.length-n)+goRight)}
 ${item('set:bank','原卷记录','含精选外的原题',pill('file','tone4'),count(all)+' / 508'+goRight)}
 </div>
 ${mistakes.length?`<h2>先补薄弱点</h2><div class="rows">${mistakes.map(([i,l])=>item('weak:'+i,domains[i].title,l.length+' 道错题',pill(topicIcons[i]||'spark'))).join('')}</div>`:''}
 ${state.oldPaper?.mock?`<p class="muted priorScore">旧版限时测首次成绩　${state.oldPaper.mock.score} / 26　·　与新版分开记录</p>`:''}
 ${old.length?`<h2>旧版未完成练习</h2><div class="rows">${old.map(([k,r])=>item('old:'+k,e(r.name),'还剩 '+r.list.filter(id=>!r.results[id]).length+' 题 · 保留原进度',pill('replay'))).join('')}</div>`:''}
 <h2>最近作答</h2>${a.length?`<div class="rows">${a.slice(0,15).map(id=>qrow(id,'history')).join('')}</div>`:empty('还没有作答记录','做完第一题，进度就会出现在这里。','set:starter','从入门题开始')}
 </div>${nav('review')}`
}
function qrow(n,action='jump'){
 const q=Q[n],r=rec(n);
 return item(action+':'+n,e(q.title),source(n)+'　'+(q.code?e(q.code.split('\n')[0]):C[q.ref][0]),r?pill(r.ok?'check':'close',r.ok?'good':'bad'):pill('pen'),'','qrow')
}
function empty(title,info,a,t){return `<div class="empty">${pill('spark','tone2')}<h3>${title}</h3><p>${info}</p>${act(a,t,'primary')}</div>`}
function about(){
 return `<div class="page">${header('关于和设置')}
 <div class="rows">${item('font','大号题目文字','放大题干、选项和解析',pill('text'),state.large?'已开启':'已关闭')}</div>
 <section class="prose"><h2>机考练习簿</h2><p>安卓离线版 3.0　·　计算机与人工智能</p>
 <h3>题目从哪里来</h3><p>原题的编号、答案和对照图取自《Python机考练习簿》。保留 17 组原卷和重复题。手机题面做了精简、代码排版与必要的选项补写。主练选入 148 道原题和 132 道课件自测题。自测由课件知识点改编，题目场景和讲解用于辅助理解。第 3 版新加了 96 道，编号为自测 37 至 132。</p>
 <h3>如何判分</h3><p>单选和判断选一项。多选按整组判定，不计部分分。填空和编程题核对后自评，不会执行你输入的代码。错题按最近一次作答更新，收藏独立保留。</p>
 <p>有争议时，手机练习以当前题面和讲解为准，另列原卷答案。第 285、448 题采用修正后的判分。部分单选题存在多个合理选项，选任意一个均可。原解析可能沿用了不同的选项顺序，建议先看本题讲解。</p>
 <h3>动手试一试</h3><p>按知识点把题目分成 ${F.length} 组。课件页另有 15 个交互示例，可以改变数值或逐步观察执行结果。切换示例会记录七天计划里对应的学习进度，不影响答题成绩。</p>
 <h3>怎样使用课件</h3><p>共 12 份、864 页，按文件实际页序定位。课件关联分为直接对应、课件延伸、题库补充。后两类会说明只供延伸阅读的页码。第 5 章由演示文稿转换，动画和视频以静态预览呈现。搜索覆盖可提取的文字，图片和公式可能搜不到。</p>
 ${act('planInfo','七天计划与自动打勾规则'+goRight,'soft wide')}
 <h3>从旧版更新</h3><p>原题、自测 1 至 36 的题号不变。已交过的题自动计入对应任务。新题需要补做，限时卷需要重新交卷。旧题单可在复盘页继续。</p>
 <h3>本机保存</h3><p>不需要登录。进度、作答和填空草稿保存在本机。清除应用数据或卸载会清空记录。题库与课件供个人学习，计划和覆盖比例不代表正式考试的出题规则。</p>
 </section></div>`
}
const aiTopics=domains.slice(9);
const focusCategories=[...names.slice(0,9),...aiTopics.map(g=>g.title)];
const units=focusCategories.map(()=>[]);
F.forEach((f,i)=>{
 const votes=names.map((_,t)=>f.ids.filter(n=>Q[n].topic===t).length);
 const max=Math.max(...votes);
 const related=aiTopics.findIndex(g=>g.doc===C[Q[f.ids[0]].ref][2]);
 units[max?votes.indexOf(max):9+Math.max(0,related)].push(i)
});
function focusList({unit=0}){
 const groups=units.map((list,t)=>{
  const expanded=t===unit,head=act('expandUnit:'+t,pill(topicIcons[t]||'spark','tone'+t%5)+`<b>${focusCategories[t]}</b><small>${list.length} 个</small>`+(expanded?icon('down',19):goRight),'unitHeader',`aria-expanded="${expanded}"`);
  const entries=expanded?list.map(i=>{
   const f=F[i],l=focusMain[i],err=l.filter(n=>rec(n)?.ok===false).length;
   return item('guide:'+i,e(f.title),`主练 ${count(l)} / ${l.length} 题${err?'　待重练 '+err+' 题':''}`,f.lab?pill('code','tone1'):pill('book'))
  }).join(''):'';
  return `<section class="rows unit" id="unit-${t}">${head}${entries}</section>`
 }).join('');
 return `<div class="page">${header('考点串讲',ico('search','search','搜索题目或考点'))}<p class="muted">共 ${F.length} 个考点。先读例子和课件，再做同一考点下的题。绿色代码图标表示有交互示例。</p>${groups}</div>`
}
function guide({i}){
 const f=F[i],refs=new Map(),chosen=focusMain[i],otherIds=f.ids.filter(n=>!mainIds.has(n));
 for(const n of f.ids)for(const a of studyRefs(n)){
  const [title,,doc,pg,other]=a;
  const key=doc+'-'+pg;
  if(!refs.has(key)||refs.get(key)[4])refs.set(key,a)
 }
 const sourceList=[...refs.values()].map(([t,,d,p,other])=>act('page:'+d+':'+p,`<span>${d} · ${p} 页</span><b>${other?'背景阅读 · '+e(D[d].name):e(t)}</b>${goRight}`,'readPoint')).join('');
 const original=chosen.filter(n=>n<=508).length,supp=f.ids.filter(n=>C[Q[n].ref][4]).length;
 const labels=[original?'原题 '+original+' 道':'',chosen.length>original?'自测 '+(chosen.length-original)+' 道':''].filter(Boolean).join('　');
 return `<div class="page study">${header('考点串讲')}
 <section class="prose"><h2>${e(f.title)}</h2><p>${e(f.guide)}</p>${labLink(f.lab)}
 ${act('set:point'+i,'练这个考点 · '+chosen.length+' 题'+goRight,'primary wide')}</section>
 <section class="prose reading"><h3>课件对照</h3>
 ${supp?'<p class="muted">其中 '+supp+' 道题为题库补充，课件用于理解背景。具体方法见题后讲解。</p>':''}
 ${sourceList}</section>
 <div class="heading flex"><h2>配套练习</h2><small>${labels}</small></div>
 <div class="rows">${chosen.map(n=>qrow(n)).join('')}</div>
 ${otherIds.length?`<details class="moreOriginal"><summary>更多原卷题 · ${otherIds.length} 道</summary>
 <div class="rows">${otherIds.map(n=>qrow(n)).join('')}</div>${act('set:focus'+i,'连练全部 '+f.ids.length+' 题','soft wide')}</details>`:''}</div>`
}

function library(){
 const r=state.lastDoc;
 return `<div class="page base">${header('课件',ico('searchDoc','search','搜索课件文字'),false)}
 ${act('searchDoc',icon('search',19)+'搜课件原文或知识点','searchbar')}
 ${r?item('page:'+r+':'+state.read[r],'继续阅读',D[r].name+' · 第 '+state.read[r]+' 页',pill('book','tone1'),goRight,'continue'):''}
 <div class="rows studyLinks">${item('focusList','考点串讲',F.length+' 个考点 · 讲解、课件和练习',pill('book'))}
 ${item('labIndex','动手试一试','15 个交互示例 · 换个条件看结果',pill('code','tone1'))}</div>
 <div class="heading flex"><h2>课件目录</h2><small>12 份，864 页</small></div>
 <div class="rows">${Object.keys(D).sort().map((c,j)=>{
 const d=D[c],n=count(d.extra);
 return item('doc:'+c,d.name,`${d.pages.length} 页　自测 ${n} / ${d.extra.length}`,`<span class="volume tone${j%5}">${c}</span>`)
 }).join('')}</div>${act('set:extra','连练 '+more.length+' 道课件自测题'+icon('forward',18),'primary wide')}</div>${nav('library')}`
}
function recallNote(c,multiple=false){
 const [p,title,note]=D[c].recall;
 return `<details class="recallNote"><summary>${multiple?c+' · ':''}${e(title)}</summary>
 <p>${e(note)}</p>${act('page:'+c+':'+p,'查看课件第 '+p+' 页'+goRight,'quiet blue')}</details>`
}
function doc({c}){
 const d=D[c],page=state.read[c]||+d.section[0][1];
 const l=all.filter(n=>byPage(n,c));
 return `<div class="page">${header(e(d.name),ico('searchDoc','search','搜索课件文字'))}
 <div class="reader">
 ${act('page:'+c+':'+page,`<img src="slides/${c}-${page}.webp" alt="${e(d.name)}第 ${page} 页"><span>${icon('expand',17)} 点击放大</span>`,'sheetPreview')}
 <div class="flex">${act('page:'+c+':1','从头阅读','quiet')}${act('page:'+c+':'+page,'第 '+page+' / '+d.pages.length+' 页'+goRight,'quiet blue')}</div>
 <div class="chips">${d.section.map(([t,p])=>act('page:'+c+':'+p,t+' '+p)).join('')}</div>
 </div><section class="prose"><h2>这章怎么记</h2>${d.intro.map(t=>`<p>${e(t)}</p>`).join('')}
 ${recallNote(c)}<details><summary>${icon('light',19)}${e(d.check[0])}</summary><p>${e(d.check[1])}</p></details></section>
 ${item('set:x'+c,'本章自测','课件改编，已练 '+count(d.extra)+' / '+d.extra.length,pill('pen','tone1'))}
 ${l.length?item('fromDoc:'+c,'关联原题',l.length+' 道 · 含课件延伸',pill('layers')):''}</div>`
}
function search({term='',filter}){
 return `<div class="page">${header('搜索', '',true)}
 <label class="searchbar">${icon('search',20)}<input id="keyword" type="search" value="${e(term)}" placeholder="输入原题号、自测 37 或知识点" autocomplete="off" enterkeyhint="search"></label>
 <div class="switch">${['题目','课件原文'].map((t,i)=>act('searchTab:'+i,t,i===filter?'selected':'')).join('')}</div><div id="hits"></div></div>`
}
function norm(s){return s.toLowerCase().replace(/\s+/g,'')}
function fillSearch(){
 const p=topView(),s=norm(p.term||'');let hits=$('#hits'),items=[];
 if(!s){hits.innerHTML=`<h3 class="subhead">试试这些</h3><div class="chips">${(p.filter?['逻辑回归','循环','目标检测','价值对齐','智能体']:['184','自测 37','切片','精确率','智能体','生成模型']).map(t=>act('term:'+t,t)).join('')}</div>`;return}
 if(!p.filter){
  const number=s.match(/^(课件自测|课件题|自测|课|原题|#)?(\d+)$/);
  const extra=number&&/^(课|自测)/.test(number[1]);
  const n=number&&+number[2]+(extra?508:0);
  if(number&&+number[2]>0&&n<=(extra?Q.length-1:508))items.push(n);
  const l=ids.filter(m=>{let q=Q[m];return m!==n&&norm([q.title,q.code,C[q.ref][0],focusOf(m).title,...q.options,q.why].join(' ')).includes(s)});
  const weight=id=>Number(mainIds.has(id))+2*Number(norm(Q[id].title+' '+Q[id].code).includes(s));
  items.push(...l.sort((a,b)=>weight(b)-weight(a)));
 }else for(const c of Object.keys(D).sort()){
  D[c].pages.forEach((t,i)=>{
   const line=t.replace(/\s+/g,''),j=norm(line).indexOf(s);
   if(j>=0)items.push([c,i+1,line.slice(Math.max(j-10,0),j+s.length+26)])
  })
 }
 let max=p.limit||35;
 hits.innerHTML=items.length?`<p class="subhead">找到 ${items.length} ${p.filter?'页':'题'}</p><div class="rows">${items.slice(0,max).map(x=>p.filter?item('page:'+x[0]+':'+x[1],e(D[x[0]].name)+' · '+x[1]+' 页',e(x[2]),'',goRight,'pagehit'):qrow(x)).join('')}</div>${max<items.length?act('moreHits','显示更多','soft wide'):''}`:`<p class="muted">没有找到匹配内容。试试更短的关键词，或切换搜索范围。</p>`
}
function slide(c,page){
 page=Math.max(1,Math.min(D[c].pages.length,+page||1));
 state.read[c]=page;state.lastDoc=c;persist();
 const d=D[c],txt=d.pages[page-1],related=ids.filter(n=>byPage(n,c,page));
 show(`<div class="imageHead">${ico('close','close','关闭课件')}<b>${e(d.name)}</b>${ico('zoom','expand','放大或还原')}</div>
 <div class="scrollSlide"><div class="picContainer"><img class="zoomable" src="slides/${c}-${page}.webp" alt="${e(d.name)} 第 ${page} 页"></div>
 <section class="caption"><small>${c}　课件第 ${page} 页</small>
 ${readingNote(c,page)}
 ${txt?`<details><summary>本页文字</summary><p>${e(txt.replace(/^计算机与人工智能\s*/,''))}</p><small>文字自动提取，图表、公式和排版以原页为准。</small></details>`:''}
 ${related.length?`<h3>这页关联的练习</h3><div class="chips">${related.map(n=>act('jump:'+n,source(n))).join('')}</div>`:''}
 </section></div>
 <div class="imageNav">${act('page:'+c+':'+(page-1),'上一页','',page===1?'disabled':'')}
 <label><input id="pageJump" type="number" inputmode="numeric" min="1" max="${d.pages.length}" value="${page}" aria-label="课件页码"> / ${d.pages.length}</label>${act('pageGo:'+c,'跳转','blue')}
 ${act('page:'+c+':'+(page+1),'下一页','',page===d.pages.length?'disabled':'')}</div>`,'slide',true);
 recordSlide(c,page)
}
function scans(n,answer){
 const parts=answer?Array.from({length:Q[n].parts},(_,j)=>j+1):[0];
 show(`<div class="imageHead">${ico('close','close','关闭原卷')}<b>原题 ${n} · 第 ${Q[n].page} 页 · ${answer?'解析':'题面'}</b>${ico('zoom','expand','放大或还原')}</div>
 <div class="scrollSlide"><div class="picContainer">${parts.map(j=>`<img class="zoomable" src="scans/${n}-${j}.webp" alt="原题 ${n} 的${answer?'解析第 '+j+' 部分':'题面'}">`).join('')}</div><p class="caption">点图放大，可横向滑动查看。原卷部分解析与选项顺序不一致，请对照手机讲解。</p></div>`,'scans',true)
}
function openSet(k,data,reset=false){
 let [name,list]=data||group(k);
 if(!list.length){
  const t=k==='wrong'?['还没有错题','答错的题会自动放进这里。']:k==='fav'?['还没有收藏','做题时点右上角的星标，下次就能在这里找到。']:['这一组练完了','换一组练习巩固一下。'];
  show(sheetHead(t[0])+`<p>${t[1]}</p>${act('set:random','均衡练 20 题','primary wide')}`,'empty');return
 }
 let r=state.runs[k];
 const parent=stack.findIndex(s=>s.v==='quiz'&&s.k===k);
 if(parent>=0&&(k.startsWith('focus')||k.startsWith('point'))){
  stack=stack.slice(0,parent+1);state.last=k;persist();return render(topView().y||0)
 }
 const sync=/^(b\d+|d\d+|point\d+|x[0-9AB]+|main|original|supplement|extra|optional|multi|written|bank)$/.test(k);
 if(reset||!r||r.finished||['random','repair','new','wrong','fav'].includes(k)||data||!sameList(r.list,list)){
  let pos=sync?Math.max(0,list.findIndex(n=>!rec(n))):0;
  if(reset)pos=0;
  r={list:[...list],name,pos,results:{},picks:{}};
  if(!reset&&sync&&count(list)<list.length){
   r.sync=true
  }
  state.runs[k]=r
 }
 if(r.sync){
  for(const n of list)if(rec(n)&&!r.picks[n]&&r.show!==n)r.results[n]=rec(n);
  r.pos=firstUnfinished(list,r)
 }
 state.last=k;persist();push('quiz',{k})
}
function resume(){
 if(!latest())return tab('home');
 if(latest().plan)return resumeStudy(latest(),state.last);
 push('quiz',{k:state.last})
}
function jump(n,history=false){
 if(dialog)hide();
 const p=topView();
 if(p.v==='quiz'&&qnum()===n)return;
 const k=(history?'view':'one')+n;
 let r=state.runs[k];
 if(history||!r||r.finished){
  r=state.runs[k]={name:history?'回看作答':'单题练习',list:[n],pos:0,picks:{},results:{}};
 }
 if(history&&rec(n))r.results[n]=rec(n);
 else state.last=k;
 persist();push('quiz',{k})
}
const run=()=>state.runs[topView().k],qnum=()=>run().list[run().pos];
function move(i){
 const r=run();if(dialog)hide();
 if(i<0||i>=r.list.length)return;
 r.pos=i;if(!r.mock||!r.ended)r.finished=false;state.last=topView().k;persist();render()
}
function grid(){
 const r=run();
 if(inMock(r))return mockGrid();
 show(sheetHead('答题卡')+`<div class="legend">本轮已答 ${Object.keys(r.results).length} / ${r.list.length} <span class="goodInk">✓ 答对</span> <span class="badInk">× 待练</span></div>
 <div class="grid">${r.list.map((n,j)=>{let a=r.results[n];return act('move:'+j,`${n>508?'课'+(n-508):n}${a?`<sup>${a.ok?'✓':'×'}</sup>`:''}`,(j===r.pos?'current ':'')+(a?(a.ok?'good':'bad'):''))}).join('')}</div>
 <div class="actions">${(r.mock?'':act('restart','重新练习','soft'))+act('finish','查看本轮小结','primary')}</div>`,'grid');
 let el=$('.grid .current');if(el)el.scrollIntoView({block:'nearest'})
}
function highlight(s){
 const rx=/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|#[^\n]*|\b(?:if|and|not|or|else|elif|for|def|class|lambda|while|return|from|import|break|in|pass|True|False|None|continue|with|as|try|except)\b|\b(?:print|int|str|float|len|list|set|range|input|dict|type|sum)\b|\b\d+(?:\.\d+)?\b)/g;
 return s.split(rx).map((t,i)=>i%2?`<span class="${t[0]==='#'?'comment':/^[0-9]/.test(t)?'number':/^['"]/.test(t)?'string':/^(print|int|str|float|len|list|set|range|input|dict|type|sum)$/.test(t)?'fn':'key'}">${e(t)}</span>`:e(t)).join('')
}
const codeBlock=(s,cls='')=>`<pre class="code ${cls}" tabindex="0"><code>${highlight(s)}</code></pre>`;
function codeHints(){
 for(const pre of $$('.code')){
  if(!pre.clientWidth)continue;
  let btn=pre.nextElementSibling;
  if(!btn?.classList.contains('codeHint')){
   if(pre.scrollWidth<=pre.clientWidth+2)continue;
   pre.insertAdjacentHTML('afterend',act('wrap','左右滑动看代码 · 自动折行','codeHint'));
   btn=pre.nextElementSibling
  }
  btn.hidden=!pre.classList.contains('wrap')&&pre.scrollWidth<=pre.clientWidth+2
 }
}
window.addEventListener('resize',codeHints);
document.addEventListener('toggle',codeHints,true);
function refButtons(n){
 const refs=studyRefs(n),[title,,doc,pg,other]=refs[0];
 return act('page:'+doc+':'+pg,`<img src="slides/${doc}-${pg}.webp" alt=""><span><b>${D[doc].name}</b><small>${other?'背景 · ':''}${doc}　查看第 ${pg} 页</small></span>${goRight}`,'refLink')
  +(refs.length>1?' <div class="chips also">'+refs.slice(1).map(([name,,c,p])=>act('page:'+c+':'+p,e(name)+' · '+c+' '+p+' 页')).join('')+'</div>':'')
}
function favoriteIcon(n){const f=state.saved.includes(n);return ico('favorite','star',f?'取消收藏':'收藏本题',f?'saved':'',f)}
function renderAnswer(n,q,a,reply){
 const self=q.key==='_',good=reply?.ok,other=C[q.ref][4];
 const alt=q.accept.join(' 或 '),official=q.key!==alt;
 const badge=self?'参考写法':good?'答对了':'再想一遍';
 const focus=focusOf(n);
 const msg=self?codeBlock(q.options[0],'answerCode'):`<p class="choices"><b>正确答案　${alt}</b>${good?'':`<span>你的选择　${a}</span>`}</p>`;
 return `<section id="feedback" tabindex="-1" class="feedback ${self?'self':good?'correct':'incorrect'}">
 <h2>${icon(self?'pen':good?'check':'replay',21)}${badge}${self&&reply?`<small>${good?'已标记掌握':rec(n)?.ok?'本轮待练':'已加入错题'}</small>`:!self&&!good?`<small>${rec(n)?.ok?'本轮答错':'已加入错题'}</small>`:''}</h2>${msg}</section>
 <section class="prose explain"><div class="flex"><h2>这题怎么想</h2>${q.flag?'<span class="flag">原卷说明</span>':''}</div>
 <p>${e(q.why)}</p>
 ${q.flag?`<p class="notice">${official?'原卷答案 '+q.key+'。':''}手机练习按上面的题面和讲解判分。${q.url?`<br><small>核对资料　${e(q.url)}</small>`:''}</p>`:''}
 ${n<=508?`<div class="orig">${act('scan:0',icon('file',16)+'原卷题面')+act('scan:1',icon('book',16)+'原卷答案与解析')}</div>`:''}
 </section>
 ${labLink(focus.lab)}
 <section class="prose ref"><h3>${refName(n)} · ${e(focus.title)}</h3>
 <p>${e(focus.guide)}</p>
 ${other?'<p class="muted">课件仅作背景阅读，本题细节见上面的补充讲解。</p>':q.ext?'<p class="muted">本题在课件基础上延伸了用法。</p>':''}
 ${refButtons(n)}
 <div class="flex">${act('similar',icon('link',16)+'练同一考点','linkbtn')+act('guide:'+q.focus,'本考点目录'+goRight,'linkbtn')}</div></section>`
}
function quiz({k}){
 const r=run(),n=qnum(),q=Q[n],a=r.results[n],self=q.key==='_',multi=q.key.length>1;
 const timed=inMock(r),seen=!timed&&Boolean(a||r.show===n),pick=a?.pick||r.picks[n]||'',last=r.pos===r.list.length-1;
 const meta=n<=508?`${source(n)}　/　${names[q.topic]}`:`课件自测 ${n-508}　/　${D[C[q.ref][2]].name}`;
 const answers=q.options.map((opt,i)=>{
  const key=letters[i],yes=q.accept.some(sol=>sol.includes(key)),chosen=pick.includes(key);
  return act('pick:'+key,`<strong>${key}</strong><span>${e(opt)}</span>${seen&&yes?icon('check',20):seen&&chosen?icon('close',20):multi?`<i class="boxcheck">${chosen?icon('check',15):''}</i>`:''}`,
    'option '+(seen?(yes?'good':chosen?'bad':''):chosen?'chosen':''),
    `aria-pressed="${chosen}" ${seen?'disabled':''}`)
 }).join('');
 const field=`<label class="entry"><span>你的答案 <small>草稿自动保存</small></span>
 <textarea id="draft" maxlength="4000" autocomplete="off" autocapitalize="off" spellcheck="false" rows="${[118,119].includes(n)?8:4}" placeholder="先写下你的思路或代码…" ${seen?'readonly':''}>${e(currentDraft(r)[n]||'')}</textarea></label>
 ${seen?'':'<div class="keys">'+['缩进',':','(',')','[',']','_','*','=','%'].map((t,i)=>act('type:'+i,t)).join('')+'</div>'}`;
 const finalPick=timed&&r.list.every(id=>id===n||r.results[id]);
 const actions=seen&&self&&!a?act('mark:0','还需重练','soft')+act('mark:1','已掌握','primary'):
   act('prev',icon('back',19)+'上一题','plain',r.pos?'':'disabled')+
   (seen?r.mock?'':act('redo','重做','plain'):act('next','跳过','plain'))+
   act(seen?'next':'submit',timed?(finalPick?'交卷并查看成绩':'保存并下一题'):seen?(last?'查看小结':'下一题'):(self?'核对答案':'提交答案'),'primary',!pick&&!seen&&!self?'disabled':'');
 return `<div class="quiz">
 <div class="quizTop">${header(e(r.name),favoriteIcon(n)+ico('grid','card','答题卡'))}${mockTools(r)}${bar(r.pos+1,r.list.length)}</div>
 <div class="quizBody">${planNote(r)}
 <div class="qmeta"><span class="tag">${qtype(n)}</span><small>${meta}</small><b>${r.pos+1}<em> / ${r.list.length}</em></b></div>
 <h2 class="question">${e(q.title)}</h2>
 ${q.code?codeBlock(q.code):''}
 ${multi?'<p class="muted multi">可选择多项，全选对才得分。</p>':q.accept.length>1?'<p class="muted multi">原卷有多个合理选项，任选一项作答即可。</p>':''}
 ${self?field:`<div class="options">${answers}</div>`}
 ${seen?renderAnswer(n,q,pick,a):timed?'':`<div class="hints">${act('hint',icon('light',18)+'提示','quiet')+act('learn',icon('book',18)+'先学再做','quiet')}</div>`}
 </div><div class="controls"><div>${actions}</div></div></div>`
}
function hint(learn){
 const n=qnum(),q=Q[n],[title,tip,c,page,other]=C[q.ref],f=focusOf(n),note=q.topic>=0?notes[q.topic]:null;
 if(inMock(run()))return;
 if(!rec(n)){study().help[n]=true;persist()}
 const extra=note?`<details><summary>复习专题 · ${e(note[0])}</summary><p>${e(note[1])}</p>${codeBlock(note[2])}<p>${e(note[3])}</p></details>`:
   `<details><summary>复习这一章</summary>${D[c].intro.map(t=>`<p>${e(t)}</p>`).join('')}</details>`;
 const content=learn?`<h3>${e(f.title)}</h3><p>${e(f.guide)}</p>${extra}${labLink(f.lab)}
  <small>${refName(n)}${other?' · 以下课件仅作基础背景':''}</small>${refButtons(n)}`:`<p>${e(tip)}</p>`;
 show(sheetHead(learn?'先学再做':'想一想')+`<div class="miniLesson">${content}</div>`+act('close','继续答题','primary wide'),'hint')
}
function pickAnswer(key){
 const n=qnum(),q=Q[n],r=run();
 if((r.results[n]&&!inMock(r))||r.show===n||q.key==='_'||!letters.slice(0,q.options.length).includes(key))return;
 let old=r.picks[n]||'';
 const a=q.key.length===1?key:old.includes(key)?old.replace(key,''):[...old,key].sort().join('');
 r.picks[n]=a;
 if(inMock(r)&&r.results[n]){delete r.results[n];persist();return render(scrollY)}
 persist();
 $$('.option').forEach((btn,i)=>{
  let y=a.includes(letters[i]);btn.setAttribute('aria-pressed',y);btn.classList.toggle('chosen',y);
  let box=btn.querySelector('.boxcheck');if(box)box.innerHTML=y?icon('check',15):''
 });
 $('[data-do="submit"]').disabled=!a
}
function answer(grade){
 const n=qnum(),q=Q[n],r=run(),self=q.key==='_',pick=r.picks[n]||'';
 if(inMock(r))return submitMock();
 if(r.results[n]||!self&&!pick)return;
 const fresh=!rec(n),pending=r.plan&&!stepStatus(r.plan.i,r.plan.j).done;
 if(self&&grade===undefined)r.show=n;
 else{
  const d=new Date();
  const ok=self?grade:q.accept.includes(pick);
  r.results[n]={ok,pick,at:d.getTime()};
  trackAnswer(n,r.results[n],r);
  delete r.show
 }
 persist();const y=scrollY;render(y);
 if(r.results[n]&&writable){
  const title=pending&&stepStatus(r.plan.i,r.plan.j).done?stepAt(r.plan.i,r.plan.j).title:fresh?completedSource(n):'';
  if(title)toast('✓ '+title+'已完成')
 }
 const feedback=$('#feedback');
 if(feedback){
  feedback.focus({preventScroll:true});
  const gap=feedback.getBoundingClientRect().top;
  if(gap>innerHeight*.56||gap<72)window.scrollBy(0,gap-88)
 }
}
function next(){
 const r=run();
 if(r.pos+1>=r.list.length)return inMock(r)?mockGrid():finish();
 move(r.pos+1)
}
function finish(){
 const p=topView();push('result',{k:p.k})
}
function result({k}){
 const r=run(),l=r.list,m=l.filter(n=>r.results[n]?.ok===false),u=l.filter(n=>!r.results[n]),good=l.length-m.length-u.length;
 if(!u.length)r.finished=true;persist();
 return `<div class="page">${header('本轮小结')}<div class="finish"><img alt="" src="pep.svg" width="130">
 <h2>${u.length?'本轮还有 '+u.length+' 题未做':m.length?'本轮练完了':'本轮全部答对'}</h2><p>${e(r.name)}${r.name.includes(l.length+' 题')||r.name.includes(l.length+' 道')?'':' · 共 '+l.length+' 题'}</p>
 <div class="stats"><span><b>${good}</b>答对或掌握</span><span><b>${m.length}</b>还需重练</span><span><b>${u.length}</b>未作答</span></div>
 ${planResults(r,u.length)}
 ${u.length?act('unfinished','继续未做题','primary wide'):''}
 ${m.length?act('retryWrong','重练本轮错题',u.length||r.plan?'soft wide':'primary wide'):''}
 ${!u.length?act('again','再练一遍',m.length||r.plan?'soft wide':'primary wide'):''}
 ${act('tab:home','回到首页','plain wide')}</div>
 ${m.length?'<h3>本轮错题</h3><div class="rows">'+m.map(n=>qrow(n,'history')).join('')+'</div>':''}</div>`
}
function redo(){
 let r=run(),n=qnum();delete r.results[n];delete r.picks[n];delete r.show;delete r.sync;r.finished=false;
 state.last=topView().k;persist();render()
}
function beginAgain(){
 const r=run();r.results={};r.picks={};delete r.show;delete r.sync;
 if(r.plan){r.separate=true;r.review=true;delete r.paper}
 if(r.mock){delete r.ended;r.started=Date.now();r.ends=r.started+1800000}
 move(0)
}
function variations(list,n=0){
 const seen=new Set(),fresh=[],copies=[],anchor=Q[n];
 const fingerprint=q=>q.code||q.title;
 if(anchor)seen.add(fingerprint(anchor));
 for(const id of [...list.filter(v=>!rec(v)),...list.filter(v=>rec(v))]){
  if(id===n)continue;
  const fp=fingerprint(Q[id]);
  if(seen.has(fp))copies.push(id);
  else {fresh.push(id);seen.add(fp)}
 }
 return (fresh.length?fresh:copies).slice(0,5)
}
function similar(){
 const n=qnum(),f=focusOf(n);
 openSet('related'+n,[f.title,variations(f.ids,n)])
}
function tap(action){
 const [cmd,x,y]=action.split(':'),p=topView();
 switch(cmd){
 case 'tab':return tab(x);
 case 'back':return back();
 case 'close':return hide();
 case 'confirm':{const a=confirmAction;hide();return tap(a)}
 case 'scope':return scopeInfo();
 case 'coverage':return push('coverage');
 case 'coverageTab':p.original=x==='1';p.mode=0;return render(scrollY);
 case 'coverageMode':p.mode=+x;return render(scrollY);
 case 'side':state.side=+x;persist();return render(window.scrollY);
 case 'old':state.last=x;persist();return resume();
 case 'filter':state.tab=+x;persist();return render(window.scrollY);
 case 'plan':case 'about':case 'labIndex':case 'focusList':return push(cmd);
 case 'expandUnit':{
  const t=+x,oldY=window.scrollY,closed=(p.unit??0)===t;
  p.unit=closed?-1:t;render(closed?oldY:0);
  const row=$('#unit-'+t);
  if(!closed||row.getBoundingClientRect().top>innerHeight-70)window.scrollBy(0,row.getBoundingClientRect().top-8);
  return
 }
 case 'guide':{
  const id=+x;
  if(stack.length>1&&stack[stack.length-2].v==='guide'&&stack[stack.length-2].i===id)return back();
  return push('guide',{i:id})
 }
 case 'lab':return openLab(x);
 case 'labQuiz':return openSet('example'+x,[labs[x][0],variations(ids.filter(n=>focusOf(n).lab===x))]);
 case 'change':return labEdit(x);
 case 'font':state.large=!state.large;persist();return render();
 case 'set':return openSet(x);
 case 'resume':return resume();
 case 'weak':return openSet('weak'+x,[domains[x].title+'错题',domains[x].ids.filter(n=>rec(n)?.ok===false)]);
 case 'search':case 'searchDoc':return push('search',{filter:cmd==='searchDoc'?1:0});
 case 'searchTab':p.filter=+x;p.limit=35;return render();
 case 'term':$('#keyword').value=p.term=x;return fillSearch();
 case 'moreHits':p.limit=(p.limit||35)+50;return fillSearch();
 case 'jump':case 'history':return jump(+x,cmd==='history');
 case 'doc':return push('doc',{c:x});
 case 'fromDoc':return openSet('course'+x,[D[x].name,all.filter(n=>byPage(n,x))]);
 case 'page':return slide(x,+y);
 case 'pageGo':{
  const i=Number($('#pageJump').value);if(!Number.isInteger(i)||i<1||i>D[x].pages.length)return toast('请输入 1 到 '+D[x].pages.length+' 的页码');
  return slide(x,i)}
 case 'zoom':return $('.picContainer')?.classList.toggle('zoom');
 case 'grid':return grid();
 case 'favorite':{
  const n=qnum(),f=state.saved.includes(n);
  state.saved=f?state.saved.filter(v=>v!==n):[n,...state.saved];persist();
  $('[data-do="favorite"]').outerHTML=favoriteIcon(n);
  return toast(f?'已取消收藏':'已收藏，可到复盘页查看')}
 case 'pick':return pickAnswer(x);
 case 'hint':case 'learn':return hint(cmd==='learn');
 case 'scan':return scans(qnum(),+x);
 case 'type':{
  let d=$('#draft');const part=['    ',':','(',')','[',']','_','*','=','%'][+x];
  if(d.value.length+part.length>4000)return;
  d.setRangeText(part,d.selectionStart,d.selectionEnd,'end');d.focus();d.dispatchEvent(new Event('input',{bubbles:true}));return}
 case 'similar':return similar();
 case 'submit':return answer();
 case 'mark':return answer(x==='1');
 case 'redo':return redo();
 case 'prev':return move(run().pos-1);
 case 'next':return next();
 case 'move':return move(+x);
 case 'restart':return confirmDo(run().plan?'从第一题重做，换用空白草稿。本轮的独立草稿将清空，原题草稿、已完成任务和收藏保留。':'本轮从第一题开始，复盘记录、收藏和草稿保留。','重新练习','doRestart');
 case 'doRestart':return beginAgain();
 case 'finish':return finish();
 case 'unfinished':stack.pop();return move(run().list.findIndex(n=>!run().results[n]));
 case 'again':stack.pop();return beginAgain();
 case 'retryWrong':{
  let r=run(),list=r.list.filter(n=>r.results[n]?.ok===false);
  stack.pop();stack.pop();return openSet('retry',['本轮错题',list])}
 default:return planTap(cmd,x,y)
 }
}
document.addEventListener('click',ev=>{
 if(ev.target===layer)return hide();
 if(ev.target.matches('.zoomable'))return tap('zoom');
 const b=ev.target.closest('button[data-do]');
 if(b?.dataset.do==='wrap'){
  const wrapped=b.previousElementSibling.classList.toggle('wrap');
  b.textContent=wrapped?'恢复原行宽':'左右滑动看代码 · 自动折行';return
 }
 if(b&&!b.disabled)tap(b.dataset.do)
});
document.addEventListener('input',ev=>{
 if(ev.target.id==='keyword'){topView().term=ev.target.value;topView().limit=35;fillSearch()}
 if(ev.target.id==='draft'){currentDraft(run())[qnum()]=ev.target.value;persist()}
});
document.addEventListener('change',ev=>{
 if(ev.target.id==='round'){
  topView().step=Number(ev.target.value);markExample(topView().kind);render(scrollY)
 }
});
document.addEventListener('keydown',ev=>{
 if(ev.key==='Escape'){back();return}
 if(ev.isComposing||ev.keyCode===229&&ev.key!=='Enter')return;
 if(ev.key==='Enter'&&ev.target.id==='pageJump'){ev.preventDefault();$('[data-do^="pageGo:"]').click();return}
 if(ev.key==='Enter'&&ev.target.id==='keyword'){ev.preventDefault();ev.target.blur();return}
 if(dialog||topView().v!=='quiz'||ev.repeat||ev.ctrlKey||ev.metaKey||ev.altKey||ev.target.matches('input,textarea'))return;
 if(/^[a-e]$/i.test(ev.key))pickAnswer(ev.key.toUpperCase());
 if(ev.key==='Enter'&&!ev.target.matches('button,summary')){ev.preventDefault();($('.controls .primary')?.disabled||Q[qnum()].key==='_'&&run().show===qnum())||$('.controls .primary')?.click()}
});
migrateSchedule();
render();
startStudyClock();
