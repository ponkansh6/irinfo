import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SectionNav } from "@/components/section-nav/section-nav";

const originalScrollHeight = Object.getOwnPropertyDescriptor(document.documentElement, "scrollHeight");
const originalInnerHeight = Object.getOwnPropertyDescriptor(window, "innerHeight");
const originalElementScrollTo = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollTo");

afterEach(() => {
  vi.unstubAllGlobals();
  if (originalScrollHeight) Object.defineProperty(document.documentElement, "scrollHeight", originalScrollHeight);
  else Reflect.deleteProperty(document.documentElement, "scrollHeight");
  if (originalInnerHeight) Object.defineProperty(window, "innerHeight", originalInnerHeight);
  else Reflect.deleteProperty(window, "innerHeight");
  if (originalElementScrollTo) Object.defineProperty(HTMLElement.prototype, "scrollTo", originalElementScrollTo);
  else Reflect.deleteProperty(HTMLElement.prototype, "scrollTo");
  document.body.innerHTML = "";
});

class MockResizeObserver {
  observe() {}
  disconnect() {}
}

describe("SectionNav", () => {
  it("centers the active item even when it is already visible", () => {
    vi.stubGlobal("ResizeObserver", MockResizeObserver);
    Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 3000 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
    const ids = ["first", "middle", "last"];
    ids.forEach((id) => {
      const heading = document.createElement("h2");
      heading.id = id;
      heading.style.scrollMarginTop = "60px";
      heading.getBoundingClientRect = () => ({ top: id === "first" ? 20 : id === "middle" ? 50 : 300 } as DOMRect);
      document.body.append(heading);
    });

    const scrollTo = vi.fn();
    Object.defineProperty(HTMLElement.prototype, "scrollTo", { configurable: true, value: scrollTo });
    vi.stubGlobal("matchMedia", () => ({ matches: false }));
    const frames = new Map<number, FrameRequestCallback>();
    let frameId = 0;
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      frames.set(++frameId, callback);
      return frameId;
    });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));

    render(<SectionNav items={ids.map((id) => ({ id, label: id }))} />);
    const list = screen.getByRole("navigation").querySelector("ul")!;
    const links = Array.from(list.querySelectorAll("a"));
    Object.defineProperty(list, "clientWidth", { configurable: true, value: 300 });
    Object.defineProperty(list, "scrollWidth", { configurable: true, value: 600 });
    Object.defineProperty(list, "scrollLeft", { configurable: true, writable: true, value: 0 });
    list.getBoundingClientRect = () => ({ left: 0, right: 300, width: 300 } as DOMRect);
    links.forEach((link, index) => {
      const left = index === 1 ? 150 : index * 100;
      link.getBoundingClientRect = () => ({ left, right: left + 80, width: 80 } as DOMRect);
    });
    const nav = screen.getByRole("navigation");
    nav.getBoundingClientRect = () => ({ bottom: 47 } as DOMRect);
    act(() => {
      frames.forEach((callback) => callback(0));
      frames.clear();
    });

    expect(screen.getByRole("link", { name: "middle" })).toHaveAttribute("aria-current", "location");
    expect(scrollTo).toHaveBeenCalledWith({ left: 40, behavior: "smooth" });
  });

  it("exposes horizontal overflow state for the edge fades", () => {
    vi.stubGlobal("ResizeObserver", MockResizeObserver);
    const headings = ["first", "last"];
    headings.forEach((id) => {
      const heading = document.createElement("h2");
      heading.id = id;
      document.body.append(heading);
    });
    render(<SectionNav items={headings.map((id) => ({ id, label: id }))} />);
    const nav = screen.getByRole("navigation");
    const list = nav.querySelector("ul")!;
    Object.defineProperty(list, "clientWidth", { configurable: true, value: 200 });
    Object.defineProperty(list, "scrollWidth", { configurable: true, value: 500 });
    let scrollLeft = 0;
    Object.defineProperty(list, "scrollLeft", { configurable: true, get: () => scrollLeft, set: (value) => { scrollLeft = value; } });

    fireEvent.scroll(list);
    expect(nav).toHaveAttribute("data-scroll-left", "false");
    expect(nav).toHaveAttribute("data-scroll-right", "true");

    scrollLeft = 300;
    fireEvent.scroll(list);
    expect(nav).toHaveAttribute("data-scroll-left", "true");
    expect(nav).toHaveAttribute("data-scroll-right", "false");
  });

  it("updates aria-current when scrolling past the fixed navigation activation line", () => {
    const ids = ["earnings-summary-heading", "expense-quarterly-heading", "presentation-comparison-heading"];
    const positions = new Map(ids.map((id, index) => [id, 200 + index * 300]));
    ids.forEach((id) => {
      const heading = document.createElement("h2");
      heading.id = id;
      heading.style.scrollMarginTop = "60px";
      heading.getBoundingClientRect = () => ({ top: positions.get(id)! } as DOMRect);
      document.body.append(heading);
    });
    Object.defineProperty(document.documentElement, "scrollHeight", { configurable: true, value: 3000 });
    Object.defineProperty(window, "innerHeight", { configurable: true, value: 800 });
    const frames = new Map<number, FrameRequestCallback>();
    let nextFrame = 0;
    vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
      const id = ++nextFrame;
      frames.set(id, callback);
      return id;
    });
    vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));

    render(<SectionNav items={ids.map((id) => ({ id, label: id }))} />);
    const navigation = screen.getByRole("navigation", { name: "ページ内目次" });
    navigation.getBoundingClientRect = () => ({ bottom: 47 } as DOMRect);

    act(() => {
      frames.forEach((callback) => callback(0));
      frames.clear();
    });
    expect(screen.getByRole("link", { name: ids[0] })).toHaveAttribute("aria-current", "location");

    positions.set(ids[1], 60);
    positions.set(ids[0], -50);
    act(() => {
      fireEvent.scroll(window);
      frames.forEach((callback) => callback(0));
      frames.clear();
    });

    expect(screen.getByRole("link", { name: ids[1] })).toHaveAttribute("aria-current", "location");
    expect(screen.getByRole("link", { name: ids[0] })).not.toHaveAttribute("aria-current");
  });
});
