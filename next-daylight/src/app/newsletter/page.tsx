import {edition} from '@/lib/publication';
import {Plate} from '@/components/Long';
import {ReaderForm} from '@/components/ReaderForm';
import {Action} from '@/components/Publication';
export const metadata=edition('/newsletter/','Letters from Dillon','A short series on writing The Ironic Ineptocracy and turning the novel into two playable worlds. Sign up by email or follow the free feed.');
export default function News(){return <div className="shell interior"><div className="split reverse"><div><span className="eyebrow">Letters from Dillon</span><h1>After the <em>last page.</em></h1><p>What do you leave out of a photograph? What do you put in the glove box? A few things about writing a book that only came up when I tried to put you in the car.</p><Action quiet href="/dispatches/the-passenger-seat/">Read a letter first</Action></div><Plate id="desk" priority/></div><ReaderForm/></div>}
