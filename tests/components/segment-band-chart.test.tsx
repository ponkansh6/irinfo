import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SegmentBandChart } from "@/components/metric-chart/segment-band-chart";
import { nttSegmentCompositionView } from "@/lib/data/companies/ntt-segments";
import {
  buildSegmentComposition,
  segmentCompositionSchema,
} from "@/lib/data/segment-composition";
import { nttKessanSource } from "@/lib/data/companies/ntt";

const signedComparison = {
  unit: "百万円",
  periods: [
    {
      periodId: "fy2025-q2",
      periodLabel: "2025年度 第2四半期（中間期累計）",
      segments: [
        { key: "ict", label: "総合ICT", revenue: 400, operatingIncome: 5 },
        { key: "global", label: "グローバル・ソリューション", revenue: 300, operatingIncome: -8 },
        { key: "regional", label: "地域通信", revenue: 200, operatingIncome: 0 },
        { key: "other", label: "その他", revenue: 100, operatingIncome: 3 },
      ],
      totals: { revenue: 1_000, segmentProfit: 0, elimination: 0, operatingIncome: 0 },
      source: nttKessanSource,
      note: "前年同期の識別値",
    },
    {
      periodId: "fy2026-q2",
      periodLabel: "2026年度 第2四半期（中間期累計）",
      segments: [
        { key: "ict", label: "総合ICT", revenue: 400, operatingIncome: -4 },
        { key: "global", label: "グローバル・ソリューション", revenue: 300, operatingIncome: 6 },
        { key: "regional", label: "地域通信", revenue: 200, operatingIncome: -2 },
        { key: "other", label: "その他", revenue: 100, operatingIncome: 0 },
      ],
      totals: { revenue: 1_000, segmentProfit: 0, elimination: -1, operatingIncome: -1 },
      source: nttKessanSource,
      note: "今期の識別値",
    },
  ],
};

const allNegativeComparison = {
  unit: "百万円",
  periods: [
    {
      periodId: "fy2025-q2",
      periodLabel: "2025年度 第2四半期（中間期累計）",
      segments: [
        { key: "ict", label: "総合ICT", revenue: 400, operatingIncome: -2 },
        { key: "global", label: "グローバル・ソリューション", revenue: 300, operatingIncome: -3 },
        { key: "regional", label: "地域通信", revenue: 200, operatingIncome: -5 },
        { key: "other", label: "その他", revenue: 100, operatingIncome: -7 },
      ],
      totals: { revenue: 1_000, segmentProfit: -17, elimination: 0, operatingIncome: -17 },
      source: nttKessanSource,
      note: "前年同期の全区分負値fixture",
    },
    {
      periodId: "fy2026-q2",
      periodLabel: "2026年度 第2四半期（中間期累計）",
      segments: [
        { key: "ict", label: "総合ICT", revenue: 400, operatingIncome: -1 },
        { key: "global", label: "グローバル・ソリューション", revenue: 300, operatingIncome: -4 },
        { key: "regional", label: "地域通信", revenue: 200, operatingIncome: -6 },
        { key: "other", label: "その他", revenue: 100, operatingIncome: -9 },
      ],
      totals: { revenue: 1_000, segmentProfit: -20, elimination: -2, operatingIncome: -22 },
      source: nttKessanSource,
      note: "今期の全区分負値fixture",
    },
  ],
};

function readRect(rect: SVGRectElement) {
  return {
    y: Number(rect.getAttribute("y")),
    height: Number(rect.getAttribute("height")),
  };
}

function readZeroLineY(svg: Element) {
  const zeroTick = Array.from(svg.querySelectorAll("text")).find(
    (text) => text.textContent?.trim() === "0",
  );
  const zeroLine = zeroTick?.closest("g")?.querySelector("line");
  return zeroLine ? Number(zeroLine.getAttribute("y1")) : Number.NaN;
}

