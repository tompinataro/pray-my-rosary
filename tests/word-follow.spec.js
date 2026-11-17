import { test, expect } from "@playwright/test";
test("session follow uses active clip and clears underline on pause", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#rosary-open").click();
  await page.locator("#rosary-config-open").click();
  await page.getByRole("button", { name: "Begin prayer" }).click();
  await expect(page.locator("#session-follow")).toBeVisible();
  await expect(page.locator("#session-prayer-text span").first()).toBeVisible();
  await expect
    .poll(() => page.locator("#session-prayer-text .spoken-word").count())
    .toBe(1);
  await page.locator("#pause").click();
  await expect(page.locator("#session-prayer-text .spoken-word")).toHaveCount(
    0,
  );
  await page.locator("#play-stop").click();
  await expect(page.locator("#session-follow")).toBeHidden();
});

test("individual Bella follows seek, scrolls long prayer, and clears when closed", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const A = window.Audio;
    window.prayerAudio = [];
    window.Audio = function (...args) {
      const a = new A(...args);
      window.prayerAudio.push(a);
      return a;
    };
  });
  await page.goto("/");
  await page.locator("#rosary-open").click();
  await page.locator('#rosary-prayers [data-prayer="creed"]').click();
  await page.locator("#individual-play").click();
  await expect
    .poll(() => page.locator("#prayer-text .spoken-word").count())
    .toBe(1);
  await page.evaluate(() => {
    const a = window.prayerAudio[0];
    a.currentTime = 35;
  });
  await expect
    .poll(() => page.locator("#prayer-dialog").evaluate((e) => e.scrollTop))
    .toBeGreaterThan(0);
  await page.screenshot({
    path: "/tmp/rosary-alignment-20261117/rosary-follow.png",
  });
  await page.keyboard.press("Escape");
  await expect(page.locator("#prayer-text .spoken-word")).toHaveCount(0);
});
