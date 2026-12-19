import { afterEach, describe, expect, it, vi } from "vitest";
import { isLockedDemoAccount } from "./demo";

afterEach(() => vi.unstubAllEnvs());

describe("isLockedDemoAccount", () => {
  it("hanya mengunci akun contoh, dan hanya saat mode demo menyala", () => {
    vi.stubEnv("DEMO_MODE", "1");
    expect(isLockedDemoAccount("arif@revisit.test")).toBe(true);
    expect(isLockedDemoAccount("arif@kampus.ac.id")).toBe(false);
    vi.stubEnv("DEMO_MODE", "");
    expect(isLockedDemoAccount("arif@revisit.test")).toBe(false);
  });
});
