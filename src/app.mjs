import {createMatch,startGame,gameDefaults,recordPoint,getService,setServiceBox,correctServiceBeforeRally,undoPoint} from './scoring.mjs?v=5';
import {pointHistory,boxLetter,buildExports} from './history.mjs?v=8';
const KEY='hardball-doubles-scorekeeper-v1';
const sides=['home','away'];
const visualOrder=['away','home'];
const emptyNames=()=>({home:'',away:''});
const defaultNames=()=>({home:'Home',away:'Away'});
const emptyPlayers=()=>({home:['',''],away:['','']});
const normalizeNames=names=>Object.fromEntries(sides.map(side=>[side,typeof names?.[side]==='string'&&names[side].trim()?names[side].trim():defaultNames()[side]]));
let teams=emptyPlayers();
let teamNames=emptyNames();
let match=null;
let archive=[];
let matchMeta=null;
const newId=()=>globalThis.crypto.randomUUID();
const freshMeta=()=>({id:newId(),createdAt:new Date().toISOString(),completedAt:null});
const legacyMeta=()=>({id:newId(),createdAt:null,completedAt:null});
let screen='match';
let setup=null;
let openingEdited=false;
const board=document.querySelector('#board');
const notice=document.querySelector('#notice');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let noticeTimer;
function inform(message){
  clearTimeout(noticeTimer);notice.textContent=message;
  noticeTimer=setTimeout(()=>{notice.textContent='';},4500);
}
function persist(){
  try{localStorage.setItem(KEY,JSON.stringify({match,teamNames,archive,matchMeta}));}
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
    let migrated=false;
    archive=saved.archive.map(entry=>{
      if(entry.id)return entry;
      migrated=true;return {...entry,...legacyMeta()};
    });
    match=saved.match;
    matchMeta=match?(saved.matchMeta?.id?saved.matchMeta:legacyMeta()):null;
    if(match&&!saved.matchMeta?.id)migrated=true;
    teamNames=match?normalizeNames(saved.teamNames):emptyNames();
    if(match)teams=structuredClone(match.teams);
    if(match&&getService(match)?.box===null){defaultPendingBox();migrated=true;}
    if(migrated)persist();
  }catch{inform('Saved data could not be read on this device.');}
}
function syncStartingBox(){
  if(!setup.openingTeam){setup.box=null;return;}
  const a=setup.assignments[setup.openingTeam];
  setup.box=a.firstServer===a.leftReceiver?'left':'right';
}
function beginSetup(){
  if(!match){render();return;}
  setup=gameDefaults(match);
  screen='match';openingEdited=false;
  for(const side of sides){
    // New matches place the first-entered player on the right by default.
    if(match.status==='setup')setup.assignments[side].leftReceiver=1;
    setup.assignments[side].firstServer=1-setup.assignments[side].leftReceiver;
  }
  syncStartingBox();render();
}
function startNewMatch(){
  if(match?.status==='complete')archive.unshift({match,teamNames:{...teamNames},...matchMeta,date:new Date().toISOString()});
  match=null;matchMeta=null;teams=emptyPlayers();teamNames=emptyNames();setup=null;screen='match';persist();render();editTeams();
}
function newMatch(fromSettings=false){
  if(match&&match.status!=='complete'){
    confirmReset(fromSettings);return;
  }
  startNewMatch();
}
const racquetIcon='<svg class="racquet-icon" viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><g transform="rotate(38 24 24)"><path d="M24 3 C12 3 11 14 15 21 C17 26 21 28 24 31 C27 28 31 26 33 21 C37 14 36 3 24 3 Z"/><path d="M24 31 V43"/><path d="M24 35 V44" stroke-width="5"/><g stroke-width="1.6"><path d="M20 6 V26 M28 6 V26 M14 12 H34 M14 18 H34 M18 24 H30"/></g></g></svg>';
function person(side,wall,service){
  const i=wall==='left'?match.game.assignments[side].leftReceiver:1-match.game.assignments[side].leftReceiver;
  const active=service?.team===side&&service.server===i;
  return `<button type="button" class="person ${side} ${active?'active':''}" data-do="server-${side}-${i}" aria-label="${active?'Current server: ':'Change server to '}${esc(teams[side][i])}" ${active?'disabled':''}><span class="name">${esc(teams[side][i])}</span><span class="server-marker" aria-hidden="true">${active?racquetIcon:''}</span></button>`;
}
function undoControl(extra=""){return `<button type="button" class="icon-button court-undo ${extra}" data-do="undo" aria-label="Undo last point" title="Undo last point" ${match.history.length?'':'disabled'}><svg class="undo-glyph" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 3v5h5"/><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/></svg></button>`;}

