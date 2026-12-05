import VideoFrameExtractor from '@/components/Tools/VideoFrameExtractor';
import { videoFrameExtractorTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(videoFrameExtractorTool, guide);

export default function Page() {
  return (
    <ToolPage tool={videoFrameExtractorTool} guide={guide}>
      <VideoFrameExtractor />
    </ToolPage>
  );
}
