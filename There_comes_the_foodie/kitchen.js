export const items = [
  {id:'carrot', name:'胡萝卜', full:'胡萝卜完整.webp', cut:'胡萝卜切分.webp', minced:'胡萝卜切碎.webp'},
  {id:'scallion', name:'葱', full:'葱完整.webp', cut:'葱切分.webp'},
  {id:'turnip', name:'蔓菁', full:'蔓菁完整.webp', cut:'蔓菁切分.webp'},
  {id:'cabbage', name:'白菜', full:'白菜完整.webp', cut:'白菜切分.webp'},
  {id:'shepherd', name:'荠菜', full:'荠菜完整.webp', cut:'荠菜切分.webp'},
  {id:'fish', name:'鱼', full:'鱼完整.webp', cut:'鱼切分.webp'},
];
export function initialKitchen(){return {pot:null,steamer:false,board:false,net:false,boardItem:null,cutStage:0,placed:[],usedSeasonings:[],oilSelected:false,steamRiceSelected:false,potOiled:false,bowlOiled:false,bowlPlaced:false,completed:null};}

export const dishes = {fish:'鱼羹', soup:'东坡羹'};
const greens = ['cabbage','turnip','shepherd'];
const fishFood = ['fish','cabbage','scallion'];
const fishSpices = ['salt','ginger','radish','wine','peel'];
const soupSpices = ['rice-soup','ginger','rice-steam'];
const boardHint='工欲善其事必先利其器，要先备齐工具哦。';
const messages={
 F1:'大乱炖怕是不得行。',
 F2:'心急吃不了热豆腐！仔细读读食谱。',
 F3:'虽说三分料七分功，但这点用料可不够~',
 S:''
};
export function hasContents(s){
 return !!(s.placed.length || s.usedSeasonings.length || s.potOiled || s.bowlPlaced || s.steamer);
}
export function hasProgress(s){
 return !s.completed && !!(hasContents(s) || s.boardItem || s.bowlOiled || s.pot || s.board || s.net);
}
function enoughFood(s,soup){
 return soup ? greens.some(x=>s.placed.includes(x)) : fishFood.every(x=>s.placed.includes(x));
}
function enoughSpices(s,soup){
 return (soup?soupSpices:fishSpices).every(x=>s.usedSeasonings.includes(x));
}

// 只核算已放进锅或甑的材料和已生效的做法。与阅读位置、手持物品无关。
export function checkRecipe(s,id){
 const soup=id==='soup';
 const extra=s.placed.some(x=>!(soup?greens:fishFood).includes(x)) ||
  s.usedSeasonings.some(x=>!(soup?soupSpices:fishSpices).includes(x));
 const wrongTools=soup ? s.pot!=='fu'||!s.potOiled||!s.bowlPlaced||!s.steamer
  : !s.pot||s.potOiled||s.bowlPlaced||s.steamer;
 const status=extra?'F1':wrongTools?'F2':!enoughFood(s,soup)||!enoughSpices(s,soup)?'F3':'S';
 const fusion=s.placed.includes('fish') && s.usedSeasonings.includes('rice-soup') && enoughFood(s,true);
 return {status,message:messages[status],fusion};
}

// 空提示在当前分支终止，不能继续向下寻找其他提示。
export function nextHint(s,id){
 if(s.completed || !dishes[id])return '';
 const soup=id==='soup';
 if(soup && s.placed.includes('fish'))return '';
 if(soup && s.pot==='li')return hasContents(s)?'鬲上放不了甑。':'';
 if(s.pot && enoughFood(s,soup) && enoughSpices(s,soup) &&
    (!soup || (s.potOiled && s.bowlPlaced && s.steamer)))return '';
 if(s.steamRiceSelected)return '巧妇难为无米之炊！';
 if(s.boardItem){
  if(!s.cutStage || (soup && s.boardItem==='fish'))return '';
  if(s.pot)return '万事俱备，只欠下锅。';
 }
 if(!s.pot)return boardHint;
 if(s.oilSelected && (!soup || (s.potOiled && s.bowlOiled)))return '';
 if(soup && (!s.potOiled || !s.bowlPlaced))return '下油是门手艺活，加油！';
 if(!enoughFood(s,soup) && !s.board)return boardHint;
 if(!soup)return '';
 if(!enoughFood(s,true)||!s.usedSeasonings.includes('rice-soup'))return '好像还缺点啥~';
 if(!s.usedSeasonings.includes('ginger'))return '';
 if(!s.steamer)return boardHint;
 return s.usedSeasonings.includes('rice-steam')?'':'好像还缺点啥~';
}

