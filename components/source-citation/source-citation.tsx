import type { SourceRef } from "@/lib/data/schema";
import styles from "./source-citation.module.css";

type SourceCitationProps = {
  source: SourceRef;
};

export function SourceCitation({ source }: SourceCitationProps) {
  return (
    <p className={styles.citation}>
      <span>
        出典:{" "}
        <a href={source.url} target="_blank" rel="noopener noreferrer">
          {source.label}
        </a>
      </span>
      <span>
        取得日: <time dateTime={source.retrievedAt}>{source.retrievedAt}</time>
      </span>
    </p>
  );
}
