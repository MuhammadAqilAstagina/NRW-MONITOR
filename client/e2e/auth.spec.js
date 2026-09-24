import { test, expect } from "@playwright/test";

test.describe("Auth Flow E2E", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/login");
    await page.waitForLoadState("networkidle");
  });

  test("should show login page with form elements", async ({ page }) => {
    await expect(page).toHaveURL("/login");
    await expect(page.locator("h1")).toContainText("NRW Monitor");
    await expect(page.locator('input[type="text"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test("should show error for invalid credentials", async ({ page }) => {
    await page.fill('input[type="text"]', "wronguser");
    await page.fill('input[type="password"]', "wrongpass");
    await page.click('button[type="submit"]');

    await expect(page.locator('[role="alert"]')).toBeVisible({ timeout: 5000 });
  });

  test("should login and redirect to change-password (first login)", async ({ page }) => {
    await page.fill('input[type="text"]', "admin");
    await page.fill('input[type="password"]', "admin123");
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/\/change-password/, { timeout: 15000 });
  });

  test("should protect dashboard from unauthenticated access", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/, { timeout: 5000 });
  });

  test("should complete change-password flow and reach dashboard", async ({ page }) => {
    await page.fill('input[type="text"]', "admin");
    await page.fill('input[type="password"]', "admin123");
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/change-password/, { timeout: 15000 });

    const passwordInputs = page.locator('input[type="password"]');
    await passwordInputs.nth(0).fill("admin123");
    await passwordInputs.nth(1).fill("newpassword123");
    await passwordInputs.nth(2).fill("newpassword123");
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });

    await page.context().clearCookies();
    await page.evaluate(() => sessionStorage.clear());
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/, { timeout: 5000 });
  });

  test("root path should redirect to /view (public)", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/view/, { timeout: 5000 });
  });

  test("/view should be accessible without auth", async ({ page }) => {
    await page.goto("/view");
    await expect(page).toHaveURL("/view", { timeout: 5000 });
    await expect(page.locator("text=Status")).toBeVisible({ timeout: 5000 });
  });
});
