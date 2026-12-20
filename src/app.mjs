import {createMatch,startGame,gameDefaults,recordPoint,getService,setServiceBox,correctService,undoPoint} from './scoring.mjs';
const KEY='hardball-doubles-scorekeeper-v1';
const sides=['home','away'];
const visualOrder=['away','home'];
const emptyNames=()=>({home:'Home',away:'Away'});
const emptyPlayers=()=>({home:['',''],away:['','']});
const normalizeNames=names=>Object.fromEntries(sides.map(side=>[side,typeof names?.[side]==='string'&&names[side].trim()?names[side].trim():emptyNames()[side]]));
let teams=emptyPlayers();
let teamNames=emptyNames();
let match=null;
let archive=[];
let screen='match';
let setup=null;
const firstEdited=new Set();
let boxEdited=false;
const board=document.querySelector('#board');
const notice=document.querySelector('#notice');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let noticeTimer;
function inform(message){
  clearTimeout(noticeTimer);notice.textContent=message;
  noticeTimer=setTimeout(()=>{notice.textContent='';},4500);
}
function persist(){
  try{localStorage.setItem(KEY,JSON.stringify({match,teamNames,archive}));}
  catch{inform('Unable to save on this device. Keep this page open.');}
}
function defaultPendingBox(){
  const v=match&&getService(match);
  if(v&&v.box===null){
    const wall=v.server===match.game.assignments[v.team].leftReceiver?'left':'right';
    match=setServiceBox(match,wall);
  }
}
function restore(){
  try{
    const raw=localStorage.getItem(KEY);
    if(!raw)return;
    const saved=JSON.parse(raw);
    if(!Array.isArray(saved.archive)||!('match' in saved))throw new Error('Invalid saved data');
    archive=saved.archive;
    match=saved.match;
    teamNames=normalizeNames(saved.teamNames);
    if(match)teams=structuredClone(match.teams);
    if(match&&getService(match)?.box===null){defaultPendingBox();persist();}
  }catch{inform('Saved data could not be read on this device.');}
}
function syncStartingBox(){if(!setup.openingTeam||boxEdited)return;const a=setup.assignments[setup.openingTeam];setup.box=a.firstServer===a.leftReceiver?'left':'right';}
function beginSetup(){
  setup=match?gameDefaults(match):{openingTeam:null,box:null,assignments:{home:{firstServer:1,leftReceiver:0},away:{firstServer:1,leftReceiver:0}}};
  screen='match';firstEdited.clear();boxEdited=false;
  for(const side of sides)setup.assignments[side].firstServer=1-setup.assignments[side].leftReceiver;
  syncStartingBox();render();
}
function startNewMatch(){
  if(match?.status==='complete')archive.unshift({match,teamNames:{...teamNames},date:new Date().toISOString()});
  match=null;teams=emptyPlayers();teamNames=emptyNames();setup=null;screen='match';persist();beginSetup();
}
function newMatch(){
  if(match&&match.status!=='complete'){
    confirmReset();return;
  }
  startNewMatch();
}
function person(side,wall,service){
  const i=wall==='left'?match.game.assignments[side].leftReceiver:1-match.game.assignments[side].leftReceiver;
  const active=service?.team===side&&service.server===i;
  return `<button type="button" class="person ${side} ${active?'active':''}" data-do="server-${side}-${i}" aria-label="${active?'Current server: ':'Change server to '}${esc(teams[side][i])}" ${active?'disabled':''}><span class="name">${esc(teams[side][i])}</span><span class="server-marker" aria-hidden="true">${active?'<span class="hardball-icon"></span>':''}</span></button>`;
}
function undoControl(extra=""){return `<button type="button" class="icon-button court-undo ${extra}" data-do="undo" aria-label="Undo last point" title="Undo last point" ${match.history.length?'':'disabled'}><svg class="undo-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 3v5h5"/><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/></svg></button>`;}

