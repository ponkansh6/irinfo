import { Fragment } from "react";
import { z } from "zod";
import {
  presentationComparisonSchema,
  rakutenPresentationComparisonSchema,
  type AnyComparisonEntry,
  type AnyPresentationComparison,
  type InlineSegment,
  type ProfitAnalysis,
  type SourceRef,
} from "@/lib/data/presentation-comparison";
import type { Presentation } from "@/lib/data/schema";
import styles from "./presentation-comparison.module.css";

type PresentationComparisonProps = {
  comparison: AnyPresentationComparison;
  presentation: Presentation;
};

type ComparisonTermProps = {
  entry: AnyComparisonEntry;
  viewpointId: string;
};

function getVisualStatement(entry: AnyComparisonEntry): string {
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

function collectSources(entries: readonly AnyComparisonEntry[]): SourceRef<string>[] {
  const sources = entries.flatMap((entry) => [
    entry.source,
    ...(entry.additionalSources ?? []),
    ...entry.blocks.flatMap((block) =>
      block.profitAnalysis ? [block.profitAnalysis.source] : [],
    ),
  ]);

  const sourceByUrl = new Map<string, SourceRef<string>>();
  for (const source of sources) {
    // Keep the established entry label when a qualitative citation repeats its URL.
    if (!sourceByUrl.has(source.url)) sourceByUrl.set(source.url, source);
  }
  return [...sourceByUrl.values()];
}

function getProfitEvidenceLabel(analysis: ProfitAnalysis): string {
  const period = analysis.period.basis === "quarter" ? "四半期" : "累計";

  if (analysis.role === "operating") {
    return `増減の基準: IFRS営業利益・${period}比較 ／ 要因: 会社の説明`;
  }

  const evidence = analysis.evidence.map((item) =>
    item === "companyAssertion" ? "会社の説明" : "決算数値からの計算",
  );
  const uniqueEvidence = [...new Set(evidence)];

  return `IFRS親会社帰属利益・${period}比較 ／ 根拠: ${uniqueEvidence.join("・")}`;
}

function getGroupedSources(comparison: AnyPresentationComparison) {
  const [results, outlook, topics] = comparison;

  return [
    {
      periodLabel: "前期",
      sources: collectSources([results.previous, topics.previous]),
    },
    {
      periodLabel: "当期",
      sources: collectSources([results.current, outlook.current, topics.current]),
    },
    {
      periodLabel: "前々期",
      sources: collectSources([outlook.previous]),
    },
  ];
}

function ComparisonTerm({ entry, viewpointId }: ComparisonTermProps) {
  const visualStatement = getVisualStatement(entry);
  const callout = getCallout(visualStatement);
  const visibleBlocks = entry.blocks.filter(
    (block) => block.profitAnalysis?.role !== "attributable",
  );

  return (
    <article className={`${styles.term} ${viewpointId === "topics" ? styles.termTopics : ""}`}>
      <h4 className={styles.termTitle}>
        {entry.termLabel}（{entry.periodLabel}）
      </h4>
      <div className={styles.termVisual} aria-hidden="true">
        <span className={styles.termBadge}>{entry.termLabel}</span>
        <strong className={styles.stanceBadge}>{callout}</strong>
      </div>
      {visibleBlocks.map((block, blockIndex) => (
        <div className={styles.block} key={blockIndex}>
          {block.label ? <h5 className={styles.blockTitle}>{block.label}</h5> : null}
          {block.profitAnalysis ? (
            <p className={styles.profitEvidence}>
              {getProfitEvidenceLabel(block.profitAnalysis)}
            </p>
          ) : null}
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

const comparisonUnionSchema = z.union([
  presentationComparisonSchema,
  rakutenPresentationComparisonSchema,
]);

export function PresentationComparison({ comparison, presentation }: PresentationComparisonProps) {
  const validated: AnyPresentationComparison = comparisonUnionSchema.parse(comparison);
  const groupedSources = getGroupedSources(validated);

  return (
    <section aria-labelledby="presentation-comparison-heading" className={`section ${styles.section}`}>
      <h2 id="presentation-comparison-heading" className="sectionTitle">
        前期と当期の見解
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
