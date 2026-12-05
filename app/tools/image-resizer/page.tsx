import ImageResizer from '@/components/Tools/ImageResizer';
import { imageResizerTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(imageResizerTool, guide);

export default function Page() {
  return (
    <ToolPage tool={imageResizerTool} guide={guide}>
      <ImageResizer />
    </ToolPage>
  );
}