function canStart(){return !!(setup?.openingTeam&&setup?.box&&sides.every(side=>teams[side].every(name=>name.trim())));}
function refreshSetupNames(){
  if(!setup)return;
  for(const side of sides){
    const label=document.querySelector(`[data-opening-label="${side}"]`);
    if(label)label.textContent=teamNames[side];
    const openingPlayer=document.querySelector(`[data-opening-player="${side}"]`);
    if(openingPlayer)openingPlayer.textContent=teams[side][setup.assignments[side].firstServer]||'Enter player name';
    for(let i=0;i<2;i++){
      const label=document.querySelector(`[data-first-label="${side}-${i}"]`);
      if(label)label.textContent=teams[side][i]||'Enter player name';
    }
  }
  const button=document.querySelector('[data-do="start-game"]');
  if(button)button.disabled=!canStart();
}
function renderSetup(){
  document.querySelector('#game').textContent='Game '+((match?.results.length||0)+1)+' setup';
  document.querySelector('#games').textContent='Games '+(match?.gamesWon.away||0)+'–'+(match?.gamesWon.home||0);
  const visualOrder=['away','home'];
  const teamPanel=side=>{
    const a=setup.assignments[side], left=a.leftReceiver, right=1-left;
    const playerRow=(wall,i)=>`<div class="setup-player-row"><span class="wall">${wall}</span>${(!match||match.status==='setup')? `<input class="setup-player-input ${side}" data-player-side="${side}" data-player-index="${i}" value="${esc(teams[side][i])}" maxlength="40" aria-label="${side==='home'?'Home':'Away'} ${wall.toLowerCase()}-wall player" placeholder="Player name" autocomplete="off">`:`<div class="setup-player-name ${side}">${esc(teams[side][i])}</div>`}</div>`;
    return `<section class="setup-team ${side}"><label class="setup-team-name-label">${side==='home'?'Home':'Away'} team</label><div class="setup-team-heading"><input class="setup-team-input" data-team-name="${side}" value="${esc(teamNames[side])}" maxlength="32" aria-label="${side==='home'?'Home':'Away'} team name" placeholder="${side==='home'?'Home':'Away'}" autocomplete="off"><button type="button" class="swap-icon" data-do="swap-${side}" aria-label="Swap ${side} players' walls" title="Swap walls"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v16m-4-4 4 4 4-4M16 21V5m-4 4 4-4 4 4"/></svg></button></div><div class="setup-player-list">${playerRow('Right',right)}${playerRow('Left',left)}</div></section>`;
  };
  const firstChoices=side=>{
    const a=setup.assignments[side],left=a.leftReceiver,right=1-left;
    return `<div class="setup-first">${[right,left].map(i=>`<button data-do="first-${side}-${i}" class="${a.firstServer===i?'chosen':''}" aria-pressed="${a.firstServer===i}"><span data-first-label="${side}-${i}">${esc(teams[side][i])||'Enter player name'}</span>${a.firstServer===i?' ✓':''}</button>`).join('')}</div>`;
  };
  const opening=setup.openingTeam;
  const receiving=opening==='home'?'away':'home';
  board.innerHTML=`<section class="setup-panel setup-compact">${match?.history.length?`<div class="setup-undo-row">${undoControl("setup-undo")}</div>`:''}${visualOrder.map(teamPanel).join('')}<section class="opening setup-opening"><div class="opening-question"><h2>Who serves first?</h2><div class="opening-row">${visualOrder.map(side=>`<button data-do="opening-${side}" class="opening-option ${side} ${opening===side?'chosen':''}" aria-pressed="${opening===side}"><strong data-opening-label="${side}">${esc(teamNames[side])}</strong><span data-opening-player="${side}">${esc(teams[side][setup.assignments[side].firstServer])||'Enter player name'}</span></button>`).join('')}</div></div>${opening?`<div class="opening-controls"><div><span class="label">Opening server</span>${firstChoices(opening)}</div><div><span class="label">Starting box</span><div class="setup-boxes">${['left','right'].map(box=>`<button data-do="startbox-${box}" class="${setup.box===box?'chosen':''}" aria-pressed="${setup.box===box}">${box==='left'?'Left':'Right'}</button>`).join('')}</div></div></div><details class="optional-order" ${firstEdited.has(receiving)?'open':''}><summary>Receiving team's first server (optional)</summary>${firstChoices(receiving)}</details>`:''}</section><button class="setup-submit" data-do="start-game" ${canStart()?'':'disabled'}>Start game</button></section>`;
}
function selectOpening(side){
  if(setup.openingTeam===side)return;
  setup.openingTeam=side;boxEdited=false;syncStartingBox();
}
document.addEventListener('input',e=>{
  if(!setup)return;
  const field=e.target;
  if(field.dataset.teamName){
    const side=field.dataset.teamName;
    teamNames[side]=field.value.trim()||(side==='home'?'Home':'Away');
    refreshSetupNames();
    if(match)persist();
  }else if(field.dataset.playerSide&&(!match||match.status==='setup')){
    teams[field.dataset.playerSide][Number(field.dataset.playerIndex)]=field.value.trim();
    refreshSetupNames();
  }
});
function resultTable(m,names){
  if(!m.results.length)return '<p class="results-muted">No completed games yet.</p>';
  return `<table class="result-table" aria-label="Completed game scores"><thead><tr><th>Game</th>${visualOrder.map(s=>`<th>${esc(names[s])}</th>`).join('')}</tr></thead><tbody>${m.results.map(r=>`<tr><td>${r.number}</td>${visualOrder.map(s=>`<td class="${r.winner===s?'winner-score':''}">${r.score[s]}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function resultTeams(m,names){
  return `<div class="result-teams">${visualOrder.map(s=>`<div class="result-team ${s}"><strong>${esc(names[s])}</strong><span>${m.teams[s].map(esc).join(' / ')}</span></div>`).join('')}</div>`;
}
function renderResults(m,names,archived=false){
  const complete=m.status==='complete',winner=complete?m.winner:m.results.at(-1)?.winner;
  document.querySelector('#game').textContent=archived?'Match result':complete?'Match complete':'Game '+m.game.number+' complete';
  document.querySelector('#games').textContent='Games '+m.gamesWon.away+'–'+m.gamesWon.home;
  board.innerHTML=`<section class="results-panel" aria-label="Match results"><div class="result-card"><h1>${esc(names[winner]||'')} win${complete?' the match':' game '+m.game.number}</h1>${resultTeams(m,names)}${resultTable(m,names)}</div>${complete?'<p class="results-muted">Use the game scores to enter the result in Club Locker.</p>':''}<div class="result-actions">${archived?'<button class="primary" data-do="matches">Back to matches</button>':`${undoControl("result-undo")}<button class="primary" data-do="${complete?'new-match':'setup-next'}">${complete?'New match':'Set up next game'}</button>`}</div></section>`;
}
function renderHistory(){
  document.querySelector('#game').textContent='Matches';
  document.querySelector('#games').textContent='';
  const summary=match?`<div class="result-card"><h2>${match.status==='complete'?'Latest match':'Current match'}</h2>${resultTeams(match,teamNames)}${resultTable(match,teamNames)}<button class="primary" data-do="back">${match.status==='complete'?'View result':'Resume match'}</button></div>`:'';
  board.innerHTML=`<section class="results-panel" aria-label="Matches"><button class="result-back" data-do="back">Back</button>${summary}<h2>Completed matches</h2>${archive.length?archive.map((entry,i)=>{const names=normalizeNames(entry.teamNames);return `<button class="archive-entry" data-do="archive-${i}"><strong>${esc(names.away)} vs ${esc(names.home)}</strong><span>${entry.match.teams.away.map(esc).join(' / ')} vs ${entry.match.teams.home.map(esc).join(' / ')}</span><small>${entry.match.gamesWon.away}–${entry.match.gamesWon.home} · ${esc(new Date(entry.date).toLocaleDateString())}</small></button>`;}).join(''):'<p class="results-muted">No archived matches yet.</p>'}<button data-do="new-match">New match</button><p class="results-muted">Matches are stored on this device only.</p></section>`;
}
function render(){
  document.querySelector('[data-do="settings"]').hidden=screen!=='match';
  board.setAttribute('aria-label',screen==='history'?'Matches':screen.startsWith('archive:')?'Match result':setup||!match||match.status==='setup'?'Game setup':match.status==='playing'?'Live score':'Match results');
  if(screen==='history'){renderHistory();return;}
  if(screen.startsWith('archive:')){const entry=archive[Number(screen.slice(8))];renderResults(entry.match,normalizeNames(entry.teamNames),true);return;}
  if(setup){renderSetup();return;}
  if(!match||match.status==='setup'){beginSetup();return;}
  if(match.status!=='playing'){renderResults(match,teamNames);return;}
  const v=getService(match);
  const choice=v?.box===null;
  const score=match.game.score;
  document.querySelector('#game').textContent='Game '+match.game.number;
  document.querySelector('#games').textContent='Games '+match.gamesWon.away+'–'+match.gamesWon.home;
  let inner;
  if(v){
    // Fixed team pads never swap; the serving marker tells the referee which score to call first.
    const prev=match.history.at(-1);
    const previous=prev?.game?.number===match.game.number?getService(prev):null;
    // A side-out announcement describes the incoming server, not the last rally's server.
    const sideOut=!!(previous&&previous.team!==v.team&&(previous.openingTurn||previous.hand===2)&&score[v.team]===prev.game.score[v.team]+1);
    const callStatus=sideOut?'Side out · Choice':!v.openingTurn&&v.hand===2?'Second hand':'';
    inner=`<div class="court-wrap"><div class="court serving-${v.team}" aria-label="Court and service box">
    <div class="court-overlay">${undoControl()}<div class="court-status${sideOut?' side-out':''}" role="status" aria-live="polite">${callStatus}</div><div class="matrix" aria-label="Players by team: Away left, Home right; right-wall players above left-wall players">${['right','left'].map(wall=>['away','home'].map(side=>person(side,wall,v)).join('')).join('')}</div></div>
    <button class="box left ${choice?'choice':v.box==='left'?'selected '+v.team:''}" data-do="box-left" aria-label="Select left service box" aria-pressed="${v.box==='left'}"><svg viewBox="0 0 100 100" preserveAspectRatio="xMinYMin meet" aria-hidden="true"><path d="M0 0 H100 A100 100 0 0 1 0 100 Z"/>${v.box==='left'?'<text class="box-letter" x="40" y="40">L</text>':''}</svg></button>
    <button class="box right ${choice?'choice':v.box==='right'?'selected '+v.team:''}" data-do="box-right" aria-label="Select right service box" aria-pressed="${v.box==='right'}"><svg viewBox="0 0 100 100" preserveAspectRatio="xMaxYMin meet" aria-hidden="true"><path d="M100 0 H0 A100 100 0 0 0 100 100 Z"/>${v.box==='right'?'<text class="box-letter" x="60" y="40">R</text>':''}</svg></button></div></div>`;
  }
  const pad=s=>{const serving=v?.team===s;return `<button data-do="point-${s}" class="pad ${s}${serving?' is-serving':v?' is-receiving':''}" ${!v||choice?'disabled':''} aria-label="Award ${esc(teamNames[s])} point; score ${score[s]}${serving?'; serving team':''}"><span class="pad-header"><span class="team-label">${esc(teamNames[s])}</span></span><span class="points">${score[s]}</span><span class="point-label">+ Point</span></button>`;};
  board.innerHTML=`<section class="center" aria-label="Service and players">${inner}</section>`+pad('away')+pad('home');
}

const themes=[
  {id:'midnight',name:'Midnight',description:'Cobalt / Crimson',home:'#2858a8',away:'#a33c53',base:'#111821'},
  {id:'arena',name:'Arena',description:'Navy / Gold · Light',home:'#29477b',away:'#856020',base:'#eef2f6'},
  {id:'slate',name:'Slate',description:'Plum / Steel',home:'#73468b',away:'#3b6479',base:'#191b23'},
  {id:'classic',name:'Original',description:'Green / Orange',home:'#176d60',away:'#a54d32',base:'#10191e'}
];
function setTheme(id){
  const theme=themes.find(t=>t.id===id);
  if(!theme)return;
  document.documentElement.dataset.theme=id;
  document.querySelector('meta[name="theme-color"]').content=theme.base;
  try{localStorage.setItem('hardball-scorekeeper-theme',id);}catch{}
}
function chooseTheme(){
  const dialog=document.createElement('dialog');
  dialog.className='theme-dialog';
  dialog.setAttribute('aria-label','Choose colour theme');
  dialog.innerHTML='<h2>Colour theme</h2><div class="theme-list">'+themes.map(t=>{
    const selected=document.documentElement.dataset.theme===t.id;
    return '<button type="button" class="theme-option" data-theme-choice="'+t.id+'" aria-pressed="'+selected+'"><span>'+t.name+'<br><small>'+t.description+'</small></span><span class="theme-swatches" aria-hidden="true"><span class="theme-swatch" style="background:'+t.home+'"></span><span class="theme-swatch" style="background:'+t.away+'"></span></span><span class="theme-check" aria-hidden="true">'+(selected?'✓':'')+'</span></button>';
  }).join('')+'</div><button type="button" class="close-theme">Close</button>';
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('.close-theme').onclick=()=>dialog.close();
  dialog.querySelectorAll('[data-theme-choice]').forEach(button=>button.onclick=()=>{setTheme(button.dataset.themeChoice);dialog.close();});
  dialog.showModal();
}
try{setTheme(localStorage.getItem('hardball-scorekeeper-theme')||localStorage.getItem('hardball-preview-theme')||'midnight');}catch{setTheme('midnight');}


function showSettings(){
  const dialog=document.createElement('dialog');
  dialog.className='settings-dialog';
  dialog.setAttribute('aria-label','Settings');
  dialog.innerHTML='<h2>Settings</h2><div class="settings-list"><button type="button" data-setting="teams">Teams</button><button type="button" data-setting="theme">Theme</button><button type="button" data-setting="matches">Matches</button><button type="button" data-setting="new">New match</button><button type="button" data-setting="close">Close</button></div>';
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelectorAll('[data-setting]').forEach(button=>button.onclick=()=>{
    const setting=button.dataset.setting;
    dialog.close();
    if(setting==='teams')editTeams();
    if(setting==='theme')chooseTheme();
    if(setting==='matches'){screen='history';render();}
    if(setting==='new')newMatch();
  });
  dialog.showModal();
}
function confirmReset(){
  const dialog=document.createElement('dialog');
  dialog.setAttribute('aria-label','Discard unfinished match');
  dialog.innerHTML='<h2>Discard unfinished match?</h2><p>The current unfinished match will be cleared. Completed archived matches are kept.</p><div class="dialog-actions"><button type="button" data-cancel>Cancel</button><button type="button" class="danger" data-confirm>Discard match</button></div>';
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
  dialog.querySelector('[data-confirm]').onclick=()=>{dialog.close();startNewMatch();};
  dialog.showModal();
}
function changeServer(team,server){
  const v=match&&getService(match);
  if(!v||v.team===team&&v.server===server)return;
  const box=v.box??(server===match.game.assignments[team].leftReceiver?'left':'right');
  const dialog=document.createElement('dialog');
  dialog.setAttribute('aria-label','Change server');
  dialog.innerHTML=`<h2>Change server?</h2><div class="server-confirm"><strong>${esc(teams[team][server])}</strong><span>${esc(teamNames[team])} · ${box==='left'?'Left':'Right'} service box</span></div><div class="dialog-actions"><button type="button" data-cancel>Cancel</button><button type="button" class="primary" data-confirm>Change server</button></div>`;
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
  dialog.querySelector('[data-confirm]').onclick=()=>{match=correctService(match,{team,server,box});dialog.close();persist();render();};
  dialog.showModal();
}
function editTeams(){
  const dialog=document.createElement('dialog');
  dialog.innerHTML=`<form><h2>Team names</h2><label>Home team<input name="home" maxlength="32" value="${esc(teamNames.home)}" autocomplete="off"></label><label>Away team<input name="away" maxlength="32" value="${esc(teamNames.away)}" autocomplete="off"></label><div class="dialog-actions"><button type="button" data-cancel>Cancel</button><button type="submit" class="primary">Apply</button></div></form>`;
  document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
  dialog.querySelector('form').onsubmit=e=>{e.preventDefault();const f=new FormData(e.target);teamNames.home=f.get('home').trim()||'Home';teamNames.away=f.get('away').trim()||'Away';dialog.close();persist();render();};
  dialog.showModal();
}
document.addEventListener('click',e=>{
  const action=e.target.closest('[data-do]')?.dataset.do;
  if(!action)return;
  try{
    if(action==='new-match'){newMatch();return;}
    if(action==='matches'){screen='history';render();return;}
    if(action==='back'){screen='match';render();return;}
    if(action.startsWith('archive-')){screen='archive:'+action.slice(8);render();return;}
    if(action==='settings'){showSettings();return;}
    if(action.startsWith('server-')){const [,side,i]=action.split('-');changeServer(side,Number(i));return;}
    if(action==='teams'){editTeams();return;}
    if(action==='theme'){chooseTheme();return;}
    if(action==='setup-next'){beginSetup();return;}
    if(action.startsWith('swap-')){const side=action.slice(5);setup.assignments[side].leftReceiver=1-setup.assignments[side].leftReceiver;if(!firstEdited.has(side))setup.assignments[side].firstServer=1-setup.assignments[side].leftReceiver;syncStartingBox();}
    if(action.startsWith('first-')){const [,side,index]=action.split('-');setup.assignments[side].firstServer=Number(index);firstEdited.add(side);syncStartingBox();}
    if(action.startsWith('opening-'))selectOpening(action.slice(8));
    if(action.startsWith('startbox-')){setup.box=action.slice(9);boxEdited=true;}
    if(action==='start-game'){if(!canStart())return;if(!match||match.status==='setup')match=createMatch(teams);match=startGame(match,setup);setup=null;persist();}
    if(action==='undo'){match=undoPoint(match);setup=null;screen='match';defaultPendingBox();persist();}
    if(action.startsWith('point-')){
      match=recordPoint(match,action.slice(6));
      defaultPendingBox();persist();
    }
    if(action.startsWith('box-')){match=setServiceBox(match,action.slice(4));persist();}
    render();
  }catch(error){inform(error.message);}
});
restore();
render();
if(typeof navigator!=='undefined'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>inform('Offline setup unavailable. Scoring still works while this page is open.'));
