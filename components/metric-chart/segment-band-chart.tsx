import type { SegmentCompositionView } from "@/lib/data/segment-composition";
import { formatPercent, formatAmount } from "@/lib/format/number";
import styles from "./segment-band-chart.module.css";

type SegmentBandChartProps = {
  composition: SegmentCompositionView;
};

const segmentClassMap = {
  ict: styles.segmentIct,
  global: styles.segmentGlobal,
  regional: styles.segmentRegional,
  other: styles.segmentOther,
} as const;

const swatchClassMap = {
  ict: styles.swatchIct,
  global: styles.swatchGlobal,
  regional: styles.swatchRegional,
  other: styles.swatchOther,
} as const;

export function SegmentBandChart({ composition }: SegmentBandChartProps) {
  const [revenueBand, incomeBand] = composition.bands;

  const fmtNum = (val: number) => formatAmount(val, composition.unit).replace(composition.unit, "");

  // Build aria-label for the bands image wrapper
  const ariaLabel = [
    `セグメント構成比`,
    composition.periodLabel,
    `営業収益（分母 ${revenueBand.denominatorNote}）: ` +
      revenueBand.shares
        .map((s) => `${s.label} ${formatAmount(s.value, composition.unit)} (${formatPercent(s.percent)})`)
        .join(", "),
    `営業利益（分母 ${incomeBand.denominatorNote}）: ` +
      incomeBand.shares
        .map((s) => `${s.label} ${formatAmount(s.value, composition.unit)} (${formatPercent(s.percent)})`)
        .join(", "),
    `セグメント利益合計 ${fmtNum(incomeBand.total)} − セグメント間取引消去 ${fmtNum(Math.abs(composition.elimination))} ＝ 連結営業利益 ${fmtNum(composition.operatingIncome)}（${composition.unit}）`,
    composition.note,
  ].join("。");

  // Map shares by key for legend
  const legendItems = revenueBand.shares.map((revShare, index) => {
    const incShare = incomeBand.shares[index]!;
    return {
      key: revShare.key,
      label: revShare.label,
      revenueShare: formatPercent(revShare.percent),
      incomeShare: formatPercent(incShare.percent),
    };
  });

  return (
    <figure className={styles.figure}>
      <h3 className={styles.title}>セグメント構成比</h3>
      <p className={styles.period}>{composition.periodLabel}</p>
      
      <div className={styles.bands} role="img" aria-label={ariaLabel}>
        {composition.bands.map((band) => (
          <div key={band.key} className={styles.bandRow}>
            <span className={styles.bandLabel}>{band.label}</span>
            <div className={styles.track}>
              {band.shares.map((share) => {
                const isLow = share.percent < 10;
                return (
                  <span
                    key={share.key}
                    className={`${styles.segment} ${segmentClassMap[share.key]}`}
                    style={{ flexGrow: share.percent, flexBasis: 0 }}
                  >
                    <span className={`${styles.inlineLabel} ${isLow ? styles.inlineLabelLow : ""}`}>
                      {share.label}
                    </span>
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <ul className={styles.legend} aria-label="セグメント凡例">
        {legendItems.map((item) => (
          <li key={item.key} className={styles.legendItem}>
            <div className={styles.legendLeft}>
              <span className={`${styles.swatch} ${swatchClassMap[item.key]}`} aria-hidden="true" />
              <span className={styles.legendName}>{item.label}</span>
            </div>
            <span className={styles.legendValues}>
              収益 {item.revenueShare} / 利益 {item.incomeShare}
            </span>
          </li>
        ))}
      </ul>

      <figcaption className={styles.caption}>
        <details className={styles.details}>
          <summary className={styles.detailsSummary}>詳細と注釈</summary>
          <div className={styles.detailsContent}>
            <p className={styles.reconciliation}>
              セグメント利益合計 {fmtNum(incomeBand.total)} − セグメント間取引消去 {fmtNum(Math.abs(composition.elimination))} ＝ 連結営業利益 {fmtNum(composition.operatingIncome)}（{composition.unit}）
            </p>
            <p className={styles.noteText}>
              単位: {composition.unit}。{composition.periodLabel}。
              営業利益はセグメント利益合計 {fmtNum(incomeBand.total)} を分母とし、セグメント間取引消去 △{fmtNum(Math.abs(composition.elimination))} は含まない（連結営業利益 {fmtNum(composition.operatingIncome)}）。
              割合は小数第1位で表示し、合計が100.0%になるよう調整。
              {composition.note}
            </p>
          </div>
        </details>
      </figcaption>

      <div className={styles.visuallyHidden}>
        <table>
          <caption>セグメント構成比（{composition.periodLabel}）</caption>
          <thead>
            <tr>
              <th scope="col">セグメント</th>
              <th scope="col">営業収益</th>
              <th scope="col">構成比</th>
              <th scope="col">営業利益</th>
              <th scope="col">構成比</th>
            </tr>
          </thead>
          <tbody>
            {revenueBand.shares.map((revShare, index) => {
              const incShare = incomeBand.shares[index]!;
              return (
                <tr key={revShare.key}>
                  <th scope="row">{revShare.label}</th>
                  <td>{formatAmount(revShare.value, composition.unit)}</td>
                  <td>{formatPercent(revShare.percent)}</td>
                  <td>{formatAmount(incShare.value, composition.unit)}</td>
                  <td>{formatPercent(incShare.percent)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr>
              <td>合計 / 調整</td>
              <td>{formatAmount(revenueBand.total, composition.unit)}</td>
              <td>100.0%</td>
              <td>{formatAmount(incomeBand.total, composition.unit)}</td>
              <td>100.0%</td>
            </tr>
            <tr>
              <td colSpan={5}>
                単位: {composition.unit}。{composition.periodLabel}。
                セグメント利益合計 {fmtNum(incomeBand.total)} − セグメント間取引消去 {fmtNum(Math.abs(composition.elimination))} ＝ 連結営業利益 {fmtNum(composition.operatingIncome)}。
                {composition.note}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </figure>
  );
}
