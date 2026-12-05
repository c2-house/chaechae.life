import UnitPrice from '@/components/Tools/UnitPrice';
import { unitPriceTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(unitPriceTool, guide);

export default function Page() {
  return (
    <ToolPage tool={unitPriceTool} guide={guide}>
      <UnitPrice />
    </ToolPage>
  );
}
