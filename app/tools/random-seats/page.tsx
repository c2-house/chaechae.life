import RandomSeats from '@/components/Tools/RandomSeats';
import { randomSeatsTool } from '@/constants/tools';
import { ToolPage, toolMetadata } from '../tool-page';
import { guide } from './content';

export const metadata = toolMetadata(randomSeatsTool, guide);

export default function Page() {
  return (
    <ToolPage tool={randomSeatsTool} guide={guide}>
      <RandomSeats />
    </ToolPage>
  );
}
