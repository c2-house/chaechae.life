export const stopwatchTitle = '전체화면 온라인 스톱워치 · 랩타임 기록';

export const stopwatchDescription =
  '설치 없이 바로 쓰는 무료 온라인 스톱워치. 전체화면 큰 글씨, 랩타임(구간 기록), 키보드 단축키를 지원해 발표 연습, 운동, 공부 시간 측정에 좋아요.';

export const shortcuts = [
  { key: 'Space', action: '시작 / 일시정지' },
  { key: 'L', action: '랩 기록 (측정 중)' },
  { key: 'R', action: '초기화 (일시정지 상태)' },
  { key: 'F', action: '전체화면 켜기 / 끄기' },
] as const;

export const useCases = [
  {
    title: '발표 · 면접 연습',
    description: '전체화면으로 크게 띄워두고 멀리서도 지난 시간을 한눈에 확인하세요.',
  },
  {
    title: '운동 · 인터벌',
    description: '세트마다 랩을 눌러 구간 시간을 기록하고 가장 빠른 랩을 비교해요.',
  },
  {
    title: '공부 · 업무 집중',
    description: '스페이스바 하나로 시작과 정지를 반복하며 집중한 시간을 재요.',
  },
] as const;

export const faqs = [
  {
    question: '다른 탭으로 이동해도 시간이 정확한가요?',
    answer:
      '네. 화면을 그리는 주기와 상관없이 브라우저의 고정밀 시계(performance.now)를 기준으로 경과 시간을 계산하기 때문에, 다른 탭에 있다가 돌아와도 시간이 밀리지 않아요.',
  },
  {
    question: '랩타임은 어떻게 표시되나요?',
    answer:
      '랩마다 구간 시간과 누적 시간을 함께 보여줘요. 랩이 2개 이상이면 가장 빠른 구간은 민트색, 가장 느린 구간은 핑크색으로 표시돼요.',
  },
  {
    question: '휴대폰에서도 전체화면으로 볼 수 있나요?',
    answer:
      '네. 시간 표시 오른쪽 위의 전체화면 버튼을 누르면 돼요. 전체화면 기능을 지원하지 않는 브라우저(예: 아이폰 Safari)에서는 스톱워치가 화면 전체를 덮는 방식으로 표시돼요.',
  },
  {
    question: '무료인가요? 회원가입이 필요한가요?',
    answer: '완전히 무료이고 설치나 회원가입 없이 브라우저에서 바로 사용할 수 있어요.',
  },
  {
    question: '새로고침하면 기록이 남아 있나요?',
    answer:
      '아니요. 기록은 서버에 저장되지 않고 현재 화면에서만 유지돼요. 새로고침하거나 페이지를 닫으면 초기화돼요.',
  },
] as const;
