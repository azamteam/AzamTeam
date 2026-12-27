import { test, expect } from "@playwright/test";
import { env } from "./helpers";

const CODE = env("E2E_LISTING_CODE") || "TEST-SRG-03060";

test("beranda tampil dan punya pencarian", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("search")).toBeVisible();
});

test("sitemap dan robots tersedia, robots menutup area privat", async ({ request }) => {
  expect((await request.get("/sitemap.xml")).ok()).toBeTruthy();
  const robots = await (await request.get("/robots.txt")).text();
  for (const p of ["/admin", "/partner", "/api"]) expect(robots).toContain(`Disallow: ${p}`);
});

test("listing tidak dikenal menghasilkan 404", async ({ page }) => {
  const res = await page.goto("/properti/TIDAK-ADA-0000");
  expect(res?.status()).toBe(404);
});

test("detail listing: harga, stok, tombol WhatsApp, tanggal verifikasi", async ({ page }) => {
  await page.goto(`/properti/${CODE}`);
  await expect(page.getByText(/Rp/).first()).toBeVisible();
  await expect(page.getByText("Ketersediaan terakhir diperbarui")).toBeVisible();
  const wa = page.locator('a[href^="https://wa.me/"]').first();
  await expect(wa).toBeVisible();
  const href = decodeURIComponent((await wa.getAttribute("href")) ?? "");
  expect(href).toContain(`Kode Listing: ${CODE}`);
});

test("data seed uji: ready 1, indent 1, booking 1, terjual 1, pembangunan terpisah", async ({ page }) => {
  await page.goto(`/properti/${CODE}`);
  for (const [n, label] of [[1, "Ready tersedia"], [1, "Indent tersedia"], [1, "Booking"], [1, "Terjual"]] as const) {
    await expect(page.locator("div", { hasText: new RegExp(`^${n}\\s*${label}$`) }).first()).toBeVisible();
  }
  await expect(page.getByText("1 unit dalam tahap pembangunan")).toBeVisible();
});

test("form lead: persetujuan wajib, honeypot tidak terlihat", async ({ page }) => {
  await page.goto(`/properti/${CODE}`);
  await page.getByLabel("Nama", { exact: true }).fill("Uji Otomatis");
  await page.getByLabel("Nomor WhatsApp/telepon").fill("081234567890");
  await page.getByRole("button", { name: "Kirim" }).click();
  // checkbox consent bersifat required: formulir tidak terkirim
  await expect(page.getByText("Terima kasih!")).toHaveCount(0);
  const box = await page.getByLabel("Website").boundingBox();
  expect(box === null || box.x < 0, "honeypot harus berada di luar layar").toBeTruthy();
});

test("halaman publik tidak meluber ke samping di layar ponsel", async ({ page }) => {
  for (const path of ["/", "/area", `/properti/${CODE}`, "/kontak"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    expect(overflow, `meluber di ${path}`).toBeFalsy();
  }
});
