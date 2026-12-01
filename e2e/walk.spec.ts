import { test, expect } from "@playwright/test";
import { rooms } from "../src/rooms";

test("walk the residence portals and return to the directory offline", async ({
  page,
  context,
}) => {
  test.setTimeout(12 * 60_000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto("/");
  const enter = page.getByRole("button", { name: "散策をはじめる" });
  await expect(enter).toBeEnabled({ timeout: 120_000 });
  await expect(page.locator(".card")).toHaveCount(rooms.length);
  const requests: string[] = [];
  page.on("request", (req) => requests.push(req.url()));
  await context.setOffline(true);
  for (const [from, to] of [
    ["vector", "nevermore"],
    ["nordholm", "kushpat"],
    ["kushpat", "lusus"],
    ["grove", "hebron"],
    ["maui", "tau"],
    ["tau", "tienshan"],
    ["tienshan", "pacem"],
    ["pacem", "barnard"],
    ["barnard", "atelier"],
    ["atelier", "septem"],
    ["septem", "vector"],
  ]) {
    const origin = rooms.find((r) => r.id === from)!,
      destination = rooms.find((r) => r.id === to)!;
    await test.step(
      origin.en + " → " + destination.en + " → " + origin.en,
      async () => {
        // The press studio and dining hall share a planet. Select by room, and
        // avoid moving the mouse while pointer lock is being acquired.
        const card = page
          .locator(".card")
          .filter({ has: page.getByText(origin.room, { exact: true }) });
        await card.press("Enter");
        await enter.press("Enter");
        const location = page.locator(".location small");
        await expect(location).toHaveText(origin.room);
        await page.keyboard.down("ShiftLeft");
        await page.keyboard.down("w");
        await expect(location).toHaveText(destination.room, { timeout: 65000 });
        await page.keyboard.up("w");
        await page.keyboard.down("s");
        await expect(location).toHaveText(origin.room, { timeout: 45000 });
        await page.keyboard.up("s");
        await page.keyboard.up("ShiftLeft");
        await page.keyboard.press("Escape");
        await expect(
          page.getByRole("button", { name: "散策を再開" }),
        ).toBeVisible();
        expect(requests).toEqual([]);
        expect(errors).toEqual([]);
      },
    );
  }
});