function canStart(){return !!(match&&setup?.openingTeam&&setup?.box);}
function renderNewMatch(){
  document.querySelector('#game').textContent='New match';
  document.querySelector('#games').textContent='';
  board.innerHTML='<section class="setup-panel new-match-panel"><button class="primary setup-submit" data-do="teams">Enter teams</button></section>';
}
function renderSetup(){
  document.querySelector('#game').textContent='Game '+(match.results.length+1)+' setup';
  document.querySelector('#games').textContent='Games '+match.gamesWon.away+'–'+match.gamesWon.home;
  const teamPanel=side=>{
    const a=setup.assignments[side],left=a.leftReceiver,right=1-left;
    const player=(wall,i)=>{
      const active=setup.openingTeam===side&&a.firstServer===i;
      const muted=!!setup.openingTeam&&!active;
      return `<div class="setup-choice-row"><span class="setup-wall-chip" aria-hidden="true">${wall}</span><button type="button" class="setup-server ${side}${active?' selected':muted?' muted-player':''}" data-do="opening-player-${side}-${i}" aria-pressed="${active}" aria-label="${esc(teams[side][i])}, ${wall==='RW'?'right-wall':'left-wall'} player"><span class="setup-server-name">${esc(teams[side][i])}</span><span class="server-marker" aria-hidden="true">${active?racquetIcon:''}</span></button></div>`;
    };
    return `<section class="game-setup-team ${side}"><h2 title="${esc(teamNames[side])}">${esc(teamNames[side])}</h2>${player('RW',right)}<div class="setup-swap-row"><button type="button" class="setup-swap" data-do="swap-${side}" aria-label="Swap ${esc(teamNames[side])} players’ walls" title="Swap walls"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3v16m-4-4 4 4 4-4M16 21V5m-4 4 4-4 4 4"/></svg><span>Swap walls</span></button></div>${player('LW',left)}</section>`;
  };
  board.innerHTML=`<section class="game-setup" aria-label="Game setup">${match.history.length?`<div class="setup-undo-row">${undoControl("setup-undo")}</div>`:''}<h2 class="setup-prompt">Tap a player to serve first</h2><div class="game-setup-teams">${visualOrder.map(teamPanel).join('')}</div><button class="setup-submit" data-do="start-game" ${canStart()?'':'disabled'}>Start game</button></section>`;
}
function selectOpeningPlayer(side,index){
  setup.openingTeam=side;
  openingEdited=true;
  for(const s of sides)setup.assignments[s].firstServer=s===side?index:1-setup.assignments[s].leftReceiver;
  syncStartingBox();
}
function resultTable(m,names){
  if(!m.results.length)return '<p class="results-muted">No completed games yet.</p>';
  return `<table class="result-table scoreboard-table" aria-label="Completed game scores"><thead><tr><th scope="col">Team</th>${m.results.map(r=>`<th scope="col">G${r.number}</th>`).join('')}<th scope="col">Wins</th></tr></thead><tbody>${visualOrder.map(s=>`<tr class="${s}"><th scope="row">${esc(names[s])}</th>${m.results.map(r=>`<td class="${r.winner===s?'winner-score':''}">${r.score[s]}</td>`).join('')}<td class="games-won">${m.gamesWon[s]}</td></tr>`).join('')}</tbody></table>`;
}
function resultTeams(m,names){
  return `<div class="result-teams">${visualOrder.map(s=>`<div class="result-team ${s}"><strong>${esc(names[s])}</strong><span>${m.teams[s].map(esc).join(' / ')}</span></div>`).join('')}</div>`;
}
function renderResults(m,names,archived=false){
  const complete=m.status==='complete';
  document.querySelector('#game').textContent=archived?'Match result':complete?'Match complete':'Game '+m.game.number+' complete';
  document.querySelector('#games').textContent='';
  board.innerHTML=`<section class="results-panel" aria-label="Match results"><div class="result-card scoreboard-card">${resultTable(m,names)}</div><div class="result-actions">${archived?'<button class="primary" data-do="matches">Back to matches</button>':`<button class="primary" data-do="${complete?'new-match':'setup-next'}">${complete?'New match':'Set up next game'}</button>${undoControl("result-undo")}`}</div></section>`;
}
function exportEntries(){
  return [...archive.map(e=>({...e,teamNames:normalizeNames(e.teamNames)})),...(match?[{match,teamNames:normalizeNames(teamNames),...matchMeta}]:[])];
}
const hasExportData=()=>exportEntries().some(e=>e.match.results.length||e.match.history.length);
function renderHistory(){
  document.querySelector('#game').textContent='Matches';
  document.querySelector('#games').textContent='';
  const summary=match?`<div class="result-card"><h2>${match.status==='complete'?'Latest match':'Current match'}</h2>${resultTeams(match,teamNames)}${resultTable(match,teamNames)}<button class="primary" data-do="back">${match.status==='complete'?'View result':'Resume match'}</button></div>`:'';
  board.innerHTML=`<section class="results-panel" aria-label="Matches"><div class="matches-toolbar"><button class="result-back" data-do="back-settings">Back</button><button data-do="export-history" ${hasExportData()?'':'disabled'}>Export</button></div>${summary}<h2>Completed matches</h2>${archive.length?archive.map((entry,i)=>{const names=normalizeNames(entry.teamNames);return `<button class="archive-entry" data-do="archive-${i}"><strong>${esc(names.away)} vs ${esc(names.home)}</strong><span>${entry.match.teams.away.map(esc).join(' / ')} vs ${entry.match.teams.home.map(esc).join(' / ')}</span><small>${entry.match.gamesWon.away}–${entry.match.gamesWon.home} · ${esc(new Date(entry.completedAt||entry.date).toLocaleDateString())}</small></button>`;}).join(''):'<p class="results-muted">No archived matches yet.</p>'}<button data-do="new-match">New match</button><p class="results-muted">Matches are stored on this device only.</p></section>`;
}
function render(){
  document.querySelector('[data-do="settings"]').hidden=screen!=='match';
  document.querySelector('[data-do="point-history"]').hidden=screen!=='match'||!!setup||match?.status!=='playing';
  board.setAttribute('aria-label',screen==='history'?'Matches':screen.startsWith('archive:')?'Match result':setup||!match||match.status==='setup'?'Game setup':match.status==='playing'?'Live score':'Match results');
  if(screen==='history'){renderHistory();return;}
  if(screen.startsWith('archive:')){const entry=archive[Number(screen.slice(8))];renderResults(entry.match,normalizeNames(entry.teamNames),true);return;}
  if(!match){renderNewMatch();return;}
  if(setup){renderSetup();return;}
  if(match.status==='setup'){beginSetup();return;}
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
  const pad=s=>{const serving=v?.team===s;return `<button data-do="point-${s}" class="pad ${s}${serving?' is-serving':v?' is-receiving':''}" ${!v||choice?'disabled':''} aria-label="Award ${esc(teamNames[s])} point; score ${score[s]}${serving?'; serving team':''}"><span class="pad-header"><span class="team-label">${esc(teamNames[s])}</span></span><span class="points">${score[s]}</span><span class="point-label"><span aria-hidden="true">+</span> Point</span></button>`;};
  board.innerHTML=`<section class="center" aria-label="Service and players">${inner}</section>`+pad('away')+pad('home');
}

