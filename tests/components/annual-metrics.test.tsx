import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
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
  expect(screen.getByRole("img").querySelectorAll("rect > title")).toHaveLength(2);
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

it("年間人件費だけ費用が正になる向きにし、赤字の利益と往復しても符号を保つ", () => {
  const personnel: AnnualMetric = {
    key: "personnel",
    series: {
      ...metric.series,
      note: "人件費の年次実績です。",
      points: [
        { periodId: "2024", label: "2024年12月期", value: -300 },
        { periodId: "2025", label: "2025年12月期", value: -3214887 },
      ],
    },
  };
  render(<AnnualMetrics metrics={[metric, personnel]} fiscalStart={1} revenueLabel="売上収益" />);
  const select = screen.getByRole("combobox");
  fireEvent.change(select, { target: { value: "personnel" } });
  expect(screen.getByRole("table")).toHaveTextContent("2025年12月期3,214,887百万円");
  expect(screen.getByRole("img").querySelector("desc")?.textContent).toContain("3,214,887百万円");
  fireEvent.change(select, { target: { value: "operatingIncome" } });
  expect(screen.getByRole("table")).toHaveTextContent("2024年12月期-100百万円");
  fireEvent.change(select, { target: { value: "personnel" } });
  expect(screen.getByRole("table")).toHaveTextContent("2025年12月期3,214,887百万円");
  expect(personnel.series.points[1]?.value).toBe(-3214887);
});


it("年間指標の切替で縦軸が旧範囲から新範囲へ遷移し、表は即時に新指標になる", () => {
  let now = 0;
  let nextFrame = 1;
  const frames = new Map<number, FrameRequestCallback>();
  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    const id = nextFrame++;
    frames.set(id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
  const advance = (ms: number) => {
    now += ms;
    const callbacks = [...frames.values()];
    frames.clear();
    act(() => callbacks.forEach((callback) => callback(now)));
  };
  try {
    const revenue: AnnualMetric = {
      key: "operatingRevenue",
      series: { ...metric.series, note: "売上です。", points: [
        { periodId: "2024", label: "2024年12月期", value: 10000000 },
        { periodId: "2025", label: "2025年12月期", value: 12000000 },
      ] },
    };
    const personnel: AnnualMetric = {
      key: "personnel",
      series: { ...metric.series, note: "人件費です。", points: [
        { periodId: "2024", label: "2024年12月期", value: -100 },
        { periodId: "2025", label: "2025年12月期", value: -200 },
      ] },
    };
    render(<AnnualMetrics metrics={[revenue, personnel]} fiscalStart={1} revenueLabel="売上収益" />);
    const axisText = () => screen.getByRole("img").textContent ?? "";
    const oldAxis = axisText();
    fireEvent.click(screen.getByText("年次の値と出典"));
    expect(screen.getByText("年次の値と出典").closest("details")?.open).toBe(true);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "personnel" } });
    expect(screen.getByRole("table")).toHaveTextContent("2025年12月期200百万円");
    expect(screen.getByText("年次の値と出典").closest("details")?.open).toBe(false);
    // 直後は旧軸の目盛りが残る（棒のtitleだけ新値）。
    expect(axisText()).toContain("15,000,000");
    advance(300);
    const midAxis = axisText();
    expect(midAxis).not.toBe(oldAxis);
    advance(200);
    expect(axisText()).toContain("200");
    expect(axisText()).not.toContain("15,000,000");
  } finally {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  }
});

it("reduced-motionでは年間指標の縦軸を即時に切り替える", () => {
  vi.stubGlobal("matchMedia", () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} }));
  try {
    const revenue: AnnualMetric = { key: "operatingRevenue", series: { ...metric.series, points: [{ periodId: "2025", label: "2025年12月期", value: 12000000 }] } };
    const personnel: AnnualMetric = { key: "personnel", series: { ...metric.series, points: [{ periodId: "2025", label: "2025年12月期", value: -200 }] } };
    render(<AnnualMetrics metrics={[revenue, personnel]} fiscalStart={1} revenueLabel="売上収益" />);
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "personnel" } });
    expect(screen.getByRole("img").textContent).not.toContain("15,000,000");
    expect(screen.getByRole("img").textContent).toContain("200");
  } finally {
    vi.unstubAllGlobals();
  }
});
