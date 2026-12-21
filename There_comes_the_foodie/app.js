import {openSettings,applyPreferences} from '../shared/settings.js?v=webp';
import {articles} from './content.js';
import {items,initialKitchen,applyAction,nextHint,dishes,hasProgress} from './kitchen.js?v=webp';
const root=document.querySelector('#app');
let ui={category:'cookware',article:0,tab:'original',dialogue:0,kitchen:initialKitchen(),activeRecipe:null,menuOpen:false};
const asset=name=>`./assets/webp/${encodeURIComponent(name)}`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const img=(file,alt='')=>`<img src="${asset(file)}" alt="${esc(alt)}">`;
const imgButton=(file,label,action,classes,styles='',disabled=false)=>`<button type="button" class="imgbtn ${classes}" style="${styles}" data-action="${action}" aria-label="${label}" title="${label}" ${disabled?'disabled':''}>${img(file)}</button>`;
function readNotes(){try{const n=JSON.parse(localStorage.getItem('xunsuji-notes-v1')||'[]');return Array.isArray(n)?n:[]}catch{return []}}
// 碗中内容复用同尺寸的原始素材；倒扣油碗继续使用原型素材。
const seasonings=[
 {id:'salt',name:'盐',file:'空碗.webp',x:0,y:84,w:97,h:80},
 {id:'rice-soup',name:'生米',file:'米饭.webp',x:111,y:84,w:97,h:80},
 {id:'ginger',name:'姜汁',file:'碗1.webp',x:199,y:84,w:97,h:80},
 {id:'bowl',name:'空碗',file:'空碗倒扣.webp',x:299,y:81,w:105,h:83},
 {id:'oil',name:'油壶',file:'油壶.webp',x:404,y:0,w:137,h:164},
 {id:'wine',name:'料酒',file:'碗2.webp',x:0,y:248,w:97,h:80},
 {id:'radish',name:'萝卜汁',file:'空碗.webp',x:103,y:248,w:97,h:80},
 {id:'season-extra',name:'其他配料',file:'碗5.webp',x:199,y:248,w:97,h:80},
 {id:'peel',name:'橘皮',file:'碗3.webp',x:299,y:248,w:97,h:80},
 {id:'rice-steam',name:'饭米',file:'米饭.webp',x:404,y:248,w:97,h:80},
];
const boardRects={
 carrot:{whole:[750,775,100,80],cut:[781,807,78,48],minced:[780,813,80,30]},
 scallion:{whole:[750,775,100,80],cut:[774,800,76,46]},
 turnip:{whole:[750,775,100,80],cut:[750,797,124,49]},
 cabbage:{whole:[750,775,100,80],cut:[756,797,113,57]},
 shepherd:{whole:[750,775,100,80],cut:[750,794,125,65]},
 fish:{whole:[750,790,110,55],cut:[765,803,109,65]},
};
function rectStyle(rect){return `left:${rect[0]}px;top:${rect[1]}px;width:${rect[2]}px;height:${rect[3]}px`}
function shelfEntries(s){
 if(ui.category==='cookware')return [
  {id:'pot-fu',name:'釜',file:'原型_釜.webp',x:0,y:5,w:181,h:148,hidden:s.pot==='fu'},
  {id:'pot-li',name:'鬲',file:'原型_鬲.webp',x:181,y:0,w:189,h:148,hidden:s.pot==='li'},
  {id:'steamer',name:'甑',file:'原型_甑.webp',x:370,y:5,w:193,h:148,hidden:s.steamer},
 ];
 if(ui.category==='tools')return [
  {id:'net',name:'网',file:'原型_网.webp',x:0,y:0,w:143,h:179,hidden:s.net},
  {id:'board',name:'菜板',file:'原型_菜板.webp',x:153,y:75,w:244,h:104,hidden:s.board},
 ];
 if(ui.category==='ingredients'){
  const rects=[[0,0,176,164],[176,0,199,164],[375,0,195,164],[0,165,176,162],[176,165,199,162],[375,165,195,162]];
  return items.map((it,i)=>{const [x,y,w,h]=rects[i];return {id:`item-${it.id}`,name:it.name,file:`原型_${it.name}.webp`,x,y,w,h,hidden:s.boardItem===it.id||s.placed.includes(it.id)}});
 }
 return seasonings.map(it=>({...it,
   file:it.id==='bowl'&&s.bowlOiled?'油碗.webp':s.usedSeasonings.includes(it.id)?'空碗.webp':it.file,
   name:it.id==='bowl'&&s.bowlOiled?'油碗':s.usedSeasonings.includes(it.id)?`${it.name}的空碗`:it.name,
   hidden:it.id==='bowl'&&s.bowlPlaced}));
}
function playIntoPot(item,stage){
 if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
 const rect=stage===2&&item.minced?boardRects[item.id].minced:boardRects[item.id].cut;
 const el=document.createElement('img');el.src=asset(stage===2&&item.minced?item.minced:item.cut);el.alt='';el.className='food-flight';
 Object.assign(el.style,{left:`${rect[0]}px`,top:`${rect[1]}px`,width:`${rect[2]}px`,height:`${rect[3]}px`});
 document.getElementById('stage').append(el);
 const target=[1030-rect[2]/2,810];
 el.animate([{transform:'translate(0,0)'},{transform:`translate(${target[0]-rect[0]}px,${target[1]-rect[1]}px)`}],{duration:500,easing:'ease-out',fill:'forwards'});
 el.animate([{opacity:1},{opacity:0}],{duration:850,easing:'ease-in',fill:'forwards'}).finished.then(()=>el.remove(),()=>el.remove());
}
const modal=document.getElementById('paper');
const other=()=>ui.activeRecipe==='fish'?'soup':'fish';
const brush={
 'intro-next':'继续.webp', 'article-prev':'左箭头.webp', 'article-next':'右箭头.webp',
};
function button(id,label,style='ink'){
 const file=brush[id];
 return file?imgButton(file,label,id,'brush'): `<button class="${style}" data-action="${id}">${label}</button>`;
}
const choices=()=>button('choose-fish','试做鱼羹','seal')+button('choose-soup','试做东坡羹','outline');
let toastTimer,logTimer;
function dialogueText(){
 if(!ui.activeRecipe)return ui.dialogue ? '今日又得《煮鱼法》与《东坡羹颂》，姑且再信一回，试看色味如何。' : '人称苏东坡大美食家，东坡肉又是一道名肴。本以为色香味俱全，而昨日读得《猪肉颂》，不过文火炖肉耳！';
 return '<strong>'+(ui.kitchen.completed?'已做成':'正在做')+' · '+dishes[ui.activeRecipe]+'</strong>';
}
function showHint(){
 const id=ui.activeRecipe||articles[ui.article].id;
 const line=id==='pork'?'《猪肉颂》只供品读。选好一道羹，照着食谱试一试。':nextHint(ui.kitchen,id);
 if(line)toast(line,5000);
}
// 保存、操作反馈和主动提示共用同一位置。原生弹窗打开时也能看到反馈。
const notice=document.getElementById('toast');
function clearToast(){
 clearTimeout(toastTimer);
 if(notice.matches(':popover-open'))notice.hidePopover();
 notice.textContent='';
}
function toast(line,duration=2000){
 if(!line)return;
 clearTimeout(toastTimer);
 notice.textContent=line;
 if(!notice.matches(':popover-open'))notice.showPopover();
 toastTimer=setTimeout(clearToast,duration);
}
function logStep(line){
 const el=document.getElementById('step');
 clearTimeout(logTimer);
 el.textContent=line;
 if(line)logTimer=setTimeout(()=>el.textContent='',2000);
}
function dialogue(s){
 const controls=ui.activeRecipe?
  (s.completed?button('result','查看成果','seal'):'')+button('switch','换一道')+button('restart','重做'):
  ui.dialogue?button('intro-prev','返回')+choices():button('intro-next','继续');
 return `<div class="intro" aria-live="polite">${dialogueText()}</div>
  <button class="legend ink" data-action="help" aria-label="提示">提示</button>
  <div class="intro-controls">${controls}</div>`;
}

