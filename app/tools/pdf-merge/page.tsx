import PdfTool from '@/components/Tools/PdfTool';
import { pdfMergeTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(pdfMergeTool, guide);

export default function Page() {
  return (
    <ToolPage tool={pdfMergeTool} guide={guide}>
      <PdfTool mode="merge" />
    </ToolPage>
  );
}
