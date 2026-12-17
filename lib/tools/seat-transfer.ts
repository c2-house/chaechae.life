// SPA 이동에서만 공유하고 주소나 브라우저 저장소에는 명단을 남기지 않는다.
let pending: string[][] | undefined;

export function prepareSeats(groups: string[][]) {
  pending = groups;
  setTimeout(() => {
    if (pending === groups) pending = undefined;
  }, 30_000);
}

export function pendingGroups() {
  return pending;
}

export function clearPendingGroups() {
  pending = undefined;
}
