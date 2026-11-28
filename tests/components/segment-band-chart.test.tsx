import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SegmentBandChart } from "@/components/metric-chart/segment-band-chart";
import { nttSegmentCompositionView } from "@/lib/data/companies/ntt-segments";
import {
  buildSegmentComposition,
  segmentCompositionSchema,
} from "@/lib/data/segment-composition";
import { nttKessanSource } from "@/lib/data/companies/ntt";

function segmentElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>("*")).filter(
    (element) => element.style.flexGrow !== "",
  );
}

describe("SegmentBandChart", () => {
  it("1. 見出し「セグメント構成比」が1つ表示される", () => {
    render(<SegmentBandChart composition={nttSegmentCompositionView} />);
    expect(
      screen.getByRole("heading", { name: "セグメント構成比", level: 3 }),
    ).toBeInTheDocument();
  });

  it("2. 帯が2本あり、ラベル 営業収益 / 営業利益 が表示される", () => {
    const { container } = render(
      <SegmentBandChart composition={nttSegmentCompositionView} />,
    );
    expect(container.textContent).toContain("営業収益");
    expect(container.textContent).toContain("営業利益");
    expect(segmentElements(container)).toHaveLength(8);
  });

  it("3. 各帯にセグメント要素が4つずつ描画される", () => {
    const { container } = render(
      <SegmentBandChart composition={nttSegmentCompositionView} />,
    );
    const elements = segmentElements(container);
    expect(elements.slice(0, 4)).toHaveLength(4);
    expect(elements.slice(4, 8)).toHaveLength(4);
  });

  it("4. 各セグメントの flex-grow が構成比と一致し、各帯の合計が100になる", () => {
    const { container } = render(
      <SegmentBandChart composition={nttSegmentCompositionView} />,
    );
    const grows = segmentElements(container).map((element) =>
      Number(element.style.flexGrow),
    );
    expect(grows.slice(0, 4)).toEqual([42.5, 34.2, 16.6, 6.7]);
    expect(grows.slice(4, 8)).toEqual([57.1, 17.1, 22.3, 3.5]);
    expect(grows.slice(0, 4).reduce((sum, value) => sum + value, 0)).toBeCloseTo(100);
    expect(grows.slice(4, 8).reduce((sum, value) => sum + value, 0)).toBeCloseTo(100);
  });

  it("5. 凡例に4セグメント名と収益・利益の両方の構成比が表示される", () => {
    render(<SegmentBandChart composition={nttSegmentCompositionView} />);
    const legend = screen.getByRole("list", { name: "セグメント凡例" });
    const items = within(legend).getAllByRole("listitem");
    expect(items).toHaveLength(4);
    expect(items[0]?.textContent).toContain("総合ICT");
    expect(items[0]?.textContent).toContain("42.5%");
    expect(items[0]?.textContent).toContain("57.1%");
    expect(items[3]?.textContent).toContain("その他");
    expect(items[3]?.textContent).toContain("6.7%");
    expect(items[3]?.textContent).toContain("3.5%");
  });

  it("6. 隠しテーブルが1つあり、ヘッダー5列・本体4行・合計行を持つ", () => {
    render(<SegmentBandChart composition={nttSegmentCompositionView} />);
    const table = screen.getByRole("table");
    expect(table.querySelector("caption")?.textContent).toContain("セグメント構成比");
    expect(within(table).getAllByRole("columnheader")).toHaveLength(5);
    expect(within(table).getAllByRole("row")).toHaveLength(7);
  });

  it("7. テーブルに金額と構成比が表示される", () => {
    render(<SegmentBandChart composition={nttSegmentCompositionView} />);
    const table = screen.getByRole("table");
    expect(table.textContent).toContain("3,131,242");
    expect(table.textContent).toContain("42.5%");
    expect(table.textContent).toContain("482,052");
    expect(table.textContent).toContain("57.1%");
  });

  it("8. role=img が1つで、aria-label に両帯の要約が含まれる", () => {
    render(<SegmentBandChart composition={nttSegmentCompositionView} />);
    const images = screen.getAllByRole("img");
    expect(images).toHaveLength(1);
    const label = images[0]?.getAttribute("aria-label") ?? "";
    for (const token of ["営業収益", "営業利益", "42.5%", "57.1%", "843,968", "13,895", "830,073"]) {
      expect(label).toContain(token);
    }
  });

  it("9. キャプションに分母と消去の注記があり、出典情報は含まれない", () => {
    const { container } = render(
      <SegmentBandChart composition={nttSegmentCompositionView} />,
    );
    const caption = container.querySelector("figcaption");
    const text = caption?.textContent ?? "";
    for (const token of ["単位: 百万円", "セグメント利益合計", "843,968", "△13,895", "830,073", "小数第1位", "（6）セグメント情報に基づく"]) {
      expect(text).toContain(token);
    }
    expect(text).not.toContain("決算短信");
    expect(text).not.toContain("https://");
    expect(text).not.toContain("2026-11-26");
  });

  it("10. 照合行にセグメント利益合計・消去・連結営業利益が含まれる", () => {
    const { container } = render(
      <SegmentBandChart composition={nttSegmentCompositionView} />,
    );
    const reconciliation = Array.from(container.querySelectorAll("p")).find((p) =>
      (p.textContent ?? "").includes("連結営業利益"),
    );
    expect(reconciliation).not.toBeUndefined();
    const text = reconciliation?.textContent ?? "";
    expect(text).toContain("セグメント利益合計");
    expect(text).toContain("843,968");
    expect(text).toContain("13,895");
    expect(text).toContain("830,073");
  });

  it("11. スクロール用の region が存在しない", () => {
    render(<SegmentBandChart composition={nttSegmentCompositionView} />);
    expect(screen.queryByRole("region")).toBeNull();
  });

  it("12. 0%のセグメントでも帯の要素数は4で、凡例・表に 0.0% が残る", () => {
    const view = buildSegmentComposition(
      segmentCompositionSchema.parse({
        periodId: "fy2026-q2",
        periodLabel: "2026年度 第2四半期（中間期累計）",
        unit: "百万円",
        segments: [
          { key: "ict", label: "総合ICT", revenue: 1_000, operatingIncome: 500 },
          { key: "global", label: "グローバル・ソリューション", revenue: 0, operatingIncome: 500 },
          { key: "regional", label: "地域通信", revenue: 0, operatingIncome: 0 },
          { key: "other", label: "その他", revenue: 0, operatingIncome: 0 },
        ],
        totals: { revenue: 1_000, segmentProfit: 1_000, elimination: 0, operatingIncome: 1_000 },
        source: nttKessanSource,
        note: "テスト用",
      }),
    );
    const { container } = render(<SegmentBandChart composition={view} />);
    expect(segmentElements(container)).toHaveLength(8);
    const legend = screen.getByRole("list", { name: "セグメント凡例" });
    expect(legend.textContent).toContain("0.0%");
    const table = screen.getByRole("table");
    expect(table.textContent).toContain("0.0%");
  });
  it("13. 詳細アコーディオンが1つあり、初期状態では閉じている", () => {
    const { container } = render(
      <SegmentBandChart composition={nttSegmentCompositionView} />,
    );
    const details = container.querySelectorAll("details");
    expect(details).toHaveLength(1);
    expect(details[0]?.hasAttribute("open")).toBe(false);
    expect(details[0]?.querySelector("summary")?.textContent).toBe("詳細と注釈");
  });

  it("14. 照合行と注釈はアコーディオンの中にある", () => {
    const { container } = render(
      <SegmentBandChart composition={nttSegmentCompositionView} />,
    );
    const details = container.querySelector("details");
    expect(details).not.toBeNull();
    const reconciliation = Array.from(container.querySelectorAll("p")).find((p) =>
      (p.textContent ?? "").includes("連結営業利益"),
    );
    expect(reconciliation).not.toBeUndefined();
    expect(details?.contains(reconciliation ?? null)).toBe(true);
    expect(details?.textContent).toContain("単位: 百万円");
    expect(details?.textContent).toContain("（6）セグメント情報に基づく");
    expect(container.querySelector("figcaption")?.contains(details ?? null)).toBe(true);
  });

});
