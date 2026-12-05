export const imageResizerTool = {
  name: 'image-resizer',
  title: '이미지 크기·용량 줄이기',
  description: '여러 장의 사진을 한 번에 줄이고 JPG나 WebP로 저장해요.',
  path: '/tools/image-resizer',
} as const;

export const videoFrameExtractorTool = {
  name: 'video-frame-extractor',
  title: '영상 프레임 추출기',
  description: '영상에서 원하는 장면을 PNG로 저장하거나 구간을 ZIP으로 내려받아요.',
  path: '/tools/video-frame-extractor',
} as const;

export const randomGroupsTool = {
  name: 'random-groups',
  title: '랜덤 조 편성기',
  description: '명단을 원하는 조 수나 조당 인원에 맞춰 무작위로 나눠요.',
  path: '/tools/random-groups',
} as const;

export const randomDrawTool = {
  name: 'random-draw',
  title: '랜덤 추첨기',
  description: '명단을 로봇으로 출전시키고 마지막까지 남은 참가자를 뽑아요.',
  path: '/tools/random-draw',
} as const;

export const timeSumTool = {
  name: 'time-sum',
  title: '시간 합산기',
  description: '여러 강의나 근무 시간을 더해 시·분과 소수 시간으로 확인해요.',
  path: '/tools/time-sum',
} as const;

export const timeZoneConverterTool = {
  name: 'time-zone-converter',
  title: '세계 시간대 변환기',
  description: '한 도시의 날짜와 시간을 다른 도시의 현지 시간으로 바꾸고 시차를 비교해요.',
  path: '/tools/time-zone-converter',
} as const;

export const dateCalculatorTool = {
  name: 'date-calculator',
  title: '디데이·날짜 계산기',
  description: '기준일에서 며칠 뒤인지, 두 날짜 사이에 평일이 며칠인지 계산해요.',
  path: '/tools/date-calculator',
} as const;

export const unitPriceTool = {
  name: 'unit-price',
  title: '가격·용량 비교기',
  description: '묶음 상품의 100g·100mL·개당 가격을 계산하고 같은 기준끼리 비교해요.',
  path: '/tools/unit-price',
} as const;

export const photoPrivacyTool = {
  name: 'photo-privacy',
  title: '사진 개인정보 지우기',
  description: '사진의 촬영 정보를 지우고 얼굴이나 차량번호를 가린 뒤 PNG로 저장해요.',
  path: '/tools/photo-privacy',
} as const;

const stopwatchTool = {
  name: 'stopwatch',
  title: '스톱워치',
  description: '시작, 일시정지, 랩 기록까지. 간단하고 정확한 스톱워치예요.',
  path: '/tools/stopwatch',
} as const;

export const toolGroups = [
  {
    title: '추첨·편성',
    tools: [randomGroupsTool, randomDrawTool],
  },
  {
    title: '시간·날짜',
    tools: [timeSumTool, timeZoneConverterTool, dateCalculatorTool, stopwatchTool],
  },
  {
    title: '생활 계산',
    tools: [unitPriceTool],
  },
  {
    title: '이미지·영상',
    tools: [imageResizerTool, photoPrivacyTool, videoFrameExtractorTool],
  },
] as const;

export type Tool = (typeof toolGroups)[number]['tools'][number];

export const tools = toolGroups.flatMap<Tool>((group) => group.tools);
