export type CorrectionPuzzle = {
  id: number;
  folio: string;
  topic: string;
  essaySlug: string;
  essayTitle: string;
  segments: readonly [string, string, string, string];
  alteredIndex: 0 | 1 | 2 | 3;
  alteredSpan: string;
  correctedSegment: string;
  realSentence: string;
  note: string;
  sourceTitle: string;
  sourcePublisher: string;
  sourceUrl: string;
  sourceDate: string;
};

export const MAX_TRIES = 3;
export const ANCHOR_UTC_MS = Date.UTC(2026, 11, 26); // 2026-12-26 UTC

export const CORRECTION_TOPICS = [
  { slug: "all", label: "All 30" },
  { slug: "mississippi-senate-gap-since-1881", label: "Mississippi Senate" },
  { slug: "when-medicaid-says-no-prior-authorization", label: "Medicaid" },
  { slug: "who-owns-a-thought-neural-data-privacy-laws", label: "Neural Data" },
  { slug: "how-a-war-gets-sold-committee-on-public-information", label: "War PR" },
  { slug: "what-money-may-buy-buckley-to-2026", label: "Campaign Money" },
  { slug: "the-perfect-score-sat-1600-admissions-2026", label: "SAT 1600" },
] as const;

export const PUZZLES: readonly CorrectionPuzzle[] = [
  {
    id: 1,
    folio: "C-01",
    topic: "Mississippi Senate",
    essaySlug: "mississippi-senate-gap-since-1881",
    essayTitle: "Mississippi Went 145 Years Without a Black Senator. That Just Ended.",
    segments: [
      "In November 2026, Mississippi voters elected their first Black U.S. senator since Blanche K. Bruce left office in March 1881,",
      "with the new Senate term starting on January 3, 2027,",
      "ending a gap of roughly 95 years",
      "in the state with the largest Black population share in the country.",
    ],
    alteredIndex: 2,
    alteredSpan: "roughly 95 years",
    correctedSegment: "ending a gap of more than 145 years",
    realSentence:
      "In November 2026, Mississippi voters elected their first Black U.S. senator since Blanche K. Bruce left office in March 1881, with the new Senate term starting on January 3, 2027, ending a gap of more than 145 years in the state with the largest Black population share in the country.",
    note: "From March 1881 to January 3, 2027 is about 145 years and ten months. Only Hiram Revels (1870 to 1871) and Blanche K. Bruce (1875 to 1881) served before.",
    sourceTitle: "Mississippi elects state’s first Black US senator since Reconstruction",
    sourcePublisher: "Associated Press via WLOX",
    sourceUrl: "https://www.wlox.com/2026/11/11/mississippi-elects-democrat-scott-colom-states-first-black-us-senator-since-reconstruction/",
    sourceDate: "2026-11-11",
  },
  {
    id: 2,
    folio: "C-02",
    topic: "Mississippi Senate",
    essaySlug: "mississippi-senate-gap-since-1881",
    essayTitle: "Mississippi Went 145 Years Without a Black Senator. That Just Ended.",
    segments: [
      "According to federal reporting published by the Health Resources and Services Administration,",
      "Black or African American residents account for over 22.8 percent of Mississippi's population,",
      "the highest share of any state in the country,",
      "yet no Black senator represented Mississippi between 1881 and the start of 2027.",
    ],
    alteredIndex: 1,
    alteredSpan: "over 22.8 percent",
    correctedSegment: "Black or African American residents account for over 37.8 percent of Mississippi's population,",
    realSentence:
      "According to federal reporting published by the Health Resources and Services Administration, Black or African American residents account for over 37.8 percent of Mississippi's population, the highest share of any state in the country, yet no Black senator represented Mississippi between 1881 and the start of 2027.",
    note: "HRSA demographic reporting lists Mississippi's Black or African American population share at over 37.8 percent, the highest of any U.S. state.",
    sourceTitle: "Mississippi State Overview Narrative",
    sourcePublisher: "Health Resources and Services Administration (HRSA)",
    sourceUrl: "https://mchb.tvisdata.hrsa.gov/Narratives/Overview/9a62acf8-1ab6-4e9a-b92f-9037110117e7",
    sourceDate: "2026",
  },
  {
    id: 3,
    folio: "C-03",
    topic: "Mississippi Senate",
    essaySlug: "mississippi-senate-gap-since-1881",
    essayTitle: "Mississippi Went 145 Years Without a Black Senator. That Just Ended.",
    segments: [
      "When Hiram Revels reached Washington in February 1870 to fill an unexpired Mississippi seat,",
      "three senators argued he could not meet the Constitution's nine-year citizenship rule,",
      "and after two days of debate the Senate voted 48 to 8 to seat him,",
      "following his victory in Mississippi's first statewide popular Senate election.",
    ],
    alteredIndex: 3,
    alteredSpan: "Mississippi's first statewide popular Senate election",
    correctedSegment: "after the Mississippi state legislature elected him.",
    realSentence:
      "When Hiram Revels reached Washington in February 1870 to fill an unexpired Mississippi seat, three senators argued he could not meet the Constitution's nine-year citizenship rule, and after two days of debate the Senate voted 48 to 8 to seat him, after the Mississippi state legislature elected him.",
    note: "Before the Seventeenth Amendment took effect in 1913, state legislatures elected U.S. senators. Both Revels and Blanche K. Bruce were chosen by the Mississippi legislature.",
    sourceTitle: "Classic Senate Speeches: Hiram Revels on Readmission of Georgia to the Union",
    sourcePublisher: "U.S. Senate Historical Office",
    sourceUrl: "https://www.senate.gov/artandhistory/history/common/generic/Speeches_Revels.htm",
    sourceDate: "2026-11-04",
  },
  {
    id: 4,
    folio: "C-04",
    topic: "Mississippi Senate",
    essaySlug: "mississippi-senate-gap-since-1881",
    essayTitle: "Mississippi Went 145 Years Without a Black Senator. That Just Ended.",
    segments: [
      "On April 25, 1898, in Williams v. Mississippi,",
      "the Supreme Court struck down Mississippi's 1890 poll tax and constitutional understanding test",
      "after Henry Williams challenged his conviction by an all-white jury",
      "drawn exclusively from the state's restricted voter rolls.",
    ],
    alteredIndex: 1,
    alteredSpan: "struck down",
    correctedSegment: "the Supreme Court unanimously upheld Mississippi's 1890 poll tax and constitutional understanding test",
    realSentence:
      "On April 25, 1898, in Williams v. Mississippi, the Supreme Court unanimously upheld Mississippi's 1890 poll tax and constitutional understanding test after Henry Williams challenged his conviction by an all-white jury drawn exclusively from the state's restricted voter rolls.",
    note: "Writing for a unanimous Court, Justice Joseph McKenna held that the provisions did not on their face discriminate by race, giving those voting barriers federal cover for 67 years.",
    sourceTitle: "Williams v. State of Mississippi, 170 U.S. 213",
    sourcePublisher: "Legal Information Institute, Cornell Law School",
    sourceUrl: "https://www.law.cornell.edu/supremecourt/text/170/213",
    sourceDate: "1898-04-25",
  },
  {
    id: 5,
    folio: "C-05",
    topic: "Mississippi Senate",
    essaySlug: "mississippi-senate-gap-since-1881",
    essayTitle: "Mississippi Went 145 Years Without a Black Senator. That Just Ended.",
    segments: [
      "The Seventeenth Amendment took effect on April 8, 1913,",
      "moving United States Senate elections from state legislatures to statewide popular votes,",
      "which arrived in Mississippi more than twenty years after the 1890 constitution had restricted voter rolls,",
      "until federal literacy-test bans arrived in the Voting Rights Act of 1954.",
    ],
    alteredIndex: 3,
    alteredSpan: "1954",
    correctedSegment: "until federal literacy-test bans arrived in the Voting Rights Act of 1965.",
    realSentence:
      "The Seventeenth Amendment took effect on April 8, 1913, moving United States Senate elections from state legislatures to statewide popular votes, which arrived in Mississippi more than twenty years after the 1890 constitution had restricted voter rolls, until federal literacy-test bans arrived in the Voting Rights Act of 1965.",
    note: "The Voting Rights Act was signed on August 6, 1965, ninety-five years after the Fifteenth Amendment was ratified in 1870.",
    sourceTitle: "Voting Rights Act (1965)",
    sourcePublisher: "National Archives",
    sourceUrl: "https://www.archives.gov/milestone-documents/voting-rights-act",
    sourceDate: "2022",
  },
  {
    id: 6,
    folio: "C-06",
    topic: "Medicaid",
    essaySlug: "when-medicaid-says-no-prior-authorization",
    essayTitle: "When Medicaid Says No: Prior Authorization, Denials, and the Paperwork Burden",
    segments: [
      "In August 2026, KFF analyzed the first annual prior authorization metrics posted under federal disclosure rules,",
      "covering calendar year 2025 data across major health insurers,",
      "and found that Medicaid managed care plans denied 4 percent of standard requests",
      "while overturning 47 percent of the denials that were appealed.",
    ],
    alteredIndex: 2,
    alteredSpan: "4 percent",
    correctedSegment: "and found that Medicaid managed care plans denied 14 percent of standard requests",
    realSentence:
      "In August 2026, KFF analyzed the first annual prior authorization metrics posted under federal disclosure rules, covering calendar year 2025 data across major health insurers, and found that Medicaid managed care plans denied 14 percent of standard requests while overturning 47 percent of the denials that were appealed.",
    note: "In KFF's August 2026 review of 2025 insurer disclosures, Medicaid managed care plans denied 14 percent of standard requests, compared with 12 percent in Medicare Advantage and 18 percent in ACA Marketplace plans.",
    sourceTitle: "Prior Authorization Metrics Provide New Insights into Insurer Practices, but Gaps Remain",
    sourcePublisher: "KFF",
    sourceUrl: "https://www.kff.org/patient-consumer-protections/prior-authorization-metrics-provide-new-insights-into-insurer-practices-but-gaps-remain/",
    sourceDate: "2026-08-13",
  },
  {
    id: 7,
    folio: "C-07",
    topic: "Medicaid",
    essaySlug: "when-medicaid-says-no-prior-authorization",
    essayTitle: "When Medicaid Says No: Prior Authorization, Denials, and the Paperwork Burden",
    segments: [
      "In a separate July 2023 federal audit covering 115 Medicaid managed care plans across 37 states and 29.8 million enrollees,",
      "the HHS Office of Inspector General found that plans denied 12.5 percent of requests overall,",
      "and as KFF summarized from that OIG review, 89 percent of denied Medicaid enrollees",
      "filed a formal appeal with their plan for reconsideration.",
    ],
    alteredIndex: 3,
    alteredSpan: "filed a formal appeal with their plan for reconsideration",
    correctedSegment: "did not appeal to the plan for reconsideration.",
    realSentence:
      "In a separate July 2023 federal audit covering 115 Medicaid managed care plans across 37 states and 29.8 million enrollees, the HHS Office of Inspector General found that plans denied 12.5 percent of requests overall, and as KFF summarized from that OIG review, 89 percent of denied Medicaid enrollees did not appeal to the plan for reconsideration.",
    note: "Only 11 percent appealed in the OIG dataset. When enrollees did appeal in that audit, 36 percent had the initial denial overturned.",
    sourceTitle: "Prior Authorization Process Policies in Medicaid Managed Care: Findings from a Survey of State Medicaid Programs",
    sourcePublisher: "KFF",
    sourceUrl: "https://www.kff.org/medicaid/prior-authorization-process-policies-in-medicaid-managed-care-findings-from-a-survey-of-state-medicaid-programs/",
    sourceDate: "2025-08-21",
  },
  {
    id: 8,
    folio: "C-08",
    topic: "Medicaid",
    essaySlug: "when-medicaid-says-no-prior-authorization",
    essayTitle: "When Medicaid Says No: Prior Authorization, Denials, and the Paperwork Burden",
    segments: [
      "Under CMS Final Rule CMS-0057-F, operational requirements took effect on January 1, 2026,",
      "requiring covered Medicaid managed care plans to decide urgent requests within 72 hours",
      "and standard non-urgent requests within seven calendar days,",
      "while extending every CMS-0057-F prior authorization limit to retail prescription drugs.",
    ],
    alteredIndex: 3,
    alteredSpan: "extending every CMS-0057-F prior authorization limit to retail prescription drugs",
    correctedSegment: "though none of the CMS-0057-F mandates cover prescription drugs.",
    realSentence:
      "Under CMS Final Rule CMS-0057-F, operational requirements took effect on January 1, 2026, requiring covered Medicaid managed care plans to decide urgent requests within 72 hours and standard non-urgent requests within seven calendar days, though none of the CMS-0057-F mandates cover prescription drugs.",
    note: "CMS-0057-F sets decision clocks, written denial reasons, and 2027 electronic API deadlines for medical items and services, excluding prescription drugs.",
    sourceTitle: "CMS Interoperability and Prior Authorization Final Rule (CMS-0057-F) Fact Sheet",
    sourcePublisher: "Centers for Medicare & Medicaid Services",
    sourceUrl: "https://www.cms.gov/files/document/fact-sheet-cms-interoperability-and-prior-authorization-final-rule-cms-0057-f.pdf",
    sourceDate: "2024-01-17",
  },
  {
    id: 9,
    folio: "C-09",
    topic: "Medicaid",
    essaySlug: "when-medicaid-says-no-prior-authorization",
    essayTitle: "When Medicaid Says No: Prior Authorization, Denials, and the Paperwork Burden",
    segments: [
      "Unlike Medicare Advantage, where upheld denials move automatically to an independent reviewer,",
      "federal rules require every state Medicaid managed care program to provide automatic external medical review,",
      "and KFF's state survey found only 15 of 39 responding states offered one as of July 2024,",
      "while only 12 of 38 responding states required electronic denial notices.",
    ],
    alteredIndex: 1,
    alteredSpan: "require every state Medicaid managed care program to provide automatic external medical review",
    correctedSegment: "states are not required federally to offer external medical review in Medicaid managed care,",
    realSentence:
      "Unlike Medicare Advantage, where upheld denials move automatically to an independent reviewer, states are not required federally to offer external medical review in Medicaid managed care, and KFF's state survey found only 15 of 39 responding states offered one as of July 2024, while only 12 of 38 responding states required electronic denial notices.",
    note: "Without automatic independent review, Medicaid enrollees who lose a plan appeal must navigate a state fair hearing on their own.",
    sourceTitle: "Prior Authorization Process Policies in Medicaid Managed Care: Findings from a Survey of State Medicaid Programs",
    sourcePublisher: "KFF",
    sourceUrl: "https://www.kff.org/medicaid/prior-authorization-process-policies-in-medicaid-managed-care-findings-from-a-survey-of-state-medicaid-programs/",
    sourceDate: "2025-08-21",
  },
  {
    id: 10,
    folio: "C-10",
    topic: "Medicaid",
    essaySlug: "when-medicaid-says-no-prior-authorization",
    essayTitle: "When Medicaid Says No: Prior Authorization, Denials, and the Paperwork Burden",
    segments: [
      "In the July 2023 HHS OIG audit of the seven largest Medicaid managed care parent companies,",
      "twelve of the 115 audited plans denied more than 25 percent of prior authorization requests,",
      "twice the audit's 12.5 percent overall denial rate,",
      "and every state Medicaid agency routinely sampled denied claims to check medical accuracy.",
    ],
    alteredIndex: 3,
    alteredSpan: "every state Medicaid agency routinely sampled denied claims to check medical accuracy",
    correctedSegment: "yet most state Medicaid agencies told auditors they did not routinely sample denials.",
    realSentence:
      "In the July 2023 HHS OIG audit of the seven largest Medicaid managed care parent companies, twelve of the 115 audited plans denied more than 25 percent of prior authorization requests, twice the audit's 12.5 percent overall denial rate, yet most state Medicaid agencies told auditors they did not routinely sample denials.",
    note: "Many states told federal auditors they did not even collect managed care prior authorization denial data at the time of the OIG review.",
    sourceTitle: "High Rates of Prior Authorization Denials by Some Plans and Limited State Oversight Raise Concerns About Access to Care in Medicaid Managed Care (OEI-09-19-00350)",
    sourcePublisher: "HHS Office of Inspector General",
    sourceUrl: "https://oig.hhs.gov/reports/all/2023/high-rates-of-prior-authorization-denials-by-some-plans-and-limited-state-oversight-raise-concerns-about-access-to-care-in-medicaid-managed-care/",
    sourceDate: "2023-07-17",
  },
  {
    id: 11,
    folio: "C-11",
    topic: "Neural Data",
    essaySlug: "who-owns-a-thought-neural-data-privacy-laws",
    essayTitle: "Who Owns a Thought? Neural Data Privacy Laws and Brain Devices",
    segments: [
      "As the federal ONC report to Congress explains,",
      "the Health Insurance Portability and Accountability Act of 1996 (HIPAA) automatically protects brainwave streams from retail consumer headsets,",
      "leaving most direct-to-consumer wearable makers outside that perimeter as non-covered entities",
      "unless they contract directly with a hospital or insurer to handle protected health information.",
    ],
    alteredIndex: 1,
    alteredSpan: "automatically protects brainwave streams from retail consumer headsets",
    correctedSegment:
      "the Health Insurance Portability and Accountability Act of 1996 (HIPAA) covers only specific clinical entities, health plans, clearinghouses, and their business associates,",
    realSentence:
      "As the federal ONC report to Congress explains, the Health Insurance Portability and Accountability Act of 1996 (HIPAA) covers only specific clinical entities, health plans, clearinghouses, and their business associates, leaving most direct-to-consumer wearable makers outside that perimeter as non-covered entities unless they contract directly with a hospital or insurer to handle protected health information.",
    note: "Retail headsets and consumer wearables generally fall outside HIPAA, relying instead on company privacy policies and general FTC enforcement.",
    sourceTitle: "Examining Oversight of the Privacy and Security of Health Data Collected by Entities Not Regulated by HIPAA",
    sourcePublisher: "U.S. Department of Health and Human Services (ONC)",
    sourceUrl: "https://healthit.gov/wp-content/uploads/2025/08/non-covered_entities_report_june_17_2016_bb2213.pdf",
    sourceDate: "2016",
  },
  {
    id: 12,
    folio: "C-12",
    topic: "Neural Data",
    essaySlug: "who-owns-a-thought-neural-data-privacy-laws",
    essayTitle: "Who Owns a Thought? Neural Data Privacy Laws and Brain Devices",
    segments: [
      "Colorado became the first U.S. state to enact a neural data privacy statute",
      "when House Bill 24-1058 was signed on April 17, 2024 and took effect on August 7, 2024,",
      "amending the Colorado Privacy Act to cover biological data including central or peripheral nervous system activity,",
      "before twenty-two additional states passed matching neural statutes by July 2026.",
    ],
    alteredIndex: 3,
    alteredSpan: "twenty-two additional states passed matching neural statutes",
    correctedSegment: "with only three additional states enacting neural data laws in effect by July 2026.",
    realSentence:
      "Colorado became the first U.S. state to enact a neural data privacy statute when House Bill 24-1058 was signed on April 17, 2024 and took effect on August 7, 2024, amending the Colorado Privacy Act to cover biological data including central or peripheral nervous system activity, with only three additional states enacting neural data laws in effect by July 2026.",
    note: "By July 2026, only four states had active neural data laws: Colorado, California, Montana, and Connecticut, and each wrote a different legal definition.",
    sourceTitle: "House Bill 24-1058: Protect Privacy of Biological Data (Signed Act)",
    sourcePublisher: "Colorado General Assembly",
    sourceUrl: "https://content.leg.colorado.gov/sites/default/files/2024a_1058_signed.pdf",
    sourceDate: "2024-04-17",
  },
  {
    id: 13,
    folio: "C-13",
    topic: "Neural Data",
    essaySlug: "who-owns-a-thought-neural-data-privacy-laws",
    essayTitle: "Who Owns a Thought? Neural Data Privacy Laws and Brain Devices",
    segments: [
      "California's Senate Bill 1223, effective January 1, 2025,",
      "added neural data to the California Consumer Privacy Act's category of sensitive personal information,",
      "defining it as central or peripheral nervous system activity",
      "including any mental-state inferences calculated from heart rate or other nonneural signals.",
    ],
    alteredIndex: 3,
    alteredSpan: "including any mental-state inferences calculated from heart rate or other nonneural signals",
    correctedSegment: "that is not inferred from nonneural information.",
    realSentence:
      "California's Senate Bill 1223, effective January 1, 2025, added neural data to the California Consumer Privacy Act's category of sensitive personal information, defining it as central or peripheral nervous system activity that is not inferred from nonneural information.",
    note: "Both California and Montana carve out information inferred from nonneural metrics, creating what the Future of Privacy Forum calls the Goldilocks problem.",
    sourceTitle: "Agenda Item 7: Legislative Analysis of SB 1223 (Consumer Privacy: Neural Data)",
    sourcePublisher: "California Privacy Protection Agency",
    sourceUrl: "https://cppa.ca.gov/meetings/materials/20240716_item7_sb_1223.pdf",
    sourceDate: "2024-07-11",
  },
  {
    id: 14,
    folio: "C-14",
    topic: "Neural Data",
    essaySlug: "who-owns-a-thought-neural-data-privacy-laws",
    essayTitle: "Who Owns a Thought? Neural Data Privacy Laws and Brain Devices",
    segments: [
      "Connecticut became the fourth state with an active neural data law",
      "when Public Act 25-113 took effect for neural data on July 1, 2026,",
      "adding neural data to the Connecticut Data Privacy Act's sensitive data list,",
      "with a broad scope covering both the central and peripheral nervous systems.",
    ],
    alteredIndex: 3,
    alteredSpan: "broad scope covering both the central and peripheral nervous systems",
    correctedSegment: "with a narrow scope covering only an individual's central nervous system.",
    realSentence:
      "Connecticut became the fourth state with an active neural data law when Public Act 25-113 took effect for neural data on July 1, 2026, adding neural data to the Connecticut Data Privacy Act's sensitive data list, with a narrow scope covering only an individual's central nervous system.",
    note: "Unlike Colorado, California, and Montana, Connecticut's enacted definition omits peripheral nervous system signals entirely.",
    sourceTitle: "Public Act No. 25-113 (Substitute Senate Bill No. 1295)",
    sourcePublisher: "Connecticut General Assembly",
    sourceUrl: "https://www.cga.ct.gov/2025/act/pa/pdf/2025PA-00113-R00SB-01295-PA.pdf",
    sourceDate: "2025-06-24",
  },
  {
    id: 15,
    folio: "C-15",
    topic: "Neural Data",
    essaySlug: "who-owns-a-thought-neural-data-privacy-laws",
    essayTitle: "Who Owns a Thought? Neural Data Privacy Laws and Brain Devices",
    segments: [
      "In November 2025, UNESCO adopted the Recommendation on the Ethics of Neurotechnology,",
      "the first global standard-setting instrument in the field,",
      "creating binding domestic criminal penalties inside all fifty U.S. states",
      "while forty-six states still lacked a state neural data privacy statute as of July 2026.",
    ],
    alteredIndex: 2,
    alteredSpan: "creating binding domestic criminal penalties inside all fifty U.S. states",
    correctedSegment: "carrying ethical and diplomatic force rather than domestic criminal penalties inside the United States",
    realSentence:
      "In November 2025, UNESCO adopted the Recommendation on the Ethics of Neurotechnology, the first global standard-setting instrument in the field, carrying ethical and diplomatic force rather than domestic criminal penalties inside the United States while forty-six states still lacked a state neural data privacy statute as of July 2026.",
    note: "UNESCO's recommendation calls for informed consent over both direct and inferred mental-state data, but enforcement inside the United States requires domestic law.",
    sourceTitle: "Recommendation on the Ethics of Neurotechnology",
    sourcePublisher: "UNESCO",
    sourceUrl: "https://www.unesco.org/en/legal-affairs/recommendation-ethics-neurotechnology",
    sourceDate: "2025-11-11",
  },
  {
    id: 16,
    folio: "C-16",
    topic: "War PR",
    essaySlug: "how-a-war-gets-sold-committee-on-public-information",
    essayTitle: "How a War Gets Sold: The Committee on Public Information, 1917 to 1919",
    segments: [
      "One week after Congress declared war in April 1917,",
      "President Woodrow Wilson issued Executive Order 2594,",
      "a four-sentence order creating the Committee on Public Information",
      "under the command of a four-star Army general rather than a civilian chairman.",
    ],
    alteredIndex: 3,
    alteredSpan: "a four-star Army general rather than a civilian chairman",
    correctedSegment: "under civilian chairman George Creel alongside three cabinet secretaries.",
    realSentence:
      "One week after Congress declared war in April 1917, President Woodrow Wilson issued Executive Order 2594, a four-sentence order creating the Committee on Public Information under civilian chairman George Creel alongside three cabinet secretaries.",
    note: "Executive Order 2594 paired journalist George Creel as civilian chairman with the Secretaries of State, War, and the Navy.",
    sourceTitle: "Executive Order 2594: Creating Committee on Public Information",
    sourcePublisher: "Wikisource (Original April 13, 1917 Text)",
    sourceUrl: "https://en.wikisource.org/wiki/Executive_Order_2594",
    sourceDate: "1917-04-13",
  },
  {
    id: 17,
    folio: "C-17",
    topic: "War PR",
    essaySlug: "how-a-war-gets-sold-committee-on-public-information",
    essayTitle: "How a War Gets Sold: The Committee on Public Information, 1917 to 1919",
    segments: [
      "According to George Creel's 1920 Complete Report of the Chairman,",
      "the Four Minute Men division grew to 75,000 volunteer speakers across 5,200 communities,",
      "delivering 755,190 documented four-minute speeches to an estimated 314,454,514 listeners",
      "at a federal cost of more than $40 million over eighteen months.",
    ],
    alteredIndex: 3,
    alteredSpan: "more than $40 million",
    correctedSegment: "at a federal cost of little more than $100,000 over eighteen months.",
    realSentence:
      "According to George Creel's 1920 Complete Report of the Chairman, the Four Minute Men division grew to 75,000 volunteer speakers across 5,200 communities, delivering 755,190 documented four-minute speeches to an estimated 314,454,514 listeners at a federal cost of little more than $100,000 over eighteen months.",
    note: "Because local speakers volunteered during movie theater reel changes and civic meetings, the Four Minute Men ran 5.7 years of nonstop talking for little more than $100,000 in federal funds.",
    sourceTitle: "Complete Report of the Chairman of the Committee on Public Information: 1917, 1918, 1919",
    sourcePublisher: "U.S. Government Printing Office (via Internet Archive)",
    sourceUrl: "https://archive.org/stream/completereportof00unit/completereportof00unit_djvu.txt",
    sourceDate: "1920",
  },
  {
    id: 18,
    folio: "C-18",
    topic: "War PR",
    essaySlug: "how-a-war-gets-sold-committee-on-public-information",
    essayTitle: "How a War Gets Sold: The Committee on Public Information, 1917 to 1919",
    segments: [
      "Working with more than 3,000 historians and writers during World War I,",
      "the Committee on Public Information distributed 75 million pamphlets across the United States,",
      "produced 1,438 drawings and visual designs through its Division of Pictorial Publicity,",
      "and banned its own staff from publishing an official daily newspaper.",
    ],
    alteredIndex: 3,
    alteredSpan: "banned its own staff from publishing an official daily newspaper",
    correctedSegment: "and published its own daily newspaper, the Official Bulletin, reaching 100,000 copies a day.",
    realSentence:
      "Working with more than 3,000 historians and writers during World War I, the Committee on Public Information distributed 75 million pamphlets across the United States, produced 1,438 drawings and visual designs through its Division of Pictorial Publicity, and published its own daily newspaper, the Official Bulletin, reaching 100,000 copies a day.",
    note: "Creel built dedicated desks for daily press, syndicated features, film, foreign-language papers, civic education, advertising, and public speaking.",
    sourceTitle: "Complete Report of the Chairman of the Committee on Public Information: 1917, 1918, 1919",
    sourcePublisher: "U.S. Government Printing Office (via Internet Archive)",
    sourceUrl: "https://archive.org/stream/completereportof00unit/completereportof00unit_djvu.txt",
    sourceDate: "1920",
  },
  {
    id: 19,
    folio: "C-19",
    topic: "War PR",
    essaySlug: "how-a-war-gets-sold-committee-on-public-information",
    essayTitle: "How a War Gets Sold: The Committee on Public Information, 1917 to 1919",
    segments: [
      "In his 1928 book Propaganda, former CPI staffer Edward L. Bernays cited a wartime British example",
      "in which military evacuation hospitals drew public criticism because citizens expected extended care,",
      "so officials doubled the nursing staff at every front-line ward",
      "and the public criticism disappeared.",
    ],
    alteredIndex: 2,
    alteredSpan: "doubled the nursing staff at every front-line ward",
    correctedSegment: "so officials renamed them evacuation posts",
    realSentence:
      "In his 1928 book Propaganda, former CPI staffer Edward L. Bernays cited a wartime British example in which military evacuation hospitals drew public criticism because citizens expected extended care, so officials renamed them evacuation posts and the public criticism disappeared.",
    note: "Bernays used the example to show how changing a single label resets public expectations without changing the underlying operation.",
    sourceTitle: "Propaganda",
    sourcePublisher: "Horace Liveright, Inc. (via Project Gutenberg)",
    sourceUrl: "https://www.gutenberg.org/cache/epub/78634/pg78634.txt",
    sourceDate: "1928",
  },
  {
    id: 20,
    folio: "C-20",
    topic: "War PR",
    essaySlug: "how-a-war-gets-sold-committee-on-public-information",
    essayTitle: "How a War Gets Sold: The Committee on Public Information, 1917 to 1919",
    segments: [
      "National Archives Record Group 63 preserves the files of the Committee on Public Information,",
      "which ended domestic operations after the November 1918 Armistice",
      "and closed its remaining foreign bureaus in June 1919,",
      "before Congress made the agency a permanent cabinet department in 1920.",
    ],
    alteredIndex: 3,
    alteredSpan: "before Congress made the agency a permanent cabinet department in 1920",
    correctedSegment: "dissolving the temporary wartime agency in 1919.",
    realSentence:
      "National Archives Record Group 63 preserves the files of the Committee on Public Information, which ended domestic operations after the November 1918 Armistice and closed its remaining foreign bureaus in June 1919, dissolving the temporary wartime agency in 1919.",
    note: "When the committee dissolved in 1919, its veterans carried wartime persuasion methods straight into peacetime public relations and Madison Avenue agencies.",
    sourceTitle: "Records of the Committee on Public Information (RG 63)",
    sourcePublisher: "National Archives",
    sourceUrl: "https://www.archives.gov/research/foreign-policy/related-records/rg-63",
    sourceDate: "2021",
  },
  {
    id: 21,
    folio: "C-21",
    topic: "Campaign Money",
    essaySlug: "what-money-may-buy-buckley-to-2026",
    essayTitle: "What Money May Buy in an Election: Fifty Years After Buckley v. Valeo",
    segments: [
      "On January 30, 1976, the Supreme Court issued its ruling in Buckley v. Valeo,",
      "upholding ceilings on direct contributions to federal candidates and disclosure rules,",
      "while upholding the $1,000 cap on independent political expenditures",
      "and creating the two-track system that still governs federal races fifty years later.",
    ],
    alteredIndex: 2,
    alteredSpan: "upholding the $1,000 cap on independent political expenditures",
    correctedSegment: "while striking down overall campaign spending caps and the $1,000 cap on independent expenditures",
    realSentence:
      "On January 30, 1976, the Supreme Court issued its ruling in Buckley v. Valeo, upholding ceilings on direct contributions to federal candidates and disclosure rules, while striking down overall campaign spending caps and the $1,000 cap on independent expenditures and creating the two-track system that still governs federal races fifty years later.",
    note: "Buckley v. Valeo split campaign finance in half: direct contributions stayed capped while independent spending and candidate self-funding were freed from ceilings.",
    sourceTitle: "Buckley v. Valeo, 424 U.S. 1",
    sourcePublisher: "Legal Information Institute, Cornell Law School",
    sourceUrl: "https://www.law.cornell.edu/supremecourt/text/424/1",
    sourceDate: "1976-01-30",
  },
  {
    id: 22,
    folio: "C-22",
    topic: "Campaign Money",
    essaySlug: "what-money-may-buy-buckley-to-2026",
    essayTitle: "What Money May Buy in an Election: Fifty Years After Buckley v. Valeo",
    segments: [
      "Two months after Citizens United v. FEC ended the ban on corporate independent election ads in January 2010,",
      "the D.C. Circuit ruled in SpeechNow.org v. FEC on March 26, 2010",
      "that contribution caps on independent expenditure-only committees were unconstitutional,",
      "while also lifting the ban on direct corporate donations to federal candidates.",
    ],
    alteredIndex: 3,
    alteredSpan: "lifting the ban on direct corporate donations to federal candidates",
    correctedSegment: "while leaving reporting rules and the ban on direct corporate contributions standing.",
    realSentence:
      "Two months after Citizens United v. FEC ended the ban on corporate independent election ads in January 2010, the D.C. Circuit ruled in SpeechNow.org v. FEC on March 26, 2010 that contribution caps on independent expenditure-only committees were unconstitutional, while leaving reporting rules and the ban on direct corporate contributions standing.",
    note: "SpeechNow.org v. FEC created the legal foundation for Super PACs without allowing corporations to donate directly from treasury funds to candidates.",
    sourceTitle: "Court Cases: SpeechNow.org v. FEC",
    sourcePublisher: "Federal Election Commission",
    sourceUrl: "https://www.fec.gov/legal-resources/court-cases/speechnoworg-v-fec/",
    sourceDate: "2026",
  },
  {
    id: 23,
    folio: "C-23",
    topic: "Campaign Money",
    essaySlug: "what-money-may-buy-buckley-to-2026",
    essayTitle: "What Money May Buy in an Election: Fifty Years After Buckley v. Valeo",
    segments: [
      "In its 2025 to 2026 contribution limits notice published January 30, 2025,",
      "the Federal Election Commission set the individual cap to a federal candidate at $35,000 per election,",
      "equal to $7,000 across a primary and general election,",
      "alongside $44,300 per calendar year to a national committee.",
    ],
    alteredIndex: 1,
    alteredSpan: "$35,000 per election",
    correctedSegment: "the Federal Election Commission set the individual cap to a federal candidate at $3,500 per election,",
    realSentence:
      "In its 2025 to 2026 contribution limits notice published January 30, 2025, the Federal Election Commission set the individual cap to a federal candidate at $3,500 per election, equal to $7,000 across a primary and general election, alongside $44,300 per calendar year to a national committee.",
    note: "Direct individual gifts to a federal candidate are capped at $3,500 per election, while donations to independent expenditure-only Super PACs carry no cap.",
    sourceTitle: "Contribution Limits for 2025 to 2026",
    sourcePublisher: "Federal Election Commission",
    sourceUrl: "https://www.fec.gov/updates/contribution-limits-for-2025-2026/",
    sourceDate: "2025-01-30",
  },
  {
    id: 24,
    folio: "C-24",
    topic: "Campaign Money",
    essaySlug: "what-money-may-buy-buckley-to-2026",
    essayTitle: "What Money May Buy in an Election: Fifty Years After Buckley v. Valeo",
    segments: [
      "In the FEC's 24-month statistical summary of the 2023 to 2024 election cycle,",
      "109 presidential candidates raised $2 billion and congressional candidates collected $3.8 billion,",
      "while political action committees raised approximately $15.7 billion",
      "and reported independent expenditures totaled $440 million.",
    ],
    alteredIndex: 3,
    alteredSpan: "$440 million",
    correctedSegment: "and reported independent expenditures totaled $4.4 billion.",
    realSentence:
      "In the FEC's 24-month statistical summary of the 2023 to 2024 election cycle, 109 presidential candidates raised $2 billion and congressional candidates collected $3.8 billion, while political action committees raised approximately $15.7 billion and reported independent expenditures totaled $4.4 billion.",
    note: "Reported independent expenditures hit $4.4 billion in 2023 to 2024, more than 1.25 million times the $3,500 individual per-election candidate cap.",
    sourceTitle: "Statistical Summary of 24-Month Campaign Activity of the 2023 to 2024 Election Cycle",
    sourcePublisher: "Federal Election Commission",
    sourceUrl: "https://www.fec.gov/updates/statistical-summary-of-24-month-campaign-activity-of-the-2023-2024-election-cycle/",
    sourceDate: "2025",
  },
  {
    id: 25,
    folio: "C-25",
    topic: "Campaign Money",
    essaySlug: "what-money-may-buy-buckley-to-2026",
    essayTitle: "What Money May Buy in an Election: Fifty Years After Buckley v. Valeo",
    segments: [
      "According to FEC Independent Expenditure Table 3 for congressional races in 2023 to 2024,",
      "traditional registered PACs spent roughly $50.4 million on congressional independent expenditures,",
      "hybrid PACs with non-contribution accounts spent about $578.3 million,",
      "and Super PACs spent less than traditional PACs at $38.2 million.",
    ],
    alteredIndex: 3,
    alteredSpan: "less than traditional PACs at $38.2 million",
    correctedSegment: "and Super PACs alone spent $1.49 billion ($1,490,142,156).",
    realSentence:
      "According to FEC Independent Expenditure Table 3 for congressional races in 2023 to 2024, traditional registered PACs spent roughly $50.4 million on congressional independent expenditures, hybrid PACs with non-contribution accounts spent about $578.3 million, and Super PACs alone spent $1.49 billion ($1,490,142,156).",
    note: "Super PACs outspent traditional registered PACs nearly thirty to one on congressional independent expenditures during the 2023 to 2024 cycle.",
    sourceTitle: "Independent Expenditure Table 3: Congressional Candidates (2023 to 2024)",
    sourcePublisher: "Federal Election Commission",
    sourceUrl: "https://www.fec.gov/resources/campaign-finance-statistics/2024/tables/ie/IE3_2024_24m.pdf",
    sourceDate: "2025-03-27",
  },
  {
    id: 26,
    folio: "C-26",
    topic: "SAT 1600",
    essaySlug: "the-perfect-score-sat-1600-admissions-2026",
    essayTitle: "The Perfect Score: How Rare a 1600 Is and How Admissions Use Tests Now",
    segments: [
      "According to the College Board's 2026 SAT Suite of Assessments Annual Report,",
      "1,954,833 students in the graduating class of 2026 took the exam,",
      "and exactly 6,910 students earned a perfect 1600,",
      "a rate of 0.04 percent, or roughly one in every 2,829 test takers.",
    ],
    alteredIndex: 2,
    alteredSpan: "6,910 students",
    correctedSegment: "and exactly 691 students earned a perfect 1600,",
    realSentence:
      "According to the College Board's 2026 SAT Suite of Assessments Annual Report, 1,954,833 students in the graduating class of 2026 took the exam, and exactly 691 students earned a perfect 1600, a rate of 0.04 percent, or roughly one in every 2,829 test takers.",
    note: "Out of nearly two million students in the Class of 2026, only 691 reached 1600 on the digital SAT.",
    sourceTitle: "2026 SAT Suite of Assessments Annual Report: Total Group",
    sourcePublisher: "College Board",
    sourceUrl: "https://reports.collegeboard.org/media/pdf/2026-total-group-sat-suite-of-assessments-annual-report-ada.pdf",
    sourceDate: "2026-10",
  },
  {
    id: 27,
    folio: "C-27",
    topic: "SAT 1600",
    essaySlug: "the-perfect-score-sat-1600-admissions-2026",
    essayTitle: "The Perfect Score: How Rare a 1600 Is and How Admissions Use Tests Now",
    segments: [
      "In the College Board's Class of 2026 total group results,",
      "the mean total SAT score was 1045, up from 1029 in 2025,",
      "with half of all students scoring 1030 or below,",
      "and 29 percent reaching the top 1400 to 1600 reporting band.",
    ],
    alteredIndex: 3,
    alteredSpan: "29 percent",
    correctedSegment: "and only 9 percent (167,152 students) reaching the top 1400 to 1600 reporting band.",
    realSentence:
      "In the College Board's Class of 2026 total group results, the mean total SAT score was 1045, up from 1029 in 2025, with half of all students scoring 1030 or below, and only 9 percent (167,152 students) reaching the top 1400 to 1600 reporting band.",
    note: "In the Class of 2026, 29 percent of students scored in the 800 to 990 band, while 9 percent reached 1400 to 1600.",
    sourceTitle: "2026 SAT Suite of Assessments Annual Report: Total Group",
    sourcePublisher: "College Board",
    sourceUrl: "https://reports.collegeboard.org/media/pdf/2026-total-group-sat-suite-of-assessments-annual-report-ada.pdf",
    sourceDate: "2026-10",
  },
  {
    id: 28,
    folio: "C-28",
    topic: "SAT 1600",
    essaySlug: "the-perfect-score-sat-1600-admissions-2026",
    essayTitle: "The Perfect Score: How Rare a 1600 Is and How Admissions Use Tests Now",
    segments: [
      "Researchers at Opportunity Insights analyzed admissions and transcript data across Ivy-Plus universities",
      "and found that standardized test scores were four times less predictive of first-year college GPA than high school grades,",
      "with 1600 SAT or 36 ACT scorers earning a first-year GPA 0.43 points higher on a 4.0 scale",
      "than peers with 1200 SAT or 25 ACT scores.",
    ],
    alteredIndex: 1,
    alteredSpan: "four times less predictive",
    correctedSegment: "and found that standardized test scores were four times more predictive of first-year college GPA than high school grades,",
    realSentence:
      "Researchers at Opportunity Insights analyzed admissions and transcript data across Ivy-Plus universities and found that standardized test scores were four times more predictive of first-year college GPA than high school grades, with 1600 SAT or 36 ACT scorers earning a first-year GPA 0.43 points higher on a 4.0 scale than peers with 1200 SAT or 25 ACT scores.",
    note: "A 4.0 high school GPA predicted only a 0.1-point higher first-year college GPA than a 3.2 high school GPA, while top test scores predicted a 0.43-point difference.",
    sourceTitle: "Standardized Test Scores and Academic Performance at Ivy-Plus Colleges",
    sourcePublisher: "Opportunity Insights",
    sourceUrl: "https://opportunityinsights.org/paper/test-scores/",
    sourceDate: "2024-01",
  },
  {
    id: 29,
    folio: "C-29",
    topic: "SAT 1600",
    essaySlug: "the-perfect-score-sat-1600-admissions-2026",
    essayTitle: "The Perfect Score: How Rare a 1600 Is and How Admissions Use Tests Now",
    segments: [
      "In April 2024, Harvard announced in the Harvard Gazette",
      "that required SAT or ACT scores would return starting with fall 2025 admission,",
      "citing evidence that withholding scores under test-optional rules can hurt promising applicants from less-resourced high schools,",
      "while Stanford and Cornell kept standardized testing permanently optional.",
    ],
    alteredIndex: 3,
    alteredSpan: "Stanford and Cornell kept standardized testing permanently optional",
    correctedSegment: "and both Stanford and Cornell also reinstated mandatory testing for first-year applicants.",
    realSentence:
      "In April 2024, Harvard announced in the Harvard Gazette that required SAT or ACT scores would return starting with fall 2025 admission, citing evidence that withholding scores under test-optional rules can hurt promising applicants from less-resourced high schools, and both Stanford and Cornell also reinstated mandatory testing for first-year applicants.",
    note: "Between 2024 and 2026, Harvard, Stanford, and Cornell all reinstated mandatory SAT or ACT scores for first-year applicants.",
    sourceTitle: "Harvard Announces Return to Required Testing",
    sourcePublisher: "The Harvard Gazette",
    sourceUrl: "https://news.harvard.edu/gazette/story/2024/04/harvard-announces-return-to-required-testing/",
    sourceDate: "2024-04-11",
  },
  {
    id: 30,
    folio: "C-30",
    topic: "SAT 1600",
    essaySlug: "the-perfect-score-sat-1600-admissions-2026",
    essayTitle: "The Perfect Score: How Rare a 1600 Is and How Admissions Use Tests Now",
    segments: [
      "In the College Board's 2026 Annual Report, sixty-five percent of test takers (over 1.26 million students)",
      "tested at least once through SAT School Day across more than 10,000 high schools,",
      "and 123,750 students tested using a fee waiver,",
      "while fewer than 20 percent of underrepresented minority students posted SAT scores affirming or exceeding their high school grades.",
    ],
    alteredIndex: 3,
    alteredSpan: "fewer than 20 percent",
    correctedSegment: "while more than 82 percent of underrepresented minority students posted SAT scores affirming or exceeding their high school grades.",
    realSentence:
      "In the College Board's 2026 Annual Report, sixty-five percent of test takers (over 1.26 million students) tested at least once through SAT School Day across more than 10,000 high schools, and 123,750 students tested using a fee waiver, while more than 82 percent of underrepresented minority students posted SAT scores affirming or exceeding their high school grades.",
    note: "College Board reported that more than 1.3 million students in the Class of 2026 posted SAT scores affirming or exceeding their high school grades, including more than 82 percent of underrepresented minority students and over 81 percent of rural and small-town students.",
    sourceTitle: "2026 SAT Suite of Assessments Annual Report: Total Group",
    sourcePublisher: "College Board",
    sourceUrl: "https://reports.collegeboard.org/media/pdf/2026-total-group-sat-suite-of-assessments-annual-report-ada.pdf",
    sourceDate: "2026-10",
  },
];

