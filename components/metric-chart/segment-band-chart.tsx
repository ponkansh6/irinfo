import type {
  SegmentCompositionView,
  SegmentMetricKey,
  SignedSegmentStack,
} from "@/lib/data/segment-composition";
import { formatAmount, type AmountUnit } from "@/lib/format/number";
import { formatCompactTick, formatTick, getQuarterlyAxisScale } from "./quarterly-axis";
import styles from "./segment-band-chart.module.css";

type SegmentBandChartProps = {
  composition: SegmentCompositionView<string>;
};

type MetricPanelProps = {
  stackKey: SegmentMetricKey;
  label: string;
  composition: SegmentCompositionView<string>;
};

const VIEW_WIDTH = 720;
const VIEW_HEIGHT = 314;
const PLOT_LEFT = 92;
const PLOT_RIGHT = 680;
const PLOT_TOP = 48;
const PLOT_BOTTOM = 250;
const BAR_WIDTH = 132;
const BAR_X = [206, 442] as const;

const SEGMENT_CLASS: Record<string, string> = {
  ict: styles.segmentIct,
  global: styles.segmentGlobal,
  regional: styles.segmentRegional,
  other: styles.segmentOther,
  internetService: styles.segmentInternetService,
  fintech: styles.segmentFintech,
  mobile: styles.segmentMobile,
  telecomCore: styles.segmentTelecomCore,
  personalGrowth: styles.segmentPersonalGrowth,
  businessGrowth: styles.segmentBusinessGrowth,
  consumer: styles.segmentConsumer,
  enterprise: styles.segmentEnterprise,
  distribution: styles.segmentDistribution,
  mediaEc: styles.segmentMediaEc,
  finance: styles.segmentFinance,
  digital: styles.segmentIct,
  energy: styles.segmentGlobal,
  mobility: styles.segmentMobile,
  industry: styles.segmentRegional,
  corporate: styles.segmentFinance,
  itServices: styles.segmentIct,
  socialInfrastructure: styles.segmentGlobal,
  services: styles.segmentIct,
  hardware: styles.segmentGlobal,
  ubiquitous: styles.segmentMobile,
};

const LEGEND_SWATCH_CLASS: Record<string, string> = {
  ict: styles.swatchIct,
  global: styles.swatchGlobal,
  regional: styles.swatchRegional,
  other: styles.swatchOther,
  internetService: styles.swatchInternetService,
  fintech: styles.swatchFintech,
  mobile: styles.swatchMobile,
  telecomCore: styles.swatchTelecomCore,
  personalGrowth: styles.swatchPersonalGrowth,
  businessGrowth: styles.swatchBusinessGrowth,
  consumer: styles.swatchConsumer,
  enterprise: styles.swatchEnterprise,
  distribution: styles.swatchDistribution,
  mediaEc: styles.swatchMediaEc,
  finance: styles.swatchFinance,
  digital: styles.swatchIct,
  energy: styles.swatchGlobal,
  mobility: styles.swatchMobile,
  industry: styles.swatchRegional,
  corporate: styles.swatchFinance,
  itServices: styles.swatchIct,
  socialInfrastructure: styles.swatchGlobal,
  services: styles.swatchIct,
  hardware: styles.swatchGlobal,
  ubiquitous: styles.swatchMobile,
};

function yOf(value: number, lowerBound: number, upperBound: number) {
  return PLOT_BOTTOM -
    ((value - lowerBound) / (upperBound - lowerBound)) * (PLOT_BOTTOM - PLOT_TOP);
}

function formatPeriodParts(periodLabel: string) {
  const match = periodLabel.match(/^(\d{4}(?:年度|年12月期|年3月期))\s*(第[23]四半期.*)$/);
  return match ? [match[1], match[2]] : [periodLabel, ""];
}

function renderStackedBar(
  band: SignedSegmentStack<string>,
  x: number,
  y: (value: number) => number,
) {
  return band.segments.map((segment) => {
    const top = Math.min(y(segment.start), y(segment.end));
    const height = Math.abs(y(segment.end) - y(segment.start));
    const className = SEGMENT_CLASS[segment.key] ?? styles.segmentOther;
    return (
      <rect
        key={segment.key}
        className={`${styles.segment} ${className}`}
        x={x}
        y={top}
        width={BAR_WIDTH}
        height={height}
      />
    );
  });
}

