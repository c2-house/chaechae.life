import ImageResizer from '@/components/Tools/ImageResizer';
import { imageResizerTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';

export const metadata = toolMetadata(imageResizerTool);

export default function Page() {
  return (
    <ToolPage tool={imageResizerTool}>
      <ImageResizer />
    </ToolPage>
  );
}