export function utcDayKey(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function dailyPuzzleIndex(date: Date = new Date()): number {
  const dayStart = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const diffDays = Math.floor((dayStart - ANCHOR_UTC_MS) / 86_400_000);
  return ((diffDays % PUZZLES.length) + PUZZLES.length) % PUZZLES.length;
}

export function isConsecutiveDay(prevDay: string, currentDay: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(prevDay) || !/^\d{4}-\d{2}-\d{2}$/.test(currentDay)) return false;
  const [py, pm, pd] = prevDay.split("-").map(Number);
  const [cy, cm, cd] = currentDay.split("-").map(Number);
  const diff = Date.UTC(cy, cm - 1, cd) - Date.UTC(py, pm - 1, pd);
  return diff === 86_400_000;
}

export type PuzzleRecord = {
  tries: number;
  won: boolean;
  date: string;
};

export type DailyRecord = {
  puzzleId: number;
  tries: number;
  won: boolean;
};

export type SavedProgress = {
  solved: Record<number, PuzzleRecord>;
  dailyCompleted: Record<string, DailyRecord>;
  streak: number;
  bestStreak: number;
  lastDailyDate: string;
};

export const EMPTY_PROGRESS: SavedProgress = {
  solved: {},
  dailyCompleted: {},
  streak: 0,
  bestStreak: 0,
  lastDailyDate: "",
};

