import type { SourceRef } from "@/lib/data/schema";
import { kddiCapital } from "./kddi-capital";
import { nttCapital } from "./ntt-capital";
import { nttCash } from "./ntt-cash";
import { rakutenCapital } from "./rakuten-capital";
import { rakutenCash } from "./rakuten-cash";
import { softbankCapital } from "./softbank-capital";
import { necRatioBalances } from "./nec-balances";
import { hitachiRatioBalances } from "./hitachi-balances";
import { fujitsuRatioBalances } from "./fujitsu-balances";
import { fujitsuEbitdaHistory, hitachiEbitdaHistory, necEbitdaHistory } from "./new-company-ebitda";
import { fujitsuReports, hitachiReports, necReports } from "./new-company-annual";

/**
 * Balance and annual EBITDA inputs for the site-calculated comparison ratios
 * (ROIC / net profit margin / net debt to EBITDA). Amounts are millions of
 * yen. Retrieved 2026-12-29 from primary sources; see per-company notes for
 * consolidation scope. Missing basis values stay null (never estimated).
 */
const RETRIEVED_AT = "2026-12-29";
const ref = (label: string, url: string, docType: SourceRef["docType"] = "その他"): SourceRef => ({
  label,
  url,
  retrievedAt: RETRIEVED_AT,
  docType,
});

export type RatioBalance = {
  period: string;
  debt: number | null;
  equity: number | null;
  cash: number | null;
  sources: readonly SourceRef[];
};

export type AnnualRatioInput = {
  /** Calendar year in which the fiscal year ends (2026 = year ending Mar 2026 / Dec 2025 is 2025). */
  endingYear: number;
  debt: number | null;
  equity: number | null;
  cash: number | null;
  ebitda: number | null;
  sources: readonly SourceRef[];
};

function newAnnualInputs(balances: readonly RatioBalance[], history: { ebitda: readonly number[]; sources: readonly SourceRef[] }, historyStart: number, annualEbitda: Readonly<Record<number, { value: number; source: SourceRef }>> = {}): AnnualRatioInput[] {
  return balances.filter((balance) => balance.period.endsWith("-q4")).map((balance) => {
    const fiscalYear = Number(balance.period.slice(2, 6));
    const offset = (fiscalYear - historyStart) * 4;
    const quarters = offset < 0 ? [] : history.ebitda.slice(offset, offset + 4);
    return { endingYear: fiscalYear + 1, debt: balance.debt, equity: balance.equity, cash: balance.cash,
      ebitda: annualEbitda[fiscalYear]?.value ?? (quarters.length === 4 ? quarters.reduce((sum, value) => sum + value, 0) : null),
      sources: [...balance.sources, ...history.sources, ...(annualEbitda[fiscalYear] ? [annualEbitda[fiscalYear].source] : [])] };
  });
}

export const ratioDefinitionNotes: Record<string, string> = {
  ntt: "有利子負債は2025年度Q2まで銀行連結前の連結借入債務、Q3以降は金融事業を除く会社公表値。現金はQ3以降、銀行分を差し引いた概算（銀行以外の金融事業分を含む）。自己資本とEBITDAは金融事業を含む連結値のため、範囲が完全には一致しません。",
  rakuten: "有利子負債は連結貸借対照表の「社債及び借入金」のみ（証券・カード・銀行事業の借入金を除く分離表示は2020年12月期以降）。現金は連結現金から金融5社の単体現預金を差し引いた参考値で、連結消去を反映せずマイナスになる期があります。自己資本とEBITDAは連結値です。",
  kddi: "有利子負債と現預金はauフィナンシャルホールディングスを除く値（現預金は開示ネットデットからの差引算出。除外ベースの開示は2023年3月期以降）。自己資本とEBITDAは金融事業を含む連結値（2025年度以降は調整後EBITDA）のため、範囲が完全には一致しません。",
  softbank: "有利子負債と現金はLINEヤフーグループ・PayPay等を除くデータシート値（十億円単位開示の百万円換算、除外ベースの負債は2021年3月期以降、現金は2024年3月期以降）。自己資本と調整後EBITDAは連結値のため、範囲が完全には一致しません。",
  nec: "連結財政状態計算書の社債及び借入金とリース負債（流動・非流動）の合計、連結現金及び現金同等物、親会社所有者帰属持分を使用。EBITDAは売上総利益−販管費＋減価償却費及び償却費による参考値です。年次は2015年度（IFRS組替値）からで、2018年度以前はリース負債の別掲がなく、2019年度のIFRS16適用前後でリース範囲が異なります。2014年度は日本基準で範囲が異なるため表示しません。",
  hitachi: "連結財政状態計算書の短期借入金・償還期長期債務・長期債務の合計を有利子負債とする参考値で、その他の金融負債に含まれるリース負債は含まない。現金、親会社株主持分、EBITDAは連結値。年次EBITDAは会社公表値のある2018年度以降で、2014〜2017年度のネットデット/EBITDAは公表EBITDAを確認できていないため表示しません。",
  fujitsu: "連結の借入金及びリース負債（流動・非流動）の合計、現金及び現金同等物、親会社所有者帰属持分を使用。営業利益は継続事業、親会社帰属利益には非継続事業を含む。2023年度年次EBITDAは継続事業の営業利益149,326百万円に継続事業の減価償却費及び償却費132,327百万円（2024年度有価証券報告書145頁）を加えた281,653百万円です。2022年度以前はデバイスソリューションを含む旧連結範囲で、2023年度以降の継続事業と断絶があります。2018年度以前はIFRS16適用前でリース範囲が異なります。2026年3月末の持分は企業結合の暫定会計確定を反映。",
};

