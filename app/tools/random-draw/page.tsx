import RandomDraw from '@/components/Tools/RandomDraw';
import { randomDrawTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(randomDrawTool, guide);

export default function Page() {
  return (
    <ToolPage tool={randomDrawTool} guide={guide}>
      <RandomDraw />
    </ToolPage>
  );
}
