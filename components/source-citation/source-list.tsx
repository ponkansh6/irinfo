import type { SourceRef } from "@/lib/data/schema";
import styles from "./source-list.module.css";

type SourceListProps = {
  sources: readonly SourceRef[];
};

export function SourceList({ sources }: SourceListProps) {
  const uniqueSources = [
    ...new Map(sources.map((source) => [source.url, source])).values(),
  ];
  const retrievedAt = [...new Set(uniqueSources.map((source) => source.retrievedAt))];

  return (
    <details className={styles.root}>
      <summary className={styles.summary}>出典</summary>
      <div className={styles.content}>
        <ul className={styles.list} aria-label="出典">
          {uniqueSources.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noopener noreferrer">
                {source.label}
              </a>
            </li>
          ))}
        </ul>
        {retrievedAt.length > 0 ? (
          <p className={styles.retrievedAt}>
            取得日:{" "}
            {retrievedAt.map((date) => (
              <time key={date} dateTime={date}>
                {date}
              </time>
            ))}
          </p>
        ) : null}
      </div>
    </details>
  );
}
