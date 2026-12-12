import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SectionNav } from "@/components/section-nav/section-nav";

const originalScrollHeight = Object.getOwnPropertyDescriptor(document.documentElement, "scrollHeight");
const originalInnerHeight = Object.getOwnPropertyDescriptor(window, "innerHeight");

afterEach(() => {
  vi.unstubAllGlobals();
  if (originalScrollHeight) Object.defineProperty(document.documentElement, "scrollHeight", originalScrollHeight);
  else Reflect.deleteProperty(document.documentElement, "scrollHeight");
  if (originalInnerHeight) Object.defineProperty(window, "innerHeight", originalInnerHeight);
  else Reflect.deleteProperty(window, "innerHeight");
  document.body.innerHTML = "";
});

describe("SectionNav", () => {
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
