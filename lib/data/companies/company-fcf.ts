// 原表の単独四半期列または通期列だけを使う。通常FCFや累計差分からは算出しない。
type Disclosure = {
  note: string;
  source: { label: string; url: string; retrievedAt: string };
};

type Period = "通期" | "四半期単独";
type ReportedFcf = Disclosure & {
  status: "reported";
  label: string;
  scope: string;
  period: Period;
  originalUnit: "億円" | "百万円";
  points: readonly { label: string; value: number | null }[];
};

export type CompanyFcf = ReportedFcf | (Disclosure & { status: "unavailable" });

function reported(
  data: Omit<ReportedFcf, "status" | "points">,
  rows: readonly [label: string, originalValue: number | null][],
): ReportedFcf {
  const factor = data.originalUnit === "億円" ? 100 : 1;
  const periods = new Set<string>();
  const points = rows.map(([label, originalValue]) => {
    const value = originalValue === null ? null : originalValue * factor;
    if (periods.has(label) || (value !== null && !Number.isSafeInteger(value))) {
      throw new Error(`会社開示FCFの期間または金額が不正です（${data.label}・${label}）`);
    }
    periods.add(label);
    return { label, value };
  });
  return { ...data, status: "reported", points };
}

const retrievedAt = "2026-12-29";

export const nttFcf = reported(
  {
    label: "FCF（営業CF＋投資CF）",
    scope: "住信SBIネット銀行の連結影響を除く",
    period: "通期",
    originalUnit: "億円",
    note: "NTTが公表した営業CFと投資CFの合計です。2024年度は前年度末の休日に伴う売掛金の回収時期のずれを除いています。",
    source: {
      label: "NTT 2025年度決算説明資料「連結キャッシュ・フローの状況」（34ページ）",
      url: "https://group.ntt/jp/ir/library/presentation/2025/260508.pdf#page=34",
      retrievedAt,
    },
  },
  [
    ["2024年度", 1_716],
    ["2025年度", -4_039],
  ],
);

export const softbankFcf = reported(
  {
    label: "調整後フリー・キャッシュ・フロー",
    scope: "LINEヤフーグループ、PayPay等除く",
    period: "通期",
    originalUnit: "億円",
    note: "ソフトバンク株式会社が営業CFと投資CFの合計から、割賦債権の流動化、対象外グループのFCF、受取配当などの影響を調整した値です。",
    source: {
      label:
        "ソフトバンク株式会社 2026年3月期 決算短信「フリー・キャッシュ・フローの調整項目および調整額」（PDF 23ページ）",
      url: "https://www.softbank.jp/corp/set/data/ir/documents/financial_reports/fy2025/pdf/sbkk_financial_report_20260511.pdf#page=23",
      retrievedAt,
    },
  },
  [
    ["2024年度", 4_365],
    ["2025年度", 6_092],
  ],
);

export const kddiFcf = reported(
  {
    label: "基礎フリー・キャッシュ・フロー",
    scope: "auフィナンシャルホールディングスを除く連結ベース",
    period: "四半期単独",
    originalUnit: "百万円",
    note: "KDDIの基礎FCFは営業CFから設備投資とリースを差し引き、税引後純利息支払額を加えた指標です。決算詳細資料の四半期別の実績を掲載しています。",
    source: {
      label: "KDDI 2027年3月期 第2四半期決算詳細資料「決算概要」（3ページ）",
      url: "https://www.kddi.com/content/dam/kddi-com/extlib/files/corporate/ir/library/presentation/2027/pdf/kddi_261106_data_sN7ynb.pdf#page=3",
      retrievedAt,
    },
  },
  [
    ["2025年度Q1", 620],
    ["2025年度Q2", 243_645],
    ["2025年度Q3", -72_243],
    ["2025年度Q4", 282_519],
    ["2026年度Q1", 11_530],
    ["2026年度Q2", 277_138],
  ],
);

export const rakutenFcf: CompanyFcf = {
  status: "unavailable",
  note: "2024年12月期・2025年12月期の通期と2026年12月期Q3の決算データシートなどで、会社公表の調整後FCF実績を確認できませんでした。",
  source: {
    label: "楽天グループ 2026年度 第3四半期決算データシート「CF」「変更項目」（Excel）",
    url: "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3Datasheet.xlsx",
    retrievedAt,
  },
};
