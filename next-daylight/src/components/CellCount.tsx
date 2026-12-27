'use client';
import {useWorld} from '@/lib/useWorld';
import cells from '@/lib/cells.json';

// How many pieces the renderer cuts him into. The build writes the numbers.
export function CellCount(){
 return <>{cells[useWorld()==='daylight'?'harvard':'military'].toLocaleString('en-US')}</>;
}
