import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import CompanyPage, { generateStaticParams } from "@/app/companies/[slug]/page";

it.each([
  ["hitachi", "日立製作所", "2,904,442"],
  ["nec", "日本電気", "934,083"],
  ["fujitsu", "富士通", "846,981"],
])("%sの詳細は単独四半期と企業固有の見解を表示する", async (slug, name, q2) => {
  const { container } = render(await CompanyPage({ params: Promise.resolve({ slug }) }));
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(name);
  expect(container).toHaveTextContent(q2);
  expect(container.querySelector("#segment-composition-heading")).toBeInTheDocument();
  expect(container.querySelector("#segment-quarterly-heading")).toBeInTheDocument();
  expect(container.querySelector("#presentation-comparison-heading")).toBeInTheDocument();
  if (slug === "hitachi" || slug === "nec") {
    expect(container.querySelector("#capital-quarterly-heading")).toBeInTheDocument();
    expect(container.querySelector("#capital-debt-chart")).toBeInTheDocument();
  }
  expect(generateStaticParams()).toContainEqual({ slug });
  for (const link of screen.getByRole("navigation", { name: "ページ内目次" }).querySelectorAll("a")) {
    const id = link.getAttribute("href")?.slice(1);
    expect(id && container.querySelectorAll(`[id="${id}"]`)).toHaveLength(1);
  }
});
