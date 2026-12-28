import type {
  AnnualPoint,
  AnnualReportDetail,
  AnnualSeries,
} from "@/lib/data/quarterly";

export const annualFinancialKeys = [
  "operatingRevenue",
  "operatingIncome",
  "netIncomeAttributableToOwners",
  "operatingExpenses",
  "capitalExpenditures",
] as const;

export type AnnualFinancialKey = (typeof annualFinancialKeys)[number];

export type AnnualFinancialUnit = "百万円" | "億円" | "十億円";

export type AnnualFinancialInput = {
  periodId: string;
  unit?: AnnualFinancialUnit;
  revenue: number | null;
  income: number | null;
  attributableProfit: number | null;
  capex: number | readonly (number | null)[] | null;
};

export type AnnualFinancialRecord = {
  year: number;
  revenue: number | null;
  income: number | null;
  attributableProfit: number | null;
  capex: number | null;
};

export type AnnualFinancialSeries = Readonly<
  Record<AnnualFinancialKey, AnnualSeries>
>;

export type CompanyAnnualFinancials = {
  slug: string;
  revenueLabel: string;
  incomeLabel: string;
  note: string;
  retrievedAt: string;
  sourceName: string;
  reports: [string, string][];
  reportDetails: readonly AnnualReportDetail[];
} & AnnualFinancialSeries;

const UNIT_FACTOR: Readonly<Record<AnnualFinancialUnit, number>> = {
  百万円: 1,
  億円: 100,
  十億円: 1000,
};

function convert(
  value: number | null,
  unit: AnnualFinancialUnit,
  label: string,
): number | null {
  if (value === null) return null;
  if (!Number.isFinite(value)) {
    throw new Error(`年次財務の値が非有限です: ${label} = ${value}`);
  }
  const result = value * UNIT_FACTOR[unit];
  if (!Number.isFinite(result) || !Number.isInteger(result)) {
    throw new Error(`年次財務の換算値が不正です: ${label} = ${result}`);
  }
  return result;
}

function normalizeCapex(
  capex: number | readonly (number | null)[] | null,
  unit: AnnualFinancialUnit,
  label: string,
): number | null {
  if (capex === null) return null;
  const parts = typeof capex === "number" ? [capex] : capex;
  if (parts.length === 0 || parts.some((part) => part === null)) return null;
  if (parts.some((part) => part !== null && !Number.isFinite(part))) {
    throw new Error(`設備投資額が非有限です: ${label}`);
  }
  const total = parts.reduce<number>(
    (sum, part) => sum + (convert(part, unit, label) ?? 0),
    0,
  );
  return total < 0 ? -total : total;
}

export function normalizeAnnualFinancialRecords(
  inputs: readonly AnnualFinancialInput[],
  slug = "unknown",
): AnnualFinancialRecord[] {
  const byYear = new Map<number, AnnualFinancialRecord>();
  for (const input of inputs) {
    if (!/^\d{4}$/.test(input.periodId)) {
      throw new Error(`年次財務の決算年が不正です (${slug}): ${input.periodId}`);
    }
    const year = Number(input.periodId);
    if (year < 1900 || year > 2100) {
      throw new Error(`年次財務の決算年が範囲外です (${slug}): ${year}`);
    }
    if (byYear.has(year)) {
      throw new Error(`年次財務の決算年が重複しています (${slug}): ${year}`);
    }
    const unit = input.unit ?? "百万円";
    if (!(unit in UNIT_FACTOR)) {
      throw new Error(`年次財務の未対応単位 (${slug}, ${year}): ${unit}`);
    }
    const tag = `${slug} ${year} / ${unit}`;
    byYear.set(year, {
      year,
      revenue: convert(input.revenue, unit, `売上高 ${tag}`),
      income: convert(input.income, unit, `営業利益 ${tag}`),
      attributableProfit: convert(input.attributableProfit, unit, `親会社帰属利益 ${tag}`),
      capex: normalizeCapex(input.capex, unit, `設備投資額 ${tag}`),
    });
  }
  return [...byYear.values()].sort((a, b) => a.year - b.year);
}

