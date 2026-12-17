import TextDiff from '@/components/Tools/TextDiff';
import { textDiffTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(textDiffTool, guide);

export default function Page() {
  return (
    <ToolPage tool={textDiffTool} guide={guide}>
      <TextDiff />
    </ToolPage>
  );
}
