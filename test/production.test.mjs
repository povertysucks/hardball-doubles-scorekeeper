import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createMatch,startGame,gameDefaults,recordPoint,getService,setServiceBox} from '../src/scoring.mjs';

const KEY='hardball-doubles-scorekeeper-v1';
const source=readFileSync(new URL('../src/app.mjs',import.meta.url),'utf8').replace("'./scoring.mjs?v=5'",JSON.stringify(new URL('../src/scoring.mjs',import.meta.url).href)).replace("'./history.mjs?v=8'",JSON.stringify(new URL('../src/history.mjs',import.meta.url).href));
let instance=0;
async function mount(storage){
  const elements=new Map(),handlers={};
  let dialog;
  const element=()=>({innerHTML:'',textContent:'',disabled:false,hidden:false,dataset:{},setAttribute(){},focus(){}});
  globalThis.document={
    documentElement:{dataset:{}},querySelector(s){if(!elements.has(s))elements.set(s,element());return elements.get(s);},
    addEventListener(e,fn){handlers[e]=fn;},
    body:{append(d){dialog=d;}},
    createElement(){const el=element(),selectors=new Map();return {...el,querySelector(s){if(!selectors.has(s))selectors.set(s,element());return selectors.get(s);},querySelectorAll(){return [];},addEventListener(){},showModal(){this.open=true;},close(){this.open=false;},remove(){}};}
  };
  globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  await import('data:text/javascript;base64,'+Buffer.from(source+'\n// instance '+(++instance)).toString('base64'));
  return {
    markup:()=>elements.get('#board').innerHTML,
    act:action=>handlers.click({target:{closest:()=>({dataset:{do:action}})}}),
    submitTeams:values=>{
      const Original=globalThis.FormData;
      globalThis.FormData=class {constructor(form){this.form=form;}get(key){return this.form[key]??null;}};
      try{dialog.querySelector('form').onsubmit({target:values,preventDefault(){}});}
      finally{globalThis.FormData=Original;}
    },
    confirm:()=>dialog.querySelector('[data-confirm]').onclick(),
    cancel:()=>dialog.querySelector('[data-cancel]').onclick(),
    dialog:()=>dialog,
    menu:action=>dialog.onclick({target:{closest:s=>s==='[data-menu]'?{dataset:{menu:action}}:null}}),
    theme:choice=>dialog.onclick({target:{closest:s=>s==='[data-theme-choice]'?{dataset:{themeChoice:choice}}:null}}),
    read:()=>JSON.parse(storage.get(KEY))
  };
}
test('production UX: fresh match, persistent score/service, game completion, archive and reload',async()=>{
  const prevDoc=globalThis.document,prevStore=globalThis.localStorage;
  try{
    const storage=new Map();
    let app=await mount(storage);
    assert.match(app.dialog().innerHTML,/Match teams/);
    assert.equal((app.dialog().innerHTML.match(/required value=""/g)||[]).length,6);
    assert.match(app.markup(),/Enter teams/);
    const values={home:'Racquets',home0:'Mia',home1:'Jo',away:'Doubles',away0:'Sam',away1:'Lee'};
    app.submitTeams({...values,away:'  '});
    assert.equal(storage.has(KEY),false);
    assert.match(app.dialog().querySelector('.form-error').textContent,/Enter both team names/);
    app.submitTeams(values);
    assert.equal(app.read().match.status,'setup');
    const meta=app.read().matchMeta;assert.ok(meta.id);assert.ok(meta.createdAt);
    assert.match(app.markup(),/Racquets/);
    assert.match(app.markup(),/>RW</);
    assert.match(app.markup(),/>LW</);
    assert.doesNotMatch(app.markup(),/<input|Who serves first|Receiving team's first server/);
    assert.match(app.markup(),/data-do="start-game" disabled/);
    app.act('opening-player-home-1'); // choose the left-waller
    assert.equal((app.markup().match(/muted-player/g)||[]).length,3);
    assert.match(app.markup(),/class="setup-server home selected" data-do="opening-player-home-1"/);
    app.act('swap-home'); // explicit choice stays with player after changing walls
    assert.match(app.markup(),/class="setup-wall-chip" aria-hidden="true">RW<\/span><button[^>]*class="setup-server home selected" data-do="opening-player-home-1"/);
    assert.match(app.markup(),/Tap a player to serve first/);
    assert.match(app.markup(),/Swap walls<\/span>/);
    assert.equal((app.markup().match(/class="racquet-icon"/g)||[]).length,1);
    app.act('start-game');
    assert.equal(getService(app.read().match).serverName,'Jo');
    assert.equal(getService(app.read().match).box,'right');
    assert.match(app.markup(),/data-do="point-home" class="pad home is-serving" +aria-label=/);
    assert.match(app.markup(),/data-do="point-away" class="pad away is-receiving" +aria-label=/);
    assert.equal((app.markup().match(/class="racquet-icon"/g)||[]).length,1);
    assert.doesNotMatch(app.markup(),/hardball-icon/);
    assert.match(app.markup(),/class="point-label"><span aria-hidden="true">\+<\/span> Point/);
    app.act('point-away');
    assert.equal(getService(app.read().match).serverName,'Sam');
    assert.equal(getService(app.read().match).box,'right');
    assert.match(app.markup(),/Side out · Choice/);
    assert.match(app.markup(),/data-do="point-away" class="pad away is-serving" +aria-label=/);
    assert.match(app.markup(),/data-do="point-home" class="pad home is-receiving" +aria-label=/);
    app.act('server-away-1');app.confirm(); // actual first server is receiving team's left-waller
    assert.equal(getService(app.read().match).serverName,'Lee');
    assert.equal(getService(app.read().match).hand,1);
    app.act('box-left');
    app.act('point-home');
    assert.equal(getService(app.read().match).serverName,'Sam');
    assert.equal(getService(app.read().match).hand,2);
    const before=app.read();
    app=await mount(storage);
    assert.deepEqual(app.read(),before);
    assert.match(app.markup(),/Current server: Sam/);
    assert.match(app.markup(),/Second hand/);
    assert.match(app.markup(),/Award Racquets point; score 1/);
    app.act('teams');
    app.submitTeams({...values,away1:'Leigh'});
    assert.equal(app.read().match.teams.away[1],'Leigh');
    app.act('undo');
    assert.equal(app.read().match.game.score.home,0);
    assert.equal(getService(app.read().match).serverName,'Leigh');
    assert.equal(getService(app.read().match).hand,1);
    assert.match(app.markup(),/Side out · Choice/);
    app.act('new-match');app.cancel();
    assert.equal(app.read().match.game.score.away,1);
    for(let i=1;i<15;i++)app.act('point-away');
    assert.equal(app.read().match.status,'betweenGames');
    assert.match(app.markup(),/class="result-table scoreboard-table"/);
    assert.doesNotMatch(app.markup(),/Doubles win/);
    assert.match(app.markup(),/<th scope="col">G1<\/th>/);
    assert.match(app.markup(),/class="winner-score">15/);
    app.act('setup-next');
    assert.match(app.markup(),/class="setup-server away selected" data-do="opening-player-away-0"/);
    app.act('swap-away');
    assert.match(app.markup(),/class="setup-server away selected" data-do="opening-player-away-1"/);
    app.act('undo');
    assert.equal(app.read().match.game.score.away,14);
    app.act('point-away');
    app.act('setup-next');app.act('start-game');
    for(let i=0;i<15;i++)app.act('point-away');
    app.act('setup-next');app.act('start-game');
    for(let i=0;i<15;i++)app.act('point-away');
    assert.equal(app.read().match.status,'complete');
    assert.equal(app.read().matchMeta.id,meta.id);assert.ok(app.read().matchMeta.completedAt);
    assert.match(app.markup(),/class="result-table scoreboard-table"/);
    assert.doesNotMatch(app.markup(),/Doubles win/);
    assert.equal(app.read().match.results.length,3);
    app=await mount(storage);
    assert.match(app.markup(),/class="result-table scoreboard-table"/);
    assert.doesNotMatch(app.markup(),/Doubles win/);
    app.act('new-match');
    assert.equal(app.read().match,null);
    assert.equal(app.read().archive.length,1);
    assert.equal(app.read().archive[0].teamNames.away,'Doubles');
    assert.equal(app.read().archive[0].id,meta.id);assert.ok(app.read().archive[0].completedAt);
    app.act('matches');
    assert.match(app.markup(),/Doubles vs Racquets/);
    app.act('archive-0');
    assert.match(app.markup(),/class="result-table scoreboard-table"/);
    assert.doesNotMatch(app.markup(),/Doubles win/);
    assert.match(app.markup(),/Racquets/);
    assert.equal((app.markup().match(/class="winner-score">15/g)||[]).length,3);
  }finally{globalThis.document=prevDoc;globalThis.localStorage=prevStore;}
});
test('production migrates a legacy local match and archive without losing state',async()=>{
  const prevDoc=globalThis.document,prevStore=globalThis.localStorage;
  try{
    const teams={home:['First','Second'],away:['Third','Fourth']};
    let m=createMatch(teams);
    m=startGame(m,{...gameDefaults(m,'home'),box:'left'});
    m=recordPoint(m,'away'); // legacy unresolved side-out
    const archived=createMatch({home:['A','B'],away:['C','D']});
    const oldArchive=[{match:archived,date:'2026-12-19T00:00:00Z'}];
    const storage=new Map([[KEY,JSON.stringify({match:m,archive:oldArchive})]]);
    const app=await mount(storage);
    assert.equal(app.read().match.game.score.away,1);
    assert.equal(getService(app.read().match).box,'left');
    assert.match(app.markup(),/Current server: Third/);
    assert.deepEqual(app.read().archive.map(({id,createdAt,completedAt,...rest})=>rest),oldArchive);
    assert.ok(app.read().archive[0].id);
    assert.deepEqual(app.read().teamNames,{home:'Home',away:'Away'});
    app.act('undo');
    assert.equal(app.read().match.game.score.away,0);
    assert.equal(getService(app.read().match).serverName,'First');
    app.act('new-match'); app.confirm();
    assert.equal(app.read().match,null);
    assert.deepEqual(app.read().archive.map(({id,createdAt,completedAt,...rest})=>rest),oldArchive);
    assert.ok(app.read().archive[0].id);
  }finally{globalThis.document=prevDoc;globalThis.localStorage=prevStore;}
});
test('production PWA caches its versioned application assets',()=>{
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
  for(const url of ['./styles.css?v=8','./src/app.mjs?v=8','./manifest.webmanifest','./icon.svg']){
    assert.ok(html.includes(url));assert.ok(sw.includes(url));
  }
  assert.ok(sw.includes('./src/scoring.mjs?v=5'));
  assert.ok(sw.includes('hardball-scorekeeper-v8'));
  assert.ok(sw.includes('./src/history.mjs?v=8'));
});

test('Settings navigation preserves parent menus, selected theme and match state',async()=>{
  const prevDoc=globalThis.document,prevStore=globalThis.localStorage;
  try{
    const storage=new Map();
    const app=await mount(storage);
    app.submitTeams({home:'Red',home0:'A',home1:'B',away:'Blue',away0:'C',away1:'D'});
    app.act('opening-player-home-0');app.act('start-game');app.act('point-home');
    const before=app.read();
    app.act('settings');
    assert.equal(app.dialog().dataset.menuPage,'settings');
    assert.match(app.dialog().innerHTML,/data-menu="options"/);
    assert.doesNotMatch(app.dialog().innerHTML,/data-menu="theme"/);
    app.menu('options');
    assert.equal(app.dialog().dataset.menuPage,'options');
    assert.match(app.dialog().innerHTML,/data-menu="theme"/);
    app.menu('theme');
    assert.equal(app.dialog().dataset.menuPage,'theme');
    app.theme('slate');
    assert.equal(storage.get('hardball-scorekeeper-theme'),'slate');
    assert.equal(app.dialog().dataset.menuPage,'theme');
    assert.match(app.dialog().innerHTML,/data-theme-choice="slate" aria-pressed="true"/);
    app.menu('options');
    assert.equal(app.dialog().dataset.menuPage,'options');
    assert.match(app.dialog().innerHTML,/Slate/);
    app.menu('settings');
    assert.equal(app.dialog().dataset.menuPage,'settings');
    app.menu('matches');
    assert.match(app.markup(),/Completed matches/);
    assert.match(app.markup(),/data-do="back-settings"/);
    app.act('back-settings');
    assert.equal(app.dialog().dataset.menuPage,'settings');
    assert.match(app.markup(),/Award Red point; score 1/);
    app.menu('teams');
    assert.match(app.dialog().innerHTML,/data-cancel>Back/);
    app.cancel();
    assert.equal(app.dialog().dataset.menuPage,'settings');
    app.menu('new');
    assert.match(app.dialog().innerHTML,/Discard unfinished match/);
    app.cancel();
    assert.equal(app.dialog().dataset.menuPage,'settings');
    app.menu('close');
    assert.equal(app.dialog().open,false);
    assert.deepEqual(app.read(),before);
  }finally{globalThis.document=prevDoc;globalThis.localStorage=prevStore;}
});

test('live history is read-only, newest first, follows pre-point service and undo; exports include current and archived data',async()=>{
  const prevDoc=globalThis.document,prevStore=globalThis.localStorage;
  try{
    const storage=new Map();
    const app=await mount(storage);
    app.submitTeams({home:'Red',home0:'Blake',home1:'Alex',away:'Blue',away0:'Drew',away1:'Casey'});
    app.act('opening-player-home-0');app.act('start-game');
    app.act('point-history');
    assert.match(app.dialog().innerHTML,/No points recorded/);
    app.dialog().querySelector('[data-close-history]').onclick();
    app.act('point-home');app.act('point-away');
    app.act('box-left');app.act('point-away');
    const before=app.read();
    app.act('point-history');
    const history=app.dialog().innerHTML;
    assert.match(history,/Game 1 · Point history/);
    assert.match(history,/Drew · R/);
    assert.match(history,/<th scope="row">3<\/th>.*Drew<\/span><\/td><td class="history-box">L/);
    assert.match(history,/<th scope="row">2<\/th>.*Blake<\/span><\/td><td class="history-box">L/);
    assert.ok(history.indexOf('scope="row">3')<history.indexOf('scope="row">1'));
    assert.deepEqual(app.read(),before);
    app.dialog().querySelector('[data-close-history]').onclick();
    assert.equal(app.dialog().open,false);
    app.act('undo');app.act('point-history');
    assert.doesNotMatch(app.dialog().innerHTML,/scope="row">3/);
    app.dialog().querySelector('[data-close-history]').onclick();
    app.act('matches');assert.match(app.markup(),/data-do="export-history"/);
    app.act('export-history');
    assert.match(app.dialog().innerHTML,/Match results \(.csv\)/);
    assert.match(app.dialog().innerHTML,/data-export="games" disabled/);
    assert.match(app.dialog().innerHTML,/2 recorded points/);
    app.dialog().querySelector('[data-close-export]').onclick();
    assert.equal(app.dialog().open,false);
    assert.match(app.markup(),/Completed matches/);
  }finally{globalThis.document=prevDoc;globalThis.localStorage=prevStore;}
});
