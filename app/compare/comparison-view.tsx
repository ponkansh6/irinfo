"use client";
import { useState } from "react";
import type { Row } from "@/lib/data/ma-comparison";
import type { AnnualComparisonDetail } from "@/lib/data/annual-comparison";
import type { AnnualComparisonKey } from "@/lib/data/comparison-metric-definitions";
import Panel from "./panel";
import AnnualPanel from "./annual-panel";
import s from "./panel.module.css";

export default function ComparisonView({ rows, annual }: { rows: Row[]; annual: Record<AnnualComparisonKey, AnnualComparisonDetail> }) {
  const [mode, setMode] = useState<"ma" | "annual">("ma");
  const [visitedAnnual, setVisitedAnnual] = useState(false);
  const select = (next: "ma" | "annual") => {
    setMode(next);
    if (next === "annual") setVisitedAnnual(true);
  };
  return (
    <div>
      <fieldset className={s.periodSwitch}>
        <legend>比較期間</legend>
        <label>
          <input type="radio" name="compare-period" checked={mode === "ma"} onChange={() => select("ma")} />
          4期MA比較
        </label>
        <label>
          <input type="radio" name="compare-period" checked={mode === "annual"} onChange={() => select("annual")} />
          長期比較
        </label>
      </fieldset>
      <div hidden={mode !== "ma"}>
        <Panel rows={rows} />
      </div>
      {visitedAnnual && (
        <div hidden={mode !== "annual"}>
          <AnnualPanel datasets={annual} />
        </div>
      )}
    </div>
  );
}
