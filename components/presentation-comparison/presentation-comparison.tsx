import { Fragment } from "react";
import { z } from "zod";
import {
  kddiPresentationComparisonSchema,
  presentationComparisonSchema,
  rakutenPresentationComparisonSchema,
  softbankPresentationComparisonSchema,
  type AnyComparisonEntry,
  type AnyPresentationComparison,
  type InlineSegment,
  type SourceRef,
} from "@/lib/data/presentation-comparison";
import type { Presentation } from "@/lib/data/schema";
import styles from "./presentation-comparison.module.css";
import { newCompanyPresentationSchemas } from "@/lib/data/companies/new-company-presentation";

type PresentationComparisonProps = {
  comparison: AnyPresentationComparison;
  presentation: Presentation;
};

type ComparisonTermProps = {
  entry: AnyComparisonEntry;
  viewpointId: string;
};

function renderSegments(segments: readonly InlineSegment[]) {
  return segments.map((segment, index) => {
    const key = `${index}-${segment.text}`;
    if (segment.emphasis === "metric") {
      return (
        <span className={styles.metric} key={key}>
          {segment.text}
        </span>
      );
    }
    if (segment.emphasis === "turn") {
      return (
        <span className={styles.turn} key={key}>
          {segment.text}
        </span>
      );
    }
    return <Fragment key={key}>{segment.text}</Fragment>;
  });
}

function collectSources(entries: readonly AnyComparisonEntry[]): SourceRef<string>[] {
  const sources = entries.flatMap((entry) => [
    entry.source,
    ...(entry.additionalSources ?? []),
  ]);

  const sourceByUrl = new Map<string, SourceRef<string>>();
  for (const source of sources) {
    // Keep the established entry label when a qualitative citation repeats its URL.
    if (!sourceByUrl.has(source.url)) sourceByUrl.set(source.url, source);
  }
  return [...sourceByUrl.values()];
}

function getGroupedSources(comparison: AnyPresentationComparison) {
  return collectSources(comparison.map((viewpoint) => viewpoint.current));
}

function ComparisonTerm({ entry, viewpointId }: ComparisonTermProps) {
  return (
    <article className={`${styles.term} ${viewpointId === "topics" ? styles.termTopics : ""}`}>
      <h4 className={styles.termTitle}>
        {entry.termLabel}（{entry.periodLabel}）
      </h4>
      {entry.lead.length > 0 ? (
        <p className={styles.lead}>{renderSegments(entry.lead)}</p>
      ) : null}
      {entry.blocks.length > 0 || entry.note ? (
        <details className={styles.detailDisclosure}>
          <summary className={styles.detailSummary}>論点の詳細を見る</summary>
          <div className={styles.detailContent}>
            {entry.blocks.map((block, blockIndex) => (
              <div className={styles.block} key={blockIndex}>
                {block.label ? <h5 className={styles.blockTitle}>{block.label}</h5> : null}
                {block.paragraphs.map((paragraph, paragraphIndex) => (
                  <p className={styles.statement} key={paragraphIndex}>
                    {renderSegments(paragraph)}
                  </p>
                ))}
                {block.items ? (
                  <ul className={styles.topicList}>
                    {block.items.map((item, itemIndex) => (
                      <li key={itemIndex}>{renderSegments(item)}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ))}
            {entry.note ? <p className={styles.note}>{entry.note}</p> : null}
          </div>
        </details>
      ) : null}
    </article>
  );
}

const comparisonUnionSchema = z.union([
  presentationComparisonSchema,
  rakutenPresentationComparisonSchema,
  kddiPresentationComparisonSchema,
  softbankPresentationComparisonSchema,
  newCompanyPresentationSchemas.hitachi,
  newCompanyPresentationSchemas.nec,
  newCompanyPresentationSchemas.fujitsu,
]);

export function PresentationComparison({ comparison, presentation }: PresentationComparisonProps) {
  const validated: AnyPresentationComparison = comparisonUnionSchema.parse(comparison);
  const sources = getGroupedSources(validated);

  return (
    <section aria-labelledby="presentation-comparison-heading" className={`section ${styles.section}`}>
      <h2 id="presentation-comparison-heading" className="sectionTitle">
        当期の見解とトピック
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
                <ComparisonTerm entry={viewpoint.current} viewpointId={viewpoint.id} />
              </div>
            </section>
          );
        })}
      </div>
      <details className={styles.referenceDetails}>
        <summary className={styles.referenceSummary}>参考資料</summary>
        <div className={styles.referenceContent}>
          <div className={styles.presentationBlock}>
            <h3 className={styles.presentationTitle}>{presentation.title}</h3>
            <p className={styles.published}>
              公開日:{" "}
              <time dateTime={presentation.publishedAt}>{presentation.publishedAt}</time>
            </p>
            <p className={styles.documentLink}>
              <a href={presentation.documentUrl} target="_blank" rel="noopener noreferrer">
                公式資料を開く（PDF）
              </a>
            </p>
          </div>
          <div className={styles.comparisonSourcesBlock}>
            <h4 className={styles.sourcesHeading}>見解とトピックの出典</h4>
            <ul className={styles.sourceList}>
              {sources.map((source) => (
                    <li key={source.url} className={styles.sourceItem}>
                      <a href={source.url} target="_blank" rel="noopener noreferrer">
                        {source.label}
                      </a>
                      <span>・取得日: {source.retrievedAt}</span>
                    </li>
              ))}
            </ul>
          </div>
        </div>
      </details>
    </section>
  );
}
