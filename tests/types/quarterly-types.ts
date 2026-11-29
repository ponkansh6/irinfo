import type {
  CumulativeRecord,
  DerivedQuarterValue,
  QuarterPeriodId,
} from "@/lib/data/quarterly";
import { deriveQuarterlyValues } from "@/lib/data/quarterly";
import type { SourceRef } from "@/lib/data/schema";
import {
  rakutenCumulativeRecords,
  rakutenQuarterlyConfig,
  type RakutenQuarterPeriodId,
} from "@/lib/data/companies/rakuten-quarterly";

declare const source: SourceRef;

const acceptRecord = (record: CumulativeRecord): CumulativeRecord => record;
const acceptPeriodId = (periodId: QuarterPeriodId): QuarterPeriodId => periodId;
const acceptDerived = (value: DerivedQuarterValue): DerivedQuarterValue => value;
const acceptRakutenDerived = (
  values: readonly DerivedQuarterValue<RakutenQuarterPeriodId>[],
) => values;

const validRecord: CumulativeRecord = {
  periodId: "fy2024-q1",
  metricKey: "operatingRevenue",
  cumulativeValue: 3_240_023,
  unit: "百万円",
  source,
};

const invalidMetricKey: string = "pretaxIncome";
const withoutUrl: Omit<SourceRef, "url"> = {
  label: "決算短信",
  retrievedAt: "2026-11-26",
  docType: "決算短信",
};
const withoutRetrievedAt: Omit<SourceRef, "retrievedAt"> = {
  label: "決算短信",
  url: "https://group.ntt/jp/ir/library/results/",
  docType: "決算短信",
};
const withoutLabel: Omit<SourceRef, "label"> = {
  url: "https://group.ntt/jp/ir/library/results/",
  retrievedAt: "2026-11-26",
  docType: "決算短信",
};

// @ts-expect-error periodId は必須
acceptRecord({ metricKey: "operatingRevenue", cumulativeValue: 3_240_023, unit: "百万円", source });
// @ts-expect-error metricKey は3指標のリテラル型に制限される
acceptRecord({ ...validRecord, metricKey: invalidMetricKey });
// @ts-expect-error source.url は必須
acceptRecord({ ...validRecord, source: withoutUrl });
// @ts-expect-error source.retrievedAt は必須
acceptRecord({ ...validRecord, source: withoutRetrievedAt });
// @ts-expect-error source.label は必須
acceptRecord({ ...validRecord, source: withoutLabel });
// @ts-expect-error cumulativeValue は必須
acceptRecord({ ...validRecord, cumulativeValue: undefined });

// @ts-expect-error unit は必須
acceptRecord({ ...validRecord, unit: undefined });
// @ts-expect-error 2026年度Q3は表示対象外
acceptPeriodId("fy2026-q3");
// @ts-expect-error 2026年度Q4は表示対象外
acceptPeriodId("fy2026-q4");

const common = {
  periodId: "fy2024-q1" as const,
  label: "2024年度Q1",
  fiscalYear: 2024,
  metricKey: "operatingRevenue" as const,
  value: 3_240_023,
  unit: "百万円" as const,
  note: "累計値の差し引きで算出",
};

// @ts-expect-error Q1のderivedFromは1件
acceptDerived({ ...common, quarter: 1, derivedFrom: ["fy2024-q1", "fy2024-fy"], sources: [source, source] });
// @ts-expect-error Q2のderivedFromは2件
acceptDerived({ ...common, periodId: "fy2024-q2", quarter: 2, derivedFrom: ["fy2024-q2"], sources: [source] });
// @ts-expect-error Q2のsourcesは2件
acceptDerived({ ...common, periodId: "fy2024-q2", quarter: 2, derivedFrom: ["fy2024-q2", "fy2024-q1"], sources: [source] });

const validQ1: DerivedQuarterValue = {
  ...common,
  quarter: 1,
  derivedFrom: ["fy2024-q1"],
  sources: [source],
};

const validQ4: DerivedQuarterValue = {
  ...common,
  periodId: "fy2024-q4",
  quarter: 4,
  derivedFrom: ["fy2024-q4", "fy2024-q3"],
  sources: [source, source],
};

const rakutenDerived = deriveQuarterlyValues(
  rakutenCumulativeRecords,
  "operatingIncome",
  rakutenQuarterlyConfig,
);
acceptRakutenDerived(rakutenDerived);
// @ts-expect-error 楽天固有の fy2026-q3 はNTTのQuarterPeriodIdに含まれない
acceptDerived(rakutenDerived[rakutenDerived.length - 1]!);

void [validRecord, validQ1, validQ4, rakutenDerived];
