import asyncio
from playwright.async_api import async_playwright


async def run():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(record_video_dir="videos/")
        page = await context.new_page()

        # Step 1: Go to frontend URL
        await page.goto("http://localhost:3000/")
        await page.wait_for_timeout(2000)

        # Click the Sign In button
        await page.get_by_role("button", name="Log in with Keycloak").click()
        await page.wait_for_timeout(2000)

        # Fill login form
        # We know from the video the fields are testadmin and admin
        await page.locator("#username").fill("testadmin")
        await page.locator("#password").fill("admin")
        await page.get_by_role("button", name="Sign In").click()

        await page.wait_for_timeout(5000)

        # After login, check if update account info shows up, we already gave the user info so it shouldn't show up!
        # Wait for either Catalog Name input or error
        await page.screenshot(path="post_login.png")

        await context.close()
        await browser.close()


asyncio.run(run())
