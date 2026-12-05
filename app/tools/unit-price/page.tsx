import UnitPrice from '@/components/Tools/UnitPrice';
import { unitPriceTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';

export const metadata = toolMetadata(unitPriceTool);

export default function Page() {
  return (
    <ToolPage tool={unitPriceTool}>
      <UnitPrice />
    </ToolPage>
  );
}
