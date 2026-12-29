import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CompanyPage from "@/app/companies/[slug]/page";
import { ChartViewTabs } from "@/components/metric-chart/chart-view-tabs";
import { QuarterlyChart } from "@/components/metric-chart/quarterly-chart";
import {
  kddiQuarterlyMovingAverageSeries,
  kddiQuarterlySeries,
} from "@/lib/data/companies/kddi-quarterly";
import { kddiAdjustedOperatingIncome } from "@/lib/data/companies/kddi-adjusted-quarterly";
import { rakutenNonGaapOperatingIncome } from "@/lib/data/companies/rakuten-nongaap-quarterly";

const operatingIncome = kddiQuarterlySeries.find((s) => s.key === "operatingIncome")!;
const operatingIncomeMa = kddiQuarterlyMovingAverageSeries.find(
  (s) => s.key === "operatingIncome",
)!;

describe("Non-GAAP/調整後データ", () => {
  it("楽天Non-GAAP営業利益の単独四半期値（データシート）", () => {
    expect(rakutenNonGaapOperatingIncome.points.map((p) => p.value)).toEqual([
      -25_449, -11_825, 12_342, 31_979, -305, 20_056, 38_601, 47_925, 36_299,
      42_035, 48_608,
    ]);
    expect(rakutenNonGaapOperatingIncome.label).toBe("Non-GAAP");
  });

  it("KDDI調整後営業利益は2025年度Q1から開示、2024年度は開示なし", () => {
    expect(kddiAdjustedOperatingIncome.points.map((p) => p.value)).toEqual([
      null, null, null, null, 259_473, 296_229, 301_689, 294_448, 314_262,
      318_820,
    ]);
    expect(kddiAdjustedOperatingIncome.label).toBe("調整後");
  });
});

describe("ChartViewTabs（Non-GAAPタブ）", () => {
  it("nonGaapLabel指定時は四半期・4期MA・指定ラベルの順、未指定時は2タブ", () => {
    const { rerender } = render(
      <ChartViewTabs id="t" label="営業利益" selectedMode="quarterly" onModeChange={vi.fn()} nonGaapLabel="Non-GAAP" />,
    );
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "四半期",
      "4期MA",
      "Non-GAAP",
    ]);
    rerender(
      <ChartViewTabs id="t" label="営業利益" selectedMode="quarterly" onModeChange={vi.fn()} />,
    );
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "四半期",
      "4期MA",
    ]);
  });

  it("左右キーでNon-GAAPタブへ移動できる", () => {
    const onModeChange = vi.fn();
    render(
      <ChartViewTabs id="t" label="営業利益" selectedMode="moving-average" onModeChange={onModeChange} nonGaapLabel="調整後" />,
    );
    fireEvent.keyDown(screen.getByRole("tab", { name: "4期MA" }), { key: "ArrowRight" });
    expect(onModeChange).toHaveBeenCalledWith("non-gaap");
  });
});

describe("QuarterlyChart（調整後モード）", () => {
  it("調整後タブ選択で調整後単独値と説明を表示し、開示なし期は棒を出さない", () => {
    const { container } = render(
      <QuarterlyChart series={operatingIncome} movingAveragePoints={operatingIncomeMa.points} nonGaap={kddiAdjustedOperatingIncome} />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "調整後" }));
    expect(screen.getByRole("tab", { name: "調整後" })).toHaveAttribute("aria-selected", "true");
    expect(container.textContent).toContain("調整後営業利益");
    const desc = container.querySelector("svg desc")?.textContent ?? "";
    expect(desc).toContain("318,820");
    expect(desc).toContain("開示なし");
    expect(container.querySelectorAll("svg rect")).toHaveLength(6);
    const note = screen.getByText("算出方法・出典");
    expect(note.closest("details")).not.toHaveAttribute("open");
    fireEvent.click(note);
    for (const source of kddiAdjustedOperatingIncome.sources) {
      expect(screen.getByRole("link", { name: source.label })).toHaveAttribute("href", source.url);
    }
  });

  it("nonGaap未指定ではタブを出さない", () => {
    render(
      <QuarterlyChart series={operatingIncome} movingAveragePoints={operatingIncomeMa.points} />,
    );
    expect(screen.queryByRole("tab", { name: "調整後" })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Non-GAAP" })).not.toBeInTheDocument();
  });
});

describe("各社ページのNon-GAAP/調整後タブ", () => {
  it("楽天は営業利益グラフにだけNon-GAAPタブを1つ出す", async () => {
    render(await CompanyPage({ params: Promise.resolve({ slug: "rakuten" }) }));
    const tabs = screen.getAllByRole("tab", { name: "Non-GAAP" });
    expect(tabs).toHaveLength(1);
    const figure = tabs[0]!.closest("figure") as HTMLElement;
    expect(within(figure).getByRole("heading", { level: 3 }).textContent).toContain("営業利益");
    fireEvent.click(tabs[0]!);
    expect(figure.textContent).toContain("Non-GAAP営業利益");
  });

  it("KDDIは営業利益グラフにだけ調整後タブを1つ出す", async () => {
    render(await CompanyPage({ params: Promise.resolve({ slug: "kddi" }) }));
    expect(screen.getAllByRole("tab", { name: "調整後" })).toHaveLength(1);
  });

  it("NTTにはNon-GAAP/調整後/IFRSタブを出さない", async () => {
    render(await CompanyPage({ params: Promise.resolve({ slug: "ntt" }) }));
    expect(screen.queryByRole("tab", { name: "Non-GAAP" })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "調整後" })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "IFRS基準" })).not.toBeInTheDocument();
  });
});
