import { test, expect } from '@playwright/test'
test('24 種牌和事件都有圖，稀有度和大圖可查看', async ({ page }) => {
  await page.goto('/')
  await page.getByText('卡牌圖鑑').click()
  const entries = page.locator('.entry')
  await expect(entries).toHaveCount(24)
  await expect(entries.locator('.art img')).toHaveCount(24)
  await entries
    .locator('.art img')
    .evaluateAll((images) =>
      Promise.all(images.map((i) => (i as HTMLImageElement).decode())),
    )
  expect(
    await entries
      .locator('.atlas img')
      .evaluateAll((images) =>
        images.every((img) => getComputedStyle(img).objectFit === 'fill'),
      ),
  ).toBe(true)
  await page.getByText('泥巴交換', { exact: true }).click()
  await expect(page.getByRole('dialog')).toContainText('傳說')
})
test('動態偏好、手牌放大和表情', async ({ page }) => {
  await page.goto('/')
  const click = (name: string) =>
    page.getByRole('button', { name, exact: true }).click({ timeout: 5000 })
  await click('設定')
  await click('減少動態')
  await click('回主選單')
  await click('開始遊戲')
  await click('公開')
  await click('開始對局')
  await expect(page.locator('.game')).toHaveClass(/reduced/)
  const card = page.getByTestId('hand').locator('button').first()
  await card.click()
  await click('放大卡牌')
  await expect(page.getByRole('dialog')).toBeVisible()
  await click('關閉')
  await click('表情')
  await click('慶祝')
  await expect(
    page.getByRole('status').filter({ hasText: '慶祝' }),
  ).toBeVisible()
})
