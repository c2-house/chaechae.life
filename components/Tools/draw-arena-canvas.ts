import {
  battleDuration,
  robotHealth,
  type DrawBattle,
  type Entrant,
  type Strike,
} from '@/lib/tools/random';
import atlas from '@/public/images/tools/random-draw/atlas.json';

type Mascot = keyof typeof atlas.mascots;
type Point = { x: number; y: number };
type Robot = Point & {
  number: number;
  angle: number;
  facing: number;
  health: number;
  hitAt: number;
  eliminatedAt: number;
  pushX: number;
  pushY: number;
  swing?: { at: number; target: Robot };
};

type Playback = { battle: DrawBattle; startedAt: number };
type Motion = 'attack' | 'defeat' | 'victory';
const spriteRows: Record<Motion, number> = { attack: 0, defeat: 1, victory: 2 };
const chargeTime = 560;
const settleTime = 240;
const edge = 0.14;

const mascotOf = (number: number): Mascot => (number % 2 ? 'eko' : 'mingke');
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

function spawn(entrants: Entrant[]): Robot[] {
  return entrants.map(({ number }, index) => {
    const angle = index * Math.PI * (3 - Math.sqrt(5));
    const radius =
      entrants.length === 1 ? 0 : 0.28 * Math.sqrt((index + 2) / (entrants.length + 1));
    return {
      number,
      x: 0.5 + Math.cos(angle) * radius * 1.18,
      y: 0.54 + Math.sin(angle) * radius,
      angle: angle + Math.PI / 2,
      facing: index % 2 ? -1 : 1,
      health: robotHealth,
      hitAt: -Infinity,
      eliminatedAt: Infinity,
      pushX: 0,
      pushY: 0,
    };
  });
}