export function applyAction(old, action, activeRecipe){
 const s={...old,placed:[...old.placed],usedSeasonings:[...old.usedSeasonings]};
 const fail=(message='')=>({state:old,message,type:'error'});
 const ok=(message='')=>({state:s,message,type:'success'});
 const confirm=message=>({state:old,message,type:'confirm'});
 if(s.completed) return {state:old,type:'completed'};
 switch(action.type){
 case 'pot':
  if(s.pot) return fail('操作失败！');
  s.pot=action.id;return ok();
 case 'return-pot':
  if(s.oilSelected && s.pot==='fu'){
   s.potOiled=true;s.oilSelected=false;return ok('釜缘已涂油。');
  }
  if(hasContents(s) && !action.confirmed) return confirm('放回炊具会清空锅里的材料，并收起锅上的器具，仍要放回吗？');
  s.steamer=false;s.steamRiceSelected=false;
  if(s.bowlPlaced) s.bowlOiled=false;
  s.pot=null;s.potOiled=false;s.bowlPlaced=false;s.placed=[];s.usedSeasonings=[];return ok();
 case 'steamer':
  if(s.pot!=='fu'||s.steamer) return fail('甑要放在釜上。');
  s.steamer=true;return ok();
 case 'return-steamer':
  if(s.usedSeasonings.includes('rice-steam') && !action.confirmed) return confirm('放回甑，甑中的饭米也会被移除。仍要放回吗？');
  s.steamer=false;s.steamRiceSelected=false;
  s.usedSeasonings=s.usedSeasonings.filter(id=>id!=='rice-steam');return ok();
 case 'select-steam-rice':
  if(!s.steamer)return fail();
  if(s.usedSeasonings.includes('rice-steam'))return fail('甑里已有饭米。');
  // 重复点饭米也保持待放入状态，防止下一次点甑被解释为放回。
  s.steamRiceSelected=true;s.oilSelected=false;
  return ok();
 case 'cancel-steam-rice':s.steamRiceSelected=false;return ok();
 case 'add-steam-rice':
  if(!s.steamer||!s.steamRiceSelected||s.usedSeasonings.includes('rice-steam'))return fail('请先取饭米。');
  s.usedSeasonings.push('rice-steam');s.steamRiceSelected=false;return ok();
 case 'net':s.net=true;return ok();
 case 'return-net':s.net=false;return ok();
 case 'board':s.board=true;return ok();
 case 'return-board':
  if(s.boardItem)return fail('请先放回菜板上的食材。');
  s.board=false;return ok();
 case 'select':
  if(!s.board) return fail(boardHint);
  if(s.boardItem) return fail('请先放回菜板上的食材。');
  if(s.placed.includes(action.id)) return fail();
  s.boardItem=action.id;s.cutStage=0;return ok();
 case 'return-item':s.boardItem=null;s.cutStage=0;return ok();
 case 'cut':
  if(!s.boardItem) return fail('请先选一份食材。');
  if(s.cutStage>=(s.boardItem==='carrot'?2:1)) return fail();
  s.cutStage++;return ok();
 case 'add':
  if(!s.boardItem||!s.cutStage) return fail();
  if(!s.pot) return fail(boardHint);
  s.placed.push(s.boardItem);s.boardItem=null;s.cutStage=0;return ok();
 case 'oil':s.oilSelected=!s.oilSelected;s.steamRiceSelected=false;return ok();
 case 'empty-bowl':
  if(!s.oilSelected||s.bowlOiled||s.bowlPlaced)return fail();
  s.bowlOiled=true;s.oilSelected=false;return ok();
 case 'put-bowl':
  if(!s.bowlOiled||s.pot!=='fu'||s.bowlPlaced)return fail();
  s.bowlPlaced=true;return ok();
 case 'return-bowl':s.bowlPlaced=false;return ok();
 case 'seasoning':
  if(!s.pot) return fail(boardHint);
  if(s.usedSeasonings.includes(action.id)) return fail();
  if(action.id==='rice-steam') return fail();
  s.usedSeasonings.push(action.id);return ok();
 case 'finish': {
  const check=checkRecipe(s,activeRecipe);
  if(check.status!=='S')return {state:old,type:'error',...check};
  s.completed=activeRecipe;return {...ok(),...check};
 }
 default:return fail();
 }
}
