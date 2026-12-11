import { describe, expect, it } from "vitest";
import { loginSchema } from "./schema";

describe("loginSchema", () => {
  it("merapikan email sebelum dicocokkan ke database", () => {
    const result = loginSchema.parse({ email: " Dosen1@ReVisit.test ", password: "rahasia" });
    expect(result.email).toBe("dosen1@revisit.test");
  });

  it.each([
    { email: "bukan-email", password: "rahasia" },
    { email: "dosen1@revisit.test", password: "" },
    { email: null, password: null },
  ])("menolak input tidak valid: %o", (input) => {
    expect(loginSchema.safeParse(input).success).toBe(false);
  });
});
