import { Action, Rule } from "@/components/Publication";
import { CorrectionDesk } from "@/components/CorrectionDesk";
import { Questions } from "@/components/Long";
import { ReaderForm } from "@/components/ReaderForm";
import { Share } from "@/components/Chrome";
import { StructuredData } from "@/components/StructuredData";
import { edition } from "@/lib/publication";
import { breadcrumbs, faqPage, graph, webPage } from "@/lib/schema";

const description =
  "A one-minute daily fact check built from the six sourced political essays in The Ironic Ineptocracy archive. Spot the one altered detail, then read the real record and citation.";

export const metadata = edition("/correction/", "Today's Correction", description, false, [
  "Today's Correction",
  "daily fact check game",
  "public record quiz",
  "The Ironic Ineptocracy",
  "Dillon Mohr",
]);

const faqs: [string, string][] = [
  [
    "How does Today's Correction work?",
    "Each file shows one sentence drawn from our six sourced Public Record essays. Three phrases match the cited record and one phrase has been altered. Select the altered phrase in up to three tries to see the real sentence, primary source citation, and full dispatch.",
  ],
  [
    "Where do the facts and citations come from?",
    "Every puzzle comes directly from primary documents cited in the site's six Public Record dispatches: the U.S. Senate Historical Office, Supreme Court opinions, National Archives, KFF, HHS OIG, CMS, FEC campaign finance summaries, College Board SAT reports, state neural privacy statutes, and UNESCO.",
  ],
  [
    "Do I need an account to save my streak?",
    "No. Your daily streak and archive progress stay locally in your browser using first-party localStorage, with no account or login. On ironicineptocracy.com, the site uses Google Analytics to count page views and puzzle completions, with no ad trackers.",
  ],
];

export default function CorrectionPage() {
  return (
    <div className="shell interior correction-page">
      <StructuredData
        value={graph(
          webPage("/correction/", "Today's Correction", description),
          breadcrumbs("/correction/", ["Today's Correction", "/correction/"]),
          faqPage(
            "/correction/",
            faqs.map(([q, a]) => ({ q, a })),
          ),
        )}
      />
      <Rule id="Daily record check">Public Record Desk</Rule>
      <div className="correction-intro">
        <h1>
          Today’s <em>Correction.</em>
        </h1>
        <p className="intro">
          One minute. One sourced line from the public record with a single changed fact. Spot the edit, check the
          primary citation, and keep your streak in this browser.
        </p>
      </div>
      <CorrectionDesk />
      <div className="correction-onward">
        <Action quiet href="/dispatches/">
          Browse all dispatches
        </Action>
        <Action quiet href="/play/">
          Play both worlds
        </Action>
      </div>
      <Questions items={faqs} title="How the desk works" />
      <ReaderForm />
      <Share />
    </div>
  );
}