function mat(context: CanvasRenderingContext2D, width: number, height: number, inset: number) {
  const path = new Path2D();
  const edgePoints = [
    [0.19, 0.08],
    [0.81, 0.08],
    [0.95, 0.29],
    [0.95, 0.72],
    [0.81, 0.92],
    [0.19, 0.92],
    [0.05, 0.72],
    [0.05, 0.29],
  ];
  for (const [index, [x, y]] of edgePoints.entries()) {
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
) {
  const outside = mat(context, width, height, 0);
  context.fillStyle = '#ece7ff';
  context.fill(outside);
  context.lineWidth = 1.5;
  context.strokeStyle = '#bcaeea';
  context.stroke(outside);

  const floor = mat(context, width, height, 0.032);
  context.fillStyle = '#fbf9ff';
  context.fill(floor);
  context.strokeStyle = '#d7d0ff';
  context.stroke(floor);

  const ring = Math.min(width, height) * 0.27;
  context.beginPath();
  context.ellipse(width / 2, height / 2, ring, ring * 0.76, 0, 0, Math.PI * 2);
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

export function runArena(canvas: HTMLCanvasElement, entrants: Entrant[], playback?: Playback) {
  const context = canvas.getContext('2d');
  if (!context) return;

  const robots = spawn(entrants);
  const byNumber = new Map(robots.map((robot) => [robot.number, robot]));
  const strikes = playback?.battle.strikes ?? [];
  const losingTime = new Map(
    strikes.filter(({ health }) => health === 0).map(({ target, at }) => [target, at]),
  );
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  const font = getComputedStyle(canvas).fontFamily;
  const preload = (src: string) => {
    const image = new window.Image();
    image.onload = requestPaint;
    image.src = src;
    return image;
  };
  const portraits = {
    eko: preload('/images/avatar/eko-1.png'),
    mingke: preload('/images/avatar/mingke-1.png'),
  };
  const textures = {
    eko: preload('/images/tools/random-draw/eko.webp'),
    mingke: preload('/images/tools/random-draw/mingke.webp'),
  };
  const logo = preload('/icons/logo-icon.svg');

  let width = 1;
  let height = 1;
  let size = 1;
  let frame = 0;
  let lastTime = 0;
  let prepared = 0;
  let resolved = 0;
  let stopped = false;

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
    size = Math.min(
      117,
      width * 0.25,
      height * 0.28,
      Math.sqrt((width * height) / Math.max(entrants.length, 3)) * 0.49,
    );
    requestPaint();
  }

  function approach(strike: Strike) {
    const target = byNumber.get(strike.target);
    if (!target?.health || media.matches) return;

    let attacker: Robot | undefined;
    let nearest = Infinity;
    for (const robot of robots) {
      if (
        robot === target ||
        !robot.health ||
        (losingTime.get(robot.number) ?? Infinity) <= strike.at
      )
        continue;
      if (robot.swing && Math.abs(robot.swing.at - strike.at) < chargeTime) continue;
      const distance = Math.hypot((robot.x - target.x) * width, (robot.y - target.y) * height);
      if (distance < nearest) {
        attacker = robot;
        nearest = distance;
      }
    }
    if (!attacker) return;

    attacker.swing = { at: strike.at, target };
    if (!target.swing || target.swing.at + settleTime < strike.at - chargeTime) {
      target.swing = { at: strike.at, target: attacker };
    }
  }

  function impact(strike: Strike) {
    const target = byNumber.get(strike.target);
    if (!target) return;
    target.health = strike.health;
    target.hitAt = strike.at;
    target.pushX = target.facing * -size * 0.14;
    target.pushY = -size * 0.04;
    if (!target.health) target.eliminatedAt = strike.at;
  }

  function walk(robot: Robot, time: number, delta: number) {
    if (!robot.health) return;

    const swing = robot.swing;
    const speed = Math.min(width, height) * 0.135;
    if (swing && time < swing.at && swing.target.health) {
      const dx = (swing.target.x - robot.x) * width;
      const dy = (swing.target.y - robot.y) * height;
      const distance = Math.hypot(dx, dy);
      const step =
        Math.max(0, distance - size * 0.65) * Math.min(1, delta / Math.max(40, swing.at - time));
      if (distance > 1) {
        robot.x += ((dx / distance) * step) / width;
        robot.y += ((dy / distance) * step) / height;
      }
      if (Math.abs(dx) > 2) robot.facing = Math.sign(dx);
    } else if (!swing || time > swing.at + settleTime) {
      robot.angle += (Math.sin(time / 700 + robot.number * 2.1) * delta) / 300;
      const vx = Math.cos(robot.angle);
      const vy = Math.sin(robot.angle);
      robot.x += (vx * speed * delta) / width / 1000;
      robot.y += (vy * speed * delta) / height / 1000;
      if (Math.abs(vx) > 0.28) robot.facing = Math.sign(vx);
      if ((robot.x < edge && vx < 0) || (robot.x > 1 - edge && vx > 0))
        robot.angle = Math.PI - robot.angle;
      if ((robot.y < 0.24 && vy < 0) || (robot.y > 0.84 && vy > 0)) robot.angle = -robot.angle;
    }
    robot.x = clamp(robot.x, edge, 1 - edge);
    robot.y = clamp(robot.y, 0.24, 0.84);
  }

  function separateRobots() {
    const active = robots.filter(({ health }) => health > 0);
    if (active.length > 32) return;

    for (let index = 0; index < active.length; index++) {
      const robot = active[index];
      for (let next = index + 1; next < active.length; next++) {
        const other = active[next];
        const dx = (robot.x - other.x) * width;
        const dy = (robot.y - other.y) * height;
        const distance = Math.hypot(dx, dy);
        if (distance < 0.5 || distance >= size * 0.43) continue;
        const force = ((size * 0.43 - distance) * 0.16) / distance;
        robot.x = clamp(robot.x + (dx * force) / width, edge, 1 - edge);
        robot.y = clamp(robot.y + (dy * force) / height, 0.24, 0.84);
        other.x = clamp(other.x - (dx * force) / width, edge, 1 - edge);
        other.y = clamp(other.y - (dy * force) / height, 0.24, 0.84);
      }
    }
  }

  function drawRobot(robot: Robot, time: number) {
    if (!context) return;
    const reduced = media.matches;
    const taken = time - robot.hitAt;
    const down = time - robot.eliminatedAt;
    if (!robot.health && (down > 1100 || reduced)) return;

    const victory = Math.max(0, time - battleDuration);
    const swing = robot.swing;
    const swinging = swing && time >= swing.at - chargeTime && time <= swing.at + settleTime;
    const motion: Motion | undefined = reduced
      ? undefined
      : !robot.health
        ? 'defeat'
        : victory
          ? 'victory'
          : swinging
            ? 'attack'
            : undefined;
    const mascot = mascotOf(robot.number);
    const flick = reduced || taken < 0 || taken >= 350 ? 0 : Math.sin((Math.PI * taken) / 350);
    const bob =
      !reduced && playback && !motion && time < battleDuration
        ? Math.abs(Math.sin(time / 170 + robot.number)) * size * 0.035
        : 0;
    const x = robot.x * width + flick * robot.pushX;
    const y = robot.y * height + flick * robot.pushY;
    const art = textures[mascot];

    context.save();
    context.globalAlpha = robot.health ? 1 : clamp((1100 - down) / 550, 0, 1);
    context.fillStyle = '#32246426';
    context.beginPath();
    context.ellipse(x, y - 3, size * 0.22, size * 0.055, 0, 0, Math.PI * 2);
    context.fill();
    context.translate(x, y - bob);
    context.scale(robot.facing, 1);

    if (motion && art.complete && art.naturalWidth) {
      const set = atlas.mascots[mascot];
      const count = set[motion].frames;
      const progress =
        motion === 'defeat'
          ? down / 560
          : motion === 'victory'
            ? victory >= set.victory.durationMs * 2
              ? 1
              : (victory % set.victory.durationMs) / set.victory.durationMs
            : (time - (swing?.at ?? 0) + chargeTime) / (chargeTime + settleTime);
      const cell = art.naturalWidth / atlas.columns;
      context.drawImage(
        art,
        Math.min(count - 1, Math.floor(clamp(progress, 0, 1) * count)) * cell,
        spriteRows[motion] * cell,
        cell,
        cell,
        -size * 0.64,
        -size * 1.04,
        size * 1.28,
        size * 1.28,
      );
    } else {
      const image = portraits[mascot];
      if (image.complete && image.naturalWidth)
        context.drawImage(image, -size / 2, -size * 0.88, size, size);
    }
    context.restore();

    if (!robot.health) return;
    const label = `#${robot.number}`;
    const labelSize = clamp(size * 0.19, 9, 15);
    context.font = `750 ${labelSize}px ${font}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const labelWidth = context.measureText(label).width + 9;
    context.fillStyle = victory ? '#523bd1' : '#302454';
    context.beginPath();
    context.roundRect(x - labelWidth / 2, y + 2, labelWidth, labelSize + 4, 5);
    context.fill();
    context.fillStyle = '#fff';
    context.fillText(label, x, y + 4 + labelSize / 2);

    if (playback && time < battleDuration) {
      const segment = Math.max(4, size * 0.105);
      const gap = 2;
      const meter = robotHealth * (segment + gap) - gap;
      for (let index = 0; index < robotHealth; index++) {
        context.fillStyle =
          index >= robot.health ? '#cec4df' : robot.health === 1 ? '#d43c69' : '#6651ff';
        context.beginPath();
        context.roundRect(
          x - meter / 2 + index * (segment + gap),
          y - size * 0.84 - 4,
          segment,
          4,
          2,
        );
        context.fill();
      }
    }

    if (!reduced && taken >= 0 && taken < 260) {
      const angle = Math.PI / 4 + robot.number;
      context.strokeStyle = '#a453e8';
      context.lineWidth = 2;
      context.globalAlpha = (260 - taken) / 260;
      for (let index = 0; index < 5; index++) {
        const theta = angle + (index * Math.PI * 2) / 5;
        const originX = x - robot.facing * size * 0.22;
        const originY = y - size * 0.44;
        const reach = size * 0.06 + taken * 0.055;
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
  }

  function paint(now: number) {
    frame = 0;
    if (!context) return;
    const time = playback ? Math.max(0, now - playback.startedAt) : 0;
    const delta = lastTime ? Math.min(48, time - lastTime) : 0;
    lastTime = time;

    while (prepared < strikes.length && strikes[prepared].at - chargeTime <= time)
      approach(strikes[prepared++]);
    while (resolved < strikes.length && strikes[resolved].at <= time) impact(strikes[resolved++]);
    if (playback && !media.matches && time < battleDuration) {
      for (const robot of robots) walk(robot, time, delta);
      separateRobots();
    }

    context.clearRect(0, 0, width, height);
    paintMat(context, width, height, logo);
    const ordered = robots.slice().sort((a, b) => a.y - b.y);
    for (const robot of ordered) drawRobot(robot, time);
    if (playback && time < battleDuration + (media.matches ? 0 : 3000)) requestPaint();
  }

  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  media.addEventListener('change', requestPaint);
  resize();
  return () => {
    stopped = true;
    observer.disconnect();
    media.removeEventListener('change', requestPaint);
    cancelAnimationFrame(frame);
  };
}
