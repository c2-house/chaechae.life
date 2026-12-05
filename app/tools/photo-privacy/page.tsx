import PhotoPrivacy from '@/components/Tools/PhotoPrivacy';
import { photoPrivacyTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(photoPrivacyTool, guide);

export default function Page() {
  return (
    <ToolPage tool={photoPrivacyTool} guide={guide}>
      <PhotoPrivacy />
    </ToolPage>
  );
}
