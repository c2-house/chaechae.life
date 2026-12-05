function parseDuration(value: string) {
  const colon = /^(\d+):([0-5]?\d)(?::([0-5]?\d))?$/.exec(value);
  const units =
    /^(?:(\d+(?:\.\d+)?)\s*(?:시간|h)\s*)?(?:(\d+(?:\.\d+)?)\s*(?:분|m)\s*)?(?:(\d+(?:\.\d+)?)\s*(?:초|s))?$/i.exec(
      value,
    );
  const parts = colon ?? units;
  if (!parts) return null;

  const [, hours = '0', minutes = '0', seconds = '0'] = parts;
  const total = Math.round(Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds));
  return Number.isSafeInteger(total) ? total : null;
}

export function sumDurations(text: string) {
  const invalid: { line: number; value: string }[] = [];
  let count = 0;
  let total = 0;

  text.split(/\r?\n/).forEach((line, index) => {
    const value = line.trim();
    if (!value) return;
    count += 1;
    const seconds = parseDuration(value);
    if (seconds === null || !Number.isSafeInteger(total + seconds)) {
      invalid.push({ line: index + 1, value });
    } else {
      total += seconds;
    }
  });

  return { count, total, invalid };
}

export function formatDuration(total: number) {
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return `${hours.toLocaleString('ko-KR')}시간 ${minutes}분${seconds ? ` ${seconds}초` : ''}`;
}
