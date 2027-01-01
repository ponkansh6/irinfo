import s from "./panel.module.css";

const notes: Partial<Record<string, string>> = {
  operatingIncome: "日立製作所は会社公表の調整後営業利益を使用しています。他社の営業利益とは定義が異なります。",
  operatingExpenses: "日立製作所の営業費用は売上原価と販管費の合計です。その他の収益・費用は含みません。",
  roic: "日立製作所のROICは、調整後営業利益を使った当サイトの概算で、会社公表ROICとは異なります。有利子負債にリース負債は含みません。",
};

export default function HitachiNote({ metric }: { metric: string }) {
  const note = notes[metric];
  if (!note) return null;
  return (
    <p className={s.excludedNote} role="note" aria-label="日立の指標注記">
      <span aria-hidden="true">※ </span>{note}
    </p>
  );
}
