import PhotoPrivacy from '@/components/Tools/PhotoPrivacy';
import { photoPrivacyTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';

export const metadata = toolMetadata(photoPrivacyTool);

export default function Page() {
  return (
    <ToolPage tool={photoPrivacyTool}>
      <PhotoPrivacy />
    </ToolPage>
  );
}