// 只合并导出时写死在散文句中的断行。题名、段落、诗行和译文照旧。
function readingBody(article,tab){
 const text=article[tab];
 if(tab==='translation'||article.id==='pork')return text;
 if(tab==='notes')return text.replace(/([^。])\n/g,'$1');
 const [title,...lines]=text.split('\n');
 const verse=lines.findIndex(line=>line.startsWith('甘苦尝从极处回'));
 const prose=verse===-1?lines:lines.slice(0,verse);
 const poem=verse===-1?[]:lines.slice(verse);
 return [title,prose.join('\n').replace(/([^。])\n/g,'$1'),...poem].join('\n');
}

function render(focus){
 const oldArticle=root.querySelector('.article');
 const key=ui.article+'-'+ui.tab;
 const scroll=oldArticle?.dataset.page===key?oldArticle.scrollTop:0;
 const a=articles[ui.article],s=ui.kitchen;
 const tabs=[['original','原文.webp','原文'],['translation','翻译.webp','译文'],['notes','注释.webp','注释']];
 const cats=[['cookware','炊具.webp','炊具'],['ingredients','食材.webp','食材'],['seasoning','配料.webp','配料'],['tools','工具.webp','工具']];
 const current=items.find(x=>x.id===s.boardItem),body=readingBody(a,ui.tab);
 const boardFile=current&&(s.cutStage===0?current.full:s.cutStage===2&&current.minced?current.minced:current.cut);
 const boardRect=current&&(s.cutStage===0?boardRects[current.id].whole:s.cutStage===2&&current.minced?boardRects[current.id].minced:boardRects[current.id].cut);
 root.innerHTML=`
 ${dialogue(s)}
 ${cats.map(([id,file,name],i)=>imgButton(file,name,`cat-${id}`,`icon ${ui.category===id?'':'inactive'}`,`top:${370+i*85}px`)).join('')}
 <div class="shelf" aria-label="物品栏"><img class="plank plank-one" src="${asset('横板.webp')}" alt=""><img class="plank plank-two" src="${asset('横板.webp')}" alt="">${shelfEntries(s).map(it=>`<button class="object ${s.usedSeasonings.includes(it.id)?'used':''} ${ui.category==='seasoning'?'seasoning':''} ${(it.id==='oil'&&s.oilSelected)||(it.id==='rice-steam'&&s.steamRiceSelected)?'selected':''}" style="left:${it.x}px;top:${it.y}px;width:${it.w}px;height:${it.h}px;${it.hidden?'visibility:hidden':''}" data-action="${it.id}" aria-label="${esc(it.name)}" >${img(it.file)}${!it.hidden?`<span class="shelf-name">${esc(it.name)}</span>`:''}</button>`).join('')}</div>
 <img class="stove" src="${asset('灶台.webp')}" alt="灶台">
 ${s.pot?imgButton(s.pot==='fu'?'原型_釜.webp':'原型_鬲.webp',s.oilSelected&&s.pot==='fu'?'给釜涂油':'放回灶上的'+(s.pot==='fu'?'釜':'鬲'),'return-pot','on-stove',s.pot==='fu'?'left:960px;top:757px;width:181px;height:148px':'left:942px;top:752px;width:189px;height:148px'):''}
 ${s.steamer?imgButton('原型_甑.webp',s.steamRiceSelected?'将饭米放入甑':s.usedSeasonings.includes('rice-steam')?'放回甑（已有饭米）':'放回甑',s.steamRiceSelected?'add-steam-rice':'return-steamer','steamer'):''}
 ${s.bowlPlaced?imgButton('油碗.webp','放回油碗','return-bowl','oily-bowl','',s.steamer||s.oilSelected):''}
 ${s.board?`<img class="board" src="${asset('原型_菜板.webp')}" alt="菜板">${s.boardItem?'':imgButton('放回.webp','放回菜板','return-board','return-board')}`:''}
 ${s.boardItem?`${imgButton(boardFile,s.cutStage?`将切好的${current.name}放入炊具`:`切分${current.name}`,s.cutStage?'add':'cut','board-item',rectStyle(boardRect))}${imgButton('放回.webp',`放回${current.name}`,'return-item','return-board')}<button class="knife" data-action="cut" aria-label="使用菜刀切分${esc(current.name)}" title="使用菜刀切分"></button>`:''}
 ${s.net?imgButton('网.webp','放回网','return-net','net-in-use'):''}
 ${imgButton('完成.webp','完成烹饪','finish','done')}
 <div class="helper" aria-live="polite">${s.placed.length||s.usedSeasonings.length?'已放入：'+[...s.placed.map(id=>items.find(it=>it.id===id)?.name),...s.usedSeasonings.map(id=>seasonings.find(it=>it.id===id)?.name)].filter(Boolean).join('、'):''}</div>
 <button class="directory" data-action="directory" aria-label="目录"></button>
 <section class="reader" aria-label="古文阅读"><div class="tabs">${tabs.map(([id,file,label])=>imgButton(file,label,`tab-${id}`,ui.tab===id?'active':'','',!a[id])).join('')}</div><div class="article" data-page="${key}" tabindex="0" aria-label="${esc(a.title)} ${esc(ui.tab)}"><p>${esc(body)}</p></div><div class="bottom"><button class="plain arrow" data-action="article-prev" aria-label="上一篇" ${ui.article===0?'disabled':''}>${img(brush['article-prev'])}</button>${imgButton('记一笔.webp','记一笔','note','note')}<button class="plain arrow" data-action="article-next" aria-label="下一篇" ${ui.article===articles.length-1?'disabled':''}>${img(brush['article-next'])}</button></div></section>
 `;
 root.querySelector('.article').scrollTop=scroll;
 if(s.completed){
  root.querySelectorAll('.object,.on-stove,.board-item,.knife,.return-board,.net-in-use,.steamer,.oily-bowl').forEach(el=>el.disabled=true);
 }
 if(focus){
  const target=root.querySelector('[data-action="'+focus+'"]:not(:disabled)');
  (target?.checkVisibility({visibilityProperty:true})?target:root.querySelector('[data-action="cat-'+ui.category+'"]')).focus({preventScroll:true});
 }
}

