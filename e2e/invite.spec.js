const { test, expect } = require("@playwright/test");

test("mobile invite shares only the room and lets a second player join", async ({ browser, baseURL }) => {
  const phone = { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true };
  const owner = await browser.newPage(phone);
  const guest = await browser.newPage(phone);
  try {
    await owner.addInitScript(() => {
      Object.defineProperty(navigator, "share", { value: async ({ url }) => { window.shared = url; } });
      Object.defineProperty(navigator, "clipboard", { value: undefined });
    });
    const link = baseURL + "/?room=party-" + Date.now();
    await owner.goto(link + "&extra=ignore#private");
    await owner.locator("#player-name").fill("月亮");
    await owner.locator("#join-button").tap();
    await owner.locator("#invite-button").tap();
    await expect(owner.locator("#invite-qr")).toBeVisible();
    await owner.locator("#invite-qr").evaluate((img) => img.decode());
    await owner.locator("#copy-room-button").tap();
    expect(await owner.evaluate(() => window.getSelection().toString())).toBe(link);
    await owner.locator("#share-button").tap();
    expect(await owner.evaluate(() => window.shared)).toBe(link);
    await guest.goto(link);
    await guest.locator("#player-name").fill("星星");
    await guest.locator("#join-button").tap();
    await expect(guest.locator("#player-list")).toContainText("月亮");
    await owner.keyboard.press("Escape");
    await expect(owner.locator("#player-list")).toContainText("星星");
    await guest.getByRole("link", { name: "聊天" }).tap();
    await expect(guest.locator("#chat-message")).toBeInViewport();
    await guest.locator("#chat-message").fill("一起玩嗎？");
    await guest.locator("#chat-message").press("Enter");
    await expect(owner.locator("#chat-list")).toContainText("一起玩嗎？");
    await guest.getByRole("link", { name: "對局" }).tap();
    await expect(guest.locator("#ready-button")).toBeInViewport();
    await guest.locator("#ready-button").tap();
    await expect(owner.locator("#chat-list .chat-message")).toHaveCount(1);
  } finally {
    await owner.close();
    await guest.close();
  }
});
