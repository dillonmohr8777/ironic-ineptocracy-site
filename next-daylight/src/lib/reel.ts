import {SCROLL,STOPS,along} from '../../room/take.mjs';

// Phones, laptops and wide screens give each passage a different height. Reading the
// real layout keeps the film, its captions and Watch on the same line on all of them.
function layout(story:HTMLElement){
 const box=story.getBoundingClientRect(),stage=story.querySelector<HTMLElement>('.projection');
 // Stops only ever go forward, so a passage that is taken out leaves no jump behind.
 let last=0;
 const next=(y=last)=>last=Math.max(last,y);
 const starts=['cell','inside','bond','anatomy'].map(id=>{const y=document.getElementById(id)?.getBoundingClientRect().top;return next(y===undefined?y:y-box.top)});
 return {top:box.top,stops:[0,...starts,next(box.height-(stage?.offsetHeight??innerHeight))]};
}
// The share of the film that belongs to where the page is now.
export function filmAt(story:HTMLElement){const {top,stops}=layout(story);return along(stops,STOPS,-top)/SCROLL}
// Where to scroll for a share of the film.
export function scrollFor(story:HTMLElement,progress:number){const {top,stops}=layout(story);return scrollY+top+along(STOPS,stops,progress*SCROLL)}
