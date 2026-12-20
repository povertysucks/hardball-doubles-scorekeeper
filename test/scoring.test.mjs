import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, gameDefaults, startGame, getService, setServiceBox, correctService, correctServiceBeforeRally,
  recordPoint, recordLet, undoPoint } from '../src/scoring.mjs';

const teams = { home: ['A','B'], away: ['C','D'] };
const start = (state = createMatch(teams), side = 'home', box = 'left') =>
  startGame(state, { ...gameDefaults(state, side), box });
const point = (state, side) => recordPoint(state, side);
const service = s => {
  const v = getService(s); return [v.serverName, v.box, v.hand, v.openingTurn];
};
const win = (state, side) => {
  while (state.status === 'playing') {
    if (getService(state).box === null) state = setServiceBox(state, 'left');
    state = point(state, side);
  }
  return state;
};

test('S01/S04: four named players with independent server and receiver assignments', () => {
  assert.throws(() => createMatch({ home: ['A'], away: ['C','D'] }));
  const s = startGame(createMatch(teams), {
    openingTeam: 'home', box: 'left',
    assignments: { home: { firstServer: 1, leftReceiver: 1 }, away: { firstServer: 1, leftReceiver: 0 } }
  });
  assert.equal(getService(s).serverName, 'B');
  assert.equal(getService(s).receiverName, 'D');
  assert.equal(getService(s).receivingBox, 'right');
  assert.deepEqual(s.teams, teams);
});

test('S06–S10: documented worked fixture', () => {
  let s = start();
  assert.deepEqual(service(s), ['A','left',1,true]);
  s = point(s,'home'); assert.deepEqual(s.game.score,{home:1,away:0});
  assert.deepEqual(service(s), ['A','right',1,true]);
  s = point(s,'away'); assert.deepEqual(service(s), ['C',null,1,false]);
  assert.throws(() => point(s,'away'));
  s = setServiceBox(s,'left');
  s = point(s,'away'); assert.deepEqual(service(s), ['C','right',1,false]);
  s = point(s,'home'); assert.deepEqual(service(s), ['D','left',2,false]);
  s = point(s,'home'); assert.deepEqual(service(s), ['A',null,1,false]);
  assert.deepEqual(s.game.score,{home:3,away:2});
});

test('S10: opening side-out after multiple opening points on either team/box', () => {
  for (const side of ['home','away']) for (const box of ['left','right']) {
    let s = start(createMatch(teams),side,box);
    for(let n=0;n<5;n++) s=point(s,side);
    assert.equal(s.game.score[side],5);
    assert.equal(getService(s).openingTurn,true);
    const opponent=side==='home'?'away':'home';
    s=point(s,opponent);
    assert.equal(getService(s).team,opponent);
    assert.equal(getService(s).hand,1);
    assert.equal(getService(s).box,null);
  }
});

test('S07/S08: same hand on won point, partner takes opposite box on loss', () => {
  let s=point(start(),'away');
  s=setServiceBox(s,'right');
  s=point(s,'home');
  assert.deepEqual(service(s),['D','left',2,false]);
  s=point(s,'away');
  assert.deepEqual(service(s),['D','right',2,false]);
});

test('S03/S14: 14-all ends at 15; no next-service prompt', () => {
  let s=start();
  for (let n=0;n<28;n++) {
    if(getService(s).box===null) s=setServiceBox(s,'right');
    s=point(s,n%2===0?'home':'away');
  }
  assert.deepEqual(s.game.score,{home:14,away:14});
  if(getService(s).box===null) s=setServiceBox(s,'left');
  s=point(s,'away');
  assert.equal(s.status,'betweenGames');
  assert.equal(getService(s),null);
  assert.deepEqual(s.results[0],{number:1,score:{home:14,away:15},winner:'away'});
});

test('S05/S06: next-game choices default to winner and previous right receiver, editable', () => {
  const s=win(start(),'home');
  const defaults=gameDefaults(s);
  assert.equal(defaults.openingTeam,'home');
  assert.equal(defaults.assignments.home.firstServer,1);
  assert.equal(defaults.assignments.home.leftReceiver,0);
  const overridden=gameDefaults(s,'away');
  assert.equal(overridden.assignments.away.firstServer,1);
  overridden.assignments.away.firstServer=0;
  const next=startGame(s,{...overridden,box:'right'});
  assert.deepEqual(service(next),['C','right',1,true]);
  assert.deepEqual(next.game.score,{home:0,away:0});
});

