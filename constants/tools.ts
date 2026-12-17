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
  description: '로봇 대결로 당첨자를 뽑거나 순서를 정해요.',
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

export const stopwatchTool = {
  name: 'stopwatch',
  title: '스톱워치',
  description: '시작, 일시정지, 랩 기록까지. 간단하고 정확한 스톱워치예요.',
  path: '/tools/stopwatch',
} as const;

export const randomSeatsTool = {
  name: 'random-seats',
  title: '랜덤 자리 배치기',
  description: '비워 둘 책상과 고정 자리를 반영해 교실 좌석표를 만들어요.',
  path: '/tools/random-seats',
} as const;

export const businessDayCalculatorTool = {
  name: 'business-day-calculator',
  title: '영업일 계산기',
  description: '주말과 한국 공휴일, 지정한 휴무일을 빼고 마감일을 계산해요.',
  path: '/tools/business-day-calculator',
} as const;

export const csvToExcelTool = {
  name: 'csv-to-excel',
  title: 'CSV 엑셀 변환기',
  description: '앞자리 0과 긴 번호를 보존해 CSV를 XLSX로 저장하고 다시 검증해요.',
  path: '/tools/csv-to-excel',
} as const;

export const textDiffTool = {
  name: 'text-diff',
  title: '텍스트 비교기',
  description: '두 글에서 바뀐 문장과 날짜, 금액, 링크를 찾아요.',
  path: '/tools/text-diff',
} as const;

export const pdfMergeTool = {
  name: 'pdf-merge',
  title: 'PDF 합치기',
  description: '여러 PDF에서 필요한 쪽만 골라 원하는 순서로 합쳐요.',
  path: '/tools/pdf-merge',
} as const;

export const pdfSplitTool = {
  name: 'pdf-split',
  title: 'PDF 분할',
  description: '필요한 쪽을 추출하거나 여러 PDF로 나눠 ZIP으로 저장해요.',
  path: '/tools/pdf-split',
} as const;

export const imageMergeTool = {
  name: 'image-merge',
  title: '이미지 합치기',
  description: '사진마다 가릴 곳을 정하고 가로나 세로로 이어 붙여요.',
  path: '/tools/image-merge',
} as const;

export const photoSizeTool = {
  name: 'photo-size',
  title: '사진 규격 맞추기',
  description: '제출 규격에 맞춰 사진을 자르고 픽셀과 파일 용량을 확인해요.',
  path: '/tools/photo-size',
} as const;

export const videoToGifTool = {
  name: 'video-to-gif',
  title: '동영상 GIF 변환기',
  description: '영상의 짧은 구간을 반복 GIF로 만들고 첫 장면을 PNG로 저장해요.',
  path: '/tools/video-to-gif',
} as const;

export const toolGroups = [
  {
    title: '추첨·편성',
    tools: [randomGroupsTool, randomDrawTool, randomSeatsTool],
  },
  {
    title: '시간·날짜',
    tools: [
      timeSumTool,
      timeZoneConverterTool,
      dateCalculatorTool,
      businessDayCalculatorTool,
      stopwatchTool,
    ],
  },
  {
    title: '문서·데이터',
    tools: [csvToExcelTool, textDiffTool, pdfMergeTool, pdfSplitTool],
  },
  {
    title: '생활 계산',
    tools: [unitPriceTool],
  },
  {
    title: '이미지·영상',
    tools: [
      imageResizerTool,
      photoPrivacyTool,
      imageMergeTool,
      photoSizeTool,
      videoFrameExtractorTool,
      videoToGifTool,
    ],
  },
] as const;

export type Tool = (typeof toolGroups)[number]['tools'][number];

export const tools = toolGroups.flatMap<Tool>((group) => group.tools);
