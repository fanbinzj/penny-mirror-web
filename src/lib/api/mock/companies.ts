/**
 * Fictional companies behind the sample tickers. The board's own tickers are listed by hand;
 * any other symbol gets a generated company, so every stock page has something to show.
 */
import type { Locale } from "@/i18n/routing";
import { seededRandom } from "./random";

type Text = Record<Locale, string>;

export const SECTORS = {
  biotech: { zh: "生物科技", en: "Biotechnology", group: "health" },
  pharma: { zh: "制药", en: "Pharmaceuticals", group: "health" },
  medical: { zh: "医疗器械", en: "Medical devices", group: "health" },
  semis: { zh: "半导体", en: "Semiconductors", group: "tech" },
  software: { zh: "软件", en: "Software", group: "tech" },
  ai: { zh: "人工智能", en: "Artificial intelligence", group: "tech" },
  telecom: { zh: "通信", en: "Communications", group: "tech" },
  crypto: { zh: "数字资产", en: "Digital assets", group: "finance" },
  insurance: { zh: "保险", en: "Insurance", group: "finance" },
  energy: { zh: "新能源", en: "Clean energy", group: "energy" },
  mining: { zh: "矿业", en: "Mining", group: "energy" },
  ev: { zh: "电动车", en: "Electric vehicles", group: "industrial" },
  shipping: { zh: "航运", en: "Shipping", group: "industrial" },
  logistics: { zh: "物流", en: "Logistics", group: "industrial" },
  chemicals: { zh: "化工", en: "Chemicals", group: "industrial" },
  food: { zh: "食品", en: "Food", group: "consumer" },
  retail: { zh: "零售", en: "Retail", group: "consumer" },
  gaming: { zh: "游戏", en: "Gaming", group: "consumer" },
  travel: { zh: "旅游", en: "Travel", group: "consumer" },
} as const satisfies Record<string, Text & { group: string }>;

export type Sector = keyof typeof SECTORS;

export interface Company {
  symbol: string;
  name: string;
  sector: Sector;
  exchange: "NASDAQ" | "NYSE American";
  listing: "NASDAQ CM" | "NASDAQ GM" | "NYSE American";
  float: number;
  sharesOutstanding: number;
  shortInterestPct: number;
  institutionalPct: number;
  avgVolume30d: number;
}

const M = 1_000_000;

type Listed = Omit<Company, "symbol" | "exchange" | "listing"> & { listing?: Company["listing"] };

/** The tickers on the design's boards. Floats follow the draft's 异动榜 board where it gives them. */
const LISTED: Record<string, Listed> = {
  KRVX: { name: "Kravix Therapeutics", sector: "biotech", float: 6.2 * M, sharesOutstanding: 6.9 * M, shortInterestPct: 18.4, institutionalPct: 3.1, avgVolume30d: 1.1 * M },
  ZNTQ: { name: "Zentiq Systems", sector: "semis", float: 3.1 * M, sharesOutstanding: 4.4 * M, shortInterestPct: 9.6, institutionalPct: 1.8, avgVolume30d: 1.6 * M },
  HDXN: { name: "Hadex Nexus AI", sector: "ai", float: 5.5 * M, sharesOutstanding: 8.2 * M, shortInterestPct: 6.3, institutionalPct: 4.4, avgVolume30d: 0.6 * M },
  BRQL: { name: "Briquel Software", sector: "software", float: 9.9 * M, sharesOutstanding: 12.7 * M, shortInterestPct: 4.2, institutionalPct: 11.5, avgVolume30d: 0.5 * M, listing: "NASDAQ GM" },
  PXRB: { name: "Praxira Biopharma", sector: "pharma", float: 8.4 * M, sharesOutstanding: 10.1 * M, shortInterestPct: 12.7, institutionalPct: 6.0, avgVolume30d: 0.9 * M },
  CXTA: { name: "Cortexa Medical", sector: "medical", float: 2.4 * M, sharesOutstanding: 3.0 * M, shortInterestPct: 3.5, institutionalPct: 2.2, avgVolume30d: 1.4 * M },
  VELN: { name: "Velon Foods", sector: "food", float: 15.0 * M, sharesOutstanding: 21.3 * M, shortInterestPct: 5.1, institutionalPct: 8.9, avgVolume30d: 0.4 * M, listing: "NYSE American" },
  NRFE: { name: "Norfield Energy", sector: "energy", float: 18.2 * M, sharesOutstanding: 24.0 * M, shortInterestPct: 7.8, institutionalPct: 5.5, avgVolume30d: 0.5 * M },
  TQRS: { name: "Torqus Mobility", sector: "ev", float: 22.6 * M, sharesOutstanding: 25.9 * M, shortInterestPct: 15.2, institutionalPct: 2.7, avgVolume30d: 1.9 * M },
  MOLA: { name: "Mola Crypto Holdings", sector: "crypto", float: 11.8 * M, sharesOutstanding: 14.6 * M, shortInterestPct: 10.9, institutionalPct: 3.9, avgVolume30d: 0.7 * M },
  LUMQ: { name: "Lumiq Networks", sector: "telecom", float: 4.0 * M, sharesOutstanding: 5.2 * M, shortInterestPct: 2.9, institutionalPct: 7.4, avgVolume30d: 0.3 * M },
  VOXA: { name: "Voxa AI", sector: "ai", float: 9.1 * M, sharesOutstanding: 13.8 * M, shortInterestPct: 8.1, institutionalPct: 9.2, avgVolume30d: 0.2 * M },
  WRDN: { name: "Warden Insurance Group", sector: "insurance", float: 12.5 * M, sharesOutstanding: 16.0 * M, shortInterestPct: 1.6, institutionalPct: 14.3, avgVolume30d: 0.3 * M, listing: "NYSE American" },
  YTRV: { name: "Ytrove Travel", sector: "travel", float: 16.3 * M, sharesOutstanding: 19.5 * M, shortInterestPct: 6.6, institutionalPct: 4.1, avgVolume30d: 0.1 * M },
  ZLOG: { name: "Zenlog Freight", sector: "logistics", float: 20.0 * M, sharesOutstanding: 26.4 * M, shortInterestPct: 3.3, institutionalPct: 10.6, avgVolume30d: 0.1 * M },
  KEMX: { name: "Kemex Chemicals", sector: "chemicals", float: 28.9 * M, sharesOutstanding: 33.0 * M, shortInterestPct: 4.7, institutionalPct: 12.1, avgVolume30d: 0.2 * M, listing: "NYSE American" },
};

