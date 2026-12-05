import RandomGroups from '@/components/Tools/RandomGroups';
import { randomGroupsTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';

export const metadata = toolMetadata(randomGroupsTool);

export default function Page() {
  return (
    <ToolPage tool={randomGroupsTool}>
      <RandomGroups />
    </ToolPage>
  );
}
