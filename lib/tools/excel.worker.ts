import { checkedWorkbook } from './excel';
import type { SheetInput } from './csv';

self.onmessage = async ({ data }: MessageEvent<SheetInput>) => {
  try {
    const result = await checkedWorkbook(data, () => self.postMessage({ verifying: true }));
    self.postMessage(result);
  } catch (error) {
    self.postMessage({
      error: error instanceof Error ? error.message : '엑셀 파일을 만들지 못했어요.',
    });
  }
};
