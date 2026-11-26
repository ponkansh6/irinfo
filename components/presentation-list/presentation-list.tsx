import type { Presentation } from "@/lib/data/schema";
import { SourceCitation } from "@/components/source-citation/source-citation";
import styles from "./presentation-list.module.css";

type PresentationListProps = {
  presentation: Presentation;
};

export function PresentationList({ presentation }: PresentationListProps) {
  return (
    <section aria-labelledby="presentation-heading" className="section">
      <h2 id="presentation-heading" className="sectionTitle">
        決算プレゼンテーション
      </h2>
      <div className="surface">
        <h3 className="subsectionTitle">{presentation.title}</h3>
        <p className={styles.published}>
          公開日:{" "}
          <time dateTime={presentation.publishedAt}>{presentation.publishedAt}</time>
        </p>
        {presentation.summaryPoints.length === 0 ? (
          <p className={styles.empty}>要点は含まれていません。</p>
        ) : (
          <ul className={styles.points}>
            {presentation.summaryPoints.map((point) => (
              <li key={`${point.text}-${point.sourceUrl}`} className={styles.point}>
                <p className={styles.pointText}>{point.text}</p>
                <p className={styles.pointSource}>
                  <a href={point.sourceUrl} target="_blank" rel="noopener noreferrer">
                    出典
                  </a>
                  <span>取得日: {point.retrievedAt}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
        <p className={styles.documentLink}>
          <a href={presentation.documentUrl} target="_blank" rel="noopener noreferrer">
            公式資料を開く（PDF）
          </a>
        </p>
        <div className="sourceList">
          {presentation.sources.map((source) => (
            <SourceCitation key={`${source.url}-${source.retrievedAt}`} source={source} />
          ))}
        </div>
      </div>
    </section>
  );
}
