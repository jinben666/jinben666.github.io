'use strict';
// The seven study dates and the shorter exam morning use local calendar days.
// Completion of ordinary groups is always derived from the shared question bank.
// Rewrites, recall quizzes and the mock have independent, persistent attempts.
const agenda=COURSE.agenda, planBank=agenda.flatMap(d=>d.originalIds), planCourse=agenda.flatMap(d=>d.courseIds), mockKey='plan6.0.0';
const mockIds=new Set(COURSE.days[6][2]);
const dayList=i=>[...agenda[i].originalIds,...agenda[i].courseIds];
const credited=n=>mockIds.has(n)?!!study().mock:!!rec(n);
const planCount=l=>l.filter(credited).length;
const studyBlank=()=>({first:{},help:{},pages:{},labs:{},pauses:{},drills:{},tests:{},keep:{},mock:null});
const study=()=>state.study;
const stepKey=(i,j)=>i+'.'+j;
const planKey=(i,j,b=0)=>i===0&&j===0?'starter':'plan'+i+'.'+j+'.'+b;
const stepAt=(i,j)=>j===6?{min:30,title:'选练 4 题',tip:agenda[i].more,quiz:'extra',look:({3:[118,119],4:[384],5:[413,420]})[i],
 batches:[{label:'第 '+(i+1)+' 天选练',ids:agenda[i].extra}]}:agenda[i].steps[j];