// History is a modal over live scoring: no point, box, server or match state is changed.
function showPointHistory(){
  const serve=match&&getService(match);
  if(screen!=='match'||setup||!serve)return;
  const rows=pointHistory(match,match.game.number).reverse();
  const dialog=document.createElement('dialog');
  dialog.className='point-history-dialog';
  dialog.setAttribute('aria-label','Game '+match.game.number+' point history');
  const scoreCell=(row,side)=>`<td class="history-score ${side}${row.winner===side?' won-point':''}">${row.winner===side?'<span class="screen-reader-only">Point won: </span>':''}${row[side+'Score']}</td>`;
  const list=rows.length?`<div class="history-scroll"><table class="history-table" aria-label="Recorded points, most recent first"><thead><tr><th scope="col">Point</th><th scope="col">Server</th><th scope="col">Box</th><th scope="col" class="away">${esc(teamNames.away)}</th><th scope="col" class="home">${esc(teamNames.home)}</th></tr></thead><tbody>${rows.map(row=>`<tr><th scope="row">${row.point}</th><td><span class="history-server ${row.serverTeam}">${esc(row.server)}</span></td><td class="history-box">${row.box||'—'}</td>${scoreCell(row,'away')}${scoreCell(row,'home')}</tr>`).join('')}</tbody></table></div><p class="history-note">Highlighted score = point won. Scores shown after each point.</p>`:'<p class="history-empty">No points recorded in this game yet.</p>';
  dialog.innerHTML=`<div class="history-heading"><h2>Game ${match.game.number} · Point history</h2><button type="button" data-close-history>Close</button></div><div class="history-current"><div><span>Next serve</span><strong>${esc(serve.serverName)} · ${boxLetter(serve.box)||'Choice'}</strong></div><div class="history-current-scores">${visualOrder.map(s=>`<div class="${s}"><span>${esc(teamNames[s])}</span><strong>${match.game.score[s]}</strong></div>`).join('')}</div></div>${rows.length?'<p class="history-note">Most recent point first</p>':''}${list}`;
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('[data-close-history]').onclick=()=>dialog.close();
  dialog.showModal();
}

