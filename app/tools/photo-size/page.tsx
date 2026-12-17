import PhotoSize from '@/components/Tools/PhotoSize';
import { photoSizeTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(photoSizeTool, guide);

export default function Page() {
  return (
    <ToolPage tool={photoSizeTool} guide={guide}>
      <PhotoSize />
    </ToolPage>
  );
}
