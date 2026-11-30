import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { groupImages, imageSize, sniffImageType, validateImage } from "../src/lib/question-images";

const png = new Uint8Array(readFileSync("tests/fixtures/graph.png"));
const jpg = new Uint8Array(readFileSync("tests/fixtures/graph.jpg"));

describe("question images", () => {
  it("detects PNG and JPEG by content and reads their size", () => {
    expect(sniffImageType(png)).toBe("image/png");
    expect(sniffImageType(jpg)).toBe("image/jpeg");
    expect(imageSize(png, "image/png")).toEqual({ width: 360, height: 300 });
    expect(imageSize(jpg, "image/jpeg")).toEqual({ width: 360, height: 300 });
  });

  it("rejects SVG, other files, empty and oversized files", () => {
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    expect(validateImage(svg)).toHaveProperty("error");
    expect(validateImage(new TextEncoder().encode("%PDF-1.7"))).toHaveProperty("error");
    expect(validateImage(new Uint8Array())).toHaveProperty("error");
    const huge = new Uint8Array(3 * 1024 * 1024); huge.set(png.subarray(0, 8));
    expect(validateImage(huge)).toEqual({ error: "Images must be 2 MB or smaller." });
  });

  it("groups images into the question and choice slots in order", () => {
    const img = (id: string, slot: number, position: number) => ({ id, slot, position, alt: id, width: null, height: null });
    const g = groupImages([img("c3", 3, 0), img("s2", 0, 1), img("s1", 0, 0), img("c1b", 1, 1), img("c1a", 1, 0)]);
    expect(g.stem.map((i) => i.alt)).toEqual(["s1", "s2"]);
    expect(g.choices.map((c) => c.map((i) => i.alt))).toEqual([["c1a", "c1b"], [], ["c3"], []]);
    expect(g.stem[0].url).toBe("/api/question-images/s1");
  });
});
