import { describe, expect, it } from "vitest";
import {
  companySchema,
  earningsSummarySchema,
  fiscalPeriodSchema,
  financialMetricSchema,
  presentationSchema,
  sourceRefSchema,
} from "@/lib/data/schema";
import type {
  ComparisonMetric,
  FinancialMetric,
  FiscalPeriod,
} from "@/lib/data/schema";

const RETRIEVED_AT = "2026-11-26";
const SOURCE_URL = "https://www.ntt.co.jp/ir/";

const validCompany = {
  slug: "ntt",
  name: "日本電信電話株式会社",
  ticker: "9432",
  officialIrUrl: SOURCE_URL,
  updatedAt: RETRIEVED_AT,
};

const validPeriod = {
  id: "fy2025-q2",
  fiscalYear: 2025,
  quarter: 2 as const,
  label: "2025年度 第2四半期",
  isCumulative: true,
};

const validMetric = {
  key: "revenue",
  label: "営業収益",
  value: 1234567,
  unit: "百万円" as const,
  yoyPercent: 3.2,
  sourceUrl: SOURCE_URL,
  retrievedAt: RETRIEVED_AT,
};

const validSource = {
  label: "2025年度 第2四半期 決算短信",
  url: SOURCE_URL,
  retrievedAt: RETRIEVED_AT,
  docType: "決算短信" as const,
};

const validSummary = {
  period: validPeriod,
  metrics: [validMetric],
  sources: [validSource],
};

const validPresentation = {
  id: "ntt-fy2025-q2-presentation",
  title: "2025年度 第2四半期 決算説明会資料",
  publishedAt: RETRIEVED_AT,
  period: validPeriod,
  documentUrl: "https://www.ntt.co.jp/ir/presentation.pdf",
  summaryPoints: [
    {
      text: "営業収益は前年同期比で増加した。",
      sourceUrl: SOURCE_URL,
      retrievedAt: RETRIEVED_AT,
    },
  ],
  sources: [validSource],
};

describe("Company", () => {
  it("必須項目と公式IR URLを持つ企業を受け付ける", () => {
    expect(companySchema.parse(validCompany)).toEqual(validCompany);
  });

  it("ticker は省略できる", () => {
    const { ticker: _ticker, ...withoutTicker } = validCompany;
    expect(companySchema.safeParse(withoutTicker).success).toBe(true);
  });

  it("公式IR URLが不正なら拒否する", () => {
    const result = companySchema.safeParse({
      ...validCompany,
      officialIrUrl: "not-a-url",
    });
    expect(result.success).toBe(false);
  });

  it("http(s) 以外のURLを拒否する", () => {
    const result = companySchema.safeParse({
      ...validCompany,
      officialIrUrl: "javascript:alert(1)",
    });
    expect(result.success).toBe(false);
  });

  it("slug の形式が不正なら拒否する", () => {
    const result = companySchema.safeParse({ ...validCompany, slug: "NTT Inc" });
    expect(result.success).toBe(false);
  });
});

describe("FiscalPeriod", () => {
  it("四半期1〜4を受け付ける", () => {
    for (const quarter of [1, 2, 3, 4] as const) {
      expect(fiscalPeriodSchema.safeParse({ ...validPeriod, quarter }).success).toBe(
        true,
      );
    }
  });

  it("範囲外の四半期を拒否する", () => {
    expect(
      fiscalPeriodSchema.safeParse({ ...validPeriod, quarter: 5 }).success,
    ).toBe(false);
  });
});

describe("FinancialMetric", () => {
  it("数値・単位・前年比・出典を持つ指標を受け付ける", () => {
    expect(financialMetricSchema.parse(validMetric)).toEqual(validMetric);
  });

  it("未確定値を null として受け付ける", () => {
    const result = financialMetricSchema.safeParse({
      ...validMetric,
      value: null,
      yoyPercent: null,
    });
    expect(result.success).toBe(true);
  });

  it("出典URLが欠落した指標を拒否する", () => {
    const { sourceUrl: _sourceUrl, ...withoutSource } = validMetric;
    expect(financialMetricSchema.safeParse(withoutSource).success).toBe(false);
  });

  it("取得日が欠落した指標を拒否する", () => {
    const { retrievedAt: _retrievedAt, ...withoutRetrievedAt } = validMetric;
    expect(
      financialMetricSchema.safeParse(withoutRetrievedAt).success,
    ).toBe(false);
  });

  it("取得日がISO日付でなければ拒否する", () => {
    expect(
      financialMetricSchema.safeParse({
        ...validMetric,
        retrievedAt: "2026/11/26",
      }).success,
    ).toBe(false);
  });

  it("単位が許可された値でなければ拒否する", () => {
    expect(
      financialMetricSchema.safeParse({ ...validMetric, unit: "千円" }).success,
    ).toBe(false);
  });

  it("前年同期値を受け付ける", () => {
    const metric = { ...validMetric, previousValue: 1_000_000 };
    expect(financialMetricSchema.parse(metric)).toEqual(metric);
  });

  it("前年同期値が null または未指定でも受け付ける", () => {
    expect(
      financialMetricSchema.safeParse({ ...validMetric, previousValue: null })
        .success,
    ).toBe(true);
    expect(financialMetricSchema.safeParse(validMetric).success).toBe(true);
  });

  it("前年同期値が数値でなければ拒否する", () => {
    expect(
      financialMetricSchema.safeParse({ ...validMetric, previousValue: "1000" })
        .success,
    ).toBe(false);
    expect(
      financialMetricSchema.safeParse({ ...validMetric, previousValue: NaN })
        .success,
    ).toBe(false);
  });
});