const nttYuho39 = ref("NTT 第39期有価証券報告書（連結財政状態計算書）", "https://group.ntt/jp/ir/library/yuho/2023/pdf/39yuho.pdf", "その他");
const rakutenTanshin23Q1 = ref("楽天 2023年12月期第1四半期決算短信", "https://corp.rakuten.co.jp/investors/assets/doc/documents/23Q1tanshin_J.pdf", "決算短信");
const rakutenDatasheet = ref("楽天 2026年12月期第3四半期 詳細データシート", "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3Datasheet.xlsx", "決算説明資料");
const kddiCorrection = ref("KDDI 決算詳細資料（過年度訂正）2026-03-31", "https://www2.jpx.co.jp/disc/94330/140120260330593444.pdf", "決算説明資料");
const kddiYuho24r = ref("KDDI 2024年3月期有価証券報告書（訂正版）", "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2024_4q_r_3DuA8x.pdf", "その他");
const kddiDetailed27Q2 = ref("KDDI 2027年3月期第2四半期決算詳細資料", "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2027/pdf/kddi_261106_data_sN7ynb.pdf", "決算説明資料");
const softbankDatasheet24 = ref("ソフトバンク 2024年度決算データシート", "https://www.softbank.jp/corp/set/data/ir/documents/presentations/fy2024/results/pdf/sbkk_earnings_datasheet_pdf_20250508.pdf", "決算説明資料");
const softbankDatasheet25 = ref("ソフトバンク 2025年度決算データシート", "https://www.softbank.jp/corp/set/data/ir/documents/presentations/fy2025/results/pdf/sbkk_earnings_datasheet_pdf_20260511.pdf", "決算説明資料");
const softbankDatasheet26Q2 = ref("ソフトバンク 2026年度第2四半期決算データシート", "https://www.softbank.jp/corp/set/data/ir/documents/presentations/fy2026/results/pdf/sbkk_earnings_datasheet_pdf_20261109.pdf", "決算説明資料");
const softbankYuho23 = ref("ソフトバンク 2023年3月期有価証券報告書", "https://www.softbank.jp/corp/set/data/ir/documents/security_reports/pdf/sbkk_fy2023_security_reports.pdf", "その他");

// KDDI cash excluding au Financial Holdings, derived as disclosed
// ex-auFH interest-bearing debt minus disclosed ex-auFH net debt.
// Ordered fy2024-q1..fy2026-q2 to align with kddiCapital.
const kddiCashExAuFh = [
  231_539, 229_167, 275_163, 231_851, 254_331,
  230_092, 229_468, 209_193, 242_940, 249_760,
] as const;

// SoftBank cash excluding LINE Yahoo Group / PayPay etc. (datasheet (L)),
// ordered fy2024-q1..fy2026-q2 to align with softbankCapital.
const softbankCashExcluding = [
  611_200, 447_700, 553_100, 384_100, 362_700,
  546_000, 526_100, 484_900, 507_200, 736_000,
] as const;