export function buildAnnualFinancialSeries(config: {
  slug: string;
  endMonth: 3 | 12;
  inputs: readonly AnnualFinancialInput[];
  note?: string;
  capexNote?: string;
  reports: [string, string][];
  reportDetails?: readonly AnnualReportDetail[];
  retrievedAt: string;
  sourceName?: string;
}): AnnualFinancialSeries {
  const records = normalizeAnnualFinancialRecords(config.inputs, config.slug);
  const { slug } = config;
  const min = records.length ? records[0].year : 0;
  const max = records.length ? records.at(-1)!.year : -1;
  const byYear = new Map(records.map((record) => [record.year, record]));
  const pointsOf = (
    select: (record: AnnualFinancialRecord) => number | null,
  ): AnnualPoint[] => {
    const points: AnnualPoint[] = [];
    for (let year = min; year <= max; year++) {
      const record = byYear.get(year);
      points.push({
        periodId: String(year),
        label: record ? `${year}年${config.endMonth}月期` : null,
        value: record ? select(record) : null,
      });
    }
    return points;
  };

  const base = {
    unit: "百万円" as const,
    note: config.note ?? "",
    reports: config.reports,
    retrievedAt: config.retrievedAt,
    sourceName: config.sourceName ?? "有価証券報告書",
    reportDetails: config.reportDetails,
  };
  return {
    operatingRevenue: {
      ...base,
      points: pointsOf((r) => r.revenue),
    },
    operatingIncome: {
      ...base,
      points: pointsOf((r) => r.income),
    },
    netIncomeAttributableToOwners: {
      ...base,
      note: `${config.note ?? ""} 親会社帰属利益は親会社の所有者／株主に帰属する当期利益で、損失はマイナスで表示します。`,
      points: pointsOf((r) => r.attributableProfit),
    },
    operatingExpenses: {
      ...base,
      note: `${config.note ?? ""} 営業費用は同じ決算期の売上高・営業収益から営業利益を引いた差額で、その他の収益・費用等を含むため各社の開示費用合計と異なる場合があります。`,
      points: pointsOf((r) =>
        r.revenue === null || r.income === null ? null : r.revenue - r.income,
      ),
    },
    capitalExpenditures: {
      ...base,
      note: config.capexNote ?? "",
      points: pointsOf((r) => r.capex),
    },
  };
}

const RETRIEVED_AT = "2026-12-28";

function reportDetails(reports: [string, string][]): AnnualReportDetail[] {
  return reports.map(([label, url]) => ({
    label,
    url,
    retrievedAt: RETRIEVED_AT,
    periods: label,
    tableName: "連結損益計算書・連結キャッシュ・フロー計算書",
  }));
}

function fromColumns(
  endMonth: 3 | 12,
  revenues: readonly (number | null)[],
  incomes: readonly (number | null)[],
  attributableProfits: readonly (number | null)[],
  capex: readonly (number | null)[],
): AnnualFinancialInput[] {
  const length = Math.max(revenues.length, incomes.length, attributableProfits.length, capex.length);
  const start = endMonth === 3 ? 2015 : 2014;
  return Array.from({ length }, (_, index) => ({
    periodId: String(start + index),
    unit: "百万円",
    revenue: revenues[index] ?? null,
    income: incomes[index] ?? null,
    attributableProfit: attributableProfits[index] ?? null,
    capex: capex[index] === null || capex[index] === undefined
      ? null
      : -capex[index]!,
  }));
}

const nttReports: [string, string][] = [
  ["2015・2016年3月期", "https://group.ntt/jp/ir/library/yuho/2015/pdf/31yuho.pdf"],
  ["2017年3月期", "https://group.ntt/jp/ir/library/yuho/2016/pdf/32yuho.pdf"],
  ["2018年3月期", "https://group.ntt/jp/ir/library/yuho/2017/pdf/33yuho.pdf"],
  ["2019・2020年3月期", "https://group.ntt/jp/ir/library/yuho/2019/pdf/35yuho.pdf"],
  ["2021・2022年3月期", "https://group.ntt/jp/ir/library/yuho/2021/pdf/37yuho_2.pdf"],
  ["2023・2024年3月期", "https://group.ntt/jp/ir/library/yuho/2023/pdf/39yuho.pdf"],
  ["2025・2026年3月期", "https://group.ntt/jp/ir/library/yuho/2025/pdf/41yuho.pdf"],
];

