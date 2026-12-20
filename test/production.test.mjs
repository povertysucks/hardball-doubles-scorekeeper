import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createMatch,startGame,gameDefaults,recordPoint,getService,setServiceBox} from '../src/scoring.mjs';

const KEY='hardball-doubles-scorekeeper-v1';
const source=readFileSync(new URL('../src/app.mjs',import.meta.url),'utf8').replace("'./scoring.mjs'",JSON.stringify(new URL('../src/scoring.mjs',import.meta.url).href));
let instance=0;
async function mount(storage){
  const elements=new Map(),handlers={};
  let dialog;
  const element=()=>({innerHTML:'',textContent:'',disabled:false,hidden:false,setAttribute(){}});
  globalThis.document={
    documentElement:{dataset:{}},querySelector(s){if(!elements.has(s))elements.set(s,element());return elements.get(s);},
    addEventListener(e,fn){handlers[e]=fn;},
    body:{append(d){dialog=d;}},
    createElement(){const el=element(),selectors=new Map();return {...el,querySelector(s){if(!selectors.has(s))selectors.set(s,element());return selectors.get(s);},querySelectorAll(){return [];},addEventListener(){},showModal(){},close(){},remove(){}};}
  };
  globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  await import('data:text/javascript;base64,'+Buffer.from(source+'\n// instance '+(++instance)).toString('base64'));
  return {
    markup:()=>elements.get('#board').innerHTML,
    act:action=>handlers.click({target:{closest:()=>({dataset:{do:action}})}}),
    input:(dataset,value)=>handlers.input({target:{dataset,value}}),
    confirm:()=>dialog.querySelector('[data-confirm]').onclick(),
    cancel:()=>dialog.querySelector('[data-cancel]').onclick(),
    dialog:()=>dialog,
    read:()=>JSON.parse(storage.get(KEY))
  };
}
test('production UX: fresh match, persistent score/service, game completion, archive and reload',async()=>{
  const prevDoc=globalThis.document,prevStore=globalThis.localStorage;
  try{
    const storage=new Map();
    let app=await mount(storage);
    assert.match(app.markup(),/Who serves first/);
    assert.doesNotMatch(app.markup(),/Alex|Blake|Casey|Drew/);
    app.act('opening-home');
    app.act('start-game');
    assert.equal(storage.has(KEY),false);
    for(const [side,team,players] of [['home','Racquets',['Mia','Jo']],['away','Doubles',['Sam','Lee']]]){
      app.input({teamName:side},team);
      players.forEach((name,index)=>app.input({playerSide:side,playerIndex:String(index)},name));
    }
    app.act('start-game');
    assert.equal(getService(app.read().match).serverName,'Jo');
    assert.match(app.markup(),/class="pad home is-serving"/);
    app.act('point-away');
    assert.equal(getService(app.read().match).serverName,'Lee');
    assert.equal(getService(app.read().match).box,'right');
    assert.match(app.markup(),/Side out · Choice/);
    app.act('box-left');
    assert.equal(getService(app.read().match).box,'left');
    app.act('point-home');
    assert.equal(getService(app.read().match).serverName,'Sam');
    const before=app.read();
    app=await mount(storage);
    assert.deepEqual(app.read(),before);
    assert.match(app.markup(),/Current server: Sam/);
    assert.match(app.markup(),/Second hand/);
    assert.match(app.markup(),/Award Racquets point; score 1/);
    app.act('server-away-1');app.confirm();
    assert.equal(getService(app.read().match).serverName,'Lee');
    app.act('undo');
    assert.equal(app.read().match.game.score.home,0);
    assert.match(app.markup(),/Side out · Choice/);
    app.act('new-match');app.cancel();
    assert.equal(app.read().match.game.score.away,1);
    for(let i=1;i<15;i++)app.act('point-away');
    assert.equal(app.read().match.status,'betweenGames');
    assert.match(app.markup(),/Doubles win game 1/);
    assert.match(app.markup(),/class="winner-score">15/);
    app.act('setup-next');
    assert.match(app.markup(),/data-do="opening-away" class="opening-option away chosen"/);
    app.act('undo');
    assert.equal(app.read().match.game.score.away,14);
    app.act('point-away');
    app.act('setup-next');app.act('start-game');
    for(let i=0;i<15;i++)app.act('point-away');
    app.act('setup-next');app.act('start-game');
    for(let i=0;i<15;i++)app.act('point-away');
    assert.equal(app.read().match.status,'complete');
    assert.match(app.markup(),/Doubles win the match/);
    assert.equal(app.read().match.results.length,3);
    app=await mount(storage);
    assert.match(app.markup(),/Doubles win the match/);
    app.act('new-match');
    assert.equal(app.read().match,null);
    assert.equal(app.read().archive.length,1);
    assert.equal(app.read().archive[0].teamNames.away,'Doubles');
    app.act('matches');
    assert.match(app.markup(),/Doubles vs Racquets/);
    app.act('archive-0');
    assert.match(app.markup(),/Doubles win the match/);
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
    assert.deepEqual(app.read().archive,oldArchive);
    assert.deepEqual(app.read().teamNames,{home:'Home',away:'Away'});
    app.act('undo');
    assert.equal(app.read().match.game.score.away,0);
    assert.equal(getService(app.read().match).serverName,'First');
    app.act('new-match'); app.confirm();
    assert.equal(app.read().match,null);
    assert.deepEqual(app.read().archive,oldArchive);
  }finally{globalThis.document=prevDoc;globalThis.localStorage=prevStore;}
});
test('production PWA caches its versioned application assets',()=>{
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const sw=readFileSync(new URL('../sw.js',import.meta.url),'utf8');
  for(const url of ['./styles.css?v=4','./src/app.mjs?v=4','./manifest.webmanifest','./icon.svg']){
    assert.ok(html.includes(url));assert.ok(sw.includes(url));
  }
  assert.ok(sw.includes('./src/scoring.mjs'));
  assert.ok(sw.includes('hardball-scorekeeper-v4'));
});
