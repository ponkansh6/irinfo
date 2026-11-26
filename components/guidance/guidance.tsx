import type { Guidance, SourceRef } from "@/lib/data/schema";
import { formatAmount, formatPercent } from "@/lib/format/number";
import { SourceCitation } from "@/components/source-citation/source-citation";

type GuidanceViewProps = {
  title: string;
  caption: string;
  items: Guidance[];
  sources: SourceRef[];
};

export function GuidanceView({
  title,
  caption,
  items,
  sources,
}: GuidanceViewProps) {
  const headingId = `guidance-${title.replace(/\s+/g, "-")}-heading`;

  return (
    <section aria-labelledby={headingId} className="section">
      <h2 id={headingId} className="sectionTitle">
        {title}
      </h2>
      <div className="tableWrap">
        <table className="dataTable">
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">指標</th>
              <th scope="col" className="numeric">
                金額・比率
              </th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.label}>
                <th scope="row">{item.label}</th>
                <td className="numeric">
                  {item.unit === "%"
                    ? formatPercent(item.value)
                    : formatAmount(item.value, item.unit)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="sourceList">
        {sources.map((source) => (
          <SourceCitation key={`${source.url}-${source.retrievedAt}`} source={source} />
        ))}
      </div>
    </section>
  );
}
