import { test, expect } from "@playwright/test";
test("walk through the dining hall gate and back offline", async ({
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
  await enter.click();
  await expect(page.locator(".location strong")).toHaveText(
    "Renaissance Vector",
  );
  const requests: string[] = [];
  page.on("request", (req) => requests.push(req.url()));
  await context.setOffline(true);
  await page.keyboard.down("ShiftLeft");
  await page.keyboard.down("w");
  await expect(page.locator(".location strong")).toHaveText("Nevermore", {
    timeout: 65000,
  });
  await page.keyboard.up("w");
  await page.keyboard.down("s");
  await expect(page.locator(".location strong")).toHaveText(
    "Renaissance Vector",
    { timeout: 45000 },
  );
  await page.keyboard.up("s");
  await page.keyboard.up("ShiftLeft");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "散策を再開" })).toBeVisible();
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
});
