import { test, expect } from "@playwright/test";
for (const [origin, destination] of [
  ["Renaissance Vector", "Nevermore"],
  ["Nordholm", "Kushpat Karakoram"],
  ["Kushpat Karakoram", "Lusus"],
  ["God’s Grove", "Hebron"],
  ["Maui-Covenant", "Tau Ceti Center"],
  ["Tau Ceti Center", "T’ien Shan"],
])
  test(`walk from ${origin} to ${destination} and back offline`, async ({
    page,
    context,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    await page.goto("/");
    const enter = page.getByRole("button", { name: "散策をはじめる" });
    await expect(enter).toBeEnabled({ timeout: 90000 });
    await page.locator(".card").filter({ hasText: origin }).click();
    await enter.click();
    await expect(page.locator(".location strong")).toHaveText(origin);
    const requests: string[] = [];
    page.on("request", (req) => requests.push(req.url()));
    await context.setOffline(true);
    await page.keyboard.down("ShiftLeft");
    await page.keyboard.down("w");
    await expect(page.locator(".location strong")).toHaveText(destination, {
      timeout: 65000,
    });
    await page.keyboard.up("w");
    await page.keyboard.down("s");
    await expect(page.locator(".location strong")).toHaveText(origin, {
      timeout: 45000,
    });
    await page.keyboard.up("s");
    await page.keyboard.up("ShiftLeft");
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("button", { name: "散策を再開" }),
    ).toBeVisible();
    expect(requests).toEqual([]);
    expect(errors).toEqual([]);
  });