function downloadCsv(kind,csv){
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download='hardball-'+kind+'-'+new Date().toISOString().slice(0,10)+'.csv';
  document.body.append(link);
  link.click();
  link.remove();
  // Keep the object URL alive long enough for Safari's download handling.
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function showExportHistory(){
  if(screen!=='history')return;
  const data=buildExports(exportEntries());
  const dialog=document.createElement('dialog');
  dialog.className='export-dialog';
  dialog.setAttribute('aria-label','Export match history');
  dialog.innerHTML=`<h2>Export match history</h2><p class="history-note">All matches saved on this device, including the current match. Files are generated locally.</p><div class="export-choices"><button type="button" data-export="games" ${data.games.count?'':'disabled'}><strong>Match results (.csv)</strong><span>${data.games.count} completed game${data.games.count===1?'':'s'}</span></button><button type="button" data-export="points" ${data.points.count?'':'disabled'}><strong>Point history (.csv)</strong><span>${data.points.count} recorded point${data.points.count===1?'':'s'}</span></button></div><button type="button" class="export-close" data-close-export>Close</button>`;
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('[data-close-export]').onclick=()=>dialog.close();
  dialog.onclick=e=>{
    const kind=e.target.closest('[data-export]')?.dataset.export;
    if((kind==='games'||kind==='points')&&data[kind].count){
      try{downloadCsv(kind==='games'?'match-results':'point-history',data[kind].csv);}
      catch{inform('Unable to download this file.');}
    }
  };
  dialog.showModal();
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
try{setTheme(localStorage.getItem('hardball-scorekeeper-theme')||localStorage.getItem('hardball-preview-theme')||'midnight');}catch{setTheme('midnight');}

// Settings, Options, and Theme are pages of the same dialog, not nested modal windows.
function showSettings(page='settings',dialog=null){
  const fresh=!dialog;
  if(fresh){
    dialog=document.createElement('dialog');
    dialog.className='settings-dialog';
    document.body.append(dialog);
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    dialog.addEventListener('cancel',e=>{
      const current=dialog.dataset.menuPage;
      if(current!=='settings'){e.preventDefault();showSettings(current==='theme'?'options':'settings',dialog);}
    });
  }
  dialog.dataset.menuPage=page;
  const title=page==='theme'?'Colour theme':page==='options'?'Options':'Settings';
  dialog.setAttribute('aria-label',title);
  const menu=(action,label)=>`<button type="button" data-menu="${action}">${label}</button>`;
  if(page==='theme'){
    dialog.innerHTML=`<h2>${title}</h2><div class="theme-list">${themes.map(t=>{
      const selected=document.documentElement.dataset.theme===t.id;
      return `<button type="button" class="theme-option" data-theme-choice="${t.id}" aria-pressed="${selected}"><span>${t.name}<br><small>${t.description}</small></span><span class="theme-swatches" aria-hidden="true"><span class="theme-swatch" style="background:${t.home}"></span><span class="theme-swatch" style="background:${t.away}"></span></span><span class="theme-check" aria-hidden="true">${selected?'✓':''}</span></button>`;
    }).join('')}</div><div class="settings-list menu-back-row">${menu('options','Back')}</div>`;
  }else if(page==='options'){
    const current=themes.find(t=>t.id===document.documentElement.dataset.theme)?.name||'Midnight';
    dialog.innerHTML=`<h2>${title}</h2><div class="settings-list"><button type="button" data-menu="theme" class="menu-option"><span>Theme</span><span class="menu-detail">${current} ›</span></button>${menu('settings','Back')}</div>`;
  }else{
    dialog.innerHTML=`<h2>Settings</h2><div class="settings-list">${menu('teams','Teams')}${menu('matches','Matches')}${menu('options','Options ›')}${menu('new','New match')}${menu('close','Close')}</div>`;
  }
  dialog.onclick=e=>{
    const theme=e.target.closest('[data-theme-choice]')?.dataset.themeChoice;
    if(theme&&page==='theme'){setTheme(theme);showSettings('theme',dialog);return;}
    const action=e.target.closest('[data-menu]')?.dataset.menu;
    if(!action)return;
    if(['settings','options','theme'].includes(action)){showSettings(action,dialog);return;}
    dialog.close();
    if(action==='teams')editTeams(true);
    if(action==='matches'){screen='history';render();}
    if(action==='new')newMatch(true);
  };
  if(fresh)dialog.showModal();
  else (dialog.querySelector('[aria-pressed="true"]')||dialog.querySelector('button'))?.focus();
}
function confirmReset(fromSettings=false){
  const dialog=document.createElement('dialog');
  dialog.setAttribute('aria-label','Discard unfinished match');
  dialog.innerHTML='<h2>Discard unfinished match?</h2><p>The current unfinished match will be cleared. Completed archived matches are kept.</p><div class="dialog-actions"><button type="button" data-cancel>Cancel</button><button type="button" class="danger" data-confirm>Discard match</button></div>';
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  const back=()=>{dialog.close();if(fromSettings)showSettings();};
  dialog.querySelector('[data-cancel]').onclick=back;
  if(fromSettings)dialog.addEventListener('cancel',e=>{e.preventDefault();back();});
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
  dialog.querySelector('[data-confirm]').onclick=()=>{match=correctServiceBeforeRally(match,{team,server,box});dialog.close();persist();render();};
  dialog.showModal();
}
function editTeams(fromSettings=false){
  const editingExisting=!!match;
  const dialog=document.createElement('dialog');
  dialog.className='teams-dialog';
  dialog.setAttribute('aria-label','Match teams');
  const teamFields=side=>{
    const label=side==='home'?'Home':'Away';
    return `<section class="teams-fields ${side}"><h3>${label}</h3><label>Team name<input name="${side}" aria-label="${label} team name" maxlength="32" required value="${esc(teamNames[side])}" autocomplete="off"></label>${[0,1].map(i=>`<label>Player ${i+1}<input name="${side}${i}" aria-label="${label} player ${i+1}" maxlength="40" required value="${esc(teams[side][i])}" autocomplete="off"></label>`).join('')}</section>`;
  };
  dialog.innerHTML=`<form><h2>${match?'Edit teams':'Match teams'}</h2>${match&&match.status!=='setup'?'<p class="teams-note">Name corrections only; partnerships and playing assignments stay the same.</p>':''}<div class="teams-form-grid">${visualOrder.map(teamFields).join('')}</div><p class="form-error" role="alert"></p><div class="dialog-actions"><button type="button" data-cancel>${fromSettings?'Back':'Cancel'}</button><button type="submit" class="primary">${match?'Apply':'Continue'}</button></div></form>`;
  document.body.append(dialog);dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  const back=()=>{dialog.close();if(fromSettings)showSettings();};
  dialog.querySelector('[data-cancel]').onclick=back;
  if(fromSettings)dialog.addEventListener('cancel',e=>{e.preventDefault();back();});
  dialog.querySelector('form').onsubmit=e=>{
    e.preventDefault();
    const f=new FormData(e.target);
    const names=Object.fromEntries(sides.map(s=>[s,String(f.get(s)??'').trim()]));
    const players=Object.fromEntries(sides.map(s=>[s,[0,1].map(i=>String(f.get(s+i)??'').trim())]));
    if(sides.some(s=>!names[s]||players[s].some(n=>!n))){
      dialog.querySelector('.form-error').textContent='Enter both team names and all four player names.';return;
    }
    teamNames=names;teams=players;
    if(!match){match=createMatch(teams);matchMeta=freshMeta();}
    else{
      // Only names change; sequence, score and player indexes remain intact, including Undo snapshots.
      match={...match,teams:structuredClone(teams),history:match.history.map(s=>({...s,teams:structuredClone(teams)}))};
    }
    dialog.close();persist();render();if(fromSettings&&editingExisting)showSettings();
  };
  dialog.showModal();
}
document.addEventListener('click',e=>{
  const action=e.target.closest('[data-do]')?.dataset.do;
  if(!action)return;
  try{
    if(action==='new-match'){newMatch();return;}
    if(action==='matches'){screen='history';render();return;}
    if(action==='back'){screen='match';render();return;}
    if(action==='back-settings'){screen='match';render();showSettings();return;}
    if(action.startsWith('archive-')){screen='archive:'+action.slice(8);render();return;}
    if(action==='settings'){showSettings();return;}
    if(action==='point-history'){showPointHistory();return;}
    if(action==='export-history'){showExportHistory();return;}
    if(action.startsWith('server-')){const [,side,i]=action.split('-');changeServer(side,Number(i));return;}
    if(action==='teams'){editTeams();return;}
    if(action==='theme'){showSettings('theme');return;}
    if(action==='setup-next'){beginSetup();return;}
    if(action.startsWith('swap-')&&setup){const side=action.slice(5);setup.assignments[side].leftReceiver=1-setup.assignments[side].leftReceiver;if(side!==setup.openingTeam||!openingEdited)setup.assignments[side].firstServer=1-setup.assignments[side].leftReceiver;syncStartingBox();}
    if(action.startsWith('opening-player-')&&setup){const [,,side,index]=action.split('-');selectOpeningPlayer(side,Number(index));}
    if(action==='start-game'){if(!canStart())return;if(!match||match.status==='setup')match=createMatch(teams);match=startGame(match,setup);setup=null;persist();}
    if(action==='undo'){match=undoPoint(match);if(matchMeta&&match.status!=='complete')matchMeta.completedAt=null;setup=null;screen='match';defaultPendingBox();persist();}
    if(action.startsWith('point-')){
      match=recordPoint(match,action.slice(6));
      if(match.status==='complete'&&matchMeta&&!matchMeta.completedAt)matchMeta.completedAt=new Date().toISOString();
      defaultPendingBox();persist();
    }
    if(action.startsWith('box-')){match=setServiceBox(match,action.slice(4));persist();}
    render();
  }catch(error){inform(error.message);}
});
restore();
render();
if(!match)editTeams();
if(typeof navigator!=='undefined'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>inform('Offline setup unavailable. Scoring still works while this page is open.'));
