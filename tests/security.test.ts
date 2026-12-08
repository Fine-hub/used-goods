import { describe, expect, it } from "vitest";
import { assertRateLimit, resetRateLimits } from "@/security/rate-limit";
import { assertImageUpload } from "@/security/upload";

describe("security helpers", () => {
  it("rejects svg/exe and oversized images", () => {
    expect(() => assertImageUpload({ filename: "a.svg", mime: "image/svg+xml", size: 10 })).toThrow();
    expect(() => assertImageUpload({ filename: "a.exe", mime: "application/octet-stream", size: 10 })).toThrow();
    expect(() => assertImageUpload({ filename: "a.jpg", mime: "image/jpeg", size: 9_000_000 })).toThrow();
    expect(() => assertImageUpload({ filename: "a.jpg", mime: "image/jpeg", size: 100 })).not.toThrow();
  });

  it("rate limits burst register", () => {
    resetRateLimits();
    for (let i = 0; i < 5; i += 1) assertRateLimit("register", { ip: "1.1.1.1" });
    expect(() => assertRateLimit("register", { ip: "1.1.1.1" })).toThrowError(/频繁/);
  });
});