function MetricPanel({ stackKey, label, composition }: MetricPanelProps) {
  const bands = composition.periods.map((period) =>
    period.bands.find((band) => band.key === stackKey)!,
  ) as [SignedSegmentStack, SignedSegmentStack];
  const { lowerBound, upperBound, ticks } = getQuarterlyAxisScale(
    bands.flatMap((band) => [band.negativeTotal, band.positiveTotal]),
  );
  const y = (value: number) => yOf(value, lowerBound, upperBound);
  const titleId = `segment-${stackKey}-title`;
  const descriptionId = `segment-${stackKey}-description`;
  const comparisonPhrase = composition.display?.labels?.comparisonPhrase ?? "2025年度第2四半期と2026年度第2四半期";
  const description = `${label}。${comparisonPhrase}のセグメント別比較です。正の値は0より上、負の値は0より下へ区分順に積み上げています。各期の正側と負側の端点は区分合計です。個別の値は比較表を参照してください。単位は${composition.unit}です。`;

  return (
    <section className={styles.metricPanel} aria-labelledby={`${titleId}-heading`}>
      <h4 id={`${titleId}-heading`} className={styles.metricHeading}>{label}</h4>
      <svg
        className={styles.chart}
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        role="img"
        aria-labelledby={`${titleId} ${descriptionId}`}
      >
        <title id={titleId}>{`${label}の前年同期比較`}</title>
        <desc id={descriptionId}>{description}</desc>
        {ticks.map((tick) => {
          const tickY = y(tick);
          return (
            <g key={tick}>
              <line
                className={tick === 0 ? styles.zeroLine : styles.gridLine}
                x1={PLOT_LEFT}
                x2={PLOT_RIGHT}
                y1={tickY}
                y2={tickY}
              />
              <text
                className={styles.tickLabel}
                x={PLOT_LEFT - 10}
                y={tickY + 4}
                textAnchor="end"
              >
                {formatTick(tick)}
              </text>
              <text
                className={styles.tickLabelCompact}
                x={PLOT_LEFT - 8}
                y={tickY + 4}
                textAnchor="end"
              >
                {formatCompactTick(tick)}
              </text>
            </g>
          );
        })}
        {bands.map((band, index) => {
          const period = composition.periods[index]!;
          const [yearLabel, quarterLabel] = formatPeriodParts(period.periodLabel);
          return (
            <g key={period.periodId}>
              {renderStackedBar(band, BAR_X[index]!, y)}
              <text
                className={styles.periodYear}
                x={BAR_X[index]! + BAR_WIDTH / 2}
                y={PLOT_BOTTOM + 24}
                textAnchor="middle"
              >
                {yearLabel}
              </text>
              <text
                className={styles.periodQuarter}
                x={BAR_X[index]! + BAR_WIDTH / 2}
                y={PLOT_BOTTOM + 43}
                textAnchor="middle"
              >
                {quarterLabel}
              </text>
            </g>
          );
        })}
        <text className={styles.unitLabel} x={PLOT_LEFT} y={VIEW_HEIGHT - 4}>
          （{composition.unit}）
        </text>
      </svg>
    </section>
  );
}

function signedAmount(value: number, unit: AmountUnit) {
  return formatAmount(value, unit);
}