const dateLabel=i=>agenda[i].date.slice(5).replace('-','/');
const dayLabel=i=>i===7?'考前':'第 '+(i+1)+' 天';
const pad2=n=>String(n).padStart(2,'0');
const localDate=(d=new Date())=>d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate());
const weekDay=i=>'六日一二三四五六'[i];
const sameList=(a,b)=>a?.length===b?.length&&a?.every((n,j)=>n===b[j]);
// Existing answers are keyed by stable question IDs. A saved paper, however,
// must not be counted as a different set of questions after an upgrade.
function migrateSchedule(){
 if(state.edition>=3)return;
 const st=state.study={...studyBlank(),...state.study};
 state.tab=0;state.side=0;
 if(st.mock||st.drills['6.2']){
  state.oldPaper={mock:st.mock,inspection:st.drills['6.2']};
  st.mock=null;delete st.drills['6.2']
 }
 for(const [k,r] of Object.entries(state.runs)){
  let changed=/^(random|new|multi|extra|d[0-6]|x[0-9AB]+|gaps\d+)$/.test(k);
  if(r.plan){
   const {i,j,b}=r.plan,s=stepAt(i,j);
   const updated=isDrill(s)?st.drills[stepKey(i,j)]?.list:s.batches?.[b||0]?.ids;
   changed=r.mock||!sameList(r.list,updated)
  }
  if(!changed)continue;
  // A partially filled 2.0 paper can still be resumed and reviewed separately.
  const old='old.'+k;
  r.legacy=true;r.name='旧版 · '+r.name;delete r.plan;
  state.runs[old]=r;delete state.runs[k];
  if(state.last===k)state.last=old
 }
 state.edition=3;
 if(writable&&Object.keys(state.runs).length)persist()
}
function dateIndex(){
 const today=localDate();
 return agenda.findIndex(d=>d.date===today)
}
function dayNow(){
 const i=dateIndex();
 if(i>=0)return i;
 if(localDate()<agenda[0].date)return 0;
 const next=days.findIndex((_,j)=>!dayStatus(j).done);
 return next<0?6:next
}
const timeText=seconds=>pad2(Math.floor(seconds/60))+':'+pad2(seconds%60);
const remaining=end=>Math.max(0,Math.ceil((end-Date.now())/1000));
const hasRead=k=>!!study().pages[k],didLab=k=>!!study().labs[k];
const isDrill=s=>!!(s.drill||s.inspect);
const testKey=(i,index)=>i+'.'+index;
function suggestedIds(list,limit,fallback=[]){
 // Keep the order stable when a correct retry removes an item from the mistake list.
 const pool=[...new Set(list)],tried=pool.filter(rec);
 const mistakes=tried.filter(n=>!rec(n).ok).sort((a,b)=>rec(b).at-rec(a).at);
 const unsure=state.saved.filter(n=>pool.includes(n));
 const recovered=tried.filter(n=>study().first[n]===false||study().help[n]);
 return [...new Set([...mistakes,...unsure,...recovered,...fallback.filter(n=>rec(n)),
  ...tried.sort((a,b)=>rec(b).at-rec(a).at),...fallback,...pool])].slice(0,limit)
}
function keepList(i){
 const frozen=study().drills[i===5?'6.4':'7.0']?.list;
 if(frozen)return frozen;
 const nums=agenda.slice(0,i+1).flatMap((d,j)=>dayList(j));
 const pool=[...nums,...state.saved,...wrong(),...ids.filter(rec)];
 return study().keep[i]||suggestedIds(pool,i===5?5:3,i===5?[118,119,384,398,413]:[285,292,293])
}
function drillList(i,j){
 const s=stepAt(i,j),saved=study().drills[stepKey(i,j)];
 if(saved)return saved.list;
 const target=dayList;
 if(s.inspect){
  const scores=study().mock?.results;
  const missed=days[6][2].filter(n=>Q[n].key.length>1&&(scores?.[n]||rec(n))?.ok===false);
  return [...new Set([...s.inspect,...missed])]
 }
 switch(s.drill){
  case 'today':return suggestedIds(target(0),3,[184,200,120]);
  case 'yesterday':{
   const pool=target(0);
   if(!pool.some(n=>rec(n)?.ok===false||state.saved.includes(n)||study().first[n]===false||study().help[n]))return [120];
   return suggestedIds(pool,3,[120,115,479])
  }
  case 'earlier':return suggestedIds([...target(1),...target(0)],3,[164,328,120]);
  case 'rewrite':return [Math.random()<.5?118:119,...suggestedIds(target(3).filter(n=>![118,119].includes(n)),1,[289])];
  case 'recent':return suggestedIds([...target(4),...target(3)],3,[384,366,289]);
  case 'pair':return [118,119];
  case 'five':return keepList(5);
  case 'three':return keepList(6);
  default:return []
 }
}
function stepStatus(i,j){
 const s=stepAt(i,j),st=study(),id=stepKey(i,j);
 let n=0,total=0,unit='题',active=false;
 if(s.pause){
  const end=st.pauses[id];
  active=!!end&&end>Date.now();
  n=end&&!active?1:0;total=1;unit='次'
 }else if(s.quiz==='mock'){
  n=st.mock?s.batches[0].ids.length:Object.keys(state.runs[mockKey]?.results||{}).length;
  total=s.batches[0].ids.length;
  active=!!state.runs[mockKey]?.started&&!st.mock;
 }else if(s.batches){
  for(const batch of s.batches){n+=count(batch.ids);total+=batch.ids.length}
 }
 if(isDrill(s)){
  const drill=st.drills[id];
  total+=drill?drill.list.length:s.drill==='rewrite'?2:drillList(i,j).length;
  n+=drill?Object.keys(drill.answered).length:0
 }
 if(s.pages||s.labs){
  const pages=s.pages||[],examples=s.labs||[];
  total+=pages.length+examples.length;
  n+=pages.filter(hasRead).length+examples.filter(didLab).length;
  unit='项'
 }
 if(s.check){
  total+=agenda[i].test.length;
  n+=agenda[i].test.filter((_,k)=>st.tests[testKey(i,k)]!==undefined).length
 }
 return {n,total,unit,done:n===total&&total>0,active}
}
function dayStatus(i){
 const list=agenda[i].steps.map((_,j)=>stepStatus(i,j)),next=list.findIndex(t=>!t.done);
 const done=list.filter(t=>t.done).length;
 return {list,next,n:done,total:list.length,done:next<0}
}
function firstScore(i){
 const source=dayList(i);
 if(i===6)return study().mock?.score;
 if(!source.every(n=>study().first[n]!==undefined))return null;
 return source.filter(n=>study().first[n]===true).length
}
function completedSource(n){
 for(const [i,day] of agenda.entries()){
  for(const [j,s] of day.steps.entries()){
   if(s.quiz!=='mock'&&s.batches?.some(b=>b.ids.includes(n))&&stepStatus(i,j).done)return s.title
  }
 }
 return ''
}
function trackAnswer(n,result,r){
 // Version 1.0 had no first-attempt history. Never infer an independent first
 // score by treating a previous corrected answer as a first submission.
 if(!rec(n)&&study().first[n]===undefined)study().first[n]=!!result.ok&&!study().help[n];
 const plan=r.plan;
 if(plan&&isDrill(stepAt(plan.i,plan.j))){
  const drill=study().drills[stepKey(plan.i,plan.j)];
  if(drill&&drill.list.includes(n))drill.answered[n]=true
 }
 state.record[n]=result;
 const today=new Date().toDateString();
 if(state.today!==today){state.today=today;state.attempts=0}
 state.attempts++
}
function markExample(k){
 if(!didLab(k)){study().labs[k]=true;persist()}
}
// Each scheduled rewrite starts with an empty sheet and preserves earlier work.
const currentDraft=r=>r.separate?(r.paper||(r.paper={})):state.draft;
function firstUnfinished(list,r){
 if(list[r.pos]&&!r.results[list[r.pos]])return r.pos;
 const p=list.findIndex(n=>!r.results[n]);
 return p<0?0:p
}
function savedChoice(n){
 // Reuse a pending choice from a pre-upgrade day or a chapter exercise.
 const pending=state.runs[state.last];
 if(pending&&!pending.mock&&!pending.finished&&!pending.results[n]&&pending.picks[n])return pending.picks[n];
 const previous=Object.entries(state.runs).find(([k,r])=>
  /^(old\.|starter|d[0-6]|x[0-9AB]+)/.test(k)&&!r.mock&&!r.finished&&!r.results[n]&&r.picks[n]);
 return previous?.[1].picks[n]
}
function openPlanned(i,j,b=0){
 const s=stepAt(i,j),st=study(),id=stepKey(i,j),k=planKey(i,j,b),drill=isDrill(s),mock=s.quiz==='mock';
 if(drill&&!st.drills[id])st.drills[id]={list:drillList(i,j),answered:{}};
 const batch=drill?{ids:st.drills[id].list,label:s.title}:s.batches[b];
 const list=batch.ids;
 let r=state.runs[k];
 if(r&&!sameList(r.list,list))r=null;
 if(mock&&st.mock&&(!r||r.finished)){
  if(!r)r=state.runs[k]={name:s.title,pos:0,list,picks:{},results:st.mock.results,finished:true,mock:true,ended:st.mock.ended,started:st.mock.started,plan:{i,j,b}};
  push('quiz',{k});return push('result',{k})
 }
 const completed=drill?list.every(n=>st.drills[id].answered[n]):!mock&&count(list)===list.length;
 if(!r||r.finished||(completed&&!r.review&&!mock)){
  r=state.runs[k]={name:batch.label,list:[...list],picks:{},results:{},pos:0,plan:{i,j,b},
   separate:drill||completed,review:completed,mock};
  if(mock){r.started=Date.now();r.ends=r.started+s.min*60000}
 }
 r.plan={i,j,b};
 if(drill&&!r.review){
  for(const n of list)if(st.drills[id].answered[n]&&rec(n)&&!r.results[n])r.results[n]=rec(n)
 }
 if(!drill&&!mock&&!r.review){
  for(const n of list){
   if(rec(n))r.results[n]=rec(n);
   else if(!r.picks[n]){const old=savedChoice(n);if(old)r.picks[n]=old}
  }
 }
 r.pos=firstUnfinished(list,r);
 state.last=k;persist();push('quiz',{k})
}
// A single Home action goes straight to the next incomplete step. The previous
// unrelated practice session remains reachable without taking over today's plan.
function stepCaption(i,j){
 const s=stepAt(i,j),t=stepStatus(i,j);
 if(s.pause)return t.done?'已休息':t.active?'休息中':'放下手机，计时结束自动打勾';
 if(s.pages||s.labs){
  const pp=s.pages?.map(v=>v.split('-')[1]).join('、');
  return [pp?s.pages[0].split('-')[0]+' 第 '+pp+' 页':'',s.labs?(s.labs.length===1?labs[s.labs[0]][0]:s.labs.length+' 个交互示例'):'',s.check?'闭卷自检':''].filter(Boolean).join(' · ')
 }
 if(s.quiz==='decks')return s.batches.map((b,k)=>agenda[i].decks[k]+' '+b.ids.length+' 题').join(' · ');
 if(s.quiz==='groups')return '基础 6 题 · 数据 6 题 · 模型 14 题';
 if(s.quiz==='mock')return '15 道单选 · 11 道多选 · 交卷后看解析';
 if(s.inspect)return '看 285、292、293 和本轮错题';
 if(s.drill==='pair')return '奇数求和、平方和 · 空白草稿';
 if(s.drill==='rewrite')return '118 或 119 · 再练昨天的疑难题';
 if(s.drill==='yesterday'&&t.total===1)return '从空白处写出第 120 题的切片';
 if(s.drill==='three'||s.drill==='five')return '优先用昨天留好的题目';
 if(s.keep)return '自动留题 · 闭卷自检';
 if(s.check&&s.drill)return '重练 3 题 · 闭卷自检';
 if(s.check)return i===7?'运算、循环、函数、分类指标':'先自己说，再核对答案';
 if(s.drill)return '从错题和收藏中挑选 · '+t.total+' 题';
 const captions={start:'先看类型，再选答案',rest:'填空先写草稿，再核对',written:'7 道填空 · 2 道编程',objective:'填空和编程留到休息后'};
 return captions[s.quiz]||({1:'列下标、画键值表',2:'逐轮记录变量、语句、输出',4:'文件与异常 11 题 · 类 9 题'})[i]||s.tip
}
function timeSpan(end){
 return `<span data-deadline="${end}">${timeText(remaining(end))}</span>`
}
function planHero(i){
 const day=agenda[i],stat=dayStatus(i),s=day.steps[stat.next],t=stat.list[stat.next];
 const resumeLast=latest();
 const date=dateIndex();
 const now=date===i?'今天':date<0&&localDate()>agenda[7].date?'复习回看':'复习计划';
 const connection=resumeLast?.plan;
 const starter=!!resumeLast&&state.last==='starter'&&i===0&&stat.next===0;
 const continues=starter||!!(connection&&connection.i===i&&connection.j===stat.next&&t&&!t.done&&Object.keys(resumeLast.results).length<resumeLast.list.length);
 const title=stat.done?(i===7?'考前回看完成':(date===i?'今天':'本日')+'的任务已完成'):s.title;
 const main=stat.done?'plan':continues?'resume':'task:'+i+':'+stat.next;
 const cta=stat.done?'查看计划':t.active&&s.pause?'查看计时':t.active||continues||t.n?'继续学习':s.pause?'开始休息':'开始学习';
 const lesson=i===7?'考前回看':day.title;
 const status=stat.done?'全部 '+stat.total+' 项已完成':t.active&&s.pause?'休息还剩 '+timeSpan(study().pauses[stepKey(i,stat.next)]):s.min+' 分钟'+(t.n?' · 已做 '+t.n+' / '+t.total+' '+t.unit:'');
 const progress=stat.list.map(t=>`<span class="${t.done?'complete':''}"><i style="width:${100*t.n/t.total}%"></i></span>`).join('');
 const previous=resumeLast&&!continues&&Object.keys(resumeLast.results).length<resumeLast.list.length;
 return `<section class="hero daily"><div class="heroInk">
 ${act('plan',icon('calendar',16)+dateLabel(i)+' · '+dayLabel(i)+goRight,'eyeline')}
 <h2>${e(title)}</h2><p>${status}</p>
 ${act(main,cta+icon('forward',18),'primary')}
 </div><img alt="" src="pep.svg">
 ${act('plan',`<span class="dayTopic"><b>${now}</b>${e(lesson)}</span><span class="heroCount">${stat.n}/${stat.total} 项${goRight}</span><span class="segments">${progress}</span>`,'strip')}
 </section>
 ${previous?item('resume','接着上次练习',e(resumeLast.name)+' · 第 '+(resumeLast.pos+1)+' / '+resumeLast.list.length+' 题',pill('replay','tone1'),goRight,'resumeBar'):''}`
}
function weekStrip(i){
 const date=dateIndex();
 return `<div class="week" role="group" aria-label="选择复习日期">${days.map((_,j)=>{
  const a=dayStatus(j),n=j+19,today=j===date;
  const txt='12 月 '+n+' 日，'+dayLabel(j)+'，'+agenda[j].title+'，已完成 '+a.n+' 项';
  return act('date:'+j,`<small>${today?'今天':'周'+weekDay(j)}</small><b>${n}</b>${a.done?icon('check',14):`<i><em style="width:${a.n*100/a.total}%"></em></i>`}`,
   [i===j?'selected':'',a.done?'complete':'',today?'currentDate':''].join(' '),`aria-label="${txt}" aria-pressed="${j===i}"`)
 }).join('')}</div>`
}
function progressMeter(i){
 const t=dayStatus(i),day=agenda[i],exam=i===7,l=day.originalIds,decks=day.courseIds,score=exam?null:firstScore(i);
 const sub=exam?'先看熟题，再默写。为出门和入场留足时间。':
  `原题 ${planCount(l)}/${l.length}　自测 ${planCount(decks)}/${decks.length}　${score!=null?'首轮 '+score+' · ':''}目标 ${day.target} 题`;
 return `<div class="planTitle"><div><small>${dateLabel(i)} · ${dayLabel(i)}　${exam?'20':'90'} 分钟${day.extra.length?' ＋ 选练':''}</small>
 <h2>${e(day.title)}</h2><p>${sub}</p></div>
 <div class="dayRing ${t.done?'allDone':''}" style="--ratio:${t.n/t.total*360}deg" aria-label="完成 ${t.n} 项，共 ${t.total} 项"><div>${t.done?icon('check',22):`<b>${t.n}<em>/${t.total}</em></b>`}<small>${t.done?'完成':'已完成'}</small></div></div></div>`
}
function stepItem(i,j,stat){
 const s=stepAt(i,j),t=stat.list[j],next=stat.next===j;
 const progress=t.active&&s.pause?timeSpan(study().pauses[stepKey(i,j)]):t.n&&!t.done?`<strong>${t.n}/${t.total}</strong>`:'';
 return act(`task:${i}:${j}`,`<span class="taskMark">${t.done?icon('check',17):next?icon(s.pause?'clock':'forward',16):j+1}</span>
 <span class="rowText"><b>${e(s.title)}</b><small>${e(stepCaption(i,j))}</small></span>
 <span class="taskSide"><span>${s.min} 分</span>${progress}</span>${goRight}`,'stepItem '+(t.done?'checked':next?'nextStep':''),
 `aria-label="第 ${j+1} 项，${e(s.title)}，${s.min} 分钟，${t.done?'已完成':t.n+'/'+t.total+' '+t.unit}"`)
}
function nextAction(i,stat=dayStatus(i)){
 const s=agenda[i].steps[stat.next];
 if(!s)return act('wrapDay:'+i,icon('check',21)+(i===7?'考前回看完成':'任务已完成，查看小结'),'primary wide dayDone');
 const t=stat.list[stat.next];
 if(s.pause)return act('task:'+i+':'+stat.next,(t.active?'查看休息计时':'休息 5 分钟')+icon('clock',19),'primary wide');
 const verb=t.n||t.active?'继续':stat.n?'下一项':'开始';
 return act('task:'+i+':'+stat.next,`<span>${verb} · ${e(s.title)}</span>${icon('forward',19)}`,'primary wide')
}
function weeklyTotals(){
 return `<div class="weeklyNums">
 ${[['计划原题',planBank],['课件自测',planCourse]].map(([t,l],i)=>act('gaps:'+i,`<small>${t}${goRight}</small><b>${planCount(l)} <em>/ ${l.length}</em></b>${bar(planCount(l),l.length)}`)).join('')}
 </div>`
}
function plan(p){
 const i=p.i??dayNow(),stat=dayStatus(i),d=agenda[i],exam=i===7,optional=d.extra.length>0,now=dayNow();
 p.i=i;
 const head=act('date:'+(i===now?(exam?6:7):now),i===now?(exam?'七天复习':'考前 20 分'):(dateIndex()>=0?'回到今天':'回到计划'),'quiet blue')+ico('planInfo','info','打勾规则与进度');
 const missed=days.findIndex((_,j)=>j<i&&!dayStatus(j).done);
 return `<div class="page schedule">${header('七天计划',head)}
 ${noteStorage()}${weekStrip(i)}
 ${progressMeter(i)}
 <section class="taskList">${d.steps.map((_,j)=>stepItem(i,j,stat)).join('')}</section>
 ${stat.done?finishCard(i):''}
 <section class="bonus">${optional?item('task:'+i+':6','选练 · 再用 30 分钟','原题与自测各 2 题 · 已做 '+count(d.extra)+' / 4 · 不影响打勾',pill('spark','tone2')):`<h3>${exam?'出门前确认':'今晚不加新题'}</h3>`}<p>${e(d.more)}</p></section>
 <div class="heading flex"><h2>七天总进度</h2>${act('planInfo','怎么看进度'+goRight,'quiet')}</div>
 ${weeklyTotals()}
 ${!exam&&missed!==-1?act('date:'+missed,icon('replay',17)+dateLabel(missed)+' 还有任务没做，回去补漏'+goRight,'helpLink'):''}
 ${exam?'':act('date:7',icon('calendar',18)+'12 月 26 日 · 考前 20 分钟'+goRight,'soft wide')}
 <div class="planFoot"><div>${nextAction(i,stat)}</div></div>
 </div>`
}
function finishCard(i){
 const exam=i===7,l=dayList(i),n=mastered(l),first=exam?null:firstScore(i);
 const missed=agenda[i].test.filter((q,k)=>study().tests[testKey(i,k)]!==q.answer).length;
 return `<section id="daySummary" class="endCard"><h3>${icon('check',19)}${exam?'考前回看':dayLabel(i)+'的必做任务'}已完成</h3>
 <p>${exam?'留好入场时间。':(first!=null?'首轮独立答对或掌握 '+first+' / '+l.length+' 题，目标 '+agenda[i].target+' 题。':'旧版记录没有首答成绩。')+'最近答对或掌握 '+n+' / '+l.length+' 题。'}${missed?'自检还有 '+missed+' 题值得再看。':'闭卷自检已通过。'}</p>
 ${missed?act('task:'+i+':'+(agenda[i].steps.length-1),'回看自检'+goRight,'quiet blue'):''}</section>`
}
function dayMistakes(i){
 if(i===7)return [];
 return dayList(i).filter(n=>rec(n)?.ok===false)
}
function dayRecap(i){
 const exam=i===7,day=agenda[i],errors=dayMistakes(i),due=day.extra.length-count(day.extra);
 const score=exam?null:firstScore(i),tests=day.test.filter((q,k)=>study().tests[testKey(i,k)]===q.answer).length;
 const label=exam?'考前回看':dayLabel(i)+' · '+day.title;
 const text=exam?day.more:errors.length?'先说清每道错题的原因，再选一遍。今天没时间了，就把最犹豫的题标星。':
  (i===6?'今晚不加新题，明早回看留下的 3 题。':'今天的原题和课件自测都已答对或自评掌握。可以收工了。');
 show(sheetHead('学习小结')+`<div class="recap"><div class="recapCheck">${icon('check',25)}</div>
 <h3>${e(label)}</h3><small>${dateLabel(i)} · ${day.steps.length} 项全部完成</small>
 <div class="stats">
 ${exam?'':`<span><b>${score??'—'}<small> / ${dayList(i).length}</small></b>首轮独立答对</span>`}
 <span><b>${tests}<small> / ${day.test.length}</small></b>闭卷自检</span>
 ${exam?'':`<span><b>${errors.length}</b>当前错题</span>`}</div>
 ${!exam&&score==null?'<small>旧版记录无法还原首轮成绩</small>':''}</div>
 <p>${e(text)}</p>
 ${errors.length?act('dayErrors:'+i,'重练本日错题 · '+errors.length+' 题'+goRight,'soft wide'):''}
 ${tests<day.test.length?act('task:'+i+':'+(day.steps.length-1),'再看一次闭卷自检'+goRight,'soft wide'):''}
 ${due?act('task:'+i+':6','选练 · 还剩 '+due+' 题'+goRight,'soft wide'):''}
 ${act('tab:home','回到首页','primary wide')}`,'recap')
}
function explainPlan(){
 show(sheetHead('七天计划怎么用')+weeklyTotals()+`<div class="rules">
 <h3>2026 年 12 月 19 至 25 日</h3>
 <p>按手机日期打开当天任务。每天 90 分钟，含 5 分钟休息。选练最多 30 分钟，不影响打勾。点日期可以提前练或补漏。26 日只留 20 分钟回看。</p>
 <h3>做完自动打勾</h3>
 <p>必做 256 题，两大板块各 128 题。前六天的原题和课件自测从任何入口提交都算，答错也算做过。第七天的 26 题交卷后才计入计划。另有 24 道选练。填空或编程核对后要自评。按计划重练、默写和限时测时需要重新作答。看过指定课件原页、动手切换示例、提交闭卷自检会分别记录。</p>
 <p>休息计时结束会自动打勾。手机无法判断纸上书写或口述情况，请用自评和自检核对。仅查看清单不会完成任务。</p>
 <h3>首轮目标约为八成</h3>
 <p>前六天合计当天原题和课件自测。第七天记录第一次交卷的成绩。首答正确或自评掌握、且没有点过本题提示或先学再做，计入首轮。猜对也请标星。旧记录缺少首答信息时，首轮成绩会留空。达标与否不影响任务完成。</p>
 <h3>时间不够时</h3><p>先用选练时间补漏，保留错题和编程。点总进度可以补做还没提交的题。进度保存在本机，请勿卸载或清空数据。</p>
 </div>`+act('close','知道了','primary wide'),'planInfo')
}
// Chapter readings use the actual bundled slide, with one focus point and a
// shortcut to the next scheduled page. The original viewer still browses freely.
function pageFocus(ref){
 const [c,p]=ref.split('-');
 return Object.values(C).find(a=>a[2]===c&&a[3]===+p&&!a[4])||[D[c].name,'']
}
function readingRow(ref){
 const [c,pg]=ref.split('-'),[title]=pageFocus(ref);
 return item('page:'+c+':'+pg,e(title),c+' · 第 '+pg+' 页',
  `<img src="slides/${ref}.webp" alt="">`,hasRead(ref)?icon('check',19):goRight,'readingRow'+(hasRead(ref)?' visited':''))
}
function readingNote(c,page){
 const p=topView();
 if(p.v!=='work')return '';
 const s=stepAt(p.i,p.j),l=s.pages||s.refs||[],ref=c+'-'+page,at=l.indexOf(ref);
 if(at<0)return '';
 const [title,tip]=pageFocus(ref),next=l.find((ref,j)=>j!==at&&!hasRead(ref));
 return `<section class="readerNote"><h3>${e(title)}<small>计划页 ${at+1} / ${l.length}</small></h3>
 ${tip?`<p>${e(tip)}</p>`:''}
 ${next?act('page:'+next.replace('-',':'),'下一个重点页'+goRight,'soft wide'):act('close','回到任务'+goRight,'soft wide')}</section>`
}
function recordSlide(c,page){
 const img=layer.querySelector('img.zoomable'),ref=c+'-'+page;
 if(!img||hasRead(ref)||!agenda.some(d=>d.steps.some(s=>s.pages?.includes(ref)||s.refs?.includes(ref))))return;
 const loaded=()=>{
  if(!img.isConnected||!img.naturalWidth||hasRead(ref))return;
  study().pages[ref]=true;persist();
 };
 if(img.complete)loaded();else img.addEventListener('load',loaded,{once:true})
}
function studyLabLink(p){
 const parent=stack[stack.length-2];
 if(parent?.v!=='work'||!stepAt(parent.i,parent.j).labs?.includes(p.kind))return '';
 return `<div class="labReturn">${didLab(p.kind)?act('back',icon('check',18)+'已记录，回到任务'+goRight,'soft wide'):'切换一次选项或推演一步，自动记录进度。'}</div>`
}
function keepPanel(i){
 const locked=!!study().drills[i===5?'6.4':'7.0'];
 const saved=keepList(i);
 return `<section class="prose saveList"><div class="flex"><h3>${i===5?'明晚重练':'明早回看'} · ${saved.length} 题</h3>
 ${locked?'<small>已开始重练</small>':act('selectKeep:'+i,'自己选题'+goRight,'quiet blue')}</div>
 <div class="chips">${saved.map(n=>act((rec(n)?'history:':'jump:')+n,source(n))).join('')}</div>
 <p class="muted">${locked?'已按这份清单开始作答。':'优先选错题和星标题。提交自检会自动留到明天，不改变收藏。'}</p></section>`
}
let keepDraft=[];
function selectKeep(i,newPick=0){
 const max=agenda[i].steps[5].keep;
 if(!newPick)keepDraft=[...keepList(i)];
 else if(keepDraft.includes(newPick))keepDraft=keepDraft.filter(n=>n!==newPick);
 else if(keepDraft.length>=max)return toast('先取消一道已选题，再替换');
 else keepDraft.push(newPick);
 const pool=[...new Set([...keepList(i),...wrong(),...state.saved,...ids.filter(rec).sort((a,b)=>rec(b).at-rec(a).at)])];
 const scroll=layer.querySelector('.keeper')?.scrollTop||0;
 show(sheetHead('留给明天 · '+keepDraft.length+' / '+max)+
  `<p class="muted">先点已选题取消，再选替换题。列出建议题、错题、收藏和已练习的题。</p>
  <div class="keeper">${pool.map(n=>act('selectKeep:'+i+':'+n,
    `<b>${source(n)}</b><span>${e(Q[n].title)}</span>${keepDraft.includes(n)?icon('check',17):''}`,
    keepDraft.includes(n)?'included':'',`aria-pressed="${keepDraft.includes(n)}"`)).join('')}</div>`+
    act('saveKeep:'+i,'留好这 '+max+' 题','primary wide',keepDraft.length===max?'':'disabled'),'keep');
 layer.querySelector('.keeper').scrollTop=scroll
}
function checkPanel(i,k,t){
 const key=testKey(i,k),a=topView().retry===k?undefined:study().tests[key],known=a!==undefined;
 return `<section class="prose quickCheck" id="check${k}"><small>闭卷自检${i===7?' · '+(k+1)+' / 4':''}　${known?'已作答':'先想好答案再选'}</small><h3>${e(t.q)}</h3>
 ${t.code?codeBlock(t.code):''}
 <div class="recall">${t.choices.map((label,index)=>act(`recall:${k}:${index}`,
 `<strong>${letters[index]}</strong><span>${e(label)}</span>${known&&index===t.answer?icon('check',18):index===a?icon('close',18):''}`,
 'option '+(known?(index===t.answer?'good':index===a?'bad':''):''),
 `aria-pressed="${a===index}" ${known?'disabled':''}`)).join('')}</div>
 ${known?`<div class="checkAnswer"><b class="${a===t.answer?'goodInk':'badInk'}">${a===t.answer?'答对了':'再看一遍'}</b>
 ${act('recheck:'+k,'再试一次','quiet blue')}<p>${e(t.why)}</p></div>`:''}</section>`
}
function answerCheck(k,choice){
 const {i,j}=topView(),s=stepAt(i,j),key=testKey(i,k);
 if(!s.check||choice<0||choice>=agenda[i].test[k].choices.length)return;
 if(s.keep&&!study().keep[i])study().keep[i]=keepList(i);
 study().tests[key]=choice;persist();render(scrollY);
 const el=$('#check'+k+' .checkAnswer');
 if(el&&el.getBoundingClientRect().bottom>innerHeight-86)el.scrollIntoView({block:'center'});
 if(stepStatus(i,j).done)toast(dayStatus(i).done?'本日任务全部完成':'自检已记录，任务已完成')
}
function breakPanel(i,j){
 const end=study().pauses[stepKey(i,j)],t=stepStatus(i,j);
 if(t.done)return `<div class="restClock finishedClock">${icon('check',32)}<b>已休息</b><p>准备好就开始下一项。</p></div>`;
 return `<section class="restClock"><div class="watchFace">${icon('clock',24)}<b>${t.active?timeSpan(end):'05:00'}</b></div>
 <p>${t.active?'可以锁屏或离开。计时结束会自动打勾。':'开始后放下手机，5 分钟后自动打勾。'}</p>
 ${t.active?'':act('beginBreak','开始计时','primary wide')+''}
 ${act('rested','已经休息过了','quiet blue')}</section>`
}
function batchLink(i,j,b){
 const s=stepAt(i,j),batch=s.batches[b],l=batch.ids,n=count(l),t=s.quiz==='mock'?stepStatus(i,j):{n,total:l.length,done:n===l.length};
 const small=t.done?(s.quiz==='mock'?'回看成绩与解析':'已完成 · 可再练一次'):`已做 ${t.n} / ${l.length} 题${s.quiz==='groups'?' · '+[7,7,7,8][b]+' 分钟':''}`;
 return item('batch:'+b,e(batch.label),small,pill(t.done?'check':s.quiz==='decks'?'book':'pen',t.done?'good':'tone0'))
}
function stepWork({i,j}){
 const s=stepAt(i,j),t=stepStatus(i,j),stat=dayStatus(i),day=agenda[i],opt=j===6;
 const drill=isDrill(s),d=study().drills[stepKey(i,j)];
 const head=header(dayLabel(i)+' · '+(opt?'选练':'任务 '+(j+1)),act('toDay:'+i,'回到清单','quiet blue'));
 const next=s.quiz==='mock'?0:s.batches?.findIndex(group=>count(group.ids)<group.ids.length);
 const pages=s.pages||[],examples=s.labs||[],activePage=pages.find(key=>!hasRead(key)),activeLab=examples.find(k=>!didLab(k));
 const pending=drill&&(d?Object.keys(d.answered).length<d.list.length:true);
 const testIndex=day.test.findIndex((_,k)=>study().tests[testKey(i,k)]===undefined);
 const allGood=t.done&&!opt;
 let main='';
 if(t.done&&opt)main=act('toDay:'+i,'选练完成，回到清单','primary wide');
 else if(allGood)main=nextAction(i,stat);
 else if(s.batches&&next>=0)main=act('batch:'+next,'开始 · '+e(s.batches[next].label)+goRight,'primary wide');
 else if(pending)main=act('batch:0','开始重练'+goRight,'primary wide');
 else if(activePage)main=act('page:'+activePage.replace('-',':'),'查看 '+activePage.replace('-',' 第 ')+' 页'+goRight,'primary wide');
 else if(activeLab)main=act('lab:'+activeLab,'动手试试 · '+labs[activeLab][0]+goRight,'primary wide');
 else if(s.check&&testIndex>=0)main=act('toCheck:'+testIndex,'去做闭卷自检'+goRight,'primary wide');
 else if(s.pause&&t.active)main=act('toDay:'+i,'计时中，回到清单','soft wide');
 const planGroups=`<section class="workIntro"><div class="flex"><small>${dateLabel(i)} · ${s.min} 分钟</small>
 <small class="${t.done?'goodInk':'blue'}">${t.done?'✓ 已完成':s.pause?'休息时间':'已做 '+t.n+' / '+t.total+' '+t.unit}</small></div>
 <h2>${e(s.title)}</h2><p>${e(s.tip)}</p></section>`;
 const doneDrill=drill&&d&&!pending;
 const drillDesc=d?d.list.map(n=>n>508?'自测 '+(n-508):n).join('、'):s.inspect?'先做 285、292、293，再过错题':'本轮单独记录，做完自动打勾';
 return `<div class="page workPage ${main?'withFooter':''}">${head}${planGroups}
 ${s.pause?breakPanel(i,j):''}
 ${s.keep?weeklyTotals()+keepPanel(i):''}
 ${s.check&&i<6?gapLink(i):''}
 ${drill?`<section class="rows">${item('batch:0',doneDrill?'已重练 · 再做一次':(s.inspect?'逐项核对':'重新作答')+' · '+(d?d.list.length:drillList(i,j).length)+' 题',
   e(drillDesc),pill(doneDrill?'check':'replay',doneDrill?'good':'tone0'))}</section>`:''}
 ${s.batches?`<section class="rows">${s.batches.map((_,b)=>batchLink(i,j,b)).join('')}</section>`:''}
 ${s.quiz==='decks'?`<section class="prose recallBlock"><h3>课件速记</h3>${day.decks.map(c=>recallNote(c,true)).join('')}</section>`:''}
 ${pages.length?`<div class="heading flex"><h3>课件原页</h3><small>打开原页自动记录</small></div><section class="rows">${pages.map(readingRow).join('')}</section>`:''}
 ${examples.length?`<div class="heading flex"><h3>动手试一试</h3><small>切换一次或推演一步</small></div><section class="rows">${examples.map(k=>item('lab:'+k,labs[k][0],labs[k][1],pill(didLab(k)?'check':'code',didLab(k)?'good':'tone1'))).join('')}</section>`:''}
 ${s.refs?`<div class="heading flex"><h3>按需回看</h3><small>不计入任务进度</small></div><section class="rows">${s.refs.map(readingRow).join('')}</section>`:''}
 ${s.look?`<div class="heading flex"><h3>对照原题</h3><small>点题号查看</small></div><div class="chips">${s.look.map(n=>act((rec(n)?'history:':'jump:')+n,source(n))).join('')}</div>`:''}
 ${s.check?day.test.map((q,k)=>checkPanel(i,k,q)).join(''):''}
 ${main?`<div class="planFoot"><div>${main}</div></div>`:''}</div>`
}
function gapLink(i){
 const l=dayList(i),n=l.length-count(l);
 return n?act('dayGaps:'+i,icon('card',18)+'先补今天未做的 '+n+' 题'+goRight,'soft wide gapLink'):'<p class="noGaps">原题与自测没有漏题</p>'
}
function openGaps(l,label){
 const missing=l.filter(n=>!rec(n));
 if(!missing.length)return toast(label+'已全部练完');
 openSet('gaps'+l.length,[label+'补漏',missing])
}
// The mock saves each choice immediately but grades all 26 together. The clock
// is advisory. A cold start must not restart it or disclose any correct answers.
const inMock=r=>!!r.mock&&!r.ended;
function mockTools(r){
 if(!inMock(r))return '';
 const done=Object.keys(r.results).length;
 return `<div class="mockTimer"><b>${icon('clock',17)}${timeSpan(r.ends)}</b><span data-time-note>${remaining(r.ends)?'已答 '+done+' / '+r.list.length+' · 交卷后看解析':'时间到，可继续补答'}</span></div>`
}
function mockGrid(){
 const r=run(),span=Object.keys(r.results).length;
 show(sheetHead('限时自测 · 答题卡')+
  `<p>已答 ${span} / ${r.list.length}。点题号可改选，整卷答完后统一判分。</p>
  <div class="grid mockGrid">${r.list.map((n,j)=>act('move:'+j,n>508?'课'+(n-508):n,(j===r.pos?'current ':'')+(r.results[n]?'entered':''))).join('')}</div>`+
  act('missingMock','去第一道未答题','primary wide'),'grid')
}
function submitMock(){
 const r=run(),n=qnum(),pick=r.picks[n];
 if(!pick)return;
 r.results[n]={pick};
 const next=r.list.findIndex((n,j)=>j>r.pos&&!r.results[n]);
 const left=r.list.findIndex(n=>!r.results[n]);
 if(left!==-1)return move(next===-1?left:next);
 r.ended=Date.now();
 for(const id of r.list){
  const entry=r.results[id];
  entry.at=r.ended;entry.ok=Q[id].accept.includes(entry.pick);
  trackAnswer(id,entry,r)
 }
 if(!r.legacy&&!study().mock){
  study().mock={results:{...r.results},score:r.list.filter(n=>r.results[n].ok).length,started:r.started,ended:r.ended};
  // If someone previewed the inspection before the timed paper, also require
  // the newly missed multi-select questions, even those answered in advance.
  const prior=study().drills['6.2'];
  if(prior){
   const missed=r.list.filter(n=>Q[n].key.length>1&&!r.results[n].ok);
   prior.list=[...new Set([...prior.list,...missed])];
   for(const id of missed)delete prior.answered[id];
   const priorRun=state.runs[planKey(6,2)];
   if(priorRun&&missed.length){
    priorRun.list=[...prior.list];priorRun.finished=false;priorRun.review=false;
    for(const id of missed){delete priorRun.results[id];delete priorRun.picks[id]}
   }
  }
 }
 r.finished=true;persist();finish()
}
const writingNotes={
 113:'先写完整输出，再和参考写法逐字对照。',
 114:'先写一行输出，核对时留意空格和运算符。',
 115:'先在草稿上标出各个运算的先后顺序。',
 120:'先写出两段切片，再检查所取字符的首尾。',
 164:'把下标写在每个元素上方，按步长画箭头。',
 328:'画出键和值两列，逐句记录字典的变化。',
 342:'每过一轮更新一次键值表，再读最后一行。',
 230:'逐轮记下当前值、执行语句、输出。',
 231:'分开记最后一次输出和退出时的变量值。',
 234:'逐字符记下当前值、执行语句、输出。',
 229:'把每轮的变量、执行语句和输出列成三列。',
 289:'分开写递归进入下一层和逐层返回的顺序。',
 491:'前 7 道填空共用 14 分钟，先独立写完再核对。',
 366:'把正常和异常两条路径分开画。',
 375:'先想正常路径，再标出出错时经过的分支。',
 384:'区分文件里实际存下的内容和屏幕上的输出。',
 456:'画出类之间的关系，圈出调用方法的实际对象。',
 261:'写出每个二进制位对应的权值，再求和。',
 398:'先给每行和每列标上位置，再读索引。',
 413:'先写两个指标的分母，再判断选项带来的变化。',
 236:'条件检查次数与循环体执行次数分开数。',
 326:'做完后再把 append 换成 extend，对比长度。',
 335:'标出计数器每次清零的位置。'
};
function planNote(r){
 if(!r.plan||r.mock)return '';
 const {i,j}=r.plan,s=stepAt(i,j);
 const n=r.list[r.pos],writing=n===118||n===119;
 let quick=writingNotes[n];
 if(writing){
  const time=i===3?'每题 8 分钟':i===6?'每题 10 分钟':i===7?'两题共 8 分钟':'先独立默写';
  quick=time+'，写完再检查循环边界、缩进和调用。'
 }
 if(n===491&&s.quiz!=='written')quick='';
 if(r.pos!==0)return quick?`<p class="workTip">${icon('pen',16)}<span>${e(quick)}</span></p>`:'';
 const duration=s.quiz==='groups'?[7,7,7,8][r.plan.b]:s.min;
 const label=s.quiz==='decks'?' 本项共 ':' ';
 return `<details class="quizBrief"><summary>${quick?e(quick):dayLabel(i)+' ·'+label+duration+' 分钟　答题提醒'}</summary>
 <p>${e(s.tip)}</p>${r.separate?'<small>本轮使用独立草稿，原来的草稿仍保留。</small>':''}</details>`
}
function planResults(r,missing){
 if(r.legacy&&r.mock)return '<p>旧版试卷单独保留，新版限时测需要另行交卷。</p>'+act('reviewMock','逐题看解析'+goRight,'soft wide');
 const context=r.plan||(topView().k==='starter'?{i:0,j:0}:null);
 if(!context)return '';
 const {i,j}=context,s=stepAt(i,j),stat=dayStatus(i),t=stepStatus(i,j),opt=j===6;
 let next='';
 if(!missing){
  if(!t.done)next=act('task:'+i+':'+j,'继续本项 · '+t.n+' / '+t.total+' '+t.unit+goRight,'primary wide');
  else next=opt?act('toDay:'+i,'选练完成，回到清单','primary wide'):nextAction(i,stat)
 }
 const mock=r.mock?`<p>用时 ${timeText(Math.round((r.ended-r.started)/1000))}${r.ended>r.ends?' · 已超时':''}　首次 ${study().mock.score} / 26</p>
 ${act('reviewMock','逐题看解析'+goRight,'soft wide')}`:'';
 return `<div class="planResult">${mock}${t.done?`<div class="completeMsg">${icon('check',17)}${e(s.title)} · 已完成</div>`:''}${next}
 ${opt&&t.done?'':act('toDay:'+i,'回到'+dayLabel(i)+'清单'+goRight,'quiet blue')}</div>`
}
function toPlan(i){
 if(dialog)hide();
 const index=stack.findIndex(p=>p.v==='plan');
 if(index!==-1)stack.length=index+1;
 else{
  if(topView().v==='result')stack=[{v:'home'}];
  topView().y=scrollY;
  stack.push({v:'plan',i})
 }
 const p=topView();
 if(p.i!==i)p.y=0;
 p.i=i
}
function workNeeded(s){
 return s.pause||s.check||s.pages||s.labs||s.refs||s.inspect||s.drill||s.batches?.length>1||s.quiz==='extra'
}
function enterStep(i,j){
 const s=stepAt(i,j),from=topView();
 if(from.v==='plan'&&from.i===i)from.y=scrollY;
 toPlan(i);
 if(workNeeded(s)||s.quiz!=='mock'&&stepStatus(i,j).done){
  stack.push({v:'work',i,j});return render()
 }
 return openPlanned(i,j)
}
function resumeStudy(r,k){
 const {i,j}=r.plan;
 toPlan(i);
 if(workNeeded(stepAt(i,j)))stack.push({v:'work',i,j});
 if(!r.review&&!r.mock&&!isDrill(stepAt(i,j))){
  for(const n of r.list)if(!r.results[n]&&rec(n)&&!r.picks[n])r.results[n]=rec(n)
 }
 if(!r.mock&&r.results[r.list[r.pos]])r.pos=firstUnfinished(r.list,r);
 push('quiz',{k})
}
function planTap(cmd,x,y){
 const p=topView(),i=+x,j=+y;
 switch(cmd){
 case 'planInfo':return explainPlan();
 case 'date':case 'toDay':{
  toPlan(i);if(cmd==='date')topView().y=0;
  return render(topView().y||0)
 }
 case 'wrapDay':{
  toPlan(i);render();
  $('#daySummary')?.scrollIntoView({block:'center'});return dayRecap(i)
 }
 case 'dayErrors':return openSet('dayErrors'+i,[dayLabel(i)+'错题',dayMistakes(i)]);
 case 'task':return enterStep(i,j);
 case 'batch':return openPlanned(p.i,p.j,i);
 case 'reviewMock':stack.pop();return move(0);
 case 'missingMock':{
  const r=run(),next=r.list.findIndex(n=>!r.results[n]);return next===-1?hide():move(next)
 }
 case 'selectKeep':return selectKeep(i,j||0);
 case 'saveKeep':study().keep[i]=[...keepDraft];persist();render(scrollY);return toast('明天的重练题已保存');
 case 'toCheck':return $('#check'+i)?.scrollIntoView({block:'center'});
 case 'recall':delete p.retry;return answerCheck(i,j);
 case 'recheck':p.retry=i;render(scrollY);return $('#check'+i).scrollIntoView({block:'center'});
 case 'beginBreak':case 'rested':{
  const s=stepAt(p.i,p.j),id=stepKey(p.i,p.j);
  study().pauses[id]=Date.now()+(cmd==='beginBreak'?s.min*60000:0);
  persist();render();return
 }
 case 'gaps':{
  const l=i===0?planBank:planCourse,label=i===0?'计划原题':'课件自测';
  const earlier=l.filter(n=>!mockIds.has(n));
  if(earlier.some(n=>!rec(n)))return openGaps(earlier,label);
  if(!study().mock)return confirmDo('前六天这部分已完成。剩下的 13 道题列入第七天的限时自测，整卷交卷后计入计划。','查看第七天','date:6');
  return toast(label+'已全部练完')
 }
 case 'dayGaps':return openGaps(dayList(i),dayLabel(i));
 }
}
let lastCalendar=localDate(),lastWatch=0,clockHandle=0,clockReady=false;
function scheduleStudyClock(){
 if(!clockReady)return;
 clearTimeout(clockHandle);
 if(document.hidden)return;
 // Idle study pages have no per-second poll. Wake at local midnight, when a
 // break expires, or on the next visible countdown boundary.
 const now=Date.now(),midnight=new Date(now);
 let delay=midnight.setHours(24,0,0,0)-now+30;
 for(const end of Object.values(study().pauses))if(end>now)delay=Math.min(delay,end-now+25);
 for(const el of $$('[data-deadline]')){
  const left=+el.dataset.deadline-now;
  if(left>0)delay=Math.min(delay,(left-1)%1000+30)
 }
 clockHandle=setTimeout(studyWake,Math.max(25,delay))
}
function studyWake(source){
 if(document.hidden||!root.firstElementChild){clearTimeout(clockHandle);return}
 const now=localDate(),p=topView(),turn=now!==lastCalendar;
 if(turn&&(source==='foreground'||source?.type==='visibilitychange')){
  lastCalendar=now;
  if(p.v!=='home'&&p.v!=='plan')return tab('home');
  if(dialog)hide();
  if(p.v==='plan')p.i=dayNow();
  render();return
 }
 if(!dialog&&turn){
  lastCalendar=now;
  if(p.v==='home'||p.v==='plan'){
   if(p.v==='plan')p.i=dayNow();
   render();return
  }
  for(const prev of stack)if(prev.v==='plan')prev.i=dayNow()
 }
 const expired=Object.values(study().pauses).some(end=>end<=Date.now()&&end>lastWatch);
 if(!dialog)lastWatch=Date.now();
 if(expired&&!dialog&&(p.v==='home'||p.v==='plan'||p.v==='work'&&stepAt(p.i,p.j).pause)){
  render(scrollY);return
 }
 for(const el of $$('[data-deadline]')){
  const sec=remaining(+el.dataset.deadline),txt=timeText(sec);
  if(el.textContent!==txt)el.textContent=txt;
  if(!sec&&el.closest('.mockTimer')){
   const line=$('[data-time-note]');
   if(line)line.textContent='时间到，可继续补答'
  }
 }
 scheduleStudyClock()
}
function startStudyClock(){
 lastWatch=Date.now();
 clockReady=true;
 document.addEventListener('visibilitychange',studyWake);
 window.addEventListener('pageshow',studyWake);
 window.studyWake=studyWake;
 scheduleStudyClock()
}
