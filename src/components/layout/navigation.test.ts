import { describe, expect, it } from "vitest";
import { isNavigationActive } from "./navigation";

describe("primary navigation active state", () => {
  it.each([
    ["/", "/", true],
    ["/app", "/", false],
    ["/app", "/app", true],
    ["/app/draft-id", "/app", true],
    ["/application", "/app", false],
    ["/flows/84532/address", "/flows", true],
    ["/flows-extra", "/flows", false],
  ])("matches %s against %s", (pathname, href, expected) => {
    expect(isNavigationActive(pathname, href)).toBe(expected);
  });
});
