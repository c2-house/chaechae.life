import VideoToGif from '@/components/Tools/VideoToGif';
import { videoToGifTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(videoToGifTool, guide);

export default function Page() {
  return (
    <ToolPage tool={videoToGifTool} guide={guide}>
      <VideoToGif />
    </ToolPage>
  );
}