const rakutenReports: [string, string][] = [
  ["2014・2015年12月期", "https://corp.rakuten.co.jp/investors/assets/doc/documents/dai19_yuho.pdf"],
  ["2016・2017年12月期", "https://corp.rakuten.co.jp/investors/assets/doc/documents/dai21_yuho.pdf"],
  ["2018・2019年12月期", "https://corp.rakuten.co.jp/investors/assets/doc/documents/dai23_yuho.pdf"],
  ["2020・2021年12月期", "https://corp.rakuten.co.jp/investors/assets/doc/documents/dai25_yuho.pdf"],
  ["2022・2023年12月期", "https://corp.rakuten.co.jp/investors/assets/doc/documents/dai27_yuho.pdf"],
  ["2024・2025年12月期", "https://corp.rakuten.co.jp/investors/assets/doc/documents/dai29_yuho.pdf"],
];

const kddiReports: [string, string][] = [
  ["2015・2016年3月期", "https://media3.kddi.com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2016_B4REos.pdf"],
  ["2017・2018年3月期", "https://media3.kddi.com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2018_Wp6Fo3.pdf"],
  ["2019・2020年3月期", "https://media3.kddi.com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2020_s56AXu.pdf"],
  ["2021・2022年3月期", "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2022_4q.pdf"],
  ["2023・2024年3月期（訂正版）", "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2024_4q_r_3DuA8x.pdf"],
  ["2025・2026年3月期", "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/yuka_shoken/pdf/yuho_2026_c1bt2n.pdf"],
];

const softbankReports: [string, string][] = [
  ["2016・2017年3月期（上場時有価証券届出書）", "https://f.irbank.net/pdf/E04426/etc/S100EJ15.pdf"],
  ["2018年3月期", "https://www.softbank.jp/corp/set/data/ir/documents/security_reports/pdf/sbkk_fy2018_security_reports.pdf"],
  ["2019・2020年3月期", "https://www.softbank.jp/corp/set/data/ir/documents/security_reports/pdf/sbkk_fy2019_security_reports.pdf"],
  ["2021・2022年3月期", "https://www.softbank.jp/corp/set/data/ir/documents/security_reports/pdf/sbkk_fy2021_security_reports.pdf"],
  ["2023・2024年3月期", "https://www.softbank.jp/corp/set/data/ir/documents/security_reports/pdf/sbkk_fy2023_security_reports.pdf"],
  ["2025・2026年3月期", "https://www.softbank.jp/corp/set/data/ir/documents/security_reports/pdf/sbkk_fy2025_security_reports.pdf"],
];

function company(config: {
  slug: string;
  endMonth: 3 | 12;
  revenueLabel: string;
  note: string;
  capexNote: string;
  reports: [string, string][];
  revenues: readonly (number | null)[];
  incomes: readonly (number | null)[];
  attributableProfits: readonly (number | null)[];
  capex: readonly (number | null)[];
}): CompanyAnnualFinancials {
  const inputs = fromColumns(config.endMonth, config.revenues, config.incomes, config.attributableProfits, config.capex);
  return {
    slug: config.slug,
    revenueLabel: config.revenueLabel,
    incomeLabel: "営業利益",
    note: `${config.note} ${config.capexNote}`,
    retrievedAt: RETRIEVED_AT,
    sourceName: "有価証券報告書",
    reports: config.reports,
    reportDetails: reportDetails(config.reports),
    ...buildAnnualFinancialSeries({
      slug: config.slug,
      endMonth: config.endMonth,
      inputs,
      note: config.note,
      capexNote: config.capexNote,
      reports: config.reports,
      reportDetails: reportDetails(config.reports),
      retrievedAt: RETRIEVED_AT,
      sourceName: "有価証券報告書",
    }),
  };
}