// 原生模态框隔离厨房点击、管理 Tab、Esc 与焦点返回。
function paper(title,body,actions,run,focus='dismiss'){
 if(modal.open) return;
 clearToast();
 modal.innerHTML=`<h2 id="paper-title">${title}</h2>${body}<footer>${actions}</footer>`;
 modal.onclick=e=>{
  const action=e.target.closest('[data-action]')?.dataset.action;
  if(!action)return;
  if(action==='save-note' && !saveNote())return;
  clearToast();
  modal.close();
  if(action!=='dismiss')run?.(action);
 };
 modal.showModal();
 modal.querySelector('[data-action="'+focus+'"],#note-input')?.focus({preventScroll:true});
}
modal.addEventListener('cancel',clearToast);
function failure(outcome){
 paper('再试试吧','<p>'+esc(outcome.message)+'</p>',button('dismiss','知道了'));
 if(outcome.fusion && !unlocked){
  unlocked=true;
  try{localStorage.setItem(fusionKey,'1')}catch{/* 浏览器禁用本地存储时仅本次保留 */}
  const star=document.getElementById('star');
  star.hidden=false;
  setTimeout(()=>star.hidden=true,3000);
 }
}
function confirmStep(line,label,run){
 paper('且慢','<p>'+esc(line)+'</p>',button('dismiss','继续做')+button('confirm',label,'outline'),run);
}
function notes(){
 const entries=readNotes();
 paper('记一笔',`<label class="sr-only" for="note-input">${esc(articles[ui.article].title)}</label>
  <textarea id="note-input" rows="3" placeholder="写下此刻的想法"></textarea>
  <div class="saved-notes" tabindex="0"><strong>已有笔记</strong>${entries.length?entries.map(n=>`<p><b>${esc(n.article)}</b> ${esc(n.text)}</p>`).join(''):'<p>还没有笔记。</p>'}</div>`,
  button('save-note','保存','seal')+button('dismiss','取消'),()=>toast('保存成功'),'save-note');
}
function saveNote(){
 const input=modal.querySelector('textarea'),text=input.value.trim();
 let error='请先写下笔记。';
 if(text){
  try{
   const entries=readNotes();
   entries.push({article:articles[ui.article].title,text,createdAt:new Date().toISOString()});
   localStorage.setItem('xunsuji-notes-v1',JSON.stringify(entries));
   return true;
  }catch{error='保存失败';}
 }
 toast(error);
 input.focus();
 return false;
}
function original(){
 ui.article=articles.findIndex(x=>x.id===ui.activeRecipe);
 ui.tab='original';
}
function clearFlights(){
 document.querySelectorAll('.food-flight').forEach(el=>el.remove());
}
function start(id){
 clearToast();
 ui.activeRecipe=id;
 original();
 ui.kitchen=initialKitchen();
 ui.category='cookware';
 logStep('');
 setMenu();
 clearFlights();
 render('cat-cookware');
}
function change(id){
 const same=id===ui.activeRecipe;
 const label=same?'确认重做':'改做'+dishes[id];
 if(hasProgress(ui.kitchen)){
  confirmStep((same?'重做这道菜':'换做'+dishes[id])+'会清空本轮的食材与炊具，仍要继续吗？',label,()=>start(id));
 }else start(id);
}
function result(){
 const id=ui.kitchen.completed;
 const clue=id==='fish'
  ? '<blockquote>《煮鱼法》<br>“临熟，入橘皮线，乃食之。”</blockquote>'
  : '<blockquote>《东坡羹颂》<br>“入生米为糁”　“其上置甑炊饭”</blockquote>';
 paper(dishes[id]+'制作成功',clue,
  button('another','试做另一道','seal')+button('again','再做一次','outline')+button('read','回看原文')+button('dismiss','关闭'),
  a=>{
   if(a==='read'){original();render('tab-original');}
   else start(a==='again'?id:other());
  },'another');
}
function toAction(a){
 if(a.startsWith('item-'))return {type:'select',id:a.slice(5)};
 if(a.startsWith('pot-'))return {type:'pot',id:a.slice(4)};
 if(a==='bowl')return {type:ui.kitchen.bowlOiled?'put-bowl':'empty-bowl'};
 if(a==='rice-steam')return {type:'select-steam-rice'};
 if(a!=='oil' && seasonings.some(it=>it.id===a))return {type:'seasoning',id:a};
 return {type:a};
}
function cook(a,confirmed=false){
 if(ui.kitchen.completed)return result();
 if(!ui.activeRecipe){
  const id=articles[ui.article].id;
  if(!dishes[id]){
   paper('今日做哪一道？','<p>《猪肉颂》只供品读。选一道羹，接着试一试。</p>',
    choices()+button('dismiss','取消'),choice=>{
     ui.activeRecipe=choice.slice(7);render(a);cook(a);
    },'choose-fish');
   return;
  }
  ui.activeRecipe=id;render(a);
 }
 const previous=ui.kitchen;
 const action=toAction(a);
 const outcome=applyAction(previous,{...action,confirmed},ui.activeRecipe);
 if(a==='finish'){clearToast();logStep('');}
 if(outcome.type==='confirm')return confirmStep(outcome.message,'确认放回',()=>cook(a,true));
 if(outcome.type==='error')return a==='finish'?failure(outcome):toast(outcome.message);
 ui.kitchen=outcome.state;
 if(a==='add-steam-rice'||a==='rice-steam')clearToast();
 if(a==='add')playIntoPot(items.find(it=>it.id===previous.boardItem),previous.cutStage);
 if(ui.kitchen.completed || (a==='return-pot'&&!ui.kitchen.pot))clearFlights();
 const focus=action.type==='select'?'cut':a==='cut'?'add':a;
 render(focus);
 if(ui.kitchen.completed)return result();
 const item=items.find(x=>x.id===ui.kitchen.boardItem)?.name;
 logStep(outcome.message || (a==='cut'?'已切好：'+item:action.type==='select'?'已取出：'+item:''));
}
const narrow=document.getElementById('narrow');
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||modal.open)return;
 if(ui.menuOpen)setMenu(false,true);
 else if(tools.length)closeTool();
 else if(!panel.hidden)backPage();
 else if(ui.kitchen.steamRiceSelected)cook('cancel-steam-rice');
});
root.addEventListener('click',e=>{
 const el=e.target.closest('[data-action]');
 if(!el||el.disabled||modal.open)return;
 const a=el.dataset.action;
 if(a==='help')return showHint();
 const peek=root.querySelector('.preview');
 peek?.classList.remove('preview');
 if(e.pointerType==='touch' && el.matches('.seasoning') && peek!==el && a!=='rice-steam'){
  el.classList.add('preview');
  return;
 }
 if(a==='directory')return openPage(a,el);
 if(a==='note')return notes();
 if(a==='result')return result();
 if(a==='restart'||a==='switch')return change(a==='switch'?other():ui.activeRecipe);
 if(a==='intro-prev'||a==='intro-next'){
  ui.dialogue=a==='intro-next'?1:0;
  return render(ui.dialogue?'choose-fish':'intro-next');
 }
 if(a.startsWith('choose-'))return start(a.slice(7));
 if(a.startsWith('cat-'))ui.category=a.slice(4);
 else if(a.startsWith('tab-'))ui.tab=a.slice(4);
 else if(a==='article-next'||a==='article-prev'){
  ui.article+=a==='article-next'?1:-1;ui.tab='original';
  return render('tab-original');
 }else return cook(a);
 render(a);
});
narrow.querySelector('button').onclick=()=>{narrow.hidden=true;};
function fit(){
 const scale=Math.min(innerWidth/1920,innerHeight/1080);
 document.querySelector('#stage').style.transform=`translate(${(innerWidth-1920*scale)/2}px,${(innerHeight-1080*scale)/2}px) scale(${scale})`;
 modal.style.setProperty('--scale',scale);
 notice.style.setProperty('--scale',scale);
 notice.style.top=(innerHeight/2+1080*0.12*scale)+'px';
 modal.style.left=innerWidth/2-160*scale+'px';
}
window.addEventListener('resize',fit);
const copy={
  "A1": "初到黄州时，苏轼感叹此地“长江绕郭知鱼美，好竹连山觉笋香”，对新环境的食材充满探索欲。\n他尤喜爱大胆尝试，“杂小豆作饭”，创新“二红饭”。今日的“东坡鱼羹”融合创意菜必然也深得他心。",
  "C1": "陈慥，字季常，号方山子，是苏轼在黄州时期非常重要的朋友。\n苏轼第一次见到他是在岐山，陈慥“怒马独出，一发得之，”“自谓一世豪士”。但至晚年，陈慥隐居黄州，“不与世相闻。”\n苏轼曾调侃陈慥惧内，还专门作了一首诗来开他的玩笑：\n“龙丘居士亦可怜，谈空说有夜不眠。\n忽闻河东狮子吼，拄杖落手心茫然。”\n——《寄吴德仁兼简陈季常》\n这也是“河东狮吼”典故的出处。",
  "C2": "李樵，字岩老，南岳（今湖南衡山） 人。他的独门绝技的嗜睡。\n苏轼与几个朋友们吃饱饭一起下棋，李岩老沾到椅子便睡过去了。好一段时间之后，他才迷糊地醒来，问：“这是第几局啦？”\n苏轼没有放过调侃的机会，称李岩老不一般，用床当作四脚棋盘，和睡仙都能斗得五五开。\n“著时自有输赢，着了并无一物。”还颇有几分禅意。"
};
const fusionKey='xunsuji-fusion-v1';
let unlocked=false;
try{unlocked=localStorage.getItem(fusionKey)==='1'}catch{}
const panel=document.getElementById('panel');
let opener;
const quickMenu=document.getElementById('quick-menu');
const tools=[];
function setMenu(open=false,focus=false){
 quickMenu.hidden=!tools.length&&!panel.hidden&&panel.classList.contains('home');
 ui.menuOpen=open&&!quickMenu.hidden;
 quickMenu.classList.toggle('open',ui.menuOpen);
 if(quickMenu.hidden){quickMenu.replaceChildren();return;}
 const entries=[['notebook','笔记','菜单_笔记.webp'],['collection','收集','菜单_收集.webp'],['open-settings','设置','菜单_设置.webp']];
 const expanded=img('菜单_展开.webp')+entries.map(([id,label,file],i)=>
  `<button class="fold-entry" style="top:${32+i*126}px" data-action="${id}">${img(file)}<span>${label}</span></button>`).join('')+
  '<button class="fold-close" data-action="toggle-menu" aria-expanded="true">收起</button>';
 const toggle='<button class="fold-open" data-action="toggle-menu" aria-label="展开菜单" aria-expanded="false">'+img('菜单_收起.webp')+'</button>';
 quickMenu.innerHTML=ui.menuOpen?expanded:toggle;
 if(focus)quickMenu.querySelector('button').focus({preventScroll:true});
}
quickMenu.addEventListener('click',e=>{
 const action=e.target.closest('button')?.dataset.action;
 if(!action)return;
 if(action==='toggle-menu')return setMenu(!ui.menuOpen,true);
 openTool(action==='open-settings'?'settings':action);
});
document.addEventListener('pointerdown',e=>{
 if(ui.menuOpen&&!quickMenu.contains(e.target))setMenu();
});
const collections=[
 {name:'李樵',file:'liyan.webp',text:copy.C2},
 {name:'陈慥',file:'chenjichang.webp',text:copy.C1},
 {name:'融合创意菜',file:'chuangyironghecai.webp',text:copy.A1}
];
function collection(tab='人物',index=-1){
 const cards=tab==='人物'?[0,1]:tab==='成就'&&unlocked?[2]:[];
 const selected=collections[index];
 return `<nav aria-label="收集分类">${[tab,...['人物','字画','美食','成就'].filter(t=>t!==tab)].map(t=>
  `<button data-tab="${t}" aria-pressed="${tab===t}">${t}</button>`).join('')}</nav>
 <div class="album">${Array.from({length:9},(_,i)=>{
  const id=cards[i],entry=collections[id];
  return entry?`<button data-entry="${id}" aria-pressed="${id===index}">${img(entry.file)}<span>${entry.name}</span></button>`:img('lock1.webp','未解锁');
 }).join('')}</div>
 <article class="entry" tabindex="0" aria-live="polite">${selected?
  img(index===2?'chuangyironghecai_bowl.webp':selected.file)+'<h2>'+selected.name+'</h2><p>'+esc(selected.text)+'</p>':
  img('lock1.webp','未解锁')}</article>`;
}
// 保留原页面节点，返回时地图、阅读位置和烹饪状态都不需要重建。
function openTool(name,from){
 clearToast();
 const existing=tools.findIndex(t=>t.name===name);
 if(existing>=0){
  while(tools.length>existing+1)closeTool();
  setMenu(false,true);
  return;
 }
 const base=tools.at(-1)?.element||(panel.hidden?root:panel);
 base.inert=true;
 narrow.inert=true;
 let element;
 if(name==='settings'){
  element=openSettings({onFeedback:toast,onClose:closeTool});
 }else{
  element=document.createElement('section');
  element.className='tool-page '+name;
  panel.parentElement.append(element);
  element.addEventListener('click',e=>{
   const button=e.target.closest('button');
   if(!button)return;
   const {tab,entry}=button.dataset;
   if(button.matches('.panel-back'))return closeTool();
   if(tab)drawTool(element,name,tab);
   if(entry!=null)drawTool(element,name,entry==='2'?'成就':'人物',Number(entry));
  });
  drawTool(element,name);
 }
 tools.push({name,element,base,from});
 setMenu();
}
function closeTool(){
 clearToast();
 const {element,base,from}=tools.pop();
 element.remove();
 base.inert=false;
 narrow.inert=tools.length>0;
 setMenu(false,!from);
 from?.focus({preventScroll:true});
}
function drawTool(element,name,tab,index){
 let body='';
 if(name==='collection')body=collection(tab,index);
 if(name==='notebook'){
  const list=readNotes().map(n=>'<h3>'+esc(n.article)+'</h3><p>'+esc(n.text)+'</p>').join('');
  body='<h2 class="journal-title">笔记</h2><article class="journal" tabindex="0">'+(list||'<p>还没有笔记。</p>')+'</article>';
 }
 element.innerHTML=body+'<button class="panel-back" aria-label="返回">'+img('返回.webp')+'</button>';
 const focus=index!=null?'[data-entry="'+index+'"]':tab?'[data-tab="'+tab+'"]':'.panel-back';
 element.querySelector(focus).focus({preventScroll:true});
}
function closePage(){
 panel.onkeydown=null;
 panel.hidden=true;
 setMenu();
 panel.replaceChildren();
 root.inert=false;
 if(root.hidden){
  root.hidden=false;
  render('intro-next');
  return;
 }
 opener?.focus({preventScroll:true});
}
function openPage(name,from){
 clearToast();
 opener=from;
 root.inert=true;
 panel.hidden=false;
 drawPage(name);
}
function drawPage(name){
 panel.onkeydown=null;
 panel.className=name;
 setMenu();
 let body='';
 if(name==='directory')body='<button data-page="map" aria-label="地图"></button><button data-page="close" aria-label="美食家问世"></button>';
 if(name==='home')body=`
  <button class="start-map" data-page="map" aria-label="开始进入">${img('开始进入.webp')}</button>
  <div class="home-tools">
   <button data-page="notebook">${img('菜单_笔记.webp')}笔记</button>
   <button data-page="collection">${img('菜单_收集.webp')}收集</button>
   <button data-page="settings">${img('菜单_设置.webp')}设置</button>
  </div>`;
 if(name==='map')body=`
  <div class="map-view" tabindex="0" aria-label="地图，可左右滑动">
   <div class="map-scroll"><button data-page="directory" aria-label="黄州"></button></div>
  </div>
  <button class="pan pan-prev" aria-label="向左查看地图">${img(brush['article-prev'])}</button>
  <button class="pan pan-next" aria-label="向右查看地图">${img(brush['article-next'])}</button>`;
 if(name==='map')body+='<button class="panel-back" data-page="home" aria-label="返回">'+img('返回.webp')+'</button>';
 panel.innerHTML=body;
 if(name==='map')bindMap();
 const focus=name==='directory'?'[data-page="close"]':name==='home'?'.start-map':'.map-view';
 if(name!=='home'||document.activeElement!==document.body)panel.querySelector(focus).focus({preventScroll:true});
}
function backPage(){
 if(panel.className==='map')drawPage('home');
 else if(panel.className==='directory')drawPage('map');
}

