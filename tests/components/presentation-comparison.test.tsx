import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PresentationComparison } from "@/components/presentation-comparison/presentation-comparison";
import {
  presentationComparison,
  RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS,
  structuredStatement,
} from "@/lib/data/presentation-comparison";
import type { PresentationComparison as PresentationComparisonData } from "@/lib/data/presentation-comparison";
import { nttPresentation } from "@/lib/data/companies/ntt";
import { rakutenPresentation } from "@/lib/data/companies/rakuten";
import { rakutenPresentationComparison } from "@/lib/data/companies/rakuten-presentation-comparison";

const PREVIOUS_URL = "https://group.ntt/jp/ir/library/presentation/2026/260806.pdf";
const CURRENT_URL = "https://group.ntt/jp/ir/library/presentation/2026/261104.pdf";
const OUTLOOK_PREVIOUS_URL = "https://group.ntt/jp/ir/library/presentation/2025/260508.pdf";
const PREVIOUS_CONFERENCE_URL =
  "https://group.ntt/jp/corporate/press_conference/2026/08/260806.html";
const OUTLOOK_CONFERENCE_URL =
  "https://group.ntt/jp/corporate/press_conference/2026/05/260508.html";
const CURRENT_CONFERENCE_URL =
  "https://group.ntt/jp/corporate/press_conference/2026/11/261104.html";

function expectText(pattern: string | RegExp) {
  expect(screen.getAllByText(pattern).length).toBeGreaterThan(0);
}

