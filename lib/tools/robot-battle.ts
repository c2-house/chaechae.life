import type { Entrant } from './random';

export const robotHealth = 3;
export const fieldWidth = 1.65;
export const ringCorners = [
  [0.2, 0.11],
  [0.8, 0.11],
  [0.92, 0.31],
  [0.92, 0.7],
  [0.8, 0.89],
  [0.2, 0.89],
  [0.08, 0.7],
  [0.08, 0.31],
] as const;

export type BattleSetup = { entrants: Entrant[]; winnerCount: number; seed: number };
export type BattleResult = { winners: Entrant[]; order: Entrant[] };
type Swing = { start: number; strike: number; target: number; resolved: boolean };
export type Combatant = Entrant & {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  strafe: number;
  health: number;
  hitAt: number;
  dodgedAt: number;
  proneUntil: number;
  target?: number;
  retargetAt: number;
  attackAt: number;
  swing?: Swing;
  dodge?: { at: number; attacker: number; side: number };
  eliminated?: { at: number; reason: 'ring-out' | 'stamina' };
};

export type Duel = {
  fighters: [Combatant, Combatant];
  startedAt: number;
  decidesAt: number;
};

export type RobotBattle = {
  robots: Combatant[];
  byNumber: Map<number, Combatant>;
  eliminations: Combatant[];
  winnerCount: number;
  alive: number;
  time: number;
  lastHit: number;
  randomState: number;
  duel?: Duel;
  finishedAt?: number;
};

const duelDistance = 0.13;
const spawnClearance = 0.12;
const spawnAttempts = 32;
const edges = ringCorners.map(([x, y], index) => {
  const [endX, endY] = ringCorners[(index + 1) % ringCorners.length];
  const dx = (endX - x) * fieldWidth;
  const dy = endY - y;
  const length = Math.hypot(dx, dy);
  return { x: x * fieldWidth, y, nx: -dy / length, ny: dx / length };
});

function fromEdge(x: number, y: number, edge: (typeof edges)[number]) {
  return (x - edge.x) * edge.nx + (y - edge.y) * edge.ny;
}

export function ringClearance(x: number, y: number) {
  let clearance = Infinity;
  for (const edge of edges) clearance = Math.min(clearance, fromEdge(x, y, edge));
  return clearance;
}

function contain(robot: Combatant, margin: number) {
  for (const edge of edges) {
    const distance = fromEdge(robot.x, robot.y, edge);
    if (distance >= margin) continue;
    robot.x += edge.nx * (margin - distance);
    robot.y += edge.ny * (margin - distance);
    const outward = robot.vx * edge.nx + robot.vy * edge.ny;
    if (outward < 0) {
      robot.vx -= outward * edge.nx;
      robot.vy -= outward * edge.ny;
    }
  }
}

