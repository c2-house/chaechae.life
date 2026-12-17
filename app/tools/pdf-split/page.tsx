import PdfTool from '@/components/Tools/PdfTool';
import { pdfSplitTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(pdfSplitTool, guide);

export default function Page() {
  return (
    <ToolPage tool={pdfSplitTool} guide={guide}>
      <PdfTool mode="split" />
    </ToolPage>
  );
}
