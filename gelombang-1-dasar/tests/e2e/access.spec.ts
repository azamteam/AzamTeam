import { test, expect } from "@playwright/test";

test("pengunjung anonim dialihkan ke login dari /admin dan /partner", async ({ page }) => {
  for (const p of ["/admin", "/admin/leads", "/partner", "/partner/komisi"]) {
    await page.goto(p);
    await expect(page).toHaveURL(/\/login\?next=/);
  }
});

test("API lead menolak data tidak valid", async ({ request }) => {
  const bad = await request.post("/api/leads", { data: { listingId: "bukan-uuid", name: "A", phone: "1", consent: false } });
  expect(bad.status()).toBe(400);
  const noBody = await request.post("/api/leads", { data: "bukan json", headers: { "content-type": "text/plain" } });
  expect(noBody.status()).toBe(400);
});

test("logout hanya lewat POST", async ({ request }) => {
  expect((await request.get("/auth/logout")).status()).toBe(405);
});

test("link referral menyimpan cookie dan menolak open redirect", async ({ request }) => {
  const ok = await request.get("/r/ABCD1234?to=/area", { maxRedirects: 0 });
  expect([302, 307]).toContain(ok.status());
  expect(ok.headers()["set-cookie"]).toContain("azam_ref=ABCD1234");
  expect(ok.headers()["location"]).toMatch(/\/area$/);

  const evil = await request.get("/r/ABCD1234?to=//evil.example", { maxRedirects: 0 });
  expect(new URL(evil.headers()["location"]).host).not.toContain("evil.example");

  const badCode = await request.get("/r/<script>?to=/", { maxRedirects: 0 });
  expect(badCode.headers()["set-cookie"] ?? "").not.toContain("azam_ref");
});

test("data pribadi tidak bocor lewat REST publik", async ({ request }) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  test.skip(!url || !key, "butuh NEXT_PUBLIC_SUPABASE_URL dan ANON_KEY");
  const headers = { apikey: key!, Authorization: `Bearer ${key}` };
  for (const table of ["leads", "profiles", "commissions", "audit_logs", "app_settings", "units", "property_types"]) {
    const res = await request.get(`${url}/rest/v1/${table}?select=*&limit=1`, { headers });
    // Ditolak (401/403) atau kosong; yang tidak boleh: ada baris data
    const body = res.ok() ? await res.json() : [];
    expect(Array.isArray(body) ? body.length : 0, `anon dapat membaca ${table}`).toBe(0);
  }
  const listings = await request.get(`${url}/rest/v1/public_listings?select=content_status&limit=1`, { headers });
  if (listings.ok()) expect(JSON.stringify(await listings.json())).not.toContain("draft");
});
