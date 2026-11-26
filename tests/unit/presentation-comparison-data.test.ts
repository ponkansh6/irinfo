import { describe, expect, it } from "vitest";
import {
  presentationComparison,
  presentationComparisonSchema,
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

  it("確定稿の本文をそのまま保持する", () => {
    const statements = presentationComparison.flatMap((viewpoint) => [
      viewpoint.previous.statement,
      viewpoint.current.statement,
    ]);
    expect(statements).toEqual([
      "「対前年増収・増益」「営業収益は過去最高を更新」。営業収益は対前年+10.9%、営業利益は+4.9%で、全セグメントが増益。",
      "「対前年増収・減益」。営業収益は過去最高を更新した一方、営業利益は対前年▲12.2%。減益の主因はグローバル・ソリューション事業の減益で、総合ICT事業は増収・微増益。増収は総合ICT事業(+2,494億円)とグローバル・ソリューション事業(+2,563億円)が牽引した一方、減益はグローバル・ソリューション事業に集中した。",
      "「対前年増収、EBITDA・営業利益増益、当期利益減益」。当初予想は営業収益15兆600億円、営業利益1兆7,100億円。あわせて中期財務目標を見直し、EBITDA4兆円の達成時期を2027年度から2030年度へ後ろ倒し。見直しの背景として、成長分野(バリュー分野)は順調に利益拡大する一方、既存分野(コネクティビティ分野)は事業環境の変化により想定を下回っていることを挙げた。今後はバリュー分野でAIを軸に利益成長を加速し、コネクティビティ分野はAIネイティブなインフラ『AIOWN』への転換を進め、当面は通信事業の利益安定化によるキャッシュ創出力の保持を図る。中期財務目標はEBITDA4兆円・ROIC5.5%(いずれも2030年度、ROICは金融事業を除く)とし、配当は継続的な増配を基本方針とした。",
      "通期業績予想を上方修正。「ドコモにおける好調な業績を反映し」営業収益・営業利益を当初予想から各+200億円(営業収益15兆800億円、営業利益1兆7,300億円)。設備投資も+430億円増額。年間配当予想は5.4円(16期連続増配の予定)。上方修正はドコモのみで、他のグループ会社は当初予想を据え置いた。設備投資の増額分も全額ドコモで、トラヒック増大に対応したモバイルネットワーク品質改善の確実な実行のためとしている。",
      "令和8年熊本地震への対応(被災地の通信確保・復旧)。IOWNのグローバル展開(チリ銅鉱山での遠隔オペレーション実証、インドでの光電融合デバイス調査)。分散GPU実証環境「GPU over APN Testbed」の提供開始。NTTドコモ・フィナンシャルグループの事業開始。",
      "2027年1月からF1「マクラーレン・レーシング」とのパートナーシップを開始。GPUaaSやStarlink Directの国際ローミングなど中期経営戦略の進捗。金融事業の再編(「NTTドコモ・フィナンシャルグループ」体制への移行)。",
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
