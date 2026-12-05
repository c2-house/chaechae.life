import TimeSum from '@/components/Tools/TimeSum';
import { timeSumTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';

export const metadata = toolMetadata(timeSumTool);

export default function Page() {
  return (
    <ToolPage tool={timeSumTool}>
      <TimeSum />
    </ToolPage>
  );
}
