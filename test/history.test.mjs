import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createMatch,startGame,gameDefaults,recordPoint,setServiceBox,correctServiceBeforeRally,undoPoint} from '../src/scoring.mjs';
import {pointHistory,gameResults,buildExports,toCsv} from '../src/history.mjs';
const names={away:'Away, "Team"',home:'=Untrusted'};
const players={away:['Drew','Casey'],home:['Blake','Alex']};
function start(m=createMatch(players),opening='home',swapped=false){
  const d=gameDefaults(m,opening);
  d.assignments.home={firstServer:swapped?1:0,leftReceiver:swapped?0:1};
  d.assignments.away={firstServer:0,leftReceiver:1};
  return startGame(m,{...d,box:'right'});
}
test('records the server and selected box BEFORE each rally, not the next server; undo removes the rally',()=>{
  let m=start();
  m=recordPoint(m,'home'); // Blake R, now L
  m=recordPoint(m,'away'); // Blake L, now side out
  m=correctServiceBeforeRally(m,{team:'away',server:1,box:'left'});
  m=recordPoint(m,'away'); // Casey L, now R
  m=recordPoint(m,'home'); // Casey R, then Drew L second hand
  m=recordPoint(m,'home'); // Drew L, side out
  m=setServiceBox(m,'right');
  const rows=pointHistory(m);
  assert.deepEqual(rows.map(p=>[p.point,p.server,p.box,p.hand,p.winner,p.awayScore,p.homeScore]),[
    [1,'Blake','R',1,'home',0,1],[2,'Blake','L',1,'away',1,1],[3,'Casey','L',1,'away',2,1],[4,'Casey','R',1,'home',2,2],[5,'Drew','L',2,'home',2,3]
  ]);
  assert.deepEqual(pointHistory(undoPoint(m)),rows.slice(0,-1));
});
test('last rally of completed game survives the next game; new wall assignments and current-game filter are correct',()=>{
  let m=start();
  for(let i=0;i<15;i++)m=recordPoint(m,'home');
  const old=pointHistory(m);
  assert.equal(old.length,15);assert.equal(old.at(-1).homeScore,15);
  m=start(m,'home',true);
  m=recordPoint(m,'home');
  assert.deepEqual(pointHistory(m,1),old);
  assert.deepEqual(pointHistory(m,2).map(p=>[p.point,p.server,p.box,p.homeScore]),[[1,'Alex','R',1]]);
  for(let i=1;i<15;i++)m=recordPoint(m,'home');
  assert.deepEqual(gameResults(m).map(g=>[g.game,g.homeRW,g.homeLW,g.homeScore]),[[1,'Blake','Alex',15],[2,'Alex','Blake',15]]);
  m=undoPoint(m);
  assert.equal(gameResults(m).length,1);
  assert.equal(pointHistory(m,2).at(-1).homeScore,14);
});
test('CSV exports use stable match identity and independent rows; quote names and block formula injection',()=>{
  let m=start();
  for(let i=0;i<15;i++)m=recordPoint(m,'home');
  const m2=recordPoint(start(),'home');
  const data=buildExports([{id:'archived-id',teamNames:names,match:m,date:'2026-12-23T10:00:00Z'},{id:'current-id',teamNames:names,match:m2,createdAt:'2026-12-23T11:00:00Z'}]);
  assert.equal(data.games.count,1);assert.equal(data.points.count,16);
  assert.match(data.games.csv,/archived-id/);assert.doesNotMatch(data.games.csv,/current-id/);
  assert.match(data.points.csv,/current-id/);
  assert.match(data.games.csv,/"Away, ""Team""",'=Untrusted/);
  assert.match(data.games.csv,/Blake,Alex,0,15,home,'=Untrusted/);
  assert.equal(toCsv(['a','b'],[['x\ny','@SUM(A1)']]),'\uFEFFa,b\r\n"x\ny",\'@SUM(A1)\r\n');
});
