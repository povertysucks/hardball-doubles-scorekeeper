import { createMatch, gameDefaults, startGame, getService, setServiceBox, correctService,
  recordPoint, undoPoint } from './scoring.mjs';

const SIDES=['home','away'];
const KEY='hardball-doubles-scorekeeper-v1';
const app=document.querySelector('#app');
const notice=document.querySelector('#notice');
const historyButton=document.querySelector('#history');
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const cap=value=>value[0].toUpperCase()+value.slice(1);
const names=(teams,side)=>teams[side].map(esc).join(' / ');
let data={match:null,archive:[]};
let noticeTimer;
function inform(message) {
  clearTimeout(noticeTimer); notice.textContent=message;
  noticeTimer=setTimeout(()=>{notice.textContent='';},4500);
}
try {
  const stored=localStorage.getItem(KEY);
  if(stored) {
    const parsed=JSON.parse(stored);
    if(!Array.isArray(parsed.archive) || !('match' in parsed)) throw new Error('Invalid data');
    data=parsed;
  }
} catch { inform('Saved data could not be read on this device.'); }
let screen='match';
let setup=null;
function persist(){
  try { localStorage.setItem(KEY,JSON.stringify(data)); }
  catch { inform('Unable to save on this device. Keep this page open.'); }
}
function update(match){
  data.match=match; setup=null; persist(); render();
}
function guarded(action){
  try { action(); } catch(error) { inform(error.message); }
}
const options=(team,selected)=>team.map((n,i)=>`<option value="${i}" ${selected===i?'selected':''}>${esc(n)}</option>`).join('');
const sideOptions=selected=>`<option value="" disabled ${selected===null?'selected':''}>Choose team</option>`+SIDES.map(s=>`<option value="${s}" ${s===selected?'selected':''}>${cap(s)}</option>`).join('');
const boxOptions=selected=>`<option value="" disabled ${selected===null?'selected':''}>Choose box</option>`+['left','right'].map(b=>`<option value="${b}" ${b===selected?'selected':''}>${cap(b)}</option>`).join('');
function button(label,action,cls='',disabled=false){return `<button type="button" data-action="${action}" class="${cls}" ${disabled?'disabled':''}>${label}</button>`;}
function table(match) {
  if(!match.results.length) return '';
  return `<table class="results"><thead><tr><th>Game</th><th>Home</th><th>Away</th></tr></thead><tbody>${match.results.map(r=>`<tr><td>${r.number}</td>${SIDES.map(s=>`<td class="${r.winner===s?'winner-score':''}">${r.score[s]}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function newMatch(){
  const m=data.match;
  if(m && m.status!=='complete' && !window.confirm('Discard the unfinished match and start a new one?')) return;
  if(m?.status==='complete') data.archive.unshift({match:m,date:new Date().toISOString()});
  data.match=null; setup=null; screen='match'; persist(); render();
}
function renderPlayers(){
  return `<div class="stack"><div><h1>New match</h1><p class="muted">Enter the two partnerships.</p></div><form id="players">${SIDES.map(s=>`<section class="section stack"><h2 class="${s}-text">${cap(s)} team</h2><label>Player 1<input name="${s}0" required maxlength="60" autocomplete="off" placeholder="Name"></label><label>Player 2<input name="${s}1" required maxlength="60" autocomplete="off" placeholder="Name"></label></section>`).join('')}<button class="primary" type="submit">Continue</button></form></div>`;
}
function renderGameSetup(m){
  if(!setup) setup=gameDefaults(m);
  return `<div class="stack"><div><h1>Game ${m.results.length+1} setup</h1><p class="muted">Choose serving order and receiving walls.</p></div><form id="game-setup">
    <section class="section stack"><h2>Opening service</h2><label>Serving team<select name="openingTeam" required>${sideOptions(setup.openingTeam)}</select></label><label>Service box<select name="box" required>${boxOptions(setup.box)}</select></label></section>
    ${SIDES.map(s=>`<section class="section stack"><div class="section-title"><h2 class="${s}-text">${cap(s)} team</h2></div><label>First server<select name="${s}First">${options(m.teams[s],setup.assignments[s].firstServer)}</select></label><label>Left-wall receiver<select name="${s}Left">${options(m.teams[s],setup.assignments[s].leftReceiver)}</select></label><p class="assignment">Second server: ${esc(m.teams[s][1-setup.assignments[s].firstServer])}<br>Right-wall receiver: ${esc(m.teams[s][1-setup.assignments[s].leftReceiver])}</p></section>`).join('')}
    <button class="primary" type="submit">Start game</button></form>${m.history.length?button('Undo last point','undo','secondary'):button('Change players','new','secondary')}</div>`;
}
function renderPlaying(m){
  const v=getService(m);
  const pending=v.box===null;
  return `<div class="stack">
    <div class="game-head"><div><h1>Game ${m.game.number}</h1><p class="muted">First to 15 · Best of five</p></div><span class="game-count">Games ${m.gamesWon.home}–${m.gamesWon.away}</span></div>
    <section class="score-grid" aria-label="Score">${SIDES.map(s=>`<button class="score ${s}" type="button" data-action="point-${s}" aria-label="Award ${s} point, score ${m.game.score[s]}" ${pending?'disabled':''}><span class="side-label">${cap(s)}</span><span class="names">${names(m.teams,s)}</span><span class="number">${m.game.score[s]}</span><span class="point-label">+ Point</span></button>`).join('')}</section>
    <section class="serve ${v.team==='away'?'away-serve':''}" aria-label="Service">
      <div class="row"><div><p class="service-kicker">${pending?'Side out · next server':cap(v.team)+' serving'}</p><p class="server">${esc(v.serverName)}</p></div><span class="hand">${v.openingTurn?'Opening hand':v.hand===1?'First hand':'Second hand'}</span></div>
      ${pending?`<p class="muted" style="margin-top:10px">Choose the service box to continue.</p><div class="box-choices">${button('Left box','box-left')}${button('Right box','box-right')}</div>`:
      `<div class="service-box"><div><p class="service-kicker">Service box</p><p class="box-value">${v.box}</p></div><div style="text-align:right"><p class="service-kicker">Receiver</p><p style="font-weight:700;overflow-wrap:anywhere">${esc(v.receiverName)}</p></div></div>`}
    </section>
    <div class="actions">${button('↶ Undo','undo','secondary',!m.history.length)}${button('Correct service','correct','secondary')}</div>
    ${m.results.length?`<section class="section"><h3>Completed games</h3>${table(m)}</section>`:''}
    <details class="section"><summary>Game assignments</summary><div class="stack" style="margin-top:12px">${SIDES.map(s=>`<p class="assignment"><strong class="${s}-text">${cap(s)}</strong><br>First: ${esc(m.teams[s][m.game.assignments[s].firstServer])} · Second: ${esc(m.teams[s][1-m.game.assignments[s].firstServer])}<br>Left: ${esc(m.teams[s][m.game.assignments[s].leftReceiver])} · Right: ${esc(m.teams[s][1-m.game.assignments[s].leftReceiver])}</p>`).join('')}</div></details>
  </div>`;
}
function renderResult(m,archived=false) {
  const complete=m.status==='complete';
  const winner=complete?m.winner:m.results.at(-1).winner;
  return `<div class="stack"><div class="result-banner"><p class="service-kicker">${complete?'Match complete':'Game '+m.results.at(-1).number+' complete'}</p><h1 style="margin-top:7px">${names(m.teams,winner)} win${complete?' the match':''}</h1><p style="margin-top:7px;font-weight:700">Games ${m.gamesWon.home}–${m.gamesWon.away}</p></div>
    <section class="section stack"><div class="form-grid">${SIDES.map(s=>`<div><p class="side-label ${s}-text">${cap(s)}</p><p>${names(m.teams,s)}</p></div>`).join('')}</div>${table(m)}</section>
    ${archived?button('Back to matches','matches','primary'):complete?button('New match','new','primary'):button('Set up next game','setup','primary')}
    ${archived?'':button('↶ Undo last point','undo','secondary',!m.history.length)}
    ${complete?'<p class="muted">Use these game scores to enter the result in Club Locker.</p>':''}</div>`;
}
function renderHistory(){
  const current=data.match;
  return `<div class="stack"><div class="row"><h1>Matches</h1>${button('Back','back','subtle')}</div>
    ${current?`<section class="section stack"><h2>${current.status==='complete'?'Latest match':'Current match'}</h2><p>${names(current.teams,'home')} vs ${names(current.teams,'away')}</p><p class="muted">Games ${current.gamesWon.home}–${current.gamesWon.away}</p>${button(current.status==='complete'?'View result':'Resume match','back','primary')}</section>`:''}
    ${data.archive.length?`<h2>Completed matches</h2>${data.archive.map(({match,date},i)=>`<button class="archive-row" type="button" data-action="archive-${i}"><strong>${names(match.teams,'home')} vs ${names(match.teams,'away')}</strong><span>${match.gamesWon.home}–${match.gamesWon.away} · ${esc(new Date(date).toLocaleDateString())}</span></button>`).join('')}`:'<p class="muted">No archived matches yet.</p>'}
    ${button('New match','new',current&&current.status!=='complete'?'secondary danger':'primary')}
    <p class="muted">Matches are stored on this device only.</p></div>`;
}
function render(){
  historyButton.hidden=screen==='history';
  if(screen==='history') app.innerHTML=renderHistory();
  else if(screen.startsWith('archive:')) app.innerHTML=renderResult(data.archive[Number(screen.split(':')[1])].match,true);
  else if(!data.match) app.innerHTML=renderPlayers();
  else if(data.match.status==='setup'||screen==='setup') app.innerHTML=renderGameSetup(data.match);
  else if(data.match.status==='playing') app.innerHTML=renderPlaying(data.match);
  else app.innerHTML=renderResult(data.match);
}
function correction(m){
  const v=getService(m);
  const dialog=document.createElement('dialog');
  dialog.innerHTML=`<h2>Correct service</h2><form id="correct-form"><label>Server<select name="server">${SIDES.flatMap(s=>m.teams[s].map((n,i)=>`<option value="${s}:${i}" ${v.team===s&&v.server===i?'selected':''}>${esc(n)} · ${cap(s)}</option>`)).join('')}</select></label><label>Service box<select name="box" required>${boxOptions(v.box)}</select></label><p class="muted">Score and player assignments stay unchanged.</p><div class="actions"><button type="button" data-cancel>Cancel</button><button class="primary" type="submit">Apply correction</button></div></form>`;
  document.body.append(dialog);
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  dialog.querySelector('[data-cancel]').onclick=()=>dialog.close();
  dialog.querySelector('form').onsubmit=e=>{
    e.preventDefault(); guarded(()=>{
      const f=new FormData(e.currentTarget), [team,server]=f.get('server').split(':');
      const next=correctService(m,{team,server:Number(server),box:f.get('box')});
      dialog.close(); update(next);
    });
  };
  dialog.showModal();
}
historyButton.addEventListener('click',()=>{screen='history';render();});
app.addEventListener('submit',e=>{
  e.preventDefault(); guarded(()=>{
    const f=new FormData(e.target);
    if(e.target.id==='players'){
      screen='match';update(createMatch(Object.fromEntries(SIDES.map(s=>[s,[f.get(s+'0'),f.get(s+'1')]]))));
    } else if(e.target.id==='game-setup'){
      screen='match';update(startGame(data.match,{openingTeam:f.get('openingTeam'),box:f.get('box'),
        assignments:Object.fromEntries(SIDES.map(s=>[s,{firstServer:Number(f.get(s+'First')),leftReceiver:Number(f.get(s+'Left'))}]))}));
    }
  });
});
app.addEventListener('change',e=>{
  if(e.target.closest('#game-setup')){
    const f=new FormData(e.target.form);
    const nextTeam=f.get('openingTeam')||null;
    const oldTeam=setup.openingTeam;
    setup={openingTeam:nextTeam,box:f.get('box')||null,assignments:Object.fromEntries(SIDES.map(s=>[s,{firstServer:Number(f.get(s+'First')),leftReceiver:Number(f.get(s+'Left'))}]))};
    if(e.target.name==='openingTeam'&&nextTeam!==oldTeam&&data.match.results.length){
      // Changing opening team changes the convenience default for that team.
      // Explicit server selections made afterward remain editable.
      setup.assignments[nextTeam].firstServer=gameDefaults(data.match,nextTeam).assignments[nextTeam].firstServer;
    }
    render();
    app.querySelector(`[name="${e.target.name}"]`)?.focus();
  }
});
app.addEventListener('click',e=>{
  const action=e.target.closest('[data-action]')?.dataset.action;
  if(!action)return;
  guarded(()=>{
    const m=data.match;
    if(action.startsWith('point-')) update(recordPoint(m,action.slice(6)));
    else if(action.startsWith('box-')) update(setServiceBox(m,action.slice(4)));
    else if(action==='undo'){screen='match';update(undoPoint(m));}
    else if(action==='correct') correction(m);
    else if(action==='setup'){setup=null;screen='setup';render();}
    else if(action==='new') newMatch();
    else if(action==='back'){screen='match';render();}
    else if(action==='matches'){screen='history';render();}
    else if(action.startsWith('archive-')){screen='archive:'+action.slice(8);render();}
  });
});
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>inform('Offline setup unavailable. Scoring still works while this page is open.'));
