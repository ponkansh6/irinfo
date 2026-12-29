import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { AnnualMetrics } from "@/components/earnings-summary/annual-metrics";
import type { AnnualMetric } from "@/lib/data/annual-selector";

const metric: AnnualMetric = {
  key: "operatingIncome",
  series: {
    note: "営業利益の年次実績です。",
    reports: [["2025年12月期", "https://example.com/yuho.pdf"]],
    retrievedAt: "2026-12-28",
    sourceName: "有価証券報告書",
    points: [
      { periodId: "2023", label: null, value: null },
      { periodId: "2024", label: "2024年12月期", value: -100 },
      { periodId: "2025", label: "2025年12月期", value: 0 },
    ],
  },
};

it("年度の欠測、負値、ゼロを区別して出典を表示する", () => {
  render(<AnnualMetrics metrics={[metric]} fiscalStart={1} revenueLabel="売上収益" />);
  expect(screen.getByRole("combobox")).toHaveValue("operatingIncome");
  expect(screen.getByText(/2023年12月期〜2025年12月期/, { selector: "p" })).toBeVisible();
  expect(screen.getByRole("img").querySelectorAll("rect")).toHaveLength(2);
  const note = screen.getByText(metric.series.note, { selector: "p" });
  expect(note).not.toBeVisible();
  fireEvent.click(screen.getByText("年次の値と出典"));
  expect(note).toBeVisible();
  const table = within(screen.getByRole("table"));
  expect(table.getByRole("row", { name: "2023年12月期 —" })).toBeVisible();
  expect(table.getByRole("row", { name: "2024年12月期 -100百万円" })).toBeVisible();
  expect(table.getByRole("row", { name: "2025年12月期 0百万円" })).toBeVisible();
  expect(screen.getByText("有価証券報告書（2026年12月28日取得）")).toBeVisible();
  expect(screen.queryByRole("tab")).toBeNull();
});

it("指標候補がない場合は空のグラフやセクションを出さない", () => {
  const { container } = render(
    <AnnualMetrics metrics={[]} fiscalStart={4} revenueLabel="営業収益" />,
  );
  expect(container).toBeEmptyDOMElement();
});

it("初期HTMLにも各棒の期間と金額を1つのタイトルとして出力する", () => {
  const html = renderToString(
    <AnnualMetrics metrics={[metric]} fiscalStart={1} revenueLabel="売上収益" />,
  );
  const root = new DOMParser().parseFromString(html, "text/html");
  const titles = Array.from(root.querySelectorAll("rect title"), (title) => title.textContent);
  expect(titles).toEqual(["2024年12月期　-100百万円", "2025年12月期　0百万円"]);
});
