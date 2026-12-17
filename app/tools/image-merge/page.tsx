import ImageMerge from '@/components/Tools/ImageMerge';
import { imageMergeTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(imageMergeTool, guide);

export default function Page() {
  return (
    <ToolPage tool={imageMergeTool} guide={guide}>
      <ImageMerge />
    </ToolPage>
  );
}
