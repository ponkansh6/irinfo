import { describe, expect, it } from "vitest";
import {
  presentationComparison,
  presentationComparisonSchema,
  structuredStatement,
} from "@/lib/data/presentation-comparison";

const PREVIOUS_URL = "https://group.ntt/jp/ir/library/presentation/2026/260806.pdf";
const CURRENT_URL = "https://group.ntt/jp/ir/library/presentation/2026/261104.pdf";
const OUTLOOK_PREVIOUS_URL = "https://group.ntt/jp/ir/library/presentation/2025/260508.pdf";

describe("presentationComparison データ", () => {
  it("3つの観点を決まった順序で持つ", () => {
    expect(presentationComparison).toHaveLength(3);
    expect(presentationComparison.map((viewpoint) => viewpoint.id)).toEqual([
      "stanceOnResults",
      "futureOutlook",
      "topics",
    ]);
    expect(presentationComparison.map((viewpoint) => viewpoint.label)).toEqual([
      "決算に対する会社スタンス",
      "今後の予想スタンス",
      "注目トピック",
    ]);
  });

  it("各観点に前期と当期が1つずつある", () => {
    for (const viewpoint of presentationComparison) {
      expect(viewpoint.previous.term).toBe("previous");
      expect(viewpoint.current.term).toBe("current");
      expect(viewpoint.previous.statement).not.toHaveLength(0);
      expect(viewpoint.current.statement).not.toHaveLength(0);
    }
  });

  it("6記述すべての出典に資料URLと取得日2026-11-26がある", () => {
    const entries = presentationComparison.flatMap((viewpoint) => [
      viewpoint.previous,
      viewpoint.current,
    ]);
    expect(entries).toHaveLength(6);
    for (const entry of entries) {
      expect(entry.source.url).toMatch(
        /^https:\/\/group\.ntt\/jp\/ir\/library\/presentation\/\d{4}\/\d+\.pdf$/,
      );
      expect(entry.source.retrievedAt).toBe("2026-11-26");
    }
  });

  it("通常の前期は2026年度第1四半期、当期は2026年度第2四半期の資料を出典にする", () => {
    const stance = presentationComparison[0];
    const topics = presentationComparison[2];
    expect(stance.previous.source.url).toBe(PREVIOUS_URL);
    expect(stance.current.source.url).toBe(CURRENT_URL);
    expect(topics.previous.source.url).toBe(PREVIOUS_URL);
    expect(topics.current.source.url).toBe(CURRENT_URL);
    expect(stance.previous.periodLabel).toBe("2026年度第1四半期");
    expect(topics.previous.periodLabel).toBe("2026年度第1四半期");
  });

  it("今後の予想スタンスの前期側のみ前々期(2025年度通期決算)を出典にする", () => {
    expect(presentationComparison[1].previous.source.url).toBe(OUTLOOK_PREVIOUS_URL);
    expect(presentationComparison[1].previous.periodLabel).toBe(
      "前々期・2025年度通期決算",
    );
    expect(presentationComparison[1].current.source.url).toBe(CURRENT_URL);
  });

  it("注記は今後の予想スタンスの前期側にのみある", () => {
    const noted = presentationComparison
      .flatMap((viewpoint) => [viewpoint.previous, viewpoint.current])
      .filter((entry) => entry.note !== undefined);
    expect(noted).toHaveLength(1);
    expect(noted[0]).toBe(presentationComparison[1].previous);
    expect(noted[0].note).toBe(
      "2026年度第1四半期の資料には通期業績予想の記載がないため、前々期(2025年度通期決算)の資料を用いた。",
    );
  });

  it("各記述の従来本文を保持して利益比較の根拠を追記する", () => {
    const statements = presentationComparison.flatMap((viewpoint) => [
      viewpoint.previous.statement,
      viewpoint.current.statement,
    ]);
    const originalStatements = [
      "「対前年増収・増益」「営業収益は過去最高を更新」。営業収益は対前年+10.9%、営業利益は+4.9%。全セグメントが増益。データグループ：国内外の事業成長が増収を牽引した。ドコモ：金融を中心としたスマートライフ事業の拡大も増収を牽引した。為替：増収額のうち約750億円の影響があった。モバイル通信サービス収入：コンシューマーの減収幅が前年の約140億円から約14億円へ縮小した（約10分の1）。ARPUの改善とMNPのプラス推移が示された。増益側：スマートライフ事業とデータグループが増益。コスト側：ドコモは顧客基盤強化とモバイルネットワーク品質改善へコストを投下。結果：増益がコスト投下を上回った。",
      "「対前年増収・減益」。営業収益は過去最高を更新した一方、営業利益は対前年▲12.2%。総合ICT事業：+2,494億円の増収で、増収を牽引した。グローバル・ソリューション事業：+2,563億円の増収で、増収を牽引した。為替：増収のうち1,370億円の影響。ドコモ：MNPのプラスを維持している。ARPUの改善により、モバイル通信サービス収入の改善基調が継続している。減益の主因は、前年度に実施したデータセンターのREIT化に伴う一過性利益の反動減（約1,300億円）。セグメント別：減益はグローバル・ソリューション事業に集中した。総合ICT事業は増収・微増益。反動減を除いた場合：グローバル・ソリューション事業も増益で、グループ全体でも対前年増益・想定通りの進捗。",
      "「対前年増収、EBITDA・営業利益増益、当期利益減益」。当初予想は営業収益15兆600億円、営業利益1兆7,100億円。過去最高を目指す計画。増収の範囲：営業収益は全セグメントで増収とする。中心は総合ICT事業やグローバル・ソリューション事業。減少の補完：ネットワーク収入の継続的な減少は、法人ビジネスと金融を中心としたスマートライフ事業の拡大で補う。前提：コスト上昇に対する値上げ・価格転嫁は計画に織り込んでいない。営業利益：増益を見込む。当期利益：支払利息の増加などにより減益になる。セグメント別：グローバル・ソリューション事業は事業成長による増益基調にある。ただし、前年度に実施したデータセンターのREIT化に伴う増益の反動で減益を見込む。",
      "通期業績予想を上方修正。営業収益・営業利益を当初予想から各+200億円（営業収益15兆800億円、営業利益1兆7,300億円）。設備投資：+430億円増額。配当：年間配当予想は5.4円（16期連続増配の予定）。修正の範囲：「ドコモにおける好調な業績を反映し」、上方修正はドコモのみ。他のグループ会社は当初予想を据え置いた。織り込んだ要素：足元の販売の好調や、先日公表したモバイル料金の改定に伴うモバイル通信サービス収入の増を織り込んだ。修正の範囲：営業利益の上方修正もドコモのみ。設備投資：増額分も全額ドコモで、トラヒック増大に対応したモバイルネットワーク品質改善の確実な実行のため。増額は上方修正した利益を原資とする。",
      "令和8年熊本地震への対応(被災地の通信確保・復旧)。IOWNのグローバル展開(チリ銅鉱山での遠隔オペレーション実証、インドでの光電融合デバイス調査)。分散GPU実証環境「GPU over APN Testbed」の提供開始。NTTドコモ・フィナンシャルグループの事業開始。",
      "2027年1月からF1「マクラーレン・レーシング」とのパートナーシップを開始。GPUaaSやStarlink Directの国際ローミングなど中期経営戦略の進捗。金融事業の再編(「NTTドコモ・フィナンシャルグループ」体制への移行)。",
    ];
    for (const [index, originalStatement] of originalStatements.entries()) {
      expect(statements[index]!.startsWith(originalStatement)).toBe(true);
    }
  });

  it("構造化ブロックを連結すると確定稿の本文と一致する", () => {
    const entries = presentationComparison.flatMap((viewpoint) => [
      viewpoint.previous,
      viewpoint.current,
    ]);
    for (const entry of entries) {
      expect(structuredStatement(entry)).toBe(entry.statement);
    }
  });

  it("当期の視覚導出本文は加筆前の本文を保持する", () => {
    const stanceCurrent = presentationComparison[0].current;
    const outlookCurrent = presentationComparison[1].current;
    expect(stanceCurrent.visualStatement).toBe(
      "「対前年増収・減益」。営業収益は過去最高を更新した一方、営業利益は対前年▲12.2%。増収は総合ICT事業(+2,494億円)とグローバル・ソリューション事業(+2,563億円)が牽引した。減益の主因はグローバル・ソリューション事業の減益で、総合ICT事業は増収・微増益。減益はグローバル・ソリューション事業に集中した。",
    );
    expect(outlookCurrent.visualStatement).toBe(
      "通期業績予想を上方修正。営業収益・営業利益を当初予想から各+200億円(営業収益15兆800億円、営業利益1兆7,300億円)。設備投資も+430億円増額。年間配当予想は5.4円(16期連続増配の予定)。「ドコモにおける好調な業績を反映し」営業収益の上方修正はドコモのみで、他のグループ会社は当初予想を据え置いた。営業利益の上方修正もドコモのみ。設備投資の増額分も全額ドコモで、トラヒック増大に対応したモバイルネットワーク品質改善の確実な実行のためとしている。",
    );
    expect(presentationComparison[0].previous.visualStatement).toBeUndefined();
  });

  it("4記述に社長記者会見の追加出典がある", () => {
    const withAdditional = presentationComparison.flatMap((viewpoint) => [
      { id: viewpoint.id, term: "previous" as const, entry: viewpoint.previous },
      { id: viewpoint.id, term: "current" as const, entry: viewpoint.current },
    ]).filter(({ entry }) => entry.additionalSources !== undefined);

    expect(withAdditional).toHaveLength(4);
    expect(withAdditional.map(({ id, term }) => [id, term])).toEqual([
      ["stanceOnResults", "previous"],
      ["stanceOnResults", "current"],
      ["futureOutlook", "previous"],
      ["futureOutlook", "current"],
    ]);
    expect(withAdditional[0].entry.additionalSources).toEqual([
      {
        label: "2026年度第1四半期決算について(社長記者会見)",
        url: "https://group.ntt/jp/corporate/press_conference/2026/08/260806.html",
        retrievedAt: "2026-11-26",
      },
    ]);
    expect(withAdditional[1].entry.additionalSources).toEqual([
      {
        label: "2026年度第2四半期決算について(社長記者会見)",
        url: "https://group.ntt/jp/corporate/press_conference/2026/11/261104.html",
        retrievedAt: "2026-11-26",
      },
    ]);
    expect(withAdditional[2].entry.additionalSources).toEqual([
      {
        label: "2025年度決算について(社長記者会見)",
        url: "https://group.ntt/jp/corporate/press_conference/2026/05/260508.html",
        retrievedAt: "2026-11-26",
      },
    ]);
    expect(withAdditional[3].entry.additionalSources).toEqual([
      {
        label: "2026年度第2四半期決算について(社長記者会見)",
        url: "https://group.ntt/jp/corporate/press_conference/2026/11/261104.html",
        retrievedAt: "2026-11-26",
      },
    ]);
  });

  it("取得日が異なる出典はスキーマで拒否される", () => {
    const invalid = structuredClone(presentationComparison);
    invalid[0].previous.source.retrievedAt = "2026-11-25" as "2026-11-26";
    expect(presentationComparisonSchema.safeParse(invalid).success).toBe(false);
  });

  it("注記が2件あるデータはスキーマで拒否される", () => {
    const invalid = structuredClone(presentationComparison);
    invalid[0].current.note = "余計な注記";
    expect(presentationComparisonSchema.safeParse(invalid).success).toBe(false);
  });

  it("観点の順序が入れ替わったデータはスキーマで拒否される", () => {
    const invalid = structuredClone(presentationComparison);
    [invalid[0], invalid[1]] = [invalid[1], invalid[0]];
    expect(presentationComparisonSchema.safeParse(invalid).success).toBe(false);
  });
});
