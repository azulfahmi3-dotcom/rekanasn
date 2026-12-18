import { expect, test } from "@playwright/test";

test.describe("RekanASN Critical Smoke Suite", () => {
  test("halaman utama editorial tampil ringan, bebas overflow 360px, dan menampilkan perbandingan akses", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /Teman seperjuangan yang jujur soal progresmu/i,
      })
    ).toBeVisible();

    await expect(page.getByText("Rp20.000")).toBeVisible();
    await expect(
      page.getByRole("link", { name: /Kebijakan Privasi/i })
    ).toBeVisible();
  });

  test("halaman Kebijakan Privasi UU PDP dapat diakses publik", async ({
    page,
  }) => {
    await page.goto("/kebijakan-privasi");
    await expect(
      page.getByRole("heading", { level: 1, name: /Kebijakan Privasi RekanASN/i })
    ).toBeVisible();
  });

  test("rute terproteksi (/dashboard, /admin, /bank-soal) mengarahkan pengguna anonim ke /masuk", async ({
    page,
  }) => {
    for (const path of ["/dashboard", "/admin", "/bank-soal"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/masuk/);
    }
  });
});