export function effectiveStreak(
  progress: Pick<SavedProgress, "streak" | "lastDailyDate">,
  todayKey: string,
): number {
  if (!progress.streak || !progress.lastDailyDate) return 0;
  if (progress.lastDailyDate === todayKey || isConsecutiveDay(progress.lastDailyDate, todayKey)) {
    return progress.streak;
  }
  return 0;
}

export function dailyRecordForDate(
  progress: SavedProgress,
  todayKey: string,
  todayPuzzleId: number,
): DailyRecord | null {
  const byDate = progress.dailyCompleted[todayKey];
  if (byDate) return byDate;
  if (progress.lastDailyDate === todayKey) {
    const legacy = progress.solved[todayPuzzleId];
    if (legacy && legacy.date === todayKey) {
      return { puzzleId: todayPuzzleId, tries: legacy.tries, won: legacy.won };
    }
  }
  return null;
}

export function applyCompletion(
  progress: SavedProgress,
  opts: { puzzleId: number; isToday: boolean; todayKey: string; won: boolean; tries: number },
): SavedProgress {
  const { puzzleId, isToday, todayKey, won, tries } = opts;
  const alreadyCompletedToday = Boolean(dailyRecordForDate(progress, todayKey, puzzleId));

  let nextStreak = effectiveStreak(progress, todayKey);
  let nextBest = progress.bestStreak;
  let nextLastDaily = progress.lastDailyDate;
  const nextDailyCompleted = { ...progress.dailyCompleted };

  if (isToday && !alreadyCompletedToday) {
    if (won) {
      if (isConsecutiveDay(progress.lastDailyDate, todayKey)) {
        nextStreak = progress.streak + 1;
      } else {
        nextStreak = 1;
      }
      nextBest = Math.max(progress.bestStreak, nextStreak);
    } else {
      nextStreak = 0;
    }
    nextLastDaily = todayKey;
    nextDailyCompleted[todayKey] = { puzzleId, tries, won };
  }

  const prevSolved = progress.solved[puzzleId];
  const nextSolved: Record<number, PuzzleRecord> = {
    ...progress.solved,
    [puzzleId]:
      !prevSolved || (won && !prevSolved.won) || isToday
        ? { tries, won, date: todayKey }
        : prevSolved,
  };

  return {
    solved: nextSolved,
    dailyCompleted: nextDailyCompleted,
    streak: nextStreak,
    bestStreak: nextBest,
    lastDailyDate: nextLastDaily,
  };
}

export function buildShareCard(
  puzzle: CorrectionPuzzle,
  tries: number,
  won: boolean,
  streak: number,
  solvedCount: number,
): string {
  const marks: string[] = [];
  if (won) {
    for (let i = 1; i < tries; i++) marks.push("[.]");
    marks.push("[X]");
  } else {
    for (let i = 0; i < Math.min(tries, MAX_TRIES); i++) marks.push("[.]");
    marks.push("[R]");
  }
  const outcome = won
    ? `Caught the edit on try ${tries} of ${MAX_TRIES}`
    : "Reviewed the public record";
  const streakLabel = streak === 1 ? "1 day" : `${streak} days`;
  return [
    `Today's Correction ${puzzle.folio} | The Ironic Ineptocracy`,
    `Record: ${puzzle.topic}`,
    `Result: ${outcome} ${marks.join(" ")}`,
    `Streak: ${streakLabel} | Archive: ${solvedCount}/${PUZZLES.length}`,
    "https://ironicineptocracy.com/correction/",
  ].join("\n");
}
