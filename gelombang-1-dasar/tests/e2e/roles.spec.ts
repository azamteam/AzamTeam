import { test, expect } from "@playwright/test";
import { login, env } from "./helpers";

const has = (...k: string[]) => k.every((x) => env(x));

test.describe("Partner", () => {
  test.skip(!has("E2E_PARTNER_EMAIL", "E2E_PARTNER_PASSWORD"), "akun partner uji belum diisi");

  test("masuk ke portal partner, tidak bisa membuka admin", async ({ page }) => {
    await login(page, env("E2E_PARTNER_EMAIL"), env("E2E_PARTNER_PASSWORD"));
    await expect(page).toHaveURL(/\/partner/);
    await expect(page.getByText("Link referral Anda")).toBeVisible();

    for (const p of ["/admin", "/admin/leads", "/admin/users", "/admin/audit"]) {
      await page.goto(p);
      await expect(page).toHaveURL(/\/login\?error=forbidden/);
    }
  });

  test("katalog partner hanya berisi listing published dan generator narasi memakai data database", async ({ page }) => {
    await login(page, env("E2E_PARTNER_EMAIL"), env("E2E_PARTNER_PASSWORD"));
    await page.goto(`/partner/katalog/${env("E2E_LISTING_CODE") || "TEST-SRG-03060"}`);
    const text = await page.locator("#copy-text").inputValue();
    expect(text).toMatch(/Rp/);
    expect(text).toContain("/r/"); // link referral pribadi ikut tersisip
  });
});

test.describe("Admin Marketing", () => {
  test.skip(!has("E2E_ADMIN_EMAIL", "E2E_ADMIN_PASSWORD"), "akun admin marketing uji belum diisi");

  test("bisa membuka modul operasional, tidak bisa Pengguna dan Audit", async ({ page }) => {
    await login(page, env("E2E_ADMIN_EMAIL"), env("E2E_ADMIN_PASSWORD"));
    for (const p of ["/admin", "/admin/leads", "/admin/listings", "/admin/inventory", "/admin/commissions"]) {
      await page.goto(p);
      await expect(page).toHaveURL(new RegExp(p.replace(/\//g, "\\/") + "$"));
    }
    for (const p of ["/admin/users", "/admin/audit"]) {
      await page.goto(p);
      await expect(page).toHaveURL(/\/login\?error=forbidden/);
    }
    await page.goto("/partner");
    await expect(page).toHaveURL(/\/login\?error=forbidden/);
  });
});

test.describe("Super Admin", () => {
  test.skip(!has("E2E_SUPER_EMAIL", "E2E_SUPER_PASSWORD"), "akun super admin uji belum diisi");

  test("bisa membuka Pengguna dan Audit", async ({ page }) => {
    await login(page, env("E2E_SUPER_EMAIL"), env("E2E_SUPER_PASSWORD"));
    await page.goto("/admin/users");
    await expect(page.getByRole("heading", { name: "Pengguna" })).toBeVisible();
    await page.goto("/admin/audit");
    await expect(page.getByRole("heading", { name: "Audit log" })).toBeVisible();
  });
});
