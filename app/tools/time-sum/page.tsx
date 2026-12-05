import TimeSum from '@/components/Tools/TimeSum';
import { timeSumTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(timeSumTool, guide);

export default function Page() {
  return (
    <ToolPage tool={timeSumTool} guide={guide}>
      <TimeSum />
    </ToolPage>
  );
}
