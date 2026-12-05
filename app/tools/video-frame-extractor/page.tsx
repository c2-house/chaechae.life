import VideoFrameExtractor from '@/components/Tools/VideoFrameExtractor';
import { videoFrameExtractorTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';

export const metadata = toolMetadata(videoFrameExtractorTool);

export default function Page() {
  return (
    <ToolPage tool={videoFrameExtractorTool}>
      <VideoFrameExtractor />
    </ToolPage>
  );
}
