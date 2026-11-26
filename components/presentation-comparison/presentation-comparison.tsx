import {
  presentationComparisonSchema,
  type ComparisonEntry,
  type PresentationComparison as PresentationComparisonData,
} from "@/lib/data/presentation-comparison";
import styles from "./presentation-comparison.module.css";

type PresentationComparisonProps = {
  comparison: PresentationComparisonData;
};

function ComparisonTerm({ entry }: { entry: ComparisonEntry }) {
  return (
    <article className={styles.term}>
      <h4 className={styles.termTitle}>
        {entry.termLabel}（{entry.periodLabel}）
      </h4>
      <p className={styles.statement}>{entry.statement}</p>
      {entry.note ? <p className={styles.note}>{entry.note}</p> : null}
      <p className={styles.source}>
        <a href={entry.source.url} target="_blank" rel="noopener noreferrer">
          {entry.source.label}
        </a>
        <span>・取得日: {entry.source.retrievedAt}</span>
      </p>
    </article>
  );
}

export function PresentationComparison({ comparison }: PresentationComparisonProps) {
  const validated = presentationComparisonSchema.parse(comparison);

  return (
    <section aria-labelledby="presentation-comparison-heading" className={`section ${styles.section}`}>
      <h2 id="presentation-comparison-heading" className="sectionTitle">
        前期と当期の決算プレゼンテーション比較
      </h2>
      <div className={styles.viewpoints}>
        {validated.map((viewpoint) => {
          const headingId = `presentation-comparison-${viewpoint.id}`;
          return (
            <section key={viewpoint.id} aria-labelledby={headingId} className={styles.viewpoint}>
              <h3 id={headingId} className={styles.viewpointTitle}>
                {viewpoint.label}
              </h3>
              <div className={styles.terms}>
                <ComparisonTerm entry={viewpoint.previous} />
                <ComparisonTerm entry={viewpoint.current} />
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}
