import { Fragment } from "react";
import {
  presentationComparisonSchema,
  type ComparisonEntry,
  type InlineSegment,
  type PresentationComparison as PresentationComparisonData,
  type SourceRef,
} from "@/lib/data/presentation-comparison";
import type { Presentation } from "@/lib/data/schema";
import styles from "./presentation-comparison.module.css";

type PresentationComparisonProps = {
  comparison: PresentationComparisonData;
  presentation: Presentation;
};

type ComparisonTermProps = {
  entry: ComparisonEntry;
  viewpointId: string;
};

const NUMBER_PATTERN = /(?:約|[+＋▲])?\d[\d,]*(?:\.\d+)?(?:兆[\d,]+億円|億円|%|円)/g;

function getVisualStatement(entry: ComparisonEntry): string {
  return entry.visualStatement ?? entry.statement;
}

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

function getCallout(statement: string): string {
  const firstSentence = statement.split("。")[0] ?? "";
  const openingQuotes = firstSentence.match(/^(「[^」]+」(?:「[^」]+」)?)/);
  if (openingQuotes) {
    return openingQuotes[0];
  }

  const quoted = firstSentence.match(/「[^」]+」/);
  if (quoted && quoted.index !== undefined && quoted.index <= 12) {
    return `${firstSentence.slice(0, quoted.index)}${quoted[0]}`;
  }

  return firstSentence.split(/[(（]/)[0] ?? firstSentence;
}

function getNumbers(statement: string): string[] {
  return [...new Set(statement.match(NUMBER_PATTERN) ?? [])];
}

function getChangeValue(statement: string): string {
  const numbers = getNumbers(statement);
  return numbers.find((number) => number.includes("兆")) ?? numbers[0] ?? getCallout(statement);
}

function getGroupedSources(comparison: PresentationComparisonData) {
  const groups = [
    {
      periodLabel: "前期",
      sources: [
        comparison[0].previous.source,
        ...(comparison[0].previous.additionalSources ?? []),
        comparison[2].previous.source,
      ],
    },
    {
      periodLabel: "当期",
      sources: [
        comparison[0].current.source,
        ...(comparison[0].current.additionalSources ?? []),
        comparison[1].current.source,
        ...(comparison[1].current.additionalSources ?? []),
        comparison[2].current.source,
      ],
    },
    {
      periodLabel: "前々期",
      sources: [
        comparison[1].previous.source,
        ...(comparison[1].previous.additionalSources ?? []),
      ],
    },
  ];

  return groups.map((group) => ({
    periodLabel: group.periodLabel,
    sources: [...new Map(group.sources.map((s) => [s.url, s])).values()],
  }));
}

function ComparisonTerm({ entry, viewpointId }: ComparisonTermProps) {
  const visualStatement = getVisualStatement(entry);
  const callout = getCallout(visualStatement);
  const numbers = getNumbers(visualStatement);

  return (
    <article className={styles.term}>
      <h4 className={styles.termTitle}>
        {entry.termLabel}（{entry.periodLabel}）
      </h4>
      <div className={styles.termVisual} aria-hidden="true">
        <span className={styles.termBadge}>{entry.termLabel}</span>
        <strong className={styles.stanceBadge}>{callout}</strong>
        {numbers.length > 0 ? (
          <span className={styles.numberRow}>
            {numbers.map((number) => (
              <span className={styles.numberChip} key={number}>
                {number}
              </span>
            ))}
          </span>
        ) : null}
      </div>
      {viewpointId === "topics" ? null : (
        <p className={styles.lead}>{renderSegments(entry.lead)}</p>
      )}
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
    </article>
  );
}

export function PresentationComparison({ comparison, presentation }: PresentationComparisonProps) {
  const validated = presentationComparisonSchema.parse(comparison);
  const groupedSources = getGroupedSources(validated);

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
              {viewpoint.id !== "topics" ? (
                <div className={styles.changeFlow} aria-hidden="true">
                  <span className={styles.changeLabel}>{viewpoint.previous.termLabel}</span>
                  <span className={styles.changeValue}>
                    {getChangeValue(getVisualStatement(viewpoint.previous))}
                  </span>
                  <span className={styles.changeArrow} aria-hidden="true">
                    →
                  </span>
                  <span className={styles.changeValue}>
                    {getChangeValue(getVisualStatement(viewpoint.current))}
                  </span>
                  <span className={styles.changeLabel}>{viewpoint.current.termLabel}</span>
                </div>
              ) : null}
              <div className={styles.terms}>
                <ComparisonTerm entry={viewpoint.previous} viewpointId={viewpoint.id} />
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
          </div>
          <div className={styles.comparisonSourcesBlock}>
            <h4 className={styles.sourcesHeading}>比較セクションの出典</h4>
            {groupedSources.map((group) => (
              <div key={group.periodLabel} className={styles.sourceGroup}>
                <h5 className={styles.groupLabel}>{group.periodLabel}</h5>
                <ul className={styles.sourceList}>
                  {group.sources.map((source) => (
                    <li key={source.url} className={styles.sourceItem}>
                      <a href={source.url} target="_blank" rel="noopener noreferrer">
                        {source.label}
                      </a>
                      <span>・取得日: {source.retrievedAt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </details>
    </section>
  );
}