test('S02/S14: five-game match ends after third win; results retained', () => {
  let s=start();
  for(const [i,winner] of ['home','away','home','away','home'].entries()) {
    if(i>0) s=start(s);
    s=win(s,winner);
  }
  assert.equal(s.status,'complete');
  assert.equal(s.winner,'home');
  assert.deepEqual(s.gamesWon,{home:3,away:2});
  assert.equal(s.results.length,5);
  assert.throws(()=>point(s,'home'));
  assert.throws(()=>start(s));
});

test('S11/S12: let changes nothing, awarded points use ordinary point path', () => {
  const s=start();
  assert.equal(recordLet(s),s);
  assert.equal(point(s,'away').game.score.away,1);
});

test('R07/R11: service corrections do not change points or assignments; derive hand', () => {
  let s=start();
  const original=s;
  s=setServiceBox(s,'right');
  assert.deepEqual(s.game.score,original.game.score);
  s=correctService(s,{team:'away',server:1,box:'left'});
  assert.deepEqual(service(s),['D','left',2,false]);
  assert.deepEqual(s.game.assignments,original.game.assignments);
  assert.deepEqual(s.game.score,original.game.score);
  assert.deepEqual(service(original),['A','left',1,true]);
  s=point(s,'home');
  assert.deepEqual(service(s),['A',null,1,false]);
});

test('R10: undo side-out after box choice, restore opening turn exactly', () => {
  const before=point(start(),'home');
  const after=setServiceBox(point(before,'away'),'left');
  assert.deepEqual(undoPoint(after),before);
});

test('R10: undo partner change and repeated undo', () => {
  const initial=start();
  const first=setServiceBox(point(initial,'away'),'left');
  const second=point(first,'home');
  assert.deepEqual(undoPoint(second),first);
  assert.deepEqual(undoPoint(undoPoint(second)),initial);
  assert.equal(undoPoint(initial),initial);
});

test('R10: undo game-winning point even after new game setup', () => {
  let before=start();
  for(let n=0;n<14;n++) before=point(before,'home');
  const after=point(before,'home');
  assert.deepEqual(undoPoint(after),before);
  assert.deepEqual(undoPoint(start(after)),before);
});

test('R10: undo match-winning point and resume scoring', () => {
  let s=start();
  s=start(win(s,'home'));
  s=start(win(s,'home'));
  for(let n=0;n<14;n++) s=point(s,'home');
  const completed=point(s,'home');
  assert.equal(completed.status,'complete');
  assert.deepEqual(undoPoint(completed),s);
});

test('R01/R04/R10: serializable state round trip and no input mutation', () => {
  const s=start();
  const stored=JSON.parse(JSON.stringify(point(s,'home')));
  assert.deepEqual(undoPoint(stored),s);
  assert.deepEqual(s.game.score,{home:0,away:0});
});

test('R11: correcting opening server before the first rally preserves opening exception', () => {
  let s = start();
  s = correctServiceBeforeRally(s,{team:'away',server:1,box:'right'});
  assert.deepEqual(service(s),['D','right',1,true]);
  assert.equal(s.game.openingTeam,'away');
  assert.deepEqual(s.game.score,{home:0,away:0});
  s = point(s,'home');
  assert.equal(getService(s).team,'home');
  assert.equal(getService(s).hand,1);
});
test('R11: first incoming server correction establishes first hand without altering score or walls', () => {
  let s = point(start(),'away');
  s = setServiceBox(s,'left');
  s = correctServiceBeforeRally(s,{team:'away',server:1,box:'left'});
  assert.deepEqual(service(s),['D','left',1,false]);
  assert.deepEqual(s.game.score,{home:0,away:1});
  assert.equal(s.game.assignments.away.leftReceiver,0);
  s = point(s,'home');
  assert.deepEqual(service(s),['C','right',2,false]);
  const restored=undoPoint(s);
  assert.deepEqual(service(restored),['D','left',1,false]);
  assert.deepEqual(restored.game.score,{home:0,away:1});
  s = correctServiceBeforeRally(s,{team:'away',server:1,box:'left'});
  assert.deepEqual(service(s),['D','left',1,false]);
  assert.deepEqual(s.game.score,{home:1,away:1});
});
