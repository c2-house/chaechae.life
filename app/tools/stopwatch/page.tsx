import Stopwatch from '@/components/Tools/Stopwatch';
import { stopwatchTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(stopwatchTool, guide);

export default function Page() {
  return (
    <ToolPage tool={stopwatchTool} guide={guide}>
      <Stopwatch />
    </ToolPage>
  );
}
