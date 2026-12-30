import { expect, it } from "vitest";
import { newCompanyPresentations, newCompanyPresentationSchemas } from "@/lib/data/companies/new-company-presentation";

const slugs = ["hitachi", "nec", "fujitsu"] as const;

it("3社の見解は当期の2観点と自社資料のみを保持する", () => {
  for (const slug of slugs) {
    const item = newCompanyPresentations[slug];
    expect(item.comparison.map((viewpoint) => viewpoint.id)).toEqual(["stanceOnResults", "topics"]);
    expect(newCompanyPresentationSchemas[slug].safeParse(item.comparison).success).toBe(true);
    const invalid = structuredClone(item.comparison);
    invalid[0].current.source.url = newCompanyPresentations[slug === "nec" ? "hitachi" : "nec"].presentation.documentUrl;
    expect(newCompanyPresentationSchemas[slug].safeParse(invalid).success).toBe(false);
  }
});

it("3社の両観点は独立した論点を持ち、見出しが重複しない", () => {
  const expected: Record<(typeof slugs)[number], [string[], string[]]> = {
    hitachi: [["前年の空調合弁売却益と受取配当金の反動", "エナジーの需要を支える要因", "国内ITの個別案件"], ["開発と運用の一体化", "AI導入の管理"]],
    nec: [["CSGの連結範囲", "統合費用と事業再編"], ["国内ITの需要", "海洋事業の採算"]],
    fujitsu: [["前年の売却益の反動", "サービス案件の採算", "就業日数と季節性"], ["メモリ価格と契約条件", "部材確保と販売機会"]],
  };
  for (const slug of slugs) {
    newCompanyPresentations[slug].comparison.forEach((viewpoint, index) => {
      expect(viewpoint.current.blocks.map((block) => block.label)).toEqual(expected[slug][index]);
    });
  }
});

it("会社固有の留保が対応する論点の下にある", () => {
  const blockText = (slug: (typeof slugs)[number], viewpoint: number, label: string) =>
    newCompanyPresentations[slug].comparison[viewpoint]!.current.blocks
      .find((block) => block.label === label)!.paragraphs.flat().map(({ text }) => text).join("");
  expect(blockText("hitachi", 0, "国内ITの個別案件")).toContain("収束");
  expect(blockText("hitachi", 0, "国内ITの個別案件")).toContain("開示されていない");
  expect(blockText("nec", 1, "海洋事業の採算")).toContain("解消されたわけではない");
  expect(blockText("nec", 1, "国内ITの需要")).toContain("第2四半期単独");
  expect(blockText("fujitsu", 1, "メモリ価格と契約条件")).toContain("転嫁が完了したことを意味しません");
  expect(blockText("fujitsu", 0, "就業日数と季節性")).toContain("約20億円");
});

it("追加出典の他社混入・取得日違い・本文不一致・観点逆順を拒否する", () => {
  for (const slug of slugs) {
    const schema = newCompanyPresentationSchemas[slug];
    const base = newCompanyPresentations[slug].comparison;
    const other = structuredClone(base);
    other[0].current.additionalSources![0]!.url =
      newCompanyPresentations[slug === "nec" ? "hitachi" : "nec"].comparison[0].current.additionalSources![0]!.url;
    expect(schema.safeParse(other).success).toBe(false);
    const wrongDate = structuredClone(base);
    wrongDate[0].current.additionalSources![0]!.retrievedAt = "2026-12-29";
    expect(schema.safeParse(wrongDate).success).toBe(false);
    const trimmed = structuredClone(base);
    trimmed[0].current.blocks = trimmed[0].current.blocks.slice(1);
    expect(schema.safeParse(trimmed).success).toBe(false);
    expect(schema.safeParse([base[1], base[0]]).success).toBe(false);
    expect(schema.safeParse(base).success).toBe(true);
  }
});
