const storageKey='xunsuji-settings-v1';
const defaults={font:'medium',brightness:100};
export function readPreferences(){
 try {const data=JSON.parse(localStorage.getItem(storageKey)||'{}');return {font:['small','medium','large'].includes(data.font)?data.font:defaults.font,brightness:Number.isFinite(Number(data.brightness))?Math.max(65,Math.min(100,Number(data.brightness))):defaults.brightness};}catch{return {...defaults};}
}
export function applyPreferences(prefs=readPreferences()){
 const root=document.documentElement;root.style.setProperty('--reading-size',({small:24,medium:27,large:32})[prefs.font]+'px');root.style.setProperty('--scene-brightness',String(prefs.brightness/100));
}
function savePreferences(prefs){try{localStorage.setItem(storageKey,JSON.stringify(prefs));return true;}catch{return false;}}
const url=name=>new URL('./assets/webp/'+encodeURIComponent(name),import.meta.url).href;
export function openSettings({onClose=()=>{},onFeedback}={}){
 const stage=document.getElementById('stage');if(!stage||stage.querySelector('.settings-screen'))return;
 const p=readPreferences();const screen=document.createElement('section');screen.className='settings-screen';screen.setAttribute('aria-label','设置');
 const imgButton=(id,name,file,x,y,disabled=false,active=false)=>`<button type="button" class="setting-brush ${active?'active':''}" data-setting="${id}" aria-label="${name}" aria-pressed="${active}" style="left:${x}px;top:${y}px" ${disabled?'disabled':''}><img src="${url(file)}" alt=""></button>`;
 screen.innerHTML=`
 <button type="button" class="setting-back" data-setting="back" aria-label="返回上一页" title="返回上一页"></button>
 <div class="setting-sign" aria-hidden="true">设置</div>
 <div class="setting-heading" style="top:125px">画 面</div><div class="setting-heading" style="top:478px">音 乐</div><div class="setting-heading" style="top:714px">存 档</div><div class="setting-heading" style="top:840px">语 言</div>
 <div class="setting-label" style="top:132px">画质</div><div class="setting-label" style="top:222px">字号</div><div class="setting-label" style="top:322px">亮度</div>
 ${imgButton('quality-low','画质低，暂未接入','图层 1008.webp',650,120,true)}${imgButton('quality-medium','画质中，暂未接入','图层 1212.webp',775,120,true)}${imgButton('quality-high','画质高，暂未接入','图层 1206.webp',910,120,true)}<span class="setting-hint" style="left:1040px;top:150px">画质调整暂未接入</span>
 ${imgButton('font-small','小字号','图层 1209.webp',650,210,false,p.font==='small')}${imgButton('font-medium','中字号','图层 1212.webp',775,210,false,p.font==='medium')}${imgButton('font-large','大字号','图层 1210.webp',910,210,false,p.font==='large')}<span class="setting-hint" style="left:1040px;top:245px">应用于美食页正文</span>
 <div class="setting-slider" style="left:700px;top:329px"><label class="sr-only" for="setting-brightness">页面亮度</label><input id="setting-brightness" type="range" min="65" max="100" step="5" value="${p.brightness}"><output for="setting-brightness">${p.brightness}%</output></div>
 <div class="setting-label music-label" style="top:482px">音效音量</div><div class="setting-label music-label" style="top:578px">音乐音量</div>
 <div class="setting-slider disabled-slider" style="left:795px;top:494px"><input type="range" min="0" max="100" value="50" disabled aria-label="音效音量，暂未接入"><span>暂无音效</span></div><div class="setting-slider disabled-slider" style="left:795px;top:590px"><input type="range" min="0" max="100" value="50" disabled aria-label="音乐音量，暂未接入"><span>暂无音乐</span></div>
 <div class="setting-disabled-icons" style="left:520px;top:709px"><img src="${url('zhong-4.webp')}" alt=""><img src="${url('zhong-3.webp')}" alt=""><span>存档功能暂未接入</span></div>
 <div class="setting-language" style="left:520px;top:835px"><img src="${url('zhong-2.webp')}" alt="简体（当前）"><img class="disabled" src="${url('zhong-1.webp')}" alt="繁体（暂未接入）"><span>繁体暂未接入</span></div>
 <aside class="setting-about"><h2>关于寻苏记</h2><p>黄州 · 美食篇</p></aside>
 <div class="setting-toast" role="status" aria-live="polite"></div>`;
 stage.append(screen);
 let timer;
 function update(){applyPreferences(p);const success=savePreferences(p);const message=success?'保存成功':'保存失败';if(onFeedback){onFeedback(message);return;}const toast=screen.querySelector('.setting-toast');toast.textContent=message;clearTimeout(timer);timer=setTimeout(()=>toast.textContent='',2000);}
 screen.addEventListener('click',event=>{
  const button=event.target.closest('[data-setting]');if(!button||button.disabled)return;const action=button.dataset.setting;
  if(action==='back'){screen.remove();onClose();return;}
  if(action.startsWith('font-')){p.font=action.slice(5);screen.querySelectorAll('[data-setting^="font-"]').forEach(el=>{const active=el.dataset.setting===action;el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active));});update();}
 });
 const slider=screen.querySelector('#setting-brightness');slider.addEventListener('input',()=>{p.brightness=Number(slider.value);screen.querySelector('output').textContent=p.brightness+'%';update();});
 screen.querySelector('.setting-back').focus();
 return screen;
}
