import RandomGroups from '@/components/Tools/RandomGroups';
import { randomGroupsTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(randomGroupsTool, guide);

export default function Page() {
  return (
    <ToolPage tool={randomGroupsTool} guide={guide}>
      <RandomGroups />
    </ToolPage>
  );
}
