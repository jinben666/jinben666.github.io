'use strict';
// These small models illustrate a rule. No answer, input, or course text is executed.
const labs={
 repeat:['引号与乘号','23 和 \'23\' 相同吗？','text','A23'],
 division:['除法、整商和余数','把三个算式放在一起验算','code','A33'],
 slice:['索引与切片','顺着高亮的下标取值','layers','A24'],
 split:['拆分与连接','逗号旁边的空格去了哪儿？','text','A23'],
 range:['range 的边界','换步长，观察最后一个值','branch','A62'],
 sum:['循环求和','一轮一轮检查第 118、119 题','review','A61'],
 flow:['循环的三条路径','比较 break、continue 和 pass','branch','A65'],
 returns:['打印和返回值','函数里打印了 3，外面能接到什么？','code','B33'],
 recursion:['递归与返回','跟着阶乘函数逐层展开、返回','layers','B35'],
 list:['列表长度','append 一次会加几个元素？','box','B12'],
 alias:['同一对象与副本','修改元素后，另一个名字会变吗？','link','B9'],
 dict:['字典的两列','按键查询、查值与默认值','card','B26'],
 file:['读写位置','写完数据，再从哪里读？','file','A8'],
 binary:['二进制权值','点按各位，组成十进制数','laptop','A21'],
 metrics:['精确率与召回率','改变误报或漏报，观察分母','review','M23']
};
function labIndex(){
 return `<div class="page">${header('动手试一试')}<p class="muted">选一个例子，换个条件看结果。示例由本机演示，不会执行输入的代码，也不计入成绩。</p>
 <div class="rows labRows">${Object.entries(labs).map(([k,[title,desc,i]],j)=>item('lab:'+k,title,desc,pill(i,'tone'+j%5))).join('')}</div></div>`
}
function labLink(k){
 return k?act('lab:'+k,icon('code',19)+'动手试试 · '+labs[k][0]+goRight,'soft wide tryLab'):''
}
function openLab(k){
 const n=topView().v==='quiz'?qnum():0;
 const v=k==='binary'?45:k==='sum'&&n===119?1:k==='slice'&&Q[n]?.ref==='B8'?1:k==='division'&&n===479?2:0;
 push('lab',{kind:k,vv:v,step:k==='flow'?3:1,n})
}
function labEdit(v){
 const p=topView(),before=[p.vv,p.step].join('.');
 if(v==='next')p.step++;
 else if(v==='prev')p.step--;
 else if(v==='reset')p.step=1;
 else {
  p.vv=Number(v);
  if(p.kind==='flow')p.step=Math.min(p.step,3);
  else p.step=1
 }
 if(before!==[p.vv,p.step].join('.'))markExample(p.kind);
 render(scrollY)
}
function lab(p){
 const k=p.kind,[title,desc,,ref]=labs[k];
 let i=p.vv,st=p.step;
 const controls=(labels)=>`<div class="labOptions">${labels.map((s,j)=>act('change:'+j,e(s),i===j?'on':'',`aria-pressed="${i===j}"`)).join('')}</div>`;
 const steps=last=>`<div class="labSteps">${act('change:prev',icon('back',18)+'上一步','soft',st===1?'disabled':'')}<span>${st} / ${last}</span>${act(st<last?'change:next':'change:reset',st<last?'下一步'+goRight:'从头看','primary')}</div>`;
 const output=s=>`<div class="labResult" aria-live="polite">${e(s)}</div>`;
 const cells=(seq,on=()=>true)=>`<div class="labCells">${seq.map((x,j)=>`<div class="${on(j)?'lit':''}">${e(x)}</div>`).join('')}</div>`;
 const note=s=>`<p>${e(s)}</p>`;
 const code=s=>codeBlock(s,'labCode');
 let html='';
 if(k==='repeat'){
  const a=['23','23','23'],exp=["'23' * 3",'23 * 3',"'23' + '3'","'23' * '3'"][i];
  html=controls(['有引号','去引号','改成 +','都加引号'])+code('print('+exp+')')
   +[cells(a),cells(['23','+','23','+','23']),cells(['23','3']),''][i]
   +output(['232323','69','233','TypeError'][i])+note(['左侧是字符串，整数 3 让它整体出现三遍。打印时没有引号。','两个整数相乘，得到数值 69。注意同样写着 23，去掉引号就改变了类型。','两个字符串用加号首尾相接，第二段是字符 3。','字符串不能用另一个字符串作重复次数。先把右边转成整数才能重复。'][i])
 }else if(k==='division'){
  const [a,b]=[[5,2],[-5,2],[22,3],[10,-3]][i],q=Math.floor(a/b),r=a-b*q;
  html=controls(['5 和 2','负被除数','22 和 3','负除数'])
   +code(['/','//','%'].map((op,j)=>`${a} ${op} ${b}  # ${[a/b,q,r][j]}`).join('\n'))
   +output(`${b} × (${q}) + (${r}) = ${a}`)
   +note(`// 将商向下取整，得到 ${q}。再用被除数减去除数与整商的乘积，余数为 ${r}。非零余数与除数同号。`)
 }else if(k==='slice'){
  const [expr,idx,rule]=[['1:5:2',[1,3],'从 1 开始，每次向右两格。5 是终点，不能取。'],['-1:0:-2',[5,3,1],'从最右边倒着走，两格一步。到达或越过下标 0 之前停下。'],['::-1',[5,4,3,2,1,0],'负步长且两端留空，从最后一个字符向左一直取到第一个。'],['4:1',[],'省略步长时向右走，起点已经越过终点，得到空字符串。']][i];
  html=controls(['正向','反向','倒序','空切片'])+code(`s = 'Python'\ns[${expr}]`)
   +`<div class="labCells chars">${[...'Python'].map((c,j)=>`<div class="${idx.includes(j)?'lit':''}"><small>${j}</small>${c}<small>${j-6}</small></div>`).join('')}</div>`
   +output(`${idx.length?idx.join(' → '):'没有取值'}　'${idx.map(x=>'Python'[x]).join('')}'`)+note(rule+' 上排是正下标，下排是负下标，换成列表也按这个方向走。')
 }else if(k==='split'){
  html=controls(['逗号','逗号和空格','去空白','再连接'])
   +code("s = 'A, B,C'\n"+["s.split(',')","s.split(', ')","[x.strip() for x in s.split(',')]","'-'.join(s.split(','))"][i])
   +output(["['A', ' B', 'C']","['A', 'B,C']","['A', 'B', 'C']","'A- B-C'"][i])
   +note(['只拿掉逗号，第二项开头的空格仍在。','分隔符包括一个空格，第二个逗号后没有空格，所以不会在那里断开。','先沿逗号切开，再对每一项单独去掉两端空白。','join 在相邻项之间插入短横线，原来的空格仍留在 B 前面。'][i])
 }else if(k==='range'){
  const [a,b,d]=[[1,10,2],[1,11,3],[5,0,-1],[1,5,-1]][i],values=[];
  for(let j=a;d>0?j<b:j>b;j+=d)values.push(j);
  html=controls(['步长 2','步长 3','倒数','走反了'])+code(`list(range(${a}, ${b}, ${d}))`)+cells(values)
   +output(`[${values.join(', ')}]　共 ${values.length} 项`)+note((d>0?'向右走，只取小于':'向左走，只取大于')+b+' 的数。'+(values.length?'下一步到 '+(values[values.length-1]+d)+'，已经达到或越过终点。':'初始值就不满足条件，循环体一次也不执行。'))
 }else if(k==='sum'){
  const count=i?4:50,j=i?st:2*st-1,added=i?j*j:j,old=i?(st-1)*st*(2*st-1)/6:(st-1)**2;
  html=controls(['118 奇数和','119 平方和'])+code('total = 0\nfor i in range('+(i?'1, 5':'1, 100, 2')+'):\n    total += '+(i?'i * i':'i'))
   +`<label class="scrub">第 ${st} 轮，i = ${j}<input aria-label="选择循环轮次" type="range" min="1" max="${count}" value="${st}" id="round"></label>`
   +output(`${old} + ${added} = ${old+added}`)+steps(count)
   +note(st===count?'到达最后一轮。此时离开循环，函数把最终的 total 返回给调用者。':'下一轮开始时，total 沿用这一轮的结果。拖动滑块可以直接跳到最后一轮。')
 }else if(k==='flow'){
  const op=['continue','break','pass'][i],count=i===1?3:5,values=Array.from({length:st},(_,a)=>a+1).filter(x=>x!==3||i===2);
  html=controls(['continue','break','pass'])+code(`for i in range(1, 6):\n    if i == 3:\n        ${op}\n    print(i, end=' ')`)
   +cells([1,2,3,4,5],a=>a+1===st)+output('已打印　'+values.join(' '))+steps(count)
   +note(st===3?['遇到 3，跳过本轮的打印，接着看第 4 轮。','遇到 3 时直接离开循环，4 和 5 都不会出现。','pass 只占位，仍会执行同一轮后面的 print。'][i]:st<3?'此时条件还没成立。走到第 3 轮，再切换关键字比较。':'第 '+st+' 轮照常打印。循环只取 1 到 5。')
 }else if(k==='returns'){
  const stmt=['print(3)','return 3','return','return 3, 4'][i];
  html=controls(['只打印','返回值','空返回','两个值'])+code(`def f():\n    ${stmt}\nx = f()\nprint(x)`)
   +output('屏幕输出\n'+['3\nNone','3','None','(3, 4)'][i])
   +note(['函数内先打印 3。走到末尾没有写 return，x 接到 None，所以外面还会打印第二行。','return 把 3 交给调用者，自己没有打印。外面的 print 只显示一行。','没有跟表达式的 return 立即结束函数，返回 None。注意这里首字母大写。','两个值被打包进同一个元组，x 接到的就是这个元组。'][i])
 }else if(k==='recursion'){
  const n=i?5:3,cur=st<=n?n-st+1:st-n+1;
  const chain=Array.from({length:n-cur},(_,a)=>n-a);
  let fact=1;for(let a=1;a<=cur;a++)fact*=a;
  html=controls(['f(3)','f(5)'])+code('def f(n):\n    if n == 1: return 1\n    return n * f(n-1)')
   +output([...chain,st<n?'f('+cur+')':fact].join(' × '))+steps(n*2-1)
   +note(st<n?`先记下乘数 ${cur}，进入 f(${cur-1})。现在还拿不到最终结果。`:st===n?'遇到 n 等于 1，直接返回 1。之后每次返回只完成一层乘法。':`f(${cur}) 返回 ${fact}。${cur===n?'最初的调用也完成了。':'把这个值交回上一层。'}`)
 }else if(k==='list'){
  const parts=[['1','[2, 3]'],['1','2','3'],['[2, 3]','1'],[]][i];
  html=controls(['append','extend','insert','pop'])+code('a = [1]\na.'+['append([2, 3])','extend([2, 3])','insert(0, [2, 3])','pop()'][i])
   +cells(parts)+output('a = ['+parts.join(', ')+']\nlen(a) = '+parts.length)
   +note(['追加的是整个列表，最外层只多出一项。','沿着传入的列表逐个取元素，最外层多出两项。','把整个对象插到下标 0 的位置，原来的元素向后移动。','移除并返回末尾的 1。原列表已经空了。'][i])
 }else if(k==='alias'){
  html=controls(['同一对象','复制外层','重新赋值'])+code('a = [1, 2]\n'+['b = a','b = a[:]','b = a'][i]+'\n'+(i===2?'b = [9, 2]':'b[0] = 9'))
   +output(`a → [${i?1:9}, 2]\nb → [9, 2]\na is b → ${i?'False':'True'}`)+note(['a 和 b 都指向同一张列表，通过 b 修改元素，a 也能看到。','切片新建了一个外层列表。修改 b 的第一个位置不影响 a 的对应位置。嵌套对象仍可能共享。','给 b 重新赋值只改变 b 指向哪里，没有改动 a 所指的列表。'][i])
 }else if(k==='dict'){
  html=controls(['查键','查值','缺键','值为零'])+code("d = {'x': 0, 'y': 7}\n"+["'x' in d","7 in d.values()","d.get('z', 8)","d.get('x', 8)"][i])
   +`<div class="labCells">${["键　'x'　'y'",'值　0　7'].map((s,j)=>`<div class="${(i===1?1:0)===j?'lit':''}">${s}</div>`).join('')}</div>`
   +output(['True','True','8','0'][i])+note(['直接对字典用 in，检查键。7 虽然出现在字典里，7 in d 仍是 False。','用 values() 取出值的视图，才会在值中查找 7。','键 z 不存在，返回给定的默认值 8，并不会把 z 加入字典。','键 x 存在，值恰好为 0。get 不会因为值为假就返回默认值。'][i])
 }else if(k==='file'){
  const mode=['w+','w+','a+','r+'][i],start=['','','ABC','ABC'][i],end=['XY','XY','ABCXY','XYC'][i],pos=[2,0,0,2][i];
  html=controls(['直接读','回到开头','追加','覆盖开头'])+code(`# 原文件内容为 ABC\nwith open('a.txt', '${mode}') as f:\n    f.write('XY')\n${pos===0?'    f.seek(0)\n':''}    print(repr(f.read()))`)
   +note('刚打开时　'+(start||'空文件')+'　·　读取前 ↓ 所在位置')+cells([...end.slice(0,pos),'↓',...end.slice(pos)],j=>j===pos)
   +output("读到　'"+end.slice(pos)+"'")+note(['w+ 先清空内容。写完已经在末尾，后面没有字符可读。','写完用 seek(0) 回到开头，所以能读到刚写下的 XY。','a+ 保留旧内容并在末尾写入，回到开头可读到新旧全部内容。','r+ 从现有文件开头覆盖两个字符，末尾旧字符 C 还在。'][i])
 }else if(k==='binary'){
  const vals=[32,16,8,4,2,1],on=vals.filter(x=>x&i);
  html=note('按下每个二进制位，底下的小字是这一位的权值。')+
   `<div class="labCells binary">${vals.map(x=>act('change:'+(x^i),`${x&i?1:0}<small>${x}</small>`,x&i?'lit':'',`aria-label="切换权值 ${x}" aria-pressed="${!!(x&i)}"`)).join('')}</div>`
   +output((on.join(' + ')||'0')+' = '+i)+act('change:45','还原 101101','soft wide')
 }else if(k==='metrics'){
  const [tp,fp,fn]=[[16,4,4],[16,0,4],[16,8,4],[12,4,8]][i];
  html=controls(['初始','去掉误报','增加误报','多漏 4 个'])+cells(['命中 '+tp,'误报 '+fp,'漏报 '+fn],j=>j===0)
   +output(`精确率　${tp} / ${tp+fp} ≈ ${Number((100*tp/(tp+fp)).toFixed(1))}%\n召回率　${tp} / ${tp+fn} = ${100*tp/(tp+fn)}%`)
   +note('实际正例始终有 20 个。精确率看你报出的正例有多准，召回率看实际正例捞回多少。只改误报数，召回率不变。')
 }
 const [,,doc,pg]=C[ref];
 return `<div class="page lab">${header(title)}${studyLabLink(p)}<div class="prose"><h3>${e(desc)}</h3>${html}</div>
 ${item('page:'+doc+':'+pg,k==='file'?'课件背景 · 输入和输出':D[doc].name,doc+'　查看第 '+pg+' 页',pill('book','tone1'))}
 ${p.n?act('back','回到本题','primary wide'):item('labQuiz:'+k,'找题练习','从这个知识点挑几题巩固',pill('pen'))}</div>`
}
