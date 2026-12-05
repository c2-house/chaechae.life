import { drawMascotOf, type DrawMascot } from '@/lib/tools/draw-mascots';
import type { Entrant } from '@/lib/tools/random';
import {
  advanceRobotBattle,
  createRobotBattle,
  fieldWidth,
  getBattleResult,
  ringClearance,
  ringCorners,
  robotHealth,
  type BattleResult,
  type BattleSetup,
  type Combatant,
} from '@/lib/tools/robot-battle';
import atlas from '@/public/images/tools/random-draw/atlas.json';
import {
  duelImpactHold,
  duelRevealDelay,
  layoutDuel,
  paintDuel,
  type DuelFrame,
} from './draw-robot-duel';

type Motion = 'attack' | 'defeat' | 'victory';
type SpriteClip = { frames: number; placement?: { size: number; top: number } };
type SpriteSet = {
  columns?: number;
  portrait?: string;
  attack: SpriteClip;
  defeat: SpriteClip;
  victory: SpriteClip & { durationMs: number };
};
export type ArenaSnapshot = {
  alive: number;
  dueling: boolean;
  latestExit?: { name: string; reason: NonNullable<Combatant['eliminated']>['reason'] };
  fighters: Map<number, Pick<Combatant, 'health' | 'eliminated'>>;
};

const spriteRows: Record<Motion, number> = { attack: 0, defeat: 1, victory: 2 };
const spriteSets: Record<DrawMascot, SpriteSet> = atlas.mascots;
const idleRow = 3;
const tick = 1000 / 60;
const celebrationTime = 2900;
const hitStopSurvivors = 8;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
const nameSegments = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : undefined;

function fitLabel(context: CanvasRenderingContext2D, name: string, maxWidth: number) {
  const fullWidth = context.measureText(name).width;
  if (fullWidth <= maxWidth) return { text: name, halfWidth: fullWidth / 2 + 6 };

  let prefix = '';
  for (const part of nameSegments?.segment(name) ?? name) {
    const next = prefix + (typeof part === 'string' ? part : part.segment);
    if (context.measureText(`${next}…`).width > maxWidth) break;
    prefix = next;
  }
  const text = `${prefix.trimEnd()}…`;
  return { text, halfWidth: context.measureText(text).width / 2 + 6 };
}

function mat(width: number, height: number, inset: number) {
  const path = new Path2D();
  for (const [index, [x, y]] of ringCorners.entries()) {
    const px = (inset + x * (1 - 2 * inset)) * width;
    const py = (inset + y * (1 - 2 * inset)) * height;
    if (index === 0) path.moveTo(px, py);
    else path.lineTo(px, py);
  }
  path.closePath();
  return path;
}

function paintMat(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  logo: HTMLImageElement,
  lastExchange: boolean,
) {
  const outside = mat(width, height, -0.028);
  context.fillStyle = '#ece7ff';
  context.fill(outside);
  context.lineWidth = 1.5;
  context.strokeStyle = '#cfc3ef';
  context.stroke(outside);

  const floor = mat(width, height, 0);
  context.fillStyle = '#fbf9ff';
  context.fill(floor);
  context.lineWidth = lastExchange ? 2.5 : 1.5;
  context.strokeStyle = lastExchange ? '#7760d7' : '#a99aea';
  context.stroke(floor);

  const ring = Math.min(width, height) * 0.27;
  context.beginPath();
  context.ellipse(width / 2, height / 2, ring, ring * 0.76, 0, 0, Math.PI * 2);
  context.lineWidth = 1;
  context.strokeStyle = '#d7d0ff';
  context.setLineDash([5, 6]);
  context.stroke();
  context.setLineDash([]);
  if (logo.complete && logo.naturalWidth) {
    const size = ring * 0.75;
    context.globalAlpha = 0.18;
    context.drawImage(logo, (width - size) / 2, (height - size) / 2, size, size);
    context.globalAlpha = 1;
  }
}

