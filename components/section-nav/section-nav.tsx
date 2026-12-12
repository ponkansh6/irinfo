"use client";

import { useEffect, useRef, useState } from "react";

export type SectionNavItem = { id: string; label: string };

function positionActiveLink(list: HTMLUListElement, activeId: string, center: boolean) {
  const link = list.querySelector<HTMLAnchorElement>(`a[href="#${activeId}"]`);
  if (!link) return;
  const listRect = list.getBoundingClientRect();
  const linkRect = link.getBoundingClientRect();
  const indicatorX = linkRect.left - listRect.left + list.scrollLeft;
  list.style.setProperty("--section-nav-indicator-x", `${indicatorX}px`);
  list.style.setProperty("--section-nav-indicator-width", `${linkRect.width}px`);
  if (!center) return;
  const left = list.scrollLeft + linkRect.left - listRect.left + (linkRect.width - list.clientWidth) / 2;
  if (typeof list.scrollTo === "function") {
    list.scrollTo({ left, behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  } else {
    list.scrollLeft = left;
  }
}

export function SectionNav({ items }: { items: readonly SectionNavItem[] }) {
  const [activeId, setActiveId] = useState(items[0]?.id ?? "");
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const manualScrollUntil = useRef(0);
  const touchStartX = useRef<number | null>(null);

  const updateOverflow = () => {
    const list = listRef.current;
    if (!list) return;
    setCanScrollLeft(list.scrollLeft > 1);
    setCanScrollRight(list.scrollLeft + list.clientWidth < list.scrollWidth - 1);
  };

  useEffect(() => {
    const targets = items
      .map(({ id }) => document.getElementById(id))
      .filter((target): target is HTMLElement => target instanceof HTMLElement);
    if (!targets.length) return;

    const nav = document.querySelector<HTMLElement>(".sectionNav");
    const updateScrollState = () => {
      nav?.toggleAttribute("data-scrolled", Boolean(nav && nav.getBoundingClientRect().top <= 0));
      updateOverflow();
    };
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
    updateScrollState();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("scroll", updateScrollState, { passive: true });
    const handleResize = () => {
      update();
      updateScrollState();
    };
    window.addEventListener("resize", handleResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", handleResize);
    };
  }, [items]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    positionActiveLink(list, activeId, Date.now() > manualScrollUntil.current);
    requestAnimationFrame(updateOverflow);
  }, [activeId]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    updateOverflow();
    const handleWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) manualScrollUntil.current = Date.now() + 700;
    };
    const handleTouchStart = (event: TouchEvent) => {
      touchStartX.current = event.touches[0]?.clientX ?? null;
    };
    const handleTouchMove = (event: TouchEvent) => {
      const x = event.touches[0]?.clientX;
      if (x !== undefined && touchStartX.current !== null && Math.abs(x - touchStartX.current) > 5) {
        manualScrollUntil.current = Date.now() + 700;
      }
      updateOverflow();
    };
    const handleScroll = () => updateOverflow();
    list.addEventListener("scroll", handleScroll, { passive: true });
    list.addEventListener("wheel", handleWheel, { passive: true });
    list.addEventListener("touchstart", handleTouchStart, { passive: true });
    list.addEventListener("touchmove", handleTouchMove, { passive: true });
    const updateLayout = () => {
      updateOverflow();
      const activeId = list.querySelector<HTMLAnchorElement>('a[aria-current="location"]')?.hash.slice(1);
      if (activeId) positionActiveLink(list, activeId, true);
    };
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(updateLayout);
    observer?.observe(list);
    return () => {
      list.removeEventListener("scroll", handleScroll);
      list.removeEventListener("wheel", handleWheel);
      list.removeEventListener("touchstart", handleTouchStart);
      list.removeEventListener("touchmove", handleTouchMove);
      observer?.disconnect();
    };
  }, []);

  return (
    <nav className="sectionNav" aria-label="ページ内目次" data-scroll-left={canScrollLeft} data-scroll-right={canScrollRight}>
      <ul ref={listRef}>
        {items.map(({ id, label }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              aria-current={activeId === id ? "location" : undefined}
              onClick={() => { manualScrollUntil.current = 0; }}
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
