import DateCalculator from '@/components/Tools/DateCalculator';
import { dateCalculatorTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(dateCalculatorTool, guide);

export default function Page() {
  return (
    <ToolPage tool={dateCalculatorTool} guide={guide}>
      <DateCalculator />
    </ToolPage>
  );
}