describe("PresentationComparison", () => {
  it("見出し「前期と当期の見解」を持つ", () => {
    render(<PresentationComparison comparison={presentationComparison} presentation={nttPresentation} />);
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "前期と当期の見解",
      }),
    ).toBeInTheDocument();
  });

  it.each([
    {
      company: "NTT",
      comparison: presentationComparison,
      presentation: nttPresentation,
      termHeading: "前期（2026年度第1四半期）",
      profitHeadings: ["営業増益要因", "帰属利益の内訳"],
      operatingBasis: "増減の基準: IFRS営業利益・四半期比較",
    },
    {
      company: "NTT",
      comparison: presentationComparison,
      presentation: nttPresentation,
      termHeading: "当期（2026年度第2四半期）",
      profitHeadings: ["営業減益要因", "帰属利益の内訳"],
      operatingBasis: "増減の基準: IFRS営業利益・累計比較",
    },
    {
      company: "楽天",
      comparison: rakutenPresentationComparison,
      presentation: rakutenPresentation,
      termHeading: "前期（2026年12月期 第2四半期）",
      profitHeadings: ["営業増益要因", "帰属利益増益要因"],
      operatingBasis: "増減の基準: IFRS営業利益・四半期比較",
    },
    {
      company: "楽天",
      comparison: rakutenPresentationComparison,
      presentation: rakutenPresentation,
      termHeading: "当期（2026年12月期 第3四半期）",
      profitHeadings: ["営業増益要因", "帰属利益減益要因"],
      operatingBasis: "増減の基準: IFRS営業利益・四半期比較",
    },
  ])("$company $termHeading は営業利益と帰属利益の方向を独立表示する", ({ company, comparison, presentation, termHeading, profitHeadings, operatingBasis }) => {
    render(<PresentationComparison comparison={comparison} presentation={presentation} />);

    const resultsSection = screen
      .getByRole("heading", { level: 3, name: "決算に対する会社スタンス" })
      .closest("section");
    expect(resultsSection).not.toBeNull();
    const term = within(resultsSection as HTMLElement).getByRole("heading", {
      level: 4,
      name: termHeading,
    });
    const article = term.closest("article");
    expect(article).not.toBeNull();
    const blockHeadings = within(article as HTMLElement)
      .getAllByRole("heading", { level: 5 })
      .map((heading) => heading.textContent);
    expect(blockHeadings.slice(-2)).toEqual(profitHeadings);
    expect(blockHeadings).toHaveLength(4);

    const operatingHeading = within(article as HTMLElement).getByRole("heading", {
      level: 5,
      name: /営業(?:増益|減益)要因/,
    });
    const operatingBlock = operatingHeading.parentElement;
    expect(operatingBlock).not.toBeNull();
    expect(operatingBlock).not.toHaveTextContent(/IFRS営業利益は[\d,]+百万円から[\d,]+百万円へ/);
    expect(operatingBlock).toHaveTextContent(operatingBasis);
    if (company === "楽天") {
      if (termHeading.startsWith("前期")) {
        expect(operatingBlock).toHaveTextContent(/Non-GAAP営業利益/);
      } else {
        expect(operatingBlock).toHaveTextContent(
          "なお、事業別の営業損益は会社説明に基づくNon-GAAP指標である。",
        );
      }
    } else if (termHeading.startsWith("前期")) {
      expect(operatingBlock).toHaveTextContent(/増益側：スマートライフ事業とデータグループが増益/);
    } else {
      expect(operatingBlock).toHaveTextContent(/減益の主因は/);
    }
  });

  it("楽天Q3の予想要因・バッジ・比較資料リンクを利益ブロック追加後も保つ", () => {
    render(
      <PresentationComparison
        comparison={rakutenPresentationComparison}
        presentation={rakutenPresentation}
      />,
    );

    const outlookSection = screen
      .getByRole("heading", { level: 3, name: "今後の予想スタンス" })
      .closest("section");
    expect(outlookSection).not.toBeNull();
    const currentOutlook = within(outlookSection as HTMLElement).getByRole("heading", {
      level: 4,
      name: "当期（2026年12月期 第3四半期）",
    });
    const outlookArticle = currentOutlook.closest("article");
    expect(outlookArticle).not.toBeNull();
    expect(
      within(outlookArticle as HTMLElement)
        .getAllByRole("heading", { level: 5 })
        .map((heading) => heading.textContent),
    ).toEqual(["予想サマリー", "増収予想要因", "利益・財務方針"]);

    const resultsSection = screen
      .getByRole("heading", { level: 3, name: "決算に対する会社スタンス" })
      .closest("section");
    expect(resultsSection).not.toBeNull();
    const currentResults = within(resultsSection as HTMLElement).getByRole("heading", {
      level: 4,
      name: "当期（2026年12月期 第3四半期）",
    });
    const resultsArticle = currentResults.closest("article");
    expect(resultsArticle).not.toBeNull();
    expect(resultsArticle).toHaveTextContent(
      "売上収益とEBITDAは第3四半期として過去最高となり、Non-GAAP営業利益もMNO開始後の過去最高を記録した。",
    );
    expect(resultsArticle).toHaveTextContent(
      "なお、事業別の営業損益は会社説明に基づくNon-GAAP指標である。",
    );

    expect(
      screen.getByRole("link", { name: "2026年12月期 第3四半期決算説明資料" }),
    ).toHaveAttribute("href", RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS.current);
    expect(
      screen.getByRole("link", { name: "2026年12月期 第3四半期決算説明会トランスクリプト" }),
    ).toHaveAttribute("href", RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS.currentTranscript);
  });

  it.each([
    { company: "NTT", comparison: presentationComparison, presentation: nttPresentation },
    { company: "楽天", comparison: rakutenPresentationComparison, presentation: rakutenPresentation },
  ])("$company の利益分析根拠を期間別の集約出典に含める", ({ comparison, presentation }) => {
    render(<PresentationComparison comparison={comparison} presentation={presentation} />);

    const profitSources = comparison[0].previous.blocks.concat(comparison[0].current.blocks)
      .flatMap((block) => block.profitAnalysis ? [block.profitAnalysis.source] : []);
    const uniqueSources = [...new Map(profitSources.map((source) => [source.url, source])).values()];
    for (const source of uniqueSources) {
      const linksForSource = screen.getAllByRole("link").filter(
        (link) => link.getAttribute("href") === source.url,
      );
      expect(linksForSource).toHaveLength(1);
      expect(linksForSource[0]).toHaveAccessibleName(source.label);
    }
  });

  it.each([
    {
      company: "NTT",
      comparison: presentationComparison,
      presentation: nttPresentation,
      terms: [
        {
          heading: "前期（2026年度第1四半期）",
          source: PREVIOUS_CONFERENCE_URL,
          headlinePrefix: "税引前利益は",
          insights: [
            /421,411百万円.*法人所得税費用137,241百万円.*四半期利益は284,170百万円/,
            /非支配持分9,340百万円.*当社に帰属する四半期利益は274,830百万円/,
          ],
          absentInsights: [/営業利益/, /前年比/, /前年同期/, /前年差/],
        },
        {
          heading: "当期（2026年度第2四半期）",
          source: CURRENT_CONFERENCE_URL,
          headlinePrefix: "税引前利益は",
          insights: [
            /766,381百万円.*法人所得税費用251,907百万円.*中間利益は514,474百万円/,
            /非支配持分14,281百万円.*当社に帰属する中間利益は500,193百万円/,
          ],
          absentInsights: [/営業利益/, /前年比/, /前年同期/, /前年差/],
        },
      ],
    },
    {
      company: "楽天",
      comparison: rakutenPresentationComparison,
      presentation: rakutenPresentation,
      terms: [
        {
          heading: "前期（2026年12月期 第2四半期）",
          source: RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS.previousTranscript,
          headlinePrefix: "金融損益：",
          secondHeadlinePrefix: "税効果：",
          absentInsights: [/前年差/, /前年同期/, /改善587億円/, /463億円/, /法人所得税費用の改善/],
          insights: [
            /税金費用がマイナス267億円.*連結利益は272億円/,
            /非支配持分に帰属する利益195億円.*親会社帰属利益は77億円の黒字/,
            /営業利益200億円の大半が金融損益の赤字194億円で相殺/,
            /税引前利益は5億円の小幅黒字/,
            /説明会でCFOは、税金費用がマイナスとなった背景に税金関連取引を挙げた/,
          ],
        },
        {
          heading: "当期（2026年12月期 第3四半期）",
          source: RAKUTEN_PRESENTATION_COMPARISON_SOURCE_URLS.currentTranscript,
          headlinePrefix: "金融損益：",
          secondHeadlinePrefix: "税負担：",
          insights: [
            /営業利益395億円/,
            /金融損益の赤字376億円/,
            /持分法損失6億円/,
            /税引前利益は13億円の小幅黒字/,
            /税金費用488億円で連結損失475億円となり/,
            /非支配持分に帰属する利益152億円.*親会社帰属損失は627億円/,
          ],
          absentInsights: [/前年差/, /前年同期/, /407億円/, /315億円/, /286億円/, /358億円拡大/],
        },
      ],
    },
  ])("$company の帰属利益要因で着地を左右した要素を説明し、参考資料を示す", ({ comparison, presentation, terms }) => {
    render(<PresentationComparison comparison={comparison} presentation={presentation} />);

    expect(screen.queryByRole("heading", { name: "会社説明・質疑応答" })).not.toBeInTheDocument();

    const resultsSection = screen
      .getByRole("heading", { level: 3, name: "決算に対する会社スタンス" })
      .closest("section");
    expect(resultsSection).not.toBeNull();

    for (const termConfig of terms) {
      const { heading, source, headlinePrefix, insights, absentInsights } = termConfig;
      const termHeading = within(resultsSection as HTMLElement).getByRole("heading", {
        level: 4,
        name: heading,
      });
      const article = termHeading.closest("article");
      expect(article).not.toBeNull();

      const attributableHeading = within(article as HTMLElement).getByRole("heading", {
        level: 5,
        name: /帰属利益(?:増益|減益)要因|帰属利益の内訳/,
      });
      const attributableBlock = attributableHeading.parentElement;
      expect(attributableBlock).not.toBeNull();
      expect(attributableBlock).not.toBeEmptyDOMElement();
      const firstItem = (attributableBlock as HTMLElement).querySelector("li");
      expect(firstItem).not.toBeNull();
      expect(firstItem?.textContent?.trim()).toMatch(new RegExp(`^${headlinePrefix}`));
      if ("secondHeadlinePrefix" in termConfig) {
        const secondItem = (attributableBlock as HTMLElement).querySelectorAll("li")[1];
        expect(secondItem?.textContent?.trim()).toMatch(new RegExp(`^${termConfig.secondHeadlinePrefix}`));
      }
      const explanation = (attributableBlock as HTMLElement).textContent ?? "";
      for (const insight of insights) {
        expect(explanation).toMatch(insight);
      }
      for (const insight of absentInsights) {
        expect(explanation).not.toMatch(insight);
      }

      const sourcesHeading = screen.getByRole("heading", {
        level: 4,
        name: "比較セクションの出典",
      });
      const sources = sourcesHeading.closest("details");
      expect(sources).not.toBeNull();
      expect(
        within(sources as HTMLElement)
          .getAllByRole("link")
          .some((link) => link.getAttribute("href") === source),
      ).toBe(true);
    }
  });

  it("前期→当期の遷移バーが表示されない", () => {
    const { container } = render(<PresentationComparison comparison={presentationComparison} presentation={nttPresentation} />);
    expect(container.querySelector('[class*="changeFlow"]')).toBeNull();
  });

  it("3観点の見出しを決まった順序で表示する", () => {
    render(<PresentationComparison comparison={presentationComparison} presentation={nttPresentation} />);
    const viewpointHeadings = screen
      .getAllByRole("heading", { level: 3 })
      .map((h) => h.textContent)
      .filter((text) => text !== nttPresentation.title);
    expect(viewpointHeadings).toEqual(["決算に対する会社スタンス", "今後の予想スタンス", "注目トピック"]);
  });

  it("各観点で前期を当期より先に表示する", () => {
    render(<PresentationComparison comparison={presentationComparison} presentation={nttPresentation} />);
    const termHeadings = screen
      .getAllByRole("heading", { level: 4 })
      .map((h) => h.textContent)
      .filter((text) => text !== "比較セクションの出典");
    expect(termHeadings).toEqual([
      "前期（2026年度第1四半期）",
      "当期（2026年度第2四半期）",
      "前期側（前々期・2025年度通期決算）",
      "当期（2026年度第2四半期）",
      "前期（2026年度第1四半期）",
      "当期（2026年度第2四半期）",
    ]);
  });

  it("比較カード内に出典リンクが表示されない", () => {
    render(<PresentationComparison comparison={presentationComparison} presentation={nttPresentation} />);
    const articles = screen.getAllByRole("article");
    for (const article of articles) {
      expect(within(article).queryByRole("link")).toBeNull();
    }
  });

  it("比較セクション末尾の参考資料アコーディオンに旧プレゼンの内容と期間別集約出典が含まれる", () => {
    const { container } = render(<PresentationComparison comparison={presentationComparison} presentation={nttPresentation} />);
    
    // 参考資料アコーディオン
    const details = container.querySelector("details");
    expect(details).toBeInTheDocument();
    expect(screen.getByText(nttPresentation.title)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "公式資料を開く（PDF）" })).toHaveAttribute(
      "href",
      nttPresentation.documentUrl,
    );
    for (const point of nttPresentation.summaryPoints) {
      expect(screen.getByText(point.text)).toBeInTheDocument();
    }

    // 期間別に集約された出典（6件: プレゼン3＋会見3）
    expect(
      screen.getByRole("link", { name: "2026年度第1四半期決算プレゼンテーション" }),
    ).toHaveAttribute("href", PREVIOUS_URL);
    expect(
      screen.getByRole("link", { name: "2026年度第1四半期決算について(社長記者会見)" }),
    ).toHaveAttribute("href", PREVIOUS_CONFERENCE_URL);
    expect(
      screen.getByRole("link", { name: "2026年度第2四半期決算プレゼンテーション" }),
    ).toHaveAttribute("href", CURRENT_URL);
    expect(
      screen.getByRole("link", { name: "2026年度第2四半期決算について(社長記者会見)" }),
    ).toHaveAttribute("href", CURRENT_CONFERENCE_URL);
    expect(
      screen.getByRole("link", { name: "2025年度通期決算" }),
    ).toHaveAttribute("href", OUTLOOK_PREVIOUS_URL);
    expect(
      screen.getByRole("link", { name: "2025年度決算について(社長記者会見)" }),
    ).toHaveAttribute("href", OUTLOOK_CONFERENCE_URL);
  });

  it("構造化された本文の主要な文言と数値を表示する", () => {
    render(<PresentationComparison comparison={presentationComparison} presentation={nttPresentation} />);

    expectText("「対前年増収・増益」「営業収益は過去最高を更新」");
    expectText("+10.9%");
    expectText("約750億円");
    expectText(/ARPUの改善とMNPのプラス推移/);

    expectText("「対前年増収・減益」");
    expectText("▲12.2%");
    expectText(/グローバル・ソリューション事業に集中した/);
    expectText("1,370億円");
    expectText(/ドコモ：MNPのプラスを維持している/);
    expectText(/ARPUの改善により、モバイル通信サービス収入の改善基調が継続/);
    expectText("約1,300億円");
    expectText(/グループ全体でも対前年増益・想定通りの進捗/);

    expectText("「対前年増収、EBITDA・営業利益増益、当期利益減益」");
    expectText("15兆600億円");
    expectText(/REIT化に伴う/);

    expectText("通期業績予想を上方修正");
    expectText("+200億円");
    expectText("16期連続増配の予定");
    expectText(/足元の販売の好調や、先日公表したモバイル料金の改定/);
    expectText(/増額は上方修正した利益を原資とする/);

    expectText(/令和8年熊本地震への対応/);
    expectText(/GPU over APN Testbed/);
    expectText(/F1「マクラーレン・レーシング」/);
    expectText(/金融事業の再編/);
  });

  it("長い連続英数字の比較本文と根拠リンクを省略せず表示する", () => {
    const comparison = structuredClone(
      presentationComparison,
    ) as unknown as PresentationComparisonData;
    const entry = comparison[0].previous;
    const longText = `QuarterlyRevenueOutlook2026${"RevenueOutlook2026".repeat(12)}`;
    const finalItem = entry.blocks.at(-1)!.items!.at(-1)!;
    finalItem.push({ text: longText });
    entry.statement = structuredStatement(entry);

    render(<PresentationComparison comparison={comparison} presentation={nttPresentation} />);

    expect(
      screen.getByText((_, element) =>
        element?.tagName === "LI" && (element.textContent ?? "").includes(longText),
      ),
    ).toBeInTheDocument();
  });

  it("遡及の注記は今後の予想スタンスの前期側にのみ表示する", () => {
    render(<PresentationComparison comparison={presentationComparison} presentation={nttPresentation} />);
    const note = screen.getByText(
      "2026年度第1四半期の資料には通期業績予想の記載がないため、前々期(2025年度通期決算)の資料を用いた。",
    );
    expect(note).toBeInTheDocument();
    const entry = note.closest("article");
    expect(entry).not.toBeNull();
    expect(
      within(entry as HTMLElement).getByRole("heading", {
        name: "前期側（前々期・2025年度通期決算）",
      }),
    ).toBeInTheDocument();
  });

  it("出典が欠けたデータでは途中結果を描画せず失敗する", () => {
    const invalid = structuredClone(
      presentationComparison,
    ) as unknown as PresentationComparisonData;
    delete (invalid[0].previous as { source?: unknown }).source;
    expect(() => render(<PresentationComparison comparison={invalid} presentation={nttPresentation} />)).toThrow();
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
  });
});
