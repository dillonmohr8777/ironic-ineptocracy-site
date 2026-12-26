import profiles from './profiles.json';
import files from './files.json';
export type Profile=(typeof profiles)[number];
export type Section={h:string;p:string[];link?:string[]};
export type File={question:string;answer:string;facts:string[][];sections:Section[];bonds:string[][];faqs:string[][]};
export const people=profiles;
export const fileFor=(slug:string)=>(files as unknown as Record<string,File>)[slug];
const face:Record<string,string>={'darnell-covington':'darnell','javon-whitfield':'javon','alec-daheim':'alec','dijon-garnier':'garnier','ronald-mcnulty':'mcnulty','avigail':'avigail','dre-cole':'dre','sabrina':'sabrina','leah':'leah','mark':'mark'};
/** First portrait, then the earlier one where it exists. */
export const portraitsFor=(slug:string)=>{const f=face[slug];return f==='mcnulty'?['mcnulty-a']:f==='dre'?['dre-b']:[f+'-b',f+'-a']};
export const portraitUrl=(slug:string)=>'/relief/'+portraitsFor(slug)[0]+'-c.webp';
export const scenery:Record<string,string[]>={
 'darnell-covington':['exam','atlanta','hospital','paperback'],'javon-whitfield':['delta','locker','senate','dorm'],'alec-daheim':['graduation','window','passports','corridor'],
 'dijon-garnier':['car','bank','device','televisions'],'ronald-mcnulty':['podium','boxes','televisions','senate'],'avigail':['desk','yard'],'dre-cole':['terminal','archive'],
 'sabrina':['coffee','corridor'],'leah':['pier','archive'],'mark':['cabin','device']};
