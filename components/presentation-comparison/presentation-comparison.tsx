import { Fragment } from "react";
import {
  presentationComparisonSchema,
  type ComparisonEntry,
  type InlineSegment,
  type PresentationComparison as PresentationComparisonData,
  type SourceRef,
} from "@/lib/data/presentation-comparison";
import styles from "./presentation-comparison.module.css";

type PresentationComparisonProps = {
  comparison: PresentationComparisonData;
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

function ComparisonTerm({ entry, viewpointId }: ComparisonTermProps) {
  const sources: SourceRef[] = [entry.source, ...(entry.additionalSources ?? [])];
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
      <p className={styles.source}>
        {sources.map((source) => (
          <span key={source.url} className={styles.sourceItem}>
            <a href={source.url} target="_blank" rel="noopener noreferrer">
              {source.label}
            </a>
            <span>・取得日: {source.retrievedAt}</span>
          </span>
        ))}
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
    </section>
  );
}
