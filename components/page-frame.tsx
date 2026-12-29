import type { ReactNode } from "react";
import styles from "./page-frame.module.css";

type PageFrameProps = {
  page: "home" | "company" | "compare";
  className: string;
  children: ReactNode;
};

export function PageFrame({ page, className, children }: PageFrameProps) {
  return (
    <>
      <header className={styles.header}>
        <nav className={styles.nav} aria-label="ページ移動">
          <a className={styles.brand} href="/" aria-label="IRinfo ホーム">
            <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
              <rect width="30" height="30" rx="7" fill="currentColor" />
              <path d="M6 23V15H10V23ZM13 23V10H17V23ZM20 23V5H24V23Z" fill="white" />
            </svg>
            IRinfo
          </a>
          <a href="/" aria-current={page === "home" ? "page" : page === "company" ? "location" : undefined}>
            企業一覧
          </a>
          <a
            href="/compare"
            aria-label="企業比較（各社の4期MA・長期推移を比較）"
            aria-current={page === "compare" ? "page" : undefined}
          >
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 3v14h16M5 12l4-5 4 3 5-7" />
            </svg>
            企業比較
          </a>
        </nav>
      </header>
      <main className={`page ${className}`}>{children}</main>
    </>
  );
}
