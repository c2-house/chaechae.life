import BusinessDayCalculator from '@/components/Tools/BusinessDayCalculator';
import { businessDayCalculatorTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(businessDayCalculatorTool, guide);

export default function Page() {
  return (
    <ToolPage tool={businessDayCalculatorTool} guide={guide}>
      <BusinessDayCalculator />
    </ToolPage>
  );
}