describe("EarningsSummary", () => {
  it("四半期・指標・出典を持つ決算概要を受け付ける", () => {
    expect(earningsSummarySchema.parse(validSummary)).toEqual(validSummary);
  });

  it("指標が0件なら拒否する", () => {
    expect(
      earningsSummarySchema.safeParse({ ...validSummary, metrics: [] }).success,
    ).toBe(false);
  });

  it("出典が0件なら拒否する", () => {
    expect(
      earningsSummarySchema.safeParse({ ...validSummary, sources: [] }).success,
    ).toBe(false);
  });

  it("未確定の指標を含む決算概要を受け付ける", () => {
    const result = earningsSummarySchema.safeParse({
      ...validSummary,
      metrics: [{ ...validMetric, value: null }],
    });
    expect(result.success).toBe(true);
  });

  it("前年同期値がある場合は公表率なしの明示を許し、入力漏れを拒否する", () => {
    expect(
      earningsSummarySchema.safeParse({
        ...validSummary,
        metrics: [
          { ...validMetric, previousValue: 1_000_000, yoyPercent: null },
        ],
      }).success,
    ).toBe(true);
    expect(earningsSummarySchema.safeParse({
      ...validSummary,
      metrics: [{ ...validMetric, previousValue: 1_000_000, yoyPercent: undefined }],
    }).success).toBe(false);
  });
});

describe("Presentation", () => {
  it("タイトル・資料URL・出典付き要点を持つ資料を受け付ける", () => {
    expect(presentationSchema.parse(validPresentation)).toEqual(
      validPresentation,
    );
  });

  it("要点に出典URLがなければ拒否する", () => {
    const result = presentationSchema.safeParse({
      ...validPresentation,
      summaryPoints: [
        { text: "出典のない要点", retrievedAt: RETRIEVED_AT },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("資料URLが不正なら拒否する", () => {
    expect(
      presentationSchema.safeParse({
        ...validPresentation,
        documentUrl: "presentation.pdf",
      }).success,
    ).toBe(false);
  });
});

describe("SourceRef", () => {
  it("許可された資料種別を受け付ける", () => {
    for (const docType of ["決算短信", "決算説明資料", "その他"] as const) {
      expect(sourceRefSchema.safeParse({ ...validSource, docType }).success).toBe(
        true,
      );
    }
  });

  it("未知の資料種別を拒否する", () => {
    expect(
      sourceRefSchema.safeParse({ ...validSource, docType: "ブログ" }).success,
    ).toBe(false);
  });
});

describe("型レベル", () => {
  it("quarter は 1〜4 に限定される", () => {
    const period: FiscalPeriod = { ...validPeriod, quarter: 2 };
    const invalidPeriod: FiscalPeriod = {
      ...period,
      // @ts-expect-error quarter は 1 | 2 | 3 | 4 のみ
      quarter: 5,
    };
    expect(invalidPeriod.quarter).toBe(5);
  });

  it("指標の出典URLは必須である", () => {
    // @ts-expect-error sourceUrl 欠落は型エラー
    const invalidMetric: FinancialMetric = {
      key: "revenue",
      label: "営業収益",
      value: 1,
      unit: "百万円",
      retrievedAt: RETRIEVED_AT,
    };
    expect(invalidMetric.key).toBe("revenue");
  });

  it("指標の value は null を許容する", () => {
    const metric: FinancialMetric = { ...validMetric, value: null };
    expect(metric.value).toBeNull();
  });

  it("ComparisonMetric は前年同期値と前年比が必須の number である", () => {
    const comparison: ComparisonMetric = {
      ...validMetric,
      previousValue: 1_000_000,
      yoyPercent: 3.2,
    };
    // @ts-expect-error previousValue は必須
    const missingPreviousValue: ComparisonMetric = {
      ...validMetric,
      yoyPercent: 3.2,
    };
    const stringPreviousValue: ComparisonMetric = {
      ...validMetric,
      // @ts-expect-error previousValue は number
      previousValue: "1000000",
      yoyPercent: 3.2,
    };
    expect(comparison.previousValue).toBe(1_000_000);
    expect(missingPreviousValue.key).toBe("revenue");
    expect(stringPreviousValue.key).toBe("revenue");
  });
});
