"use client";

import { useState } from "react";
import { PeriodBars } from "@/components/metric-chart/period-bars";
import { annualMetricLabels } from "@/lib/data/annual-metrics";
import { fiscalStartYear, type AnnualMetric } from "@/lib/data/annual-selector";
import { expenseDisplayValue } from "@/lib/data/expense-display";
import styles from "./annual-metrics.module.css";

type Props = {
  metrics: readonly AnnualMetric[];
  fiscalStart: number;
  revenueLabel: string;
};

function retrievedDate(date: string) {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  return parts ? `${parts[1]}年${Number(parts[2])}月${Number(parts[3])}日` : date;
}

export function AnnualMetrics({ metrics, fiscalStart, revenueLabel }: Props) {
  const [selected, setSelected] = useState<string>();
  const current = metrics.find((item) => item.key === selected) ?? metrics[0];
  if (!current) return null;

  const { key, series } = current;
  const labelFor = (metricKey: AnnualMetric["key"]) =>
    metricKey === "operatingRevenue"
      ? revenueLabel
      : metricKey === "adjustedOperatingIncome"
        ? "調整後営業利益"
        : annualMetricLabels[metricKey];
  const label = labelFor(key);
  const points = series.points.map(({ periodId, value }) => ({
    label: `${fiscalStartYear(periodId, fiscalStart)}${fiscalStart === 1 ? "年12月期" : "年度"}`,
    value: key === "personnel" ? expenseDisplayValue(value) : value,
  }));

  return (
    <section className="section" aria-labelledby="annual-metrics-heading">
      <h2 id="annual-metrics-heading" className="sectionTitle">
        年間指標
      </h2>
      <figure className={styles.figure}>
        <div className={styles.header}>
          <h3 aria-live="polite">{label}</h3>
          <label>
            指標
            <select
              aria-label="指標"
              value={key}
              onChange={(event) => setSelected(event.target.value)}
            >
              {metrics.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.key === "operatingRevenue" ? annualMetricLabels[item.key] : labelFor(item.key)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <PeriodBars
          axisTransitionKey={key}
          detailsKey={key}
          title={`${label}の年間推移`}
          scope="連結・通期"
          points={points}
          summary="年次の値と出典"
          note={key === "personnel" ? `${series.note}費用は正の値で表示します。` : series.note}
          sources={
            <>
              <p>
                {series.sourceName ?? "有価証券報告書"}
                {series.retrievedAt && `（${retrievedDate(series.retrievedAt)}取得）`}
              </p>
              {series.reports.map(([name, url]) => (
                <a key={url} href={url}>
                  {name}
                </a>
              ))}
            </>
          }
        />
      </figure>
    </section>
  );
}
