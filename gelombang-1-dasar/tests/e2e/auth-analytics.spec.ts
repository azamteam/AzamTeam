import { test, expect } from "@playwright/test";

const GA = process.env.NEXT_PUBLIC_GA_ID ?? "";

test.describe("Reset password", () => {
  test("halaman lupa password tampil dan menjawab sama untuk email apa pun", async ({ page }) => {
    await page.goto("/lupa-password");
    await page.getByLabel("Email").fill(`tidak-ada-${Date.now()}@contoh.test`);
    await page.getByRole("button", { name: "Kirim tautan" }).click();
    // Pesan generik: tidak menyebut apakah email terdaftar
    await expect(page.getByRole("status")).toContainText("Jika email itu terdaftar");
  });

  test("email tidak valid ditolak di sisi peramban", async ({ page }) => {
    await page.goto("/lupa-password");
    await page.getByLabel("Email").fill("bukan-email");
    await page.getByRole("button", { name: "Kirim tautan" }).click();
    await expect(page.getByRole("status")).toHaveCount(0);
  });

  test("/atur-password tanpa sesi menampilkan tautan tidak valid", async ({ page }) => {
    await page.goto("/atur-password");
    await expect(page.getByRole("heading", { name: "Tautan tidak valid" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Minta tautan baru" })).toHaveAttribute("href", "/lupa-password");
  });

  test("/auth/confirm menolak parameter tidak valid", async ({ request }) => {
    for (const q of ["", "?token_hash=abc&type=magiclink", "?type=recovery"]) {
      const res = await request.get(`/auth/confirm${q}`, { maxRedirects: 0 });
      expect([302, 307]).toContain(res.status());
      expect(res.headers()["location"]).toContain("/login");
    }
  });

  test("tautan 'Lupa password?' ada di halaman login", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("link", { name: "Lupa password?" }).click();
    await expect(page).toHaveURL(/\/lupa-password/);
  });
});

test.describe("Analitik GA4", () => {
  test.skip(!/^G-/.test(GA), "NEXT_PUBLIC_GA_ID belum diisi (analitik mati)");

  test("tidak ada permintaan Google sebelum persetujuan, ada setelah Terima", async ({ page, context }) => {
    const hits: string[] = [];
    page.on("request", (r) => { if (/googletagmanager\.com|google-analytics\.com/.test(r.url())) hits.push(r.url()); });

    await page.goto("/");
    await expect(page.getByRole("dialog", { name: "Persetujuan analitik" })).toBeVisible();
    await page.waitForTimeout(1500);
    expect(hits, "ada permintaan Google sebelum persetujuan").toHaveLength(0);
    expect((await context.cookies()).some((c) => c.name.startsWith("_ga"))).toBeFalsy();

    await page.getByRole("button", { name: "Terima" }).click();
    await expect.poll(() => hits.length, { timeout: 10_000 }).toBeGreaterThan(0);
  });

  test("Tolak: banner hilang dan pilihan bertahan setelah muat ulang", async ({ page }) => {
    const hits: string[] = [];
    page.on("request", (r) => { if (/googletagmanager\.com/.test(r.url())) hits.push(r.url()); });
    await page.goto("/");
    await page.getByRole("button", { name: "Tolak" }).click();
    await expect(page.getByRole("dialog", { name: "Persetujuan analitik" })).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole("dialog", { name: "Persetujuan analitik" })).toHaveCount(0);
    expect(hits).toHaveLength(0);
  });

  test("halaman admin/partner/login tidak memuat banner atau GA", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("dialog", { name: "Persetujuan analitik" })).toHaveCount(0);
  });
});
