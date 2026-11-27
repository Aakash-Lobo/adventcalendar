import { describe, expect, it } from "vitest";
import { authCookieOptions, withAuthCookieOptions } from "@/lib/auth-cookies";
import { parseDayParam } from "@/lib/day-param";
import { generatePassword, PASSWORD_ALPHABET } from "@/lib/password";

describe("generatePassword", () => {
  it("produces 24 characters from the unambiguous alphabet", () => {
    for (let i = 0; i < 200; i++) {
      const p = generatePassword();
      expect(p).toHaveLength(24);
      for (const ch of p) expect(PASSWORD_ALPHABET).toContain(ch);
    }
  });

  it("does not repeat", () => {
    const seen = new Set(Array.from({ length: 500 }, () => generatePassword()));
    expect(seen.size).toBe(500);
  });
});

describe("parseDayParam", () => {
  it.each([
    ["1", 1],
    ["24", 24],
    ["07", 7],
    ["0", null],
    ["25", null],
    ["-1", null],
    ["1.5", null],
    ["abc", null],
    ["100", null],
  ])("%s → %s", (raw, expected) => expect(parseDayParam(raw)).toBe(expected));
});

describe("auth cookie options", () => {
  it("are HttpOnly and SameSite=Lax, Secure on HTTPS, and last at most seven days", () => {
    const https = authCookieOptions("https://calendar.example");
    expect(https).toMatchObject({ httpOnly: true, sameSite: "lax", secure: true, path: "/" });
    expect(https.maxAge).toBe(7 * 24 * 3600);
    expect(authCookieOptions("http://localhost:3000").secure).toBe(false);
  });

  it("cannot be weakened by options from the auth library, and deletions stay deletions", () => {
    const merged = withAuthCookieOptions({ httpOnly: false, sameSite: "none", maxAge: 400 * 86400 }, "https://x.example");
    expect(merged).toMatchObject({ httpOnly: true, sameSite: "lax", secure: true, maxAge: 7 * 24 * 3600 });
    expect(withAuthCookieOptions({ maxAge: 0 }, "https://x.example").maxAge).toBe(0);
  });
});