const SUFFIXES: Record<Sector, readonly string[]> = {
  biotech: ["Therapeutics", "Biosciences", "Bio"],
  pharma: ["Pharma", "Biopharma", "Pharmaceuticals"],
  medical: ["Medical", "Health", "Surgical"],
  semis: ["Semiconductor", "Microsystems", "Silicon"],
  software: ["Software", "Labs", "Cloud"],
  ai: ["AI", "Intelligence", "Data"],
  telecom: ["Networks", "Telecom", "Wireless"],
  crypto: ["Digital", "Blockchain", "Crypto Holdings"],
  insurance: ["Insurance", "Assurance", "Financial"],
  energy: ["Energy", "Power", "Solar"],
  mining: ["Mining", "Minerals", "Resources"],
  ev: ["Mobility", "Motors", "EV"],
  shipping: ["Shipping", "Maritime", "Tankers"],
  logistics: ["Logistics", "Freight", "Supply"],
  chemicals: ["Chemicals", "Materials", "Polymers"],
  food: ["Foods", "Farms", "Brands"],
  retail: ["Retail", "Stores", "Commerce"],
  gaming: ["Games", "Interactive", "Entertainment"],
  travel: ["Travel", "Hospitality", "Air"],
};

const VOWELS = "aeiou";
const isVowel = (letter: string) => VOWELS.includes(letter.toLowerCase());

/** A pronounceable brand from a ticker: "QBTX" → "Qabotix". */
function brandFromSymbol(symbol: string, pickVowel: () => string): string {
  const letters = symbol.replace(/[^A-Z]/gi, "").toLowerCase().split("");
  let brand = "";
  letters.forEach((letter, i) => {
    brand += letter;
    const following = letters[i + 1];
    if (following && !isVowel(letter) && !isVowel(following)) brand += pickVowel();
  });
  if (!isVowel(brand.at(-1) ?? "a") && brand.length < 5) brand += pickVowel();
  return brand.charAt(0).toUpperCase() + brand.slice(1);
}

const SECTOR_KEYS = Object.keys(SECTORS) as Sector[];

/** The company behind a ticker: one from the board, or a generated one. */
export function companyFor(symbol: string): Company {
  const listed = LISTED[symbol];
  if (listed) {
    const listing = listed.listing ?? "NASDAQ CM";
    return { ...listed, symbol, listing, exchange: listing === "NYSE American" ? "NYSE American" : "NASDAQ" };
  }
  const random = seededRandom(`company:${symbol}`);
  const sector = random.pick(SECTOR_KEYS);
  const float = Math.round(random.between(1.5, 40) * 10) / 10;
  const listing = random.chance(0.8) ? "NASDAQ CM" : random.chance(0.5) ? "NASDAQ GM" : "NYSE American";
  return {
    symbol,
    name: `${brandFromSymbol(symbol, () => random.pick(VOWELS.split("")))} ${random.pick(SUFFIXES[sector])}`,
    sector,
    exchange: listing === "NYSE American" ? "NYSE American" : "NASDAQ",
    listing,
    float: float * M,
    sharesOutstanding: Math.round(float * random.between(1.1, 1.6) * 10) / 10 * M,
    shortInterestPct: Math.round(random.between(1, 20) * 10) / 10,
    institutionalPct: Math.round(random.between(1, 18) * 10) / 10,
    avgVolume30d: Math.round(random.between(0.1, 2.5) * 10) / 10 * M,
  };
}

export function sectorName(sector: Sector, locale: Locale): string {
  return SECTORS[sector][locale];
}

export function sectorGroup(sector: Sector): string {
  return SECTORS[sector].group;
}

/** Whether a ticker is one of the hand-written board companies. */
export function isListedSample(symbol: string): boolean {
  return symbol in LISTED;
}
