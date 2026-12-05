import TimeZoneConverter from '@/components/Tools/TimeZoneConverter';
import { timeZoneConverterTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';

export const metadata = toolMetadata(timeZoneConverterTool);

export default function Page() {
  return (
    <ToolPage tool={timeZoneConverterTool}>
      <TimeZoneConverter />
    </ToolPage>
  );
}
