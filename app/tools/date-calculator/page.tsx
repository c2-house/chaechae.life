import DateCalculator from '@/components/Tools/DateCalculator';
import { dateCalculatorTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';

export const metadata = toolMetadata(dateCalculatorTool);

export default function Page() {
  return (
    <ToolPage tool={dateCalculatorTool}>
      <DateCalculator />
    </ToolPage>
  );
}
