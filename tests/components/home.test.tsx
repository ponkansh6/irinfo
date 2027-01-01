import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import Home from "@/app/page";
import { companyPageEntries } from "@/lib/data/companies/company-registry";

it.each([["日立製作所", "6501", "hitachi"], ["日本電気", "6701", "nec"], ["富士通", "6702", "fujitsu"]])("%sを企業一覧から開ける", (name, ticker, slug) => {
  render(<Home />);
  const link = screen.getByRole("link", { name: new RegExp(name) });
  expect(link).toHaveAttribute("href", `/companies/${slug}`);
  expect(link).toHaveTextContent(ticker);
});

it("企業ごとに社名・証券コード・決算期を含む行全体が詳細へのリンクになる", () => {
  render(<Home />);
  const rows = screen.getAllByRole("listitem");
  expect(rows).toHaveLength(companyPageEntries.length);
  companyPageEntries.forEach(({ company, period }, index) => {
    const link = within(rows[index]).getByRole("link");
    expect(link).toHaveAttribute("href", `/companies/${company.slug}`);
    expect(link).toHaveAccessibleName(`${company.name} ${period.label}の決算概要を見る`);
    expect(within(link).getByRole("heading", { name: company.name })).toBeVisible();
    expect(link).toHaveTextContent(`証券コード: ${company.ticker}`);
    expect(link).toHaveTextContent(period.label);
  });
  expect(screen.getByRole("link", { name: /各社の4期MA・長期推移を比較/ })).toHaveAttribute("href", "/compare");
});

it("各社の累計額・前年同期比と、実際の直近8四半期の売上4期MAを区別する", () => {
  render(<Home />);
  const list = screen.getByRole("region", { name: "企業一覧" });
  const ntt = within(list).getByRole("link", { name: /^NTT/ });
  expect(ntt).toHaveAccessibleDescription(/営業収益.*73,621.5億円.*↑ 8.7%.*営業利益.*8,300.7億円.*↓ 12.2%/);
  const rakuten = within(list).getByRole("link", { name: /^楽天/ });
  expect(rakuten).toHaveTextContent("-736.4億円");
  expect(rakuten).toHaveTextContent("↑ 885.8億円");
  expect(rakuten).toHaveTextContent("↑ 776.6億円");

  for (const { company, earnings } of companyPageEntries) {
    const row = within(list).getByRole("heading", { name: company.name }).closest("a")!;
    const trend = within(row).getByRole("img", { name: /売上の4期移動平均/ });
    const series = earnings.quarterlyMovingAverageSeries.find((s) => s.key === "operatingRevenue")!;
    expect(trend.querySelector("polyline")?.getAttribute("points")?.split(" ")).toHaveLength(8);
    expect(trend.getAttribute("aria-label")).toContain(series.points.at(-1)!.label);
    expect(trend.getAttribute("aria-label")).not.toContain(series.points.at(-9)!.label);
  }
  expect(within(ntt).getByRole("img")).toHaveAccessibleName(/2026年度Q2 37,496.4億円/);
});


it("日立の一覧は調整後営業利益の名称・累計額・前年同期比を表示し、NECは営業利益を表示する", () => {
  render(<Home />);
  const list = screen.getByRole("region", { name: "企業一覧" });
  const hitachi = within(list).getByRole("link", { name: /日立製作所/ });
  expect(hitachi).toHaveAttribute("href", "/companies/hitachi");
  expect(hitachi).toHaveTextContent("調整後営業利益");
  expect(hitachi).toHaveTextContent("6,432.6億円");
  expect(hitachi).toHaveTextContent("↑ 26.6%");
  expect(hitachi.getAttribute("aria-describedby")).toBe("metrics-hitachi");
  const nec = within(list).getByRole("link", { name: /日本電気/ });
  expect(nec).toHaveTextContent("営業利益");
  expect(nec).toHaveTextContent("1,461.5億円");
  expect(nec).not.toHaveTextContent("調整後営業利益");
});