export function runArena(
  canvas: HTMLCanvasElement,
  floor: HTMLCanvasElement,
  entrants: Entrant[],
  setup: BattleSetup | undefined,
  onSnapshot: (snapshot: ArenaSnapshot) => void,
  onFinish: (result: BattleResult) => void,
) {
  const context = canvas.getContext('2d');
  const floorContext = floor.getContext('2d');
  const battle = setup && createRobotBattle(setup);
  const robots =
    battle?.robots ??
    (entrants.length
      ? createRobotBattle({
          entrants,
          winnerCount: entrants.length,
          seed: crypto.getRandomValues(new Uint32Array(1))[0],
        }).robots
      : []);
  const origins = new Map(robots.map(({ number, x, y }) => [number, { x, y }]));
  const labels = new Map<number, ReturnType<typeof fitLabel>>();
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const font = getComputedStyle(canvas).fontFamily;

  let width = 1;
  let height = 1;
  let size = 1;
  let frame = 0;
  let lastFrame: number | undefined;
  let accumulator = 0;
  let pauseUntil = 0;
  let finishWallAt: number | undefined;
  let revealDelay = 0;
  let announced = false;
  let clash: DuelFrame | undefined;
  let stopped = false;
  let floorLastExchange: boolean | undefined;

  const preload = (src: string, onLoad = requestPaint) => {
    const image = new window.Image();
    image.onload = onLoad;
    image.src = src;
    return image;
  };
  const usedMascots = new Set(entrants.map(({ number }) => drawMascotOf(number)));
  const sprites = new Map(
    [...usedMascots].map((mascot) => {
      const set = spriteSets[mascot];
      return [
        mascot,
        {
          sheet: preload(`/images/tools/random-draw/${mascot}.webp`),
          portrait: set.portrait ? preload(set.portrait) : undefined,
        },
      ] as const;
    }),
  );
  const logo = preload('/icons/logo-icon.svg', () => {
    floorLastExchange = undefined;
    requestPaint();
  });

  function requestPaint() {
    if (!stopped && !frame) frame = requestAnimationFrame(paint);
  }

  function resize() {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const density = Math.min(window.devicePixelRatio || 1, 2);
    width = bounds.width;
    height = bounds.height;
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context?.setTransform(density, 0, 0, density, 0, 0);
    if (floorContext) {
      floor.width = canvas.width;
      floor.height = canvas.height;
      floorContext.setTransform(density, 0, 0, density, 0, 0);
      floorLastExchange = undefined;
    }
    size = Math.min(
      106,
      width * 0.23,
      height * 0.23,
      Math.sqrt((width * height) / Math.max(entrants.length, 3)) * 0.44,
    );
    labels.clear();
    requestPaint();
  }

  function positionOf(robot: Combatant) {
    const pose = clash?.poses.find(({ number }) => number === robot.number);
    if (pose) return pose;
    const point = media.matches ? origins.get(robot.number) ?? robot : robot;
    return {
      x: (point.x / fieldWidth) * width,
      y: point.y * height,
      facing: robot.facing,
      attack: undefined,
    };
  }

  function drawLabels(ordered: Combatant[], victory: boolean) {
    if (!context) return;
    const fontSize = clamp(size * 0.19, 10, 15);
    const labelHeight = fontSize + 6;
    const maxTextWidth = Math.min(width * 0.34, 135);
    const gap = 2;
    const occupied: { x: number; y: number; halfWidth: number }[] = [];
    context.font = `750 ${fontSize}px ${font}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    for (const robot of ordered) {
      if (!robot.health) continue;
      const anchor = positionOf(robot);
      const label = labels.get(robot.number) ?? fitLabel(context, robot.name, maxTextWidth);
      labels.set(robot.number, label);
      const { text, halfWidth } = label;
      const y = anchor.y + gap + labelHeight / 2;
      const minX = halfWidth + gap;
      const maxX = width - minX;
      const center = clamp(anchor.x, minX, maxX);
      const neighbors = occupied.filter((other) => Math.abs(y - other.y) < labelHeight + gap);
      const x =
        [
          center,
          ...neighbors.flatMap((other) => {
            const separation = halfWidth + other.halfWidth + gap;
            return [other.x - separation, other.x + separation];
          }),
        ]
          .filter((candidate) => candidate >= minX && candidate <= maxX)
          .sort((a, b) => Math.abs(center - a) - Math.abs(center - b))
          .find((candidate) =>
            neighbors.every(
              (other) => Math.abs(candidate - other.x) >= halfWidth + other.halfWidth + gap - 0.01,
            ),
          ) ?? center;
      if (ordered.length <= 32) occupied.push({ x, y, halfWidth });
      context.fillStyle = victory ? '#523bd1' : '#302454';
      if (Math.abs(anchor.x - x) > halfWidth) {
        context.strokeStyle = context.fillStyle;
        context.lineWidth = 1;
        context.beginPath();
        context.moveTo(anchor.x, anchor.y + 1);
        context.lineTo(x, y);
        context.stroke();
      }
      context.beginPath();
      context.roundRect(x - halfWidth, y - labelHeight / 2, halfWidth * 2, labelHeight, 5);
      context.fill();
      context.fillStyle = '#fff';
      context.fillText(text, x, y);
    }
  }

  function drawRobot(robot: Combatant, time: number, victory: number | undefined) {
    if (!context) return;
    const reduced = media.matches;
    const postImpact =
      clash?.sinceDecision === undefined
        ? victory ?? 0
        : Math.max(0, clash.sinceDecision - duelImpactHold);
    const displayTime = time + postImpact;
    const taken = displayTime - robot.hitAt;
    const down = displayTime - (robot.eliminated?.at ?? Infinity);
    if (!robot.health && (down > 850 || reduced)) return;

    const swing = robot.swing;
    const windup = swing && !swing.resolved;
    const { x, y, facing, attack } = positionOf(robot);
    const motion: Motion | undefined = reduced
      ? undefined
      : !robot.health
        ? 'defeat'
        : victory !== undefined
          ? 'victory'
          : swing || attack !== undefined
            ? 'attack'
            : undefined;
    const mascot = drawMascotOf(robot.number);
    const walk = battle && !motion && !reduced && robot.proneUntil <= time;
    const bob = walk ? Math.abs(Math.sin(time / 120 + robot.number)) * size * 0.03 : 0;
    const nearEdge =
      attack === undefined && robot.health === 1 && ringClearance(robot.x, robot.y) < 0.16;
    const assets = sprites.get(mascot);

    context.save();
    context.globalAlpha = robot.health ? 1 : clamp((850 - down) / 450, 0, 1);
    context.fillStyle = '#32246426';
    context.beginPath();
    context.ellipse(x, y, size * 0.24, size * 0.064, 0, 0, Math.PI * 2);
    context.fill();

    if (robot.health && victory === undefined && (nearEdge || windup)) {
      context.strokeStyle = nearEdge ? '#aa2f57' : '#7251ca';
      context.lineWidth = nearEdge ? 2.5 : 1.7;
      context.beginPath();
      context.ellipse(x, y, size * 0.32, size * 0.09, 0, 0, Math.PI * 2);
      if (windup && !nearEdge) context.setLineDash([3, 3]);
      context.stroke();
      context.setLineDash([]);
    }

    if (!reduced && time - robot.dodgedAt < 180 && robot.health) {
      context.strokeStyle = '#9e91d5';
      context.lineWidth = 1.5;
      const trailX = (robot.vx / fieldWidth) * width * 0.09;
      const trailY = robot.vy * height * 0.09;
      for (const offset of [0.17, 0.35, 0.54]) {
        context.beginPath();
        context.moveTo(x - trailX * 0.55, y - trailY * 0.55 - size * offset);
        context.lineTo(x - trailX, y - trailY - size * offset);
        context.stroke();
      }
    }

    context.translate(x, y - bob);
    context.scale(reduced ? 1 : facing, 1);
    if (!reduced && robot.health && taken < 140)
      context.scale(1 + 0.13 * (1 - taken / 140), 1 - 0.09 * (1 - taken / 140));

    const art = assets?.sheet;
    if (art?.complete && art.naturalWidth && (motion || !assets?.portrait)) {
      const set = spriteSets[mascot];
      const clip = motion ? set[motion] : undefined;
      const count = clip?.frames ?? 1;
      let progress = 0;
      if (motion === 'defeat') progress = down / 560;
      else if (victory !== undefined) {
        const duration = set.victory.durationMs;
        progress = victory >= duration * 2 ? 1 : (victory % duration) / duration;
      } else if (attack !== undefined) progress = attack;
      else if (swing) {
        progress =
          time < swing.strike
            ? (0.57 * (time - swing.start)) / (swing.strike - swing.start)
            : 0.57 + (0.43 * (time - swing.strike)) / 240;
      }
      const cell = art.naturalWidth / (set.columns ?? atlas.columns);
      const placement = clip?.placement;
      const drawSize = size * (placement?.size ?? 1.28);
      context.drawImage(
        art,
        Math.min(count - 1, Math.floor(clamp(progress, 0, 1) * count)) * cell,
        (motion ? spriteRows[motion] : idleRow) * cell,
        cell,
        cell,
        -drawSize / 2,
        size * (placement?.top ?? -1.04),
        drawSize,
        drawSize,
      );
    } else {
      const image = assets?.portrait;
      if (image?.complete && image.naturalWidth)
        context.drawImage(image, -size / 2, -size * 0.88, size, size);
    }
    context.restore();

    if (!reduced && attack === undefined && taken < 240) {
      const angle = Math.PI / 4 + robot.number;
      context.strokeStyle = '#b65199';
      context.lineWidth = 2;
      context.globalAlpha = (240 - taken) / 240;
      for (let index = 0; index < 5; index++) {
        const theta = angle + (index * Math.PI * 2) / 5;
        const originX = x - robot.facing * size * 0.19;
        const originY = y - size * 0.44;
        const reach = size * 0.08 + taken * 0.052;
        context.beginPath();
        context.moveTo(originX + Math.cos(theta) * reach, originY + Math.sin(theta) * reach);
        context.lineTo(
          originX + Math.cos(theta) * (reach + 7),
          originY + Math.sin(theta) * (reach + 7),
        );
        context.stroke();
      }
      context.globalAlpha = 1;
    }

    if (robot.health && battle && victory === undefined) {
      const segment = Math.max(4, size * 0.105);
      const gap = 2;
      const meter = robotHealth * (segment + gap) - gap;
      for (let index = 0; index < robotHealth; index++) {
        context.fillStyle =
          index >= robot.health ? '#cec4df' : robot.health === 1 ? '#aa2f57' : '#6651ff';
        context.beginPath();
        context.roundRect(
          x - meter / 2 + index * (segment + gap),
          Math.max(4, y - size * 0.84 - 4),
          segment,
          4,
          2,
        );
        context.fill();
      }
    }
  }

  function publishSnapshot() {
    if (!battle) return;
    const fighters: ArenaSnapshot['fighters'] = new Map();
    for (const robot of robots)
      fighters.set(robot.number, { health: robot.health, eliminated: robot.eliminated });
    const latest = battle.eliminations.at(-1);
    const latestExit = latest?.eliminated && {
      name: latest.name,
      reason: latest.eliminated.reason,
    };
    onSnapshot({
      alive: battle.alive,
      dueling: Boolean(battle.duel && !announced),
      fighters,
      latestExit,
    });
  }

  function paint(now: number) {
    frame = 0;
    const delta = lastFrame === undefined ? tick : Math.min(64, now - lastFrame);
    lastFrame = now;

    if (battle && battle.finishedAt === undefined && now >= pauseUntil) {
      const { alive, lastHit, duel } = battle;
      accumulator += delta;
      while (accumulator >= tick && battle.finishedAt === undefined) {
        advanceRobotBattle(battle, tick);
        accumulator -= tick;
        if (!media.matches && battle.alive <= hitStopSurvivors && battle.lastHit !== lastHit) {
          pauseUntil = now + (battle.alive <= battle.winnerCount + 1 ? 85 : 48);
          accumulator = 0;
        }
      }
      if (battle.finishedAt !== undefined) {
        finishWallAt = now;
        revealDelay = battle.duel && !media.matches ? duelRevealDelay : 0;
      } else if (alive !== battle.alive || lastHit !== battle.lastHit || duel !== battle.duel) {
        publishSnapshot();
      }
    }

    const sinceFinish = finishWallAt === undefined ? undefined : now - finishWallAt;
    if (battle && !announced && sinceFinish !== undefined && sinceFinish >= revealDelay) {
      announced = true;
      publishSnapshot();
      onFinish(getBattleResult(battle));
    }

    const victory = announced && sinceFinish !== undefined ? sinceFinish - revealDelay : undefined;
    if (context) {
      clash =
        battle?.duel && !media.matches
          ? layoutDuel(battle.duel, battle.time, sinceFinish, width, height, size)
          : undefined;
      const finalExchange = Boolean(
        battle && victory === undefined && (battle.duel || battle.alive === battle.winnerCount + 1),
      );
      context.clearRect(0, 0, width, height);
      if (!floorContext) {
        paintMat(context, width, height, logo, finalExchange);
      } else if (floorLastExchange !== finalExchange) {
        floorContext.clearRect(0, 0, width, height);
        paintMat(floorContext, width, height, logo, finalExchange);
        floorLastExchange = finalExchange;
      }
      const ordered = media.matches ? robots : robots.slice().sort((a, b) => a.y - b.y);
      for (const robot of ordered) drawRobot(robot, battle?.time ?? 0, victory);
      if (clash) paintDuel(context, clash, size);
      drawLabels(ordered, victory !== undefined);
    }
    if (battle && (victory === undefined || (!media.matches && victory < celebrationTime)))
      requestPaint();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  void document.fonts.ready.then(() => {
    labels.clear();
    requestPaint();
  });
  media.addEventListener('change', requestPaint);
  resize();
  return () => {
    stopped = true;
    observer.disconnect();
    media.removeEventListener('change', requestPaint);
    cancelAnimationFrame(frame);
  };
}