describe("SegmentBandChart", () => {
  it("正確な見出しの下に前年同期と今期を収益・利益別の図で並べる", () => {
    render(<SegmentBandChart composition={nttSegmentCompositionView} />);

    expect(
      screen.getByRole("heading", {
        name: "セグメント構成前年同期比比較",
        level: 3,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("2025年度 第2四半期（中間期累計）")).toBeInTheDocument();
    expect(screen.getByText("2026年度 第2四半期（中間期累計）")).toBeInTheDocument();

    const revenue = screen.getByRole("img", { name: /営業収益/ });
    const income = screen.getByRole("img", { name: /営業利益/ });
    expect(revenue.querySelectorAll("rect")).toHaveLength(8);
    expect(income.querySelectorAll("rect")).toHaveLength(8);
  });

  it("ゼロ線から正・負を独立して積み、ゼロ値と符号反転を保持する", () => {
    const composition = buildSegmentComposition(
      segmentCompositionSchema.parse(signedComparison),
    );
    const { container } = render(<SegmentBandChart composition={composition} />);
    const income = screen.getByRole("img", { name: /営業利益/ });
    const zeroY = readZeroLineY(income);
    expect(Number.isFinite(zeroY)).toBe(true);
    const bars = Array.from(income.querySelectorAll("rect")).map(readRect);
    expect(bars).toHaveLength(8);

    // 前期の積み順は ICT +5, global -8, regional 0, other +3.
    expect(bars[0]!.y).toBeLessThan(zeroY);
    expect(bars[0]!.y + bars[0]!.height).toBeLessThanOrEqual(zeroY + 2);
    expect(bars[1]!.y).toBeGreaterThanOrEqual(zeroY - 2);
    expect(bars[1]!.height).toBeGreaterThan(0);
    expect(bars[2]!.height).toBe(0);
    expect(bars[3]!.y).toBeLessThan(bars[0]!.y);

    // 今期は ICT -4, global +6, regional -2, other 0.
    expect(bars[4]!.y).toBeGreaterThanOrEqual(zeroY - 2);
    expect(bars[4]!.height).toBeGreaterThan(0);
    expect(bars[5]!.y).toBeLessThan(zeroY);
    expect(bars[6]!.y).toBeGreaterThan(bars[4]!.y);
    expect(bars[7]!.height).toBe(0);

    const table = screen.getByRole("table");
    expect(table.textContent).toContain("2025年度 第2四半期");
    expect(table.textContent).toContain("2026年度 第2四半期");
    expect(table.textContent).toContain("-8");
    expect(table.textContent).toContain("-4");
    expect(table.textContent).toContain("-2");
    expect(table.textContent).toContain("0");
    expect(container.querySelector("svg")).toBeTruthy();
  });

  it("全区分が負の利益でも0を軸に含め、各棒を0線以下へ正の高さで描く", () => {
    const composition = buildSegmentComposition(
      segmentCompositionSchema.parse(allNegativeComparison),
    );
    const { container } = render(<SegmentBandChart composition={composition} />);
    const income = screen.getByRole("img", { name: /営業利益/ });
    const zeroY = readZeroLineY(income);
    expect(Number.isFinite(zeroY)).toBe(true);
    const bars = Array.from(income.querySelectorAll("rect")).map(readRect);
    expect(bars).toHaveLength(8);
    expect(
      bars.every((bar) => bar.y >= zeroY && bar.y + bar.height > zeroY && bar.height > 0),
    ).toBe(true);

    const table = screen.getByRole("table");
    for (const value of ["-2", "-3", "-5", "-7", "-1", "-4", "-6", "-9"]) {
      expect(table.textContent).toContain(value);
    }
    expect(composition.periods.map((period) =>
      period.bands[1].segments.map((segment) => segment.value),
    )).toEqual([
      [-2, -3, -5, -7],
      [-1, -4, -6, -9],
    ]);
    expect(container.querySelector("svg")).toBeTruthy();
  });

  it("公式比較表に外部顧客収益・利益・前年差・調整照合を符号付きで示す", () => {
    render(<SegmentBandChart composition={nttSegmentCompositionView} />);
    const table = screen.getByRole("table");

    const headers = within(table)
      .getAllByRole("columnheader")
      .map((header) => header.textContent?.trim());
    expect(headers).toContain("期間");
    expect(headers).toContain("指標");
    expect(headers).toContain("セグメント");
    expect(headers).toContain("金額");
    expect(headers).toContain("前年差");
    expect(table.textContent).toContain("2025年度 第2四半期");
    expect(table.textContent).toContain("2026年度 第2四半期");
    expect(table.textContent).toContain("2,892,807");
    expect(table.textContent).toContain("3,131,242");
    expect(table.textContent).toContain("474,722");
    expect(table.textContent).toContain("482,052");
    expect(table.textContent).toContain("-21,121");
    expect(table.textContent).toContain("-13,895");
    expect(table.textContent).toContain("945,029");
    expect(table.textContent).toContain("830,073");

    const details = document.querySelector("figure details");
    expect(details?.querySelector("summary")?.textContent).toBe("詳細と注釈");
    expect(details?.textContent).toContain("6,772,713");
    expect(details?.textContent).toContain("589,441");
    expect(details?.textContent).toContain("7,362,154");
    expect(details?.textContent).toContain("966,150");
    expect(details?.textContent).toContain("-21,121");
    expect(details?.textContent).toContain("945,029");
    expect(details?.textContent).toContain("843,968");
    expect(details?.textContent).toContain("-13,895");
    expect(details?.textContent).toContain("830,073");
    expect(details?.textContent).not.toContain("https://");
  });
});
