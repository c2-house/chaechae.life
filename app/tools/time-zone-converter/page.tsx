import TimeZoneConverter from '@/components/Tools/TimeZoneConverter';
import { timeZoneConverterTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(timeZoneConverterTool, guide);

export default function Page() {
  return (
    <ToolPage tool={timeZoneConverterTool} guide={guide}>
      <TimeZoneConverter />
    </ToolPage>
  );
}