export const quarterlyRatioBalances: Record<string, readonly RatioBalance[]> = {
  nec: necRatioBalances,
  hitachi: hitachiRatioBalances,
  fujitsu: fujitsuRatioBalances,
  ntt: [
    { period: "fy2022-q4", debt: 8_230_536, equity: 8_561_353, cash: 793_920, sources: [nttYuho39] },
    { period: "fy2023-q1", debt: 9_067_296, equity: 8_947_480, cash: null, sources: [ref("NTT 2023年度第1四半期決算短信", "https://equity.jiji.com/storage/tdnet/140120230808537701.pdf", "決算短信")] },
    { period: "fy2023-q2", debt: 9_117_948, equity: 9_316_905, cash: null, sources: [ref("NTT 2023年度第2四半期決算短信", "https://www2.jpx.co.jp/disc/94320/140120231106579644.pdf", "決算短信")] },
    { period: "fy2023-q3", debt: 9_665_651, equity: 9_234_156, cash: null, sources: [ref("NTT 第39期第3四半期報告書", "https://group.ntt/jp/ir/library/yuho/2023/pdf/39shihanki_3q.pdf", "その他")] },
    { period: "fy2023-q4", debt: 9_591_014, equity: 9_844_160, cash: 982_874, sources: [nttYuho39] },
    ...nttCapital.map((record, index) => ({
      period: record.period,
      debt: record.debt,
      equity: record.equity,
      cash: nttCash.values[index] ?? null,
      sources: [ref(`NTT ${record.period} 決算短信`, record.source, "決算短信"), ...nttCash.sources],
    })),
  ],
  rakuten: [
    { period: "fy2023-q1", debt: 1_821_416, equity: 721_691, cash: -48_375, sources: [rakutenTanshin23Q1, rakutenDatasheet] },
    { period: "fy2023-q2", debt: 1_778_209, equity: 1_018_134, cash: null, sources: [ref("楽天 2023年12月期第2四半期決算短信", "https://corp.rakuten.co.jp/investors/assets/doc/documents/23Q2tanshin_J.pdf", "決算短信")] },
    { period: "fy2023-q3", debt: 1_740_047, equity: 975_810, cash: null, sources: [ref("楽天 2023年12月期第3四半期決算短信", "https://corp.rakuten.co.jp/investors/assets/doc/documents/23Q3tanshin_J.pdf", "決算短信")] },
    { period: "fy2023-q4", debt: 1_637_980, equity: 836_572, cash: null, sources: [ref("楽天 2023年12月期決算短信", "https://corp.rakuten.co.jp/investors/assets/doc/documents/23Q4tanshin_J.pdf", "決算短信")] },
    ...rakutenCapital.map((record, index) => ({
      period: record.period,
      debt: record.debt,
      equity: record.equity,
      cash: rakutenCash.values[index] ?? null,
      sources: [ref(`楽天 ${record.period} 決算短信`, record.source, "決算短信"), ...rakutenCash.sources],
    })),
  ],
  kddi: [
    { period: "fy2022-q4", debt: 1_540_337, equity: 5_063_867, cash: null, sources: [kddiCorrection, kddiYuho24r] },
    { period: "fy2023-q1", debt: 1_665_560, equity: 5_128_775, cash: null, sources: [kddiCorrection, ref("KDDI 第40期第1四半期訂正四半期報告書", "https://www.kddi.com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2024_1q_r_juuSec.pdf", "その他")] },
    { period: "fy2023-q2", debt: 1_841_723, equity: 5_096_468, cash: null, sources: [kddiCorrection, ref("KDDI 第40期第2四半期訂正四半期報告書", "https://www.kddi.com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2024_2q_r_4OmVdP.pdf", "その他")] },
    { period: "fy2023-q3", debt: 2_011_449, equity: 5_099_512, cash: null, sources: [kddiCorrection, ref("KDDI 第40期第3四半期訂正四半期報告書", "https://www.kddi.com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2024_3q_r_HKhbwh.pdf", "その他")] },
    { period: "fy2023-q4", debt: 1_873_303, equity: 5_188_048, cash: 212_826, sources: [kddiCorrection, kddiYuho24r] },
    ...kddiCapital.map((record, index) => ({
      period: record.period,
      debt: record.debt,
      equity: record.equity,
      cash: kddiCashExAuFh[index] ?? null,
      sources: [ref(`KDDI ${record.period} 決算詳細資料`, record.source, "決算説明資料"), kddiCorrection, kddiDetailed27Q2],
    })),
  ],
  softbank: [
    { period: "fy2022-q4", debt: 4_247_600, equity: 2_224_945, cash: null, sources: [softbankDatasheet24, softbankYuho23] },
    { period: "fy2023-q1", debt: 4_458_400, equity: 2_181_847, cash: null, sources: [ref("ソフトバンク 2023年度決算データシート", "https://www.softbank.jp/corp/set/data/ir/documents/presentations/fy2023/results/pdf/sbkk_earnings_datasheet_pdf_20240509.pdf", "決算説明資料")] },
    { period: "fy2023-q2", debt: 4_496_800, equity: 2_325_865, cash: null, sources: [ref("ソフトバンク 2023年度決算データシート", "https://www.softbank.jp/corp/set/data/ir/documents/presentations/fy2023/results/pdf/sbkk_earnings_datasheet_pdf_20240509.pdf", "決算説明資料")] },
    { period: "fy2023-q3", debt: 4_574_000, equity: 2_312_303, cash: null, sources: [ref("ソフトバンク 2023年度決算データシート", "https://www.softbank.jp/corp/set/data/ir/documents/presentations/fy2023/results/pdf/sbkk_earnings_datasheet_pdf_20240509.pdf", "決算説明資料")] },
    { period: "fy2023-q4", debt: 4_461_300, equity: 2_377_074, cash: 574_900, sources: [softbankDatasheet24, softbankYuho23] },
    ...softbankCapital.map((record, index) => ({
      period: record.period,
      debt: record.debt,
      equity: record.equity,
      cash: softbankCashExcluding[index] ?? null,
      sources: [ref(`ソフトバンク ${record.period} 決算短信`, record.source, "決算短信"), softbankDatasheet24, softbankDatasheet25, softbankDatasheet26Q2],
    })),
  ],
};