export const annualFinancialsBySlug: Readonly<Record<string, CompanyAnnualFinancials>> = {
  ntt: company({
    slug: "ntt",
    endMonth: 3,
    revenueLabel: "営業収益",
    note: "連結営業収益・営業利益・親会社帰属利益。2018年3月期までは米国基準（帰属利益は「当社に帰属する当期純利益」）、2019年3月期からIFRS。",
    capexNote: "設備投資は有形固定資産・無形資産及び投資不動産の取得による支出（米国基準期は有形＋無形、投資不動産の独立掲記なし。IFRS期は合算1行表示）。",
    reports: nttReports,
    revenues: [11095317, 11540997, 11391016, 11799587, 11879842, 11899415, 11943966, 12156447, 13136194, 13374569, 13704727, 14409121],
    incomes: [1084566, 1348149, 1539789, 1642843, 1693833, 1562151, 1671391, 1768593, 1828986, 1922910, 1649571, 1706221],
    attributableProfits: [518066, 737738, 800129, 909695, 854561, 855306, 916181, 1181083, 1213116, 1279521, 1000016, 1037032],
    capex: [1803126, 1637546, 1701807, 1710722, 1672350, 1856351, 1795430, 1758045, 1851879, 2084004, 2132292, 2255732],
  }),
  rakuten: company({
    slug: "rakuten",
    endMonth: 12,
    revenueLabel: "売上収益",
    note: "IFRSの連結売上収益・営業利益・親会社帰属利益。2019〜2025年12月期は親会社帰属損失。",
    capexNote: "設備投資は有形固定資産＋無形資産の取得による支出。",
    reports: rakutenReports,
    revenues: [598565, 713555, 781916, 944474, 1101480, 1263932, 1455538, 1681757, 1920894, 2071315, 2279233, 2496575],
    incomes: [106397, 94689, 78512, 149344, 170425, 72745, -93849, -194726, -371612, -212857, 52975, 14382],
    attributableProfits: [70614, 44436, 38429, 110585, 142282, -31888, -114199, -133828, -377217, -339473, -162442, -177886],
    capex: [36742, 54248, 54982, 78498, 87582, 207238, 385074, 410641, 435218, 351157, 243237, 205968],
  }),
  kddi: company({
    slug: "kddi",
    endMonth: 3,
    revenueLabel: "売上高",
    note: "全期IFRS（2015年3月期は組替表示）。連結科目名は「売上高」。2023〜2025年3月期は架空循環取引の訂正後（2026年3月31日訂正報告書）の値。",
    capexNote: "設備投資は有形固定資産＋無形資産の取得による支出。",
    reports: kddiReports,
    revenues: [4270094, 4466135, 4748259, 5041978, 5080353, 5237221, 5312599, 5446708, 5630024, 5699724, 5835525, 6071915],
    incomes: [665719, 833358, 912976, 962793, 1013729, 1025237, 1037395, 1060592, 1046991, 912031, 1087468, 1099125],
    attributableProfits: [395805, 494465, 546658, 572528, 617669, 639767, 651496, 672486, 651391, 600281, 655416, 707112],
    capex: [671582, 535800, 519572, 560878, 602138, 619304, 624636, 675567, 634125, 749530, 682931, 679006],
  }),
  softbank: company({
    slug: "softbank",
    endMonth: 3,
    revenueLabel: "売上高",
    note: "ソフトバンク株式会社のIFRS連結値。2015年3月期は連結財務諸表が開示されておらず欠測。2019年3月期以降はZホールディングス統合の遡及修正後。2022年3月期の営業利益・親会社帰属利益は既存系列の採用版（共通支配下取引の遡及修正前）に統一。",
    capexNote: "設備投資は「有形固定資産及び無形資産の取得による支出」の合算行（長期前払費用の取得支出を含む）。",
    reports: softbankReports,
    revenues: [null, 3410595, 3483056, 3582635, 4656815, 4861247, 5205537, 5690606, 5911999, 6084002, 6544349, 7038680],
    incomes: [null, 644046, 678659, 637933, 818188, 911725, 970770, 985746, 1060168, 876068, 989016, 1042576],
    attributableProfits: [null, 399520, 441189, 400749, 462455, 473135, 491287, 517517, 531366, 489074, 526133, 550759],
    capex: [null, 450823, 376047, 643730, 453363, 431783, 479522, 709092, 609222, 554074, 746657, 570465],
  }),
};
