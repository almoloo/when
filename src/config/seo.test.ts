import { describe, expect, it } from "vitest";
import { publicOrigin } from "./seo";

describe("public SEO origin", () => {
  it("accepts a public HTTPS origin and normalizes it", () => {
    expect(publicOrigin("https://Example.com/")).toBe("https://example.com");
  });

  it.each([undefined, "", "bad url", "http://example.com", "http://localhost:3000", "https://localhost", "https://127.0.0.1", "https://example.local", "https://example.com/path", "https://user:pass@example.com", "https://example.com?q=x", "https://example.com:8443"])("rejects %s", (value) => {
    expect(publicOrigin(value)).toBeUndefined();
  });
});