type AnnualTuple = readonly [
  endingYear: number,
  debt: number | null,
  equity: number | null,
  cash: number | null,
  ebitda: number | null,
];

const annualInputs = (
  tuples: readonly AnnualTuple[],
  sources: readonly SourceRef[],
): AnnualRatioInput[] =>
  tuples.map(([endingYear, debt, equity, cash, ebitda]) => ({
    endingYear,
    debt,
    equity,
    cash,
    ebitda,
    sources,
  }));

const nttAnnualSources = [
  ref("NTT 有価証券報告書（第30・31・32・33・35・37・39・41期）", "https://group.ntt/jp/ir/library/yuho/2025/pdf/41yuho.pdf", "その他"),
  ref("NTT Financial Data 2024（EBITDA推移）", "https://group.ntt/en/sustainability/data/financial_nofinancial/pdf/finance_data_2024.pdf?20241001"),
];
const rakutenAnnualSources = [
  ref("楽天 有価証券報告書（第17・19・21・23・25・27・29期）", "https://corp.rakuten.co.jp/investors/assets/doc/documents/dai29_yuho.pdf", "その他"),
  rakutenDatasheet,
];
const kddiAnnualSources = [
  ref("KDDI 有価証券報告書（2016・2018・2020・2022・2024訂正版・2026年3月期）", "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2026_c1bt2n.pdf", "その他"),
  kddiCorrection,
  kddiDetailed27Q2,
];
const softbankAnnualSources = [
  ref("ソフトバンク 有価証券報告書・上場時有価証券届出書", "https://www.softbank.jp/corp/set/data/ir/documents/security_reports/pdf/sbkk_fy2025_security_reports.pdf", "その他"),
  softbankDatasheet24,
  softbankDatasheet25,
];

/**
 * Annual balances (fiscal year-end) and full-year EBITDA. The first tuple is
 * the opening balance for the first ratio year; its EBITDA is unused.
 * NTT 2026 uses finance-excluded debt and bank-excluded cash to match the
 * quarterly series. KDDI ex-auFH debt/cash and Rakuten separated debt/cash
 * residual and SoftBank excluded debt/cash are null before disclosure.
 */

