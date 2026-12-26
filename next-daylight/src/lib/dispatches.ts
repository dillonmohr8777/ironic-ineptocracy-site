import records from "./dispatches.json";
import extra from "./dispatch-aeo.json";
export type Block = {type: "h2" | "h3"; text:string} | {type:"p"; html:string} | {type:"ul" | "ol"; items:string[]; start?:number} | {type:"table"; caption:string; rows:string[][]};
type Source = {title:string;publisher:string;url:string;date:string};
type Raw = {slug:string;title:string;seoTitle:string;description:string;excerpt:string;short:string;folio:string;category:string;minutes:number;words:number;blocks:Block[];published?:string;answer?:string;takeaways?:string[];faqs?:{q:string;a:string}[];sources?:Source[]};
type Notes = {keywords?:string[];quickAnswer?:string;takeaways?:string[];faqs?:{q:string;a:string}[]};
/** Older essays keep their answers in a separate file. Newer ones carry their own, with sources. */
export const essays = (records as unknown as Raw[]).map(e => {
  const n = (extra as unknown as Record<string, Notes>)[e.slug] ?? {};
  return { ...e, keywords: n.keywords ?? [], answer: e.answer ?? n.quickAnswer ?? "", takeaways: e.takeaways ?? n.takeaways ?? [], faqs: e.faqs ?? n.faqs ?? [], sources: e.sources ?? [] };
});
export const pathFor = (slug: string) => `/dispatches/${slug}/`;
export const groups = ["Public Record", "Core Dossier", "Satire & Craft", "Reading Guides"];