function nextRandom(state: RobotBattle) {
  state.randomState = (state.randomState + 0x6d2b79f5) >>> 0;
  let value = state.randomState;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

function spawnPosition(state: RobotBattle, separation: number) {
  let best: { x: number; y: number; distance: number } | undefined;
  for (let attempt = 0; attempt < spawnAttempts; attempt++) {
    let x: number;
    let y: number;
    do {
      x = fieldWidth * nextRandom(state);
      y = nextRandom(state);
    } while (ringClearance(x, y) < spawnClearance);

    let distance = Infinity;
    for (const robot of state.robots)
      distance = Math.min(distance, (x - robot.x) ** 2 + (y - robot.y) ** 2);
    if (distance >= separation ** 2) return { x, y };
    if (!best || distance > best.distance) best = { x, y, distance };
  }
  return { x: best!.x, y: best!.y };
}

export function createRobotBattle({ entrants, winnerCount, seed }: BattleSetup): RobotBattle {
  if (!Number.isInteger(winnerCount) || winnerCount < 1 || winnerCount > entrants.length)
    throw new RangeError('Invalid winner count');
  const state: RobotBattle = {
    robots: [],
    byNumber: new Map(),
    eliminations: [],
    winnerCount,
    alive: entrants.length,
    time: 0,
    lastHit: 0,
    randomState: seed,
  };
  const seating = [...entrants];
  for (let index = seating.length - 1; index > 0; index--) {
    const swap = Math.floor(nextRandom(state) * (index + 1));
    [seating[index], seating[swap]] = [seating[swap], seating[index]];
  }

  const separation = Math.min(0.28, 0.78 / Math.sqrt(entrants.length));
  for (const [index, entrant] of seating.entries()) {
    const position = spawnPosition(state, separation);
    state.robots.push({
      ...entrant,
      ...position,
      vx: 0,
      vy: 0,
      facing: index % 2 ? -1 : 1,
      strafe: index % 2 ? 1 : -1,
      health: robotHealth,
      hitAt: -Infinity,
      dodgedAt: -Infinity,
      proneUntil: 0,
      retargetAt: 0,
      attackAt: 1750 + nextRandom(state) * 1350,
    });
  }
  state.byNumber = new Map(state.robots.map((robot) => [robot.number, robot]));
  return state;
}

function eliminate(state: RobotBattle, robot: Combatant, reason: 'ring-out' | 'stamina') {
  robot.health = 0;
  robot.eliminated = { at: state.time, reason };
  state.eliminations.push(robot);
  state.alive -= 1;
  if (state.alive === state.winnerCount) state.finishedAt = state.time;
}

export function getBattleResult(state: RobotBattle): BattleResult {
  const toEntrant = ({ number, name }: Combatant): Entrant => ({ number, name });
  const winners = state.robots
    .filter(({ health }) => health > 0)
    .map(toEntrant)
    .sort((a, b) => a.number - b.number);
  return { winners, order: [...winners, ...state.eliminations.map(toEntrant).reverse()] };
}

function advanceDuel(state: RobotBattle) {
  if (state.duel) {
    if (state.time >= state.duel.decidesAt) {
      const loser = state.duel.fighters[nextRandom(state) < 0.5 ? 0 : 1];
      loser.hitAt = state.time;
      eliminate(state, loser, 'stamina');
    }
    return true;
  }

  const [first, second] = state.robots.filter((robot) => robot.health > 0);
  if (
    first.proneUntil > state.time ||
    second.proneUntil > state.time ||
    Math.hypot(first.x - second.x, first.y - second.y) > duelDistance
  )
    return false;

  state.duel = {
    fighters: first.x <= second.x ? [first, second] : [second, first],
    startedAt: state.time,
    decidesAt: state.time + 2800 + nextRandom(state) * 1550,
  };
  return true;
}

function targetFor(state: RobotBattle, robot: Combatant) {
  const current = robot.target === undefined ? undefined : state.byNumber.get(robot.target);
  if (current?.health && state.time < robot.retargetAt) return current;

  let best: Combatant | undefined;
  let score = Infinity;
  for (const other of state.robots) {
    if (other === robot || !other.health) continue;
    const distance = Math.hypot(other.x - robot.x, other.y - robot.y) + nextRandom(state) * 0.08;
    if (distance < score) {
      best = other;
      score = distance;
    }
  }
  if (best?.number !== robot.target) robot.strafe = nextRandom(state) < 0.5 ? -1 : 1;
  robot.target = best?.number;
  robot.retargetAt = state.time + 260 + nextRandom(state) * 420;
  return best;
}

function landSwing(state: RobotBattle, robot: Combatant, swing: Swing) {
  swing.resolved = true;
  const target = state.byNumber.get(swing.target);
  if (!target?.health || robot.proneUntil > state.time) return;

  const dx = target.x - robot.x;
  const dy = target.y - robot.y;
  const distance = Math.hypot(dx, dy);
  if (distance > 0.15) return;

  target.health -= 1;
  target.hitAt = state.time;
  state.lastHit = state.time;
  if (target.health === 0) {
    eliminate(state, target, 'stamina');
    return;
  }

  const push = 0.85 + nextRandom(state) * 0.54;
  target.vx = distance > 0.001 ? (dx / distance) * push : robot.facing * push;
  target.vy = distance > 0.001 ? (dy / distance) * push : 0;
  target.proneUntil = state.time + 360;
  target.attackAt = Math.max(target.attackAt, target.proneUntil + 120);
  target.dodge = undefined;
  if (target.swing && !target.swing.resolved) target.swing.resolved = true;
}

function engage(state: RobotBattle, robot: Combatant, dt: number) {
  const time = state.time;
  if (state.alive === 2 && state.winnerCount === 1) {
    robot.swing = undefined;
    robot.dodge = undefined;
    if (robot.proneUntil > time) return;
    const other = targetFor(state, robot);
    if (!other) return;
    const dx = other.x - robot.x;
    const dy = other.y - robot.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= duelDistance) return;
    const step = Math.min(distance - duelDistance * 0.8, dt * 0.36);
    robot.x += (dx / distance) * step;
    robot.y += (dy / distance) * step;
    if (Math.abs(dx) > 0.013) robot.facing = Math.sign(dx);
    return;
  }

  if (robot.dodge && time >= robot.dodge.at && !robot.swing) {
    const { attacker, side } = robot.dodge;
    const opponent = state.byNumber.get(attacker);
    if (opponent?.health) {
      const angle = Math.atan2(robot.y - opponent.y, robot.x - opponent.x) + side * Math.PI * 0.36;
      robot.vx += Math.cos(angle) * 0.62;
      robot.vy += Math.sin(angle) * 0.62;
      robot.dodgedAt = time;
    }
    robot.dodge = undefined;
  }

  const swing = robot.swing;
  if (swing) {
    if (!swing.resolved && time >= swing.strike) landSwing(state, robot, swing);
    if (time >= swing.strike + 240) robot.swing = undefined;
    if (swing.resolved || robot.proneUntil > time) return;
  }
  if (robot.proneUntil > time) return;

  const opponent = swing ? state.byNumber.get(swing.target) : targetFor(state, robot);
  if (!opponent?.health) return;
  const dx = opponent.x - robot.x;
  const dy = opponent.y - robot.y;
  const distance = Math.hypot(dx, dy);
  robot.facing = Math.abs(dx) > 0.013 ? Math.sign(dx) : robot.facing;

  const pressure = Math.min(1, (time - state.lastHit) / 4000);
  if (!swing && !robot.dodge && time >= robot.attackAt && distance < 0.18) {
    const finalExchange = state.alive === state.winnerCount + 1;
    const strike = time + (finalExchange ? 510 : 355) + nextRandom(state) * 190;
    robot.swing = { start: time, strike, target: opponent.number, resolved: false };
    robot.attackAt = strike + 925 + nextRandom(state) * 720;
    if (
      !opponent.swing &&
      !opponent.dodge &&
      opponent.proneUntil <= time &&
      nextRandom(state) < 0.31 - pressure * 0.22
    ) {
      opponent.dodge = {
        at: time + (strike - time) * 0.46,
        attacker: robot.number,
        side: nextRandom(state) < 0.5 ? -1 : 1,
      };
    }
    return;
  }

  if (distance < 0.001 || (swing && swing.strike - time > 150)) return;
  const speed = swing ? 0.61 : 0.19 + pressure * 0.12;
  const step = speed * dt;
  const movement = Math.max(-step, Math.min(distance - 0.073, step));
  const sidestep = !swing && distance < 0.24 ? robot.strafe * 0.105 * dt : 0;
  robot.x += (dx * movement - dy * sidestep) / distance;
  robot.y += (dy * movement + dx * sidestep) / distance;
}

export function advanceRobotBattle(state: RobotBattle, milliseconds: number) {
  if (state.finishedAt !== undefined) return;
  state.time += milliseconds;
  if (state.alive === state.winnerCount) {
    state.finishedAt = state.time;
    return;
  }

  if (state.alive === 2 && state.winnerCount === 1 && advanceDuel(state)) return;

  const dt = milliseconds / 1000;
  const damping = Math.exp(-dt * 4.7);
  for (const robot of state.robots) {
    if (!robot.health) continue;
    robot.x += robot.vx * dt;
    robot.y += robot.vy * dt;
    robot.vx *= damping;
    robot.vy *= damping;

    if (robot.health === 1 && robot.proneUntil > state.time) {
      if (ringClearance(robot.x, robot.y) < -0.016) eliminate(state, robot, 'ring-out');
    } else {
      contain(robot, 0.035);
      engage(state, robot, dt);
      contain(robot, 0.035);
    }
    if (state.finishedAt !== undefined) return;
  }
}
