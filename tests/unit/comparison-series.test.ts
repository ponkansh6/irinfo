import { describe, expect, it } from "vitest";
import { nttFy2024InterimData } from "@/lib/data/companies/ntt";

describe("2024年度中間期の転記データ", () => {
  it("2025年度第2四半期決算短信の前年同期欄の3値と出典を保持する", () => {
    expect(nttFy2024InterimData.values).toEqual({
      operatingRevenue: 6_590_625,
      operatingIncome: 920_255,
      netIncomeAttributableToOwners: 554_792,
    });
    expect(nttFy2024InterimData.source).toMatchObject({
      label: "2025年度 第2四半期（中間期）決算短信〔IFRS〕（連結）",
      url: "https://group.ntt/jp/ir/library/results/2025/pdf/fy2025q2kessan1104.pdf",
      retrievedAt: "2026-11-26",
      docType: "決算短信",
    });
    expect(nttFy2024InterimData.note).toBe("前年同期欄から転記");
  });
});
