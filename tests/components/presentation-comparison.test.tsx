import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PresentationComparison } from "@/components/presentation-comparison/presentation-comparison";
import { presentationComparison } from "@/lib/data/presentation-comparison";
import type { PresentationComparison as PresentationComparisonData } from "@/lib/data/presentation-comparison";

const PREVIOUS_URL = "https://group.ntt/jp/ir/library/presentation/2026/260806.pdf";
const CURRENT_URL = "https://group.ntt/jp/ir/library/presentation/2026/261104.pdf";
const OUTLOOK_PREVIOUS_URL = "https://group.ntt/jp/ir/library/presentation/2025/260508.pdf";
const PREVIOUS_CONFERENCE_URL =
  "https://group.ntt/jp/corporate/press_conference/2026/08/260806.html";
const OUTLOOK_CONFERENCE_URL =
  "https://group.ntt/jp/corporate/press_conference/2026/05/260508.html";

describe("PresentationComparison", () => {
  it("見出し「前期と当期の決算プレゼンテーション比較」を持つ", () => {
    render(<PresentationComparison comparison={presentationComparison} />);
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: "前期と当期の決算プレゼンテーション比較",
      }),
    ).toBeInTheDocument();
  });

  it("3観点の見出しを決まった順序で表示する", () => {
    render(<PresentationComparison comparison={presentationComparison} />);
    expect(
      screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent),
    ).toEqual(["決算に対する会社スタンス", "今後の予想スタンス", "注目トピック"]);
  });

  it("各観点で前期を当期より先に表示する", () => {
    render(<PresentationComparison comparison={presentationComparison} />);
    expect(
      screen.getAllByRole("heading", { level: 4 }).map((heading) => heading.textContent),
    ).toEqual([
      "前期（2026年度第1四半期）",
      "当期（2026年度第2四半期）",
      "前期側（前々期・2025年度通期決算）",
      "当期（2026年度第2四半期）",
      "前期（2026年度第1四半期）",
      "当期（2026年度第2四半期）",
    ]);
  });

  it("確定稿の記述をそのまま6件表示する", () => {
    render(<PresentationComparison comparison={presentationComparison} />);
    expect(
      screen.getByText(
        "「対前年増収・増益」「営業収益は過去最高を更新」。営業収益は対前年+10.9%、営業利益は+4.9%で、全セグメントが増益。決算発表では、増収はNTTデータグループの国内外の事業成長と、NTTドコモの金融を中心としたスマートライフ事業の拡大が牽引し、増収額のうち為替の影響が約750億円あったと説明された。利益面では、ドコモの顧客基盤強化やモバイルネットワーク品質改善へのコスト投下を、スマートライフ事業とデータグループの増益が上回った。質疑応答では、コンシューマーのモバイル通信サービス収入の減収幅が前年の約140億円から約14億円へ約10分の1に縮小し、ARPUの改善とMNPのプラス推移が示された。",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "「対前年増収・減益」。営業収益は過去最高を更新した一方、営業利益は対前年▲12.2%。減益の主因はグローバル・ソリューション事業の減益で、総合ICT事業は増収・微増益。増収は総合ICT事業(+2,494億円)とグローバル・ソリューション事業(+2,563億円)が牽引した一方、減益はグローバル・ソリューション事業に集中した。",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "「対前年増収、EBITDA・営業利益増益、当期利益減益」。当初予想は営業収益15兆600億円、営業利益1兆7,100億円。増収の中心は総合ICT事業(対前年+3,629億円)とグローバル・ソリューション事業(同+1,854億円)で、その他(不動産・エネルギー等)も同+1,674億円を見込む。一方、営業利益はグローバル・ソリューション事業の減益(同▲182億円)を見込むため、増収でも同+38億円の微増にとどまる。当期利益は同▲570億円の減益予想。決算発表では、営業利益はネットワーク収入の継続的な減少を法人ビジネスと金融を中心としたスマートライフ事業の拡大で補い増益を見込む一方、当期利益は支払利息の増加などにより減益になると説明され、質疑応答でも金利支払いの負担増が減益の理由として挙げられた。セグメント別では、グローバル・ソリューション事業は事業成長による増益基調にあるものの、前年度に実施したデータセンターのREIT化に伴う増益の反動で減益を見込む。また、コスト上昇に対する値上げ・価格転嫁は計画に織り込んでいないことも質疑で示された。",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "通期業績予想を上方修正。「ドコモにおける好調な業績を反映し」営業収益・営業利益を当初予想から各+200億円(営業収益15兆800億円、営業利益1兆7,300億円)。設備投資も+430億円増額。年間配当予想は5.4円(16期連続増配の予定)。上方修正はドコモのみで、他のグループ会社は当初予想を据え置いた。設備投資の増額分も全額ドコモで、トラヒック増大に対応したモバイルネットワーク品質改善の確実な実行のためとしている。",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "令和8年熊本地震への対応(被災地の通信確保・復旧)。IOWNのグローバル展開(チリ銅鉱山での遠隔オペレーション実証、インドでの光電融合デバイス調査)。分散GPU実証環境「GPU over APN Testbed」の提供開始。NTTドコモ・フィナンシャルグループの事業開始。",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "2027年1月からF1「マクラーレン・レーシング」とのパートナーシップを開始。GPUaaSやStarlink Directの国際ローミングなど中期経営戦略の進捗。金融事業の再編(「NTTドコモ・フィナンシャルグループ」体制への移行)。",
      ),
    ).toBeInTheDocument();
  });

  it("6記述すべてに出典リンクと取得日を表示する", () => {
    render(<PresentationComparison comparison={presentationComparison} />);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(8);
    expect(links.map((link) => link.getAttribute("href"))).toEqual([
      PREVIOUS_URL,
      PREVIOUS_CONFERENCE_URL,
      CURRENT_URL,
      OUTLOOK_PREVIOUS_URL,
      OUTLOOK_CONFERENCE_URL,
      CURRENT_URL,
      PREVIOUS_URL,
      CURRENT_URL,
    ]);
    expect(links.every((link) => link.getAttribute("rel") === "noopener noreferrer")).toBe(
      true,
    );
    expect(screen.getAllByText(/取得日: 2026-11-26/)).toHaveLength(8);
  });

  it("出典リンクの名称に資料名を使う", () => {
    render(<PresentationComparison comparison={presentationComparison} />);
    expect(
      screen.getAllByRole("link", {
        name: "2026年度第1四半期決算プレゼンテーション",
      }),
    ).toHaveLength(2);
    expect(
      screen.getAllByRole("link", {
        name: "2026年度第2四半期決算プレゼンテーション",
      }),
    ).toHaveLength(3);
    expect(
      screen.getByRole("link", { name: "2025年度通期決算" }),
    ).toHaveAttribute("href", OUTLOOK_PREVIOUS_URL);
    expect(
      screen.getByRole("link", { name: "2026年度第1四半期決算について(社長記者会見)" }),
    ).toHaveAttribute("href", PREVIOUS_CONFERENCE_URL);
    expect(
      screen.getByRole("link", { name: "2025年度決算について(社長記者会見)" }),
    ).toHaveAttribute("href", OUTLOOK_CONFERENCE_URL);
  });

  it("遡及の注記は今後の予想スタンスの前期側にのみ表示する", () => {
    render(<PresentationComparison comparison={presentationComparison} />);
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
    expect(() => render(<PresentationComparison comparison={invalid} />)).toThrow();
    expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
  });
});
