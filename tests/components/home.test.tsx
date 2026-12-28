import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import Home from "@/app/page";
import { companyPageEntries } from "@/lib/data/companies/company-registry";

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
