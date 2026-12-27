import {edition} from '@/lib/publication';
import {Plate} from '@/components/Long';
import {ReaderForm} from '@/components/ReaderForm';
import {Action,Rule} from '@/components/Publication';
import {StructuredData} from '@/components/StructuredData';
import {breadcrumbs,graph,webPage} from '@/lib/schema';
const description='A short series on writing The Ironic Ineptocracy and turning the novel into two playable worlds. Sign up by email or follow the free feed.';
export const metadata=edition('/newsletter/','Letters from Dillon',description);
export default function News(){return <div className="shell interior newsletter-page"><StructuredData value={graph(webPage('/newsletter/','Letters from Dillon',description),breadcrumbs('/newsletter/',['Letters','/newsletter/']))}/><Rule id="Dispatches by email">Letters from Dillon</Rule><div className="split reverse"><div><h1>After the <em>last page.</em></h1><p>What do you leave out of a photograph? What do you put in the glove box? A few things about writing a book that only came up when I tried to put you in the car.</p><Action quiet href="/dispatches/the-passenger-seat/">Read a letter first</Action></div><Plate id="desk" priority/></div><ReaderForm/></div>}
