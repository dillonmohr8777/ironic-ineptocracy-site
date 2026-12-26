import {edition,origin} from '@/lib/publication';
import {Worlds} from '@/components/Worlds';
import {ReaderForm} from '@/components/ReaderForm';
import {Rule} from '@/components/Publication';
import {StructuredData} from '@/components/StructuredData';
import {Share} from '@/components/Chrome';
import {breadcrumbs,graph,videoGame} from '@/lib/schema';
const description='Drive to Virginia and search an apartment, or join two friends on separate deployments. Two free, playable stories from The Ironic Ineptocracy by Dillon Mohr.';
export const metadata=edition('/play/','Play The Ironic Ineptocracy',description,false,undefined,{url:origin+'/playable/south.jpg',width:1440,height:810,alt:'The road south in The Ironic Ineptocracy'});
export default function Play(){return <div className="shell interior play"><StructuredData value={graph(videoGame(description),breadcrumbs('/play/',['Play','/play/']))}/>
 <Rule id="Two playable worlds">Game preview</Rule>
 <div className="gamehead"><div><h1>Two <em>worlds.</em></h1><nav className="campaign-links" aria-label="Select a story"><a href="#south">01 Virginia</a><a href="#distance">02 Overseas</a></nav></div><p>Start with either story. Each saves separately in this browser. These chapters go further into the story than the <a href="/read/">book excerpts</a>. The full game is in development.</p></div>
 <Worlds/>
 <div className="play-deck">
  <section className="trailer"><h2>From the game</h2><video controls playsInline preload="none" aria-label="Seventeen seconds of silent gameplay showing the drive, study, waterfront and forest" src="/playable/preview.mp4" poster="/playable/coast.jpg" width={960} height={540}/><p>Captured in the game. <a href="/press/">Download press stills</a>.</p></section>
  <details className="controls" open><summary>How to play</summary><p>Use a browser with WebGL 2. On your phone, use the left stick to move and drag the scene to look. Turn sideways for a wider view. On a keyboard use WASD to move, Shift to run, E to interact and R to face your next objective. Look for blue marks on the map for optional discoveries.</p><p>Press N to review your notes, V for sound or Escape to pause. On the road, steer with A and D, hold W to accelerate and S to slow down. Change the camera with C. Use Pause to adjust detail or recover your position. Progress stays on this device while browser storage is available.</p></details>
 </div>
 <p className="play-follow">Read <a href="/dispatches/the-passenger-seat/">The passenger seat</a>, <a href="/dispatches/the-last-name-on-the-roll/">The last name on the roll</a>, or test your eye on <a href="/correction/">Today’s Correction</a>.</p><Share/><ReaderForm/>
 </div>}
