import RandomDraw from '@/components/Tools/RandomDraw';
import { randomDrawTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';

export const metadata = toolMetadata(randomDrawTool);

export default function Page() {
  return (
    <ToolPage tool={randomDrawTool}>
      <RandomDraw />
    </ToolPage>
  );
}
