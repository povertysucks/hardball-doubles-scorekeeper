// Pure, serializable scorekeeper state. No DOM, storage, or dependencies.
const SIDES = ['home', 'away'];
const other = side => side === 'home' ? 'away' : 'home';
const opposite = box => box === 'left' ? 'right' : 'left';
const copy = value => structuredClone(value);
const require = (condition, message) => { if (!condition) throw new Error(message); };
const validSide = side => SIDES.includes(side);
const validBox = box => ['left', 'right'].includes(box);
const validPlayer = index => index === 0 || index === 1;

function snapshot(state) {
  const { history, ...rest } = state;
  return copy(rest);
}

export function createMatch(teams) {
  for (const side of SIDES) {
    require(Array.isArray(teams?.[side]) && teams[side].length === 2 &&
      teams[side].every(name => typeof name === 'string' && name.trim()),
      'Each team must have two named players');
  }
  return {
    teams: Object.fromEntries(SIDES.map(side => [side, teams[side].map(name => name.trim())])),
    status: 'setup', game: null, results: [], gamesWon: { home: 0, away: 0 },
    winner: null, history: []
  };
}

// Player indices (0/1) are local to each fixed partnership.
export function gameDefaults(state, openingTeam = state.results.at(-1)?.winner ?? null) {
  require(state.status === 'setup' || state.status === 'betweenGames', 'Game setup is unavailable');
  require(openingTeam === null || validSide(openingTeam), 'Invalid opening team');
  const previous = state.game?.assignments;
  const assignments = previous ? copy(previous) : {
    home: { firstServer: 0, leftReceiver: 0 },
    away: { firstServer: 0, leftReceiver: 0 }
  };
  if (previous && openingTeam !== null) {
    assignments[openingTeam].firstServer = 1 - previous[openingTeam].leftReceiver;
  }
  return { openingTeam, assignments, box: null };
}

export function startGame(state, { openingTeam, assignments, box }) {
  require(state.status === 'setup' || state.status === 'betweenGames', 'Game cannot start now');
  require(validSide(openingTeam) && validBox(box), 'Choose opening team and service box');
  for (const side of SIDES) {
    require(validPlayer(assignments?.[side]?.firstServer) &&
      validPlayer(assignments?.[side]?.leftReceiver), 'Choose valid player assignments');
  }
  return {
    ...state, status: 'playing',
    game: {
      number: state.results.length + 1, score: { home: 0, away: 0 },
      assignments: copy(assignments), openingTeam,
      service: { team: openingTeam, hand: 1, box, openingTurn: true }
    }
  };
}

export function getService(state) {
  if (state.status !== 'playing') return null;
  const { assignments, service } = state.game;
  const { team, hand, box } = service;
  const server = hand === 1 ? assignments[team].firstServer : 1 - assignments[team].firstServer;
  const receivingTeam = other(team);
  const receivingBox = box === null ? null : opposite(box);
  const receiver = receivingBox === null ? null :
    receivingBox === 'left' ? assignments[receivingTeam].leftReceiver : 1 - assignments[receivingTeam].leftReceiver;
  return {
    ...service, server, serverName: state.teams[team][server], receivingTeam,
    receivingBox, receiver, receiverName: receiver === null ? null : state.teams[receivingTeam][receiver]
  };
}

export function setServiceBox(state, box) {
  require(state.status === 'playing' && validBox(box), 'Choose a valid service box during play');
  const game = copy(state.game);
  game.service.box = box;
  return { ...state, game };
}

// Standard correction preserves the opening exception only if compatible.
// An explicit openingTurn may be supplied for unusual referee corrections.
export function correctService(state, { team, server, box, openingTurn }) {
  require(state.status === 'playing', 'Service can only be corrected during play');
  require(validSide(team) && validPlayer(server) && validBox(box), 'Choose valid server and box');
  const game = copy(state.game);
  const hand = server === game.assignments[team].firstServer ? 1 : 2;
  const compatible = team === game.openingTeam && hand === 1;
  require(openingTurn === undefined || typeof openingTurn === 'boolean', 'Invalid opening-turn flag');
  require(openingTurn !== true || compatible, 'Opening service requires opening team first hand');
  game.service = { team, hand, box, openingTurn: openingTurn ?? (game.service.openingTurn && compatible) };
  return { ...state, game };
}

// The simplified scorer does not ask for the receiving team's designated first server.
// Correct an unplayed opening service or the first incoming service without losing first-hand status.
export function correctServiceBeforeRally(state, { team, server, box }) {
  require(state.status === 'playing', 'Service can only be corrected during play');
  require(validSide(team) && validPlayer(server) && validBox(box), 'Choose valid server and box');
  const game = copy(state.game);
  if (game.score.home === 0 && game.score.away === 0) {
    const previousOpening = game.openingTeam;
    game.openingTeam = team;
    if (previousOpening !== team) {
      game.assignments[previousOpening].firstServer = 1 - game.assignments[previousOpening].leftReceiver;
    }
    game.assignments[team].firstServer = server;
    game.service = { team, hand: 1, box, openingTurn: true };
    return { ...state, game };
  }
  const previous = state.history.at(-1);
  const prior = previous?.game;
  const firstIncoming = game.openingTeam !== team && game.service.team === team &&
    prior?.number === game.number && prior.service?.openingTurn && prior.service.team !== team &&
    game.score[team] === prior.score[team] + 1;
  if (firstIncoming) {
    game.assignments[team].firstServer = server;
    game.service = { team, hand: 1, box, openingTurn: false };
    return { ...state, game };
  }
  return correctService(state, { team, server, box });
}

export function recordPoint(state, winner) {
  require(state.status === 'playing', 'No game in progress');
  require(validSide(winner), 'Invalid point winner');
  require(state.game.service.box !== null, 'Choose the service box before recording a point');
  const game = copy(state.game);
  const history = [...state.history, snapshot(state)];
  game.score[winner]++;
  if (game.score[winner] === 15) {
    const result = { number: game.number, score: copy(game.score), winner };
    const gamesWon = { ...state.gamesWon, [winner]: state.gamesWon[winner] + 1 };
    const complete = gamesWon[winner] === 3;
    game.service = null;
    return { ...state, history, game, results: [...state.results, result], gamesWon,
      status: complete ? 'complete' : 'betweenGames', winner: complete ? winner : null };
  }
  const service = game.service;
  if (winner === service.team) {
    service.box = opposite(service.box);
  } else if (service.hand === 1 && !service.openingTurn) {
    service.hand = 2;
    service.box = opposite(service.box);
  } else {
    game.service = { team: winner, hand: 1, box: null, openingTurn: false };
  }
  return { ...state, game, history };
}

export function recordLet(state) {
  require(state.status === 'playing' && state.game.service.box !== null, 'No serve ready');
  return state;
}

export function undoPoint(state) {
  if (state.history.length === 0) return state;
  return { ...copy(state.history.at(-1)), history: state.history.slice(0, -1) };
}