export function SegmentBandChart({ composition }: SegmentBandChartProps) {
  const [prior, current] = composition.periods;
  const legendItems = current.segments;
  const revenueLabel = composition.display?.labels?.revenue ?? "営業収益";
  const profitLabel = composition.display?.labels?.profit ?? "営業利益";
  const revenueNote = composition.display?.notes?.revenueNote !== undefined
    ? composition.display.notes.revenueNote
    : "営業収益は外部顧客向けの金額です。利益の棒はセグメント利益合計で、消去額を含みません。";
  const revenueTotalLabel =
    composition.display?.labels?.revenueTotal ??
    (composition.periods[0]?.totals.nonGaapOperatingIncome !== undefined
      ? "セグメント売上収益合計"
      : "外部顧客合計");
  const profitTotalLabel = composition.display?.labels?.profitTotal ?? "セグメント利益合計";

  return (
    <figure className={styles.figure}>
      <h3 id="segment-composition-heading" className={styles.title}>セグメント構成前年同期比比較</h3>
      <p className={styles.periods}>
        <span>{prior.periodLabel}</span>
        <span aria-hidden="true">→</span>
        <span>{current.periodLabel}</span>
      </p>
      <div className={styles.panels}>
        <MetricPanel stackKey="revenue" label={revenueLabel} composition={composition} />
        <MetricPanel stackKey="operatingIncome" label={profitLabel} composition={composition} />
      </div>
      <ul className={styles.legend} aria-label="セグメント凡例">
        {legendItems.map((segment) => {
          const swatchClassName = LEGEND_SWATCH_CLASS[segment.key] ?? styles.swatchOther;
          return (
            <li key={segment.key} className={styles.legendItem}>
              <span className={`${styles.swatch} ${swatchClassName}`} aria-hidden="true" />
              <span>{segment.label}</span>
            </li>
          );
        })}
      </ul>
      <figcaption className={styles.caption}>
        <details className={styles.details}>
          <summary className={styles.detailsSummary}>詳細と注釈</summary>
          <div className={styles.detailsContent}>
            {revenueNote ? <p className={styles.detailNote}>{revenueNote}</p> : null}
            <p className={styles.detailNote}>
              単位: {composition.unit}。棒は前年同期、今期の順です。{profitLabel}は0を基準に正負を別方向へ積み上げています。
            </p>
            {composition.note ? <p className={styles.detailNote}>{composition.note}</p> : null}
            {composition.periods.map((period) => (
              <div key={period.periodId} className={styles.periodReconciliation}>
                <p className={styles.reconciliation}>
                  {period.periodLabel}。{revenueLabel}合計 {signedAmount(period.totals.revenue, composition.unit)}
                  {period.totals.internalRevenueAdjustment !== undefined ? (
                    <> ＋ 内部取引等 {signedAmount(period.totals.internalRevenueAdjustment, composition.unit)} ＝ 連結売上収益 {signedAmount(period.totals.consolidatedRevenue, composition.unit)}</>
                  ) : null}
                  。
                </p>
                {period.totals.nonGaapOperatingIncome !== undefined ? (
                  <>
                    <p className={styles.reconciliation}>
                      {profitTotalLabel} {signedAmount(period.totals.segmentProfit, composition.unit)} ＋ 内部取引等 {signedAmount(period.totals.internalProfitAdjustment, composition.unit)} ＝ Non-GAAP営業利益 {signedAmount(period.totals.nonGaapOperatingIncome, composition.unit)}。
                    </p>
                    <p className={styles.reconciliation}>
                      Non-GAAP営業利益 {signedAmount(period.totals.nonGaapOperatingIncome, composition.unit)} ＋ Non-GAAP調整 {signedAmount(period.totals.nonGaapAdjustments, composition.unit)} ＝ IFRS営業利益 {signedAmount(period.totals.operatingIncome, composition.unit)}。
                    </p>
                  </>
                ) : period.totals.adjustedOperatingIncome !== undefined ? (
                  <>
                    <p className={styles.reconciliation}>
                      {profitTotalLabel} {signedAmount(period.totals.segmentProfit, composition.unit)} ＋ 調整額 {signedAmount(period.totals.elimination, composition.unit)} ＝ 調整後営業利益 {signedAmount(period.totals.adjustedOperatingIncome, composition.unit)}。
                    </p>
                    <p className={styles.reconciliation}>
                      調整後営業利益 {signedAmount(period.totals.adjustedOperatingIncome, composition.unit)} ＋ 調整項目 {signedAmount(period.totals.adjustmentItems, composition.unit)} ＝ 営業利益 {signedAmount(period.totals.operatingIncome, composition.unit)}。
                    </p>
                  </>
                ) : period.totals.elimination !== undefined && period.totals.operatingIncome !== undefined ? (
                  <p className={styles.reconciliation}>
                    {profitTotalLabel} {signedAmount(period.totals.segmentProfit, composition.unit)} ＋ 消去・調整 {signedAmount(period.totals.elimination, composition.unit)} ＝ 連結営業利益 {signedAmount(period.totals.operatingIncome, composition.unit)}。
                  </p>
                ) : (
                  <p className={styles.reconciliation}>
                    {profitTotalLabel} {signedAmount(period.totals.segmentProfit, composition.unit)}。
                  </p>
                )}
                {period.note ? <p>{period.note}</p> : null}
              </div>
            ))}
            <p className={styles.reconciliation}>
              {revenueLabel}前年差 {signedAmount(current.totals.revenue - prior.totals.revenue, composition.unit)}。{profitLabel}前年差 {signedAmount(current.totals.segmentProfit - prior.totals.segmentProfit, composition.unit)}。
            </p>
            <p>比較値の出典資料は決算概要末尾の出典一覧に掲載しています。</p>
          </div>
        </details>
      </figcaption>
      <div className={styles.visuallyHidden}>
        <table>
          <caption>セグメント構成前年同期比比較、単位: {composition.unit}</caption>
          <thead>
            <tr>
              <th scope="col">期間</th>
              <th scope="col">指標</th>
              <th scope="col">セグメント</th>
              <th scope="col">金額</th>
              <th scope="col">前年差</th>
            </tr>
          </thead>
          <tbody>
            {composition.periods.flatMap((period, periodIndex) =>
              (["revenue", "operatingIncome"] as const).flatMap((metricKey) =>
                period.segments.map((segment) => {
                  const priorSegment = prior.segments.find((item) => item.key === segment.key)!;
                  const value = segment[metricKey];
                  const previousValue = priorSegment ? priorSegment[metricKey] : 0;
                  return (
                    <tr key={`${period.periodId}-${metricKey}-${segment.key}`}>
                      <th scope="row">
                        {periodIndex === 0 ? "前年同期" : "今期"}（{period.periodLabel}）
                      </th>
                      <td>{metricKey === "revenue" ? revenueLabel : profitLabel}</td>
                      <td>{segment.label}</td>
                      <td>{signedAmount(value, composition.unit)}</td>
                      <td>{periodIndex === 0 ? "—" : signedAmount(value - previousValue, composition.unit)}</td>
                    </tr>
                  );
                }),
              ),
            )}
          </tbody>
          <tfoot>
            {composition.periods.flatMap((period, periodIndex) => {
              const previousPeriod = prior;
              const revenueDelta = period.totals.revenue - previousPeriod.totals.revenue;
              return [
                <tr key={`${period.periodId}-revenue-total`}>
                  <th scope="row">{periodIndex === 0 ? "前年同期" : "今期"}（{period.periodLabel}）</th>
                  <td>{revenueLabel}</td>
                  <td>{revenueTotalLabel}</td>
                  <td>{signedAmount(period.totals.revenue, composition.unit)}</td>
                  <td>{periodIndex === 0 ? "—" : signedAmount(revenueDelta, composition.unit)}</td>
                </tr>,
                <tr key={`${period.periodId}-reconciliation`}>
                  <th scope="row" colSpan={3}>{period.periodLabel} 利益照合</th>
                  <td colSpan={2}>
                    {period.totals.nonGaapOperatingIncome !== undefined ? (
                      <>
                        {signedAmount(period.totals.segmentProfit, composition.unit)} ＋ {signedAmount(period.totals.internalProfitAdjustment, composition.unit)} ＝ {signedAmount(period.totals.nonGaapOperatingIncome, composition.unit)} / {signedAmount(period.totals.nonGaapOperatingIncome, composition.unit)} ＋ {signedAmount(period.totals.nonGaapAdjustments, composition.unit)} ＝ {signedAmount(period.totals.operatingIncome, composition.unit)}
                      </>
                    ) : period.totals.adjustedOperatingIncome !== undefined ? (
                      <>
                        {signedAmount(period.totals.segmentProfit, composition.unit)} ＋ {signedAmount(period.totals.elimination, composition.unit)} ＝ {signedAmount(period.totals.adjustedOperatingIncome, composition.unit)} / {signedAmount(period.totals.adjustedOperatingIncome, composition.unit)} ＋ {signedAmount(period.totals.adjustmentItems, composition.unit)} ＝ {signedAmount(period.totals.operatingIncome, composition.unit)}
                      </>
                    ) : period.totals.elimination !== undefined && period.totals.operatingIncome !== undefined ? (
                      <>
                        {signedAmount(period.totals.segmentProfit, composition.unit)} ＋ {signedAmount(period.totals.elimination, composition.unit)} ＝ {signedAmount(period.totals.operatingIncome, composition.unit)}
                      </>
                    ) : (
                      <>{signedAmount(period.totals.segmentProfit, composition.unit)}</>
                    )}
                  </td>
                </tr>,
              ];
            })}
          </tfoot>
        </table>
      </div>
    </figure>
  );
}