// 移动画卷本身，让黄州入口和原画一起滚动。返回键留在视口上。
function bindMap(){
 const view=panel.querySelector('.map-view');
 const prev=panel.querySelector('.pan-prev'),next=panel.querySelector('.pan-next');
 const update=()=>{
  const atStart=view.scrollLeft<=1,atEnd=view.scrollLeft>=view.scrollWidth-view.clientWidth-1;
  if((atStart&&document.activeElement===prev)||(atEnd&&document.activeElement===next)){
   view.focus({preventScroll:true});
  }
  prev.hidden=atStart;
  next.hidden=atEnd;
 };
 const move=delta=>view.scrollBy({left:delta,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 prev.onclick=()=>move(-720);
 next.onclick=()=>move(720);
 panel.onkeydown=e=>{
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault();
   move(e.key==='ArrowRight'?480:-480);
  }
 };
 view.addEventListener('scroll',update);
 view.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey)return;
  const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
  if(!delta)return;
  e.preventDefault();
  view.scrollLeft+=delta*(e.deltaMode===1?36:e.deltaMode===2?view.clientWidth:1);
 },{passive:false});
 // 触屏沿用浏览器惯性滚动；鼠标拖动时将屏幕距离换算为原画距离。
 let drag=null;
 view.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||e.button!==0)return;
  drag={id:e.pointerId,x:e.clientX,left:view.scrollLeft};
 });
 view.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id||!(e.buttons&1))return;
  const dx=e.clientX-drag.x;
  if(!drag.moved && Math.abs(dx)<5)return;
  if(!drag.moved){
   drag.moved=true;
   view.setPointerCapture(e.pointerId);
   view.classList.add('dragging');
  }
  view.scrollLeft=drag.left-dx*view.clientWidth/view.getBoundingClientRect().width;
 });
 const stop=()=>{drag=null;view.classList.remove('dragging')};
 view.addEventListener('pointerup',stop);
 view.addEventListener('pointercancel',stop);
 view.addEventListener('lostpointercapture',stop);
 update();
}
panel.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(!b)return;
 const {page}=b.dataset;
 if(['settings','collection','notebook'].includes(page))return openTool(page,b);
 if(page==='close')return closePage();
 if(page)drawPage(page);
});

applyPreferences();fit();openPage('home');
