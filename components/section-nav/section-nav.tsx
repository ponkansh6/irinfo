"use client";

import { useEffect, useRef, useState } from "react";

export type SectionNavItem = { id: string; label: string };

export function SectionNav({ items }: { items: readonly SectionNavItem[] }) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? "");
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const targets = items
      .map(({ id }) => document.getElementById(id))
      .filter((target): target is HTMLElement => target instanceof HTMLElement);
    if (!targets.length) return;

    const nav = document.querySelector<HTMLElement>(".sectionNav");
    const getActiveTarget = () => {
      const scrollMargin = Number.parseFloat(getComputedStyle(targets[0]).scrollMarginTop) || 0;
      const activationLine = Math.max(
        (nav?.getBoundingClientRect().bottom ?? 0) + 8,
        scrollMargin + 1,
      );
      const lastTarget = targets.at(-1);
      if (lastTarget && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        return lastTarget.id;
      }
      let activeTarget = targets[0];
      for (const target of targets) {
        if (target.getBoundingClientRect().top <= activationLine) activeTarget = target;
        else break;
      }
      return activeTarget.id;
    };
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setActiveId(getActiveTarget()));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [items]);

  useEffect(() => {
    const list = listRef.current;
    const activeLink = list?.querySelector<HTMLAnchorElement>(`a[href="#${activeId}"]`);
    if (!list || !activeLink) return;
    const listRect = list.getBoundingClientRect();
    const linkRect = activeLink.getBoundingClientRect();
    if (linkRect.left < listRect.left) list.scrollLeft -= listRect.left - linkRect.left;
    else if (linkRect.right > listRect.right) list.scrollLeft += linkRect.right - listRect.right;
  }, [activeId]);

  return (
    <nav className="sectionNav" aria-label="ページ内目次">
      <ul ref={listRef}>
        {items.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={activeId === id ? "location" : undefined}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
