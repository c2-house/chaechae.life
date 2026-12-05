import { fieldWidth, type Duel } from '@/lib/tools/robot-battle';

export const duelImpactHold = 105;
export const duelRevealDelay = 420;
const anticipation = 340;
const beatLength = 150;

const unit = (value: number) => Math.max(0, Math.min(1, value));
const easeOut = (value: number) => 1 - (1 - unit(value)) ** 3;
const lerp = (from: number, to: number, blend: number) => from + (to - from) * blend;

export type DuelFrame = ReturnType<typeof layoutDuel>;

export function layoutDuel(
  duel: Duel,
  time: number,
  sinceDecision: number | undefined,
  width: number,
  height: number,
  size: number,
) {
  const [left, right] = duel.fighters;
  const centerX = Math.max(
    size * 1.63,
    Math.min(width - size * 1.63, ((left.x + right.x) * width) / (2 * fieldWidth)),
  );
  const centerY = Math.max(size + 12, Math.min(height * 0.82, ((left.y + right.y) * height) / 2));
  const elapsed = time - duel.startedAt;
  const blend = easeOut(elapsed / 230);
  const swingEnd = duel.decidesAt - anticipation;
  const windup = unit((time - swingEnd) / anticipation);
  const beat = (Math.min(time, swingEnd) - duel.startedAt) / beatLength;
  const recovery = easeOut(((sinceDecision ?? 0) - duelImpactHold) / 215);
  const settled = sinceDecision !== undefined;
  const poses = duel.fighters.map((robot, index) => {
    const direction = index === 0 ? -1 : 1;
    const turn = unit(Math.sin((beat + index * 0.48) * Math.PI * 2) * 0.52 + 0.48);
    const lunge = (turn * 0.2 + 0.05) * (1 - windup) * blend;
    const stance = settled
      ? robot.health
        ? 0.37 + recovery * 0.15
        : 0.6 + recovery * 0.8
      : 0.62 - lunge + windup * 0.17;
    const lift = settled ? (robot.health ? 0 : Math.sin(recovery * Math.PI) * 0.12) : lunge * 0.13;

    return {
      number: robot.number,
      facing: -direction,
      x: lerp((robot.x / fieldWidth) * width, centerX + size * direction * stance, blend),
      y: lerp(robot.y * height, centerY - size * lift, blend),
      attack: settled ? 0.67 + recovery * 0.32 : lerp(0.26 + turn * 0.48, 0.28, windup),
    };
  });

  return {
    x: centerX,
    y: centerY - size * 0.43,
    beat,
    intensity: blend * (1 - windup),
    sinceDecision,
    poses,
  };
}

export function paintDuel(context: CanvasRenderingContext2D, clash: DuelFrame, size: number) {
  const { x, y, beat, intensity, sinceDecision } = clash;
  context.save();
  context.lineCap = 'round';

  if (sinceDecision !== undefined) {
    const spread = unit((sinceDecision - duelImpactHold) / 290);
    const alpha = (1 - spread) ** 2;
    context.globalAlpha = alpha * 0.65;
    context.strokeStyle = '#7352bd';
    context.lineWidth = size * (0.026 - spread * 0.015);
    context.beginPath();
    context.ellipse(
      x,
      y,
      size * (0.12 + spread * 0.76),
      size * (0.09 + spread * 0.42),
      0,
      0,
      Math.PI * 2,
    );
    context.stroke();

    for (let ray = 0; ray < 9; ray++) {
      const angle = ray * ((Math.PI * 2) / 9) + 0.28;
      const radius = size * (0.09 + spread * (0.52 + (ray % 3) * 0.16));
      const length = size * (0.08 + (ray % 3) * 0.035);
      context.strokeStyle = ray % 2 === 0 ? '#a02e62' : '#207d78';
      context.beginPath();
      context.moveTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
      context.lineTo(
        x + Math.cos(angle) * (radius + length),
        y + Math.sin(angle) * (radius + length),
      );
      context.stroke();
    }
  } else {
    for (const [index, color] of ['#a02e62', '#207d78'].entries()) {
      const phase = beat + index * 0.48;
      const wave = Math.sin(phase * Math.PI * 2);
      const direction = index === 0 ? -1 : 1;
      const clashY = y + wave * size * 0.115;
      context.strokeStyle = color;
      context.globalAlpha = intensity * (0.35 + Math.abs(wave) * 0.28);
      context.lineWidth = Math.max(1.2, size * 0.026);
      for (const trace of [0, 1]) {
        context.beginPath();
        context.moveTo(x + (0.18 + trace * 0.1) * size * direction, clashY + size * 0.15);
        context.quadraticCurveTo(
          x + direction * size * (0.015 + trace * 0.11),
          clashY - (0.16 + trace * 0.06) * size,
          x - direction * size * 0.19,
          clashY - size * 0.07,
        );
        context.stroke();
      }
    }

    for (let spark = 0; spark < 6; spark++) {
      const phase = beat * 0.82 + spark / 6;
      const age = phase % 1;
      const angle = spark * (Math.PI / 3) + Math.floor(phase) * 0.16;
      const radius = size * (0.12 + age * 0.4);
      const tail = size * (0.038 + age * 0.07);
      context.globalAlpha = intensity * 0.62 * Math.sin(age * Math.PI);
      context.strokeStyle = spark % 2 ? '#a02e62' : '#207d78';
      context.lineWidth = Math.max(1, size * 0.016);
      context.beginPath();
      context.moveTo(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
      context.lineTo(x + Math.cos(angle) * (radius + tail), y + Math.sin(angle) * (radius + tail));
      context.stroke();
    }
  }

  context.restore();
}