// 新3社の年次履歴（取得日2027-01-01）。残高は各期決算短信の連結財政状態計算書、
// EBITDAは日立が会社公表値（統合報告書10か年財務データ）、NECが売上総利益−販管費＋
// 減価償却費及び償却費、富士通が営業利益＋有価証券報告書セグメント注記の償却費。
// 先頭タプルは期首残高（EBITDA未使用）。既存の四半期由来入力（2023年3月期以降）と
// 重なる年度は既存値を優先する。
const reportSources = (company: string, reports: readonly [string, string][]) =>
  reports.map(([label, url]) => ({ label: `${company} 決算短信 ${label}（連結財政状態計算書）`, url, retrievedAt: "2027-01-01", docType: "決算短信" as const }));
const hitachiAnnualSources = [
  ...reportSources("日立", hitachiReports),
  { label: "日立 統合報告書2025（10か年財務データ、会社公表EBITDA）", url: "https://www.hitachi.com/content/dam/hitachi/global/ja_jp/ir/media/library/integrated/2025/ar2025j_18.pdf", retrievedAt: "2027-01-01", docType: "その他" },
] as const;
const necAnnualSources = reportSources("NEC", necReports);
const fujitsuAnnualSources = [
  ...reportSources("富士通", fujitsuReports),
  { label: "富士通 有価証券報告書（第116・117・119・121・123・125期、セグメント注記の減価償却費及び償却費）", url: "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/secreport/125/125-Securities-Report-ja.pdf#page=145", retrievedAt: "2027-01-01", docType: "その他" },
] as const;

function mergeAnnualInputs(
  historical: readonly AnnualRatioInput[],
  current: readonly AnnualRatioInput[],
): AnnualRatioInput[] {
  const byYear = new Map(historical.map((input) => [input.endingYear, input]));
  for (const input of current) {
    const prior = byYear.get(input.endingYear);
    // 四半期由来入力に年次EBITDAがない年度（2023年3月期）は履歴側の年次値で補う。
    byYear.set(input.endingYear, prior && input.ebitda == null && prior.ebitda != null
      ? { ...input, ebitda: prior.ebitda, sources: [...input.sources, ...prior.sources] }
      : input);
  }
  return [...byYear.values()].sort((a, b) => a.endingYear - b.endingYear);
}

