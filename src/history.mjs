// Read-only reporting from the engine's pre-point snapshots. Never replay or mutate scoring state.
import {getService} from './scoring.mjs?v=5';

const order=['away','home'];
export const boxLetter=box=>box==='left'?'L':box==='right'?'R':'';
const total=score=>score.away+score.home;

export function pointHistory(match,gameNumber=null){
  const history=match?.history??[];
  const results=new Map((match?.results??[]).map(r=>[r.number,r.score]));
  const rows=[];
  for(let i=0;i<history.length;i++){
    const before=history[i],game=before.game;
    if(!game||before.status!=='playing'||(gameNumber!==null&&game.number!==gameNumber))continue;
    const following=history[i+1]??match;
    // The next snapshot can start a new game. In that case use the completed game's final score.
    const after=following?.game?.number===game.number?following.game.score:results.get(game.number);
    if(!after)continue;
    const winner=order.find(s=>after[s]===game.score[s]+1&&after[order.find(o=>o!==s)]===game.score[order.find(o=>o!==s)]);
    if(!winner)continue; // Incomplete/legacy history must not fabricate a point.
    const serve=getService(before);
    if(!serve)continue;
    rows.push({game:game.number,point:total(after),server:serve.serverName,serverTeam:serve.team,box:boxLetter(serve.box),hand:serve.hand,openingTurn:serve.openingTurn,winner,awayScore:after.away,homeScore:after.home});
  }
  return rows;
}

export function gameResults(match){
  const first=new Map();
  for(const p of match?.history??[])if(p.game&&!first.has(p.game.number))first.set(p.game.number,p.game);
  return (match?.results??[]).map(r=>{
    const game=first.get(r.number)??(match.game?.number===r.number?match.game:null);
    const wall=(s,right)=>{
      const left=game?.assignments?.[s]?.leftReceiver;
      return left===0||left===1?match.teams[s][right?1-left:left]:'';
    };
    return {game:r.number,awayScore:r.score.away,homeScore:r.score.home,winner:r.winner,awayRW:wall('away',true),awayLW:wall('away',false),homeRW:wall('home',true),homeLW:wall('home',false)};
  });
}

// Escape commas, quotes and line endings; neutralize spreadsheet formula input in names.
function csvCell(value){
  let s=String(value??'');
  if(typeof value==='string'&&(/^[\s\uFEFF]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s)))s="'"+s;
  return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;
}
export function toCsv(headers,rows){
  return '\uFEFF'+[headers,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n')+'\r\n';
}
const commonHeaders=['Match ID','Created at (UTC)','Completed at (UTC)','Archived at (UTC)','Match status','Away team','Home team'];
function common(e){
  return [e.id,e.createdAt,e.completedAt,e.date,e.match.status==='complete'?'Complete':'In progress',e.teamNames.away,e.teamNames.home];
}
export function buildExports(entries){
  const games=[],points=[];
  for(const e of entries){
    const prefix=common(e);
    const name=side=>e.teamNames[side]??'';
    for(const g of gameResults(e.match))games.push([...prefix,g.game,g.awayRW,g.awayLW,g.homeRW,g.homeLW,g.awayScore,g.homeScore,g.winner,name(g.winner)]);
    for(const p of pointHistory(e.match))points.push([...prefix,p.game,p.point,p.serverTeam,name(p.serverTeam),p.server,p.box,p.hand,p.openingTurn?'Yes':'No',p.winner,name(p.winner),p.awayScore,p.homeScore]);
  }
  return {
    games:{count:games.length,csv:toCsv([...commonHeaders,'Game','Away RW','Away LW','Home RW','Home LW','Away score','Home score','Winning side','Winning team'],games)},
    points:{count:points.length,csv:toCsv([...commonHeaders,'Game','Point','Serving side','Serving team','Server','Service box','Hand','Opening turn','Point winning side','Point winning team','Away score after','Home score after'],points)}
  };
}
