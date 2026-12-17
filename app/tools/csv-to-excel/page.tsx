import CsvToExcel from '@/components/Tools/CsvToExcel';
import { csvToExcelTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(csvToExcelTool, guide);

export default function Page() {
  return (
    <ToolPage tool={csvToExcelTool} guide={guide}>
      <CsvToExcel />
    </ToolPage>
  );
}