export const annualRatioInputs: Record<string, readonly AnnualRatioInput[]> = {
  hitachi: mergeAnnualInputs(annualInputs([
    [2014, 3_033_985, 2_668_657, 560_657, null],
    [2015, 3_557_356, 2_942_281, 701_703, null],
    [2016, 3_604_455, 2_735_078, 699_315, null],
    [2017, 1_176_603, 2_967_085, 765_242, null],
    [2018, 1_050_294, 3_278_024, 697_964, null],
    [2019, 1_004_771, 3_262_603, 807_593, 885_318],
    [2020, 1_485_042, 3_159_986, 812_331, 619_001],
    [2021, 2_397_356, 3_525_502, 1_015_886, 1_343_067],
    [2022, 3_126_712, 4_341_836, 968_827, 1_392_840],
    [2023, 2_213_348, 4_942_854, 833_283, 1_373_468],
  ], hitachiAnnualSources), newAnnualInputs(hitachiRatioBalances, hitachiEbitdaHistory, 2023)),
  nec: mergeAnnualInputs(annualInputs([
    [2015, 513_924, 821_105, 181_132, null],
    [2016, 473_889, 769_827, 192_323, 197_896],
    [2017, 461_769, 854_264, 239_970, 137_584],
    [2018, 516_070, 880_833, 346_025, 163_776],
    [2019, 546_806, 858_939, 278_314, 186_653],
    [2020, 675_419, 910_674, 359_252, 301_229],
    [2021, 702_856, 1_308_151, 523_345, 295_807],
    [2022, 597_376, 1_513_503, 430_778, 303_982],
    [2023, 608_481, 1_623_817, 419_462, 347_846],
  ], necAnnualSources), newAnnualInputs(necRatioBalances, necEbitdaHistory, 2023)),
  fujitsu: mergeAnnualInputs(annualInputs([
    [2014, 560_243, 566_515, 301_162, null],
    [2015, 578_492, 790_089, 362_028, 364_258],
    [2016, 532_549, 782_782, 380_810, 305_362],
    [2017, 485_092, 881_292, 380_695, 306_062],
    [2018, 401_889, 1_087_797, 452_557, 343_933],
    [2019, 316_211, 1_132_055, 416_684, 275_909],
    [2020, 405_569, 1_240_956, 451_857, 398_493],
    [2021, 316_325, 1_450_139, 481_832, 440_048],
    [2022, 285_319, 1_590_713, 484_020, 401_672],
    [2023, 211_175, 1_586_835, 355_901, 514_326],
  ], fujitsuAnnualSources), newAnnualInputs(fujitsuRatioBalances, fujitsuEbitdaHistory, 2024, {
    2023: { value: 281_653, source: { label: "富士通 2024年度有価証券報告書（第125期、145頁セグメント情報・継続事業の減価償却費及び償却費132,327百万円）", url: "https://global.fujitsu/-/media/Project/Fujitsu/Fujitsu-HQ/ir/documents/secreport/125/125-Securities-Report-ja.pdf#page=145", retrievedAt: "2027-01-01", docType: "その他" } },
  })),
  ntt: annualInputs([
    [2014, 4_178_468, 8_511_354, 984_463, null],
    [2015, 4_389_527, 8_681_860, 849_174, 3_063_400],
    [2016, 4_152_636, 8_833_806, 1_088_275, 3_277_900],
    [2017, 4_077_589, 9_052_479, 925_213, 3_183_300],
    [2018, 3_843_073, 9_485_981, 780_300, 3_215_800],
    [2019, 4_262_726, 9_264_913, 946_134, 3_241_400],
    [2020, 4_699_935, 9_061_103, 1_033_574, 2_968_600],
    [2021, 7_624_337, 7_562_707, 935_727, 3_111_600],
    [2022, 7_364_271, 8_282_456, 834_564, 3_247_100],
    [2023, 8_230_536, 8_561_353, 793_920, 3_290_200],
    [2024, 9_591_014, 9_844_160, 982_874, 3_418_100],
    [2025, 10_010_077, 10_221_587, 1_000_994, 3_239_300],
    [2026, 14_053_700, 9_727_623, 1_026_782, 3_423_300],
  ], nttAnnualSources),
  rakuten: annualInputs([
    [2013, null, 300_063, null, null],
    [2014, null, 421_562, null, null],
    [2015, null, 662_044, null, null],
    [2016, null, 682_391, null, null],
    [2017, null, 683_181, null, null],
    [2018, null, 774_473, null, null],
    [2019, null, 735_672, null, null],
    [2020, 1_056_518, 608_738, 192_616, 47_182],
    [2021, 1_355_255, 1_093_719, 115_166, -31_395],
    [2022, 1_760_781, 791_351, 85_418, -69_918],
    [2023, 1_637_980, 836_572, 71_615, 148_178],
    [2024, 2_052_809, 927_868, 213_702, 326_039],
    [2025, 1_598_052, 992_402, 289_704, 435_946],
  ], rakutenAnnualSources),
  kddi: annualInputs([
    [2014, null, 2_783_946, null, null],
    [2015, null, 3_064_038, null, 1_284_553],
    [2016, null, 3_308_228, null, 1_410_971],
    [2017, null, 3_554_423, null, 1_524_207],
    [2018, null, 3_773_703, null, 1_560_061],
    [2019, null, 4_183_492, null, 1_598_670],
    [2020, null, 4_384_424, null, 1_750_861],
    [2021, null, 4_759_720, null, 1_786_170],
    [2022, null, 4_982_586, null, 1_813_436],
    [2023, 1_540_337, 5_063_867, null, 1_787_377],
    [2024, 1_873_303, 5_188_048, 212_826, 1_665_098],
    [2025, 2_818_884, 5_032_495, 231_851, 1_802_085],
    [2026, 3_269_350, 5_076_738, 209_193, 1_847_332],
  ], kddiAnnualSources),
  softbank: annualInputs([
    [2015, null, 2_667_620, null, null],
    [2016, null, 1_508_396, null, 1_126_121],
    [2017, null, 1_699_540, null, 1_175_068],
    [2018, null, 866_573, null, 1_156_836],
    [2019, null, 1_498_157, null, 1_367_066],
    [2020, null, 1_000_546, null, 1_606_529],
    [2021, 4_313_800, 1_822_261, null, 1_714_800],
    [2022, 4_349_600, 1_960_621, null, 1_741_800],
    [2023, 4_247_600, 2_224_945, null, 1_566_400],
    [2024, 4_461_300, 2_377_074, 574_900, 1_667_700],
    [2025, 4_278_800, 2_743_630, 384_100, 1_753_100],
    [2026, 4_531_600, 2_957_859, 484_900, 1_819_600],
  ], softbankAnnualSources),
};
