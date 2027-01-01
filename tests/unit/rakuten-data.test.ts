import { describe, expect, it } from "vitest";
import {
  companySchema,
  earningsSummarySchema,
  presentationSchema,
} from "@/lib/data/schema";
import {
  rakutenCompany,
  rakutenEarningsSummary,
  rakutenKessanSource,
  rakutenPeriod,
  rakutenPresentation,
  rakutenPresentationSource,
} from "@/lib/data/companies/rakuten";

const TANSHIN_URL =
  "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3tanshin_J.pdf";
const PPT_URL =
  "https://corp.rakuten.co.jp/investors/assets/doc/documents/26Q3PPT_J.pdf";

describe("rakutenCompany / rakutenPeriod", () => {
  it("会社情報がスキーマを通り、証券コードと取得日が公式情報と一致する", () => {
    expect(() => companySchema.parse(rakutenCompany)).not.toThrow();
    expect(rakutenCompany.slug).toBe("rakuten");
    expect(rakutenCompany.name).toBe("楽天グループ株式会社");
    expect(rakutenCompany.ticker).toBe("4755");
    expect(rakutenCompany.officialIrUrl).toBe("https://corp.rakuten.co.jp/investors/");
    expect(rakutenCompany.updatedAt).toBe("2026-11-29");
  });

  it("期間ラベルは公式表記の12月期で、2026年度を含まない", () => {
    expect(rakutenPeriod.id).toBe("fy2026-q3");
    expect(rakutenPeriod.fiscalYear).toBe(2026);
    expect(rakutenPeriod.quarter).toBe(3);
    expect(rakutenPeriod.label).toBe("2026年12月期 第3四半期");
    expect(rakutenPeriod.label).not.toContain("2026年度");
    expect(rakutenPeriod.isCumulative).toBe(true);
  });
});

describe("rakutenEarningsSummary", () => {
  it("スキーマを通り、出典は26Q3短信のみ", () => {
    expect(() => earningsSummarySchema.parse(rakutenEarningsSummary)).not.toThrow();
    expect(rakutenEarningsSummary.period).toBe(rakutenPeriod);
    expect(rakutenEarningsSummary.sources).toEqual([rakutenKessanSource]);
    expect(rakutenKessanSource).toEqual({
      label: "2026年12月期 第3四半期決算短信",
      url: TANSHIN_URL,
      retrievedAt: "2026-11-29",
      docType: "決算短信",
    });
  });

  it("主要指標が26Q3短信の値と一致する", () => {
    const byKey = new Map(
      rakutenEarningsSummary.metrics.map((metric) => [metric.key, metric]),
    );
    expect(byKey.get("operatingRevenue")).toMatchObject({
      label: "売上収益",
      value: 2_006_118,
      previousValue: 1_787_635,
      yoyPercent: 12.2,
      unit: "百万円",
    });
    expect(byKey.get("operatingIncome")).toMatchObject({
      label: "営業利益",
      value: 89_924,
      unit: "百万円",
    });
    expect(byKey.get("operatingIncome")).toMatchObject({ previousValue: 1_346, yoyPercent: null });
    expect(byKey.get("pretaxIncome")).toMatchObject({
      label: "税引前四半期利益",
      value: 19_188,
      unit: "百万円",
    });
    expect(byKey.get("netIncomeAttributableToOwners")).toMatchObject({
      label: "親会社の所有者に帰属する四半期利益",
      value: -73_638,
      unit: "百万円",
    });
    expect(byKey.get("netIncomeAttributableToOwners")).toMatchObject({ previousValue: -151_294, yoyPercent: null });
    expect(byKey.get("basicEarningsPerShare")).toMatchObject({
      label: "基本的1株当たり四半期純損失",
      value: -33.81,
      unit: "円",
    });
  });

  it("財政状態の指標が26Q3短信の値と一致する", () => {
    const byKey = new Map(
      rakutenEarningsSummary.metrics.map((metric) => [metric.key, metric]),
    );
    expect(byKey.get("totalAssets")).toMatchObject({ label: "総資産", value: 28_953_847, unit: "百万円" });
    expect(byKey.get("totalEquity")).toMatchObject({ label: "資本合計", value: 1_177_754, unit: "百万円" });
    expect(byKey.get("shareholdersEquity")).toMatchObject({
      label: "親会社所有者に帰属する持分",
      value: 761_393,
      unit: "百万円",
    });
    expect(byKey.get("equityRatio")).toMatchObject({
      label: "親会社所有者帰属持分比率",
      value: 2.6,
      unit: "%",
    });
  });

  it("全指標の出典URLと取得日が短信に統一されている", () => {
    for (const metric of rakutenEarningsSummary.metrics) {
      expect(metric.sourceUrl).toBe(TANSHIN_URL);
      expect(metric.retrievedAt).toBe("2026-11-29");
    }
  });
});

describe("rakutenPresentation", () => {
  it("スキーマを通り、26Q3決算説明資料を指す", () => {
    expect(() => presentationSchema.parse(rakutenPresentation)).not.toThrow();
    expect(rakutenPresentation.title).toBe("2026年12月期 第3四半期決算説明資料");
    expect(rakutenPresentation.publishedAt).toBe("2026-11-13");
    expect(rakutenPresentation.documentUrl).toBe(PPT_URL);
    expect(rakutenPresentation.period).toBe(rakutenPeriod);
    expect(rakutenPresentation.sources).toEqual([rakutenPresentationSource]);
    expect(rakutenPresentationSource.docType).toBe("決算説明資料");
  });

  it("要点は決算説明資料の見出しに基づく3件で、出典はPPT", () => {
    expect(rakutenPresentation.summaryPoints.map((point) => point.text)).toEqual([
      "売上収益は第3四半期として過去最高を更新",
      "Non-GAAP営業利益はMNOサービス開始後の過去最高",
      "フィンテックとモバイルが増収を牽引",
    ]);
    for (const point of rakutenPresentation.summaryPoints) {
      expect(point.sourceUrl).toBe(PPT_URL);
      expect(point.retrievedAt).toBe("2026-11-29");
    }
  });
});
