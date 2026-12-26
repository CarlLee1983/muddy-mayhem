import { test, expect } from '@playwright/test'
test('六人手機直向，取消選擇與拖曳出牌', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.addInitScript(() => {
    Math.random = () => 0
  })
  await page.goto('/')
  const press = (name: string) =>
    page.getByRole('button', { name, exact: true }).click({ timeout: 4500 })
  await press('開始遊戲')
  for (let i = 0; i < 4; i++) await press('加入玩家')
  await press('開始對局')
  await press('查看手牌')
  const hand = page.getByTestId('hand')
  await expect(hand.locator('button')).toHaveCount(4)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  )
  const first = hand.getByText('泥巴浴', { exact: true }).locator('..')
  await first.click()
  await press('取消')
  await expect(page.getByText('確認出牌')).toBeDisabled()
  await first.click()
  await page.locator('.legal').first().click({ timeout: 3500 })
  await expect(page.getByText('確認出牌')).toBeEnabled()
  await press('取消')
  await first.dragTo(page.locator('.own .target').first(), { steps: 12 })
  await expect(page.getByText('查看手牌')).toBeVisible({ timeout: 3500 })
})
test('卡牌圖鑑可放大代表卡', async ({ page }) => {
  await page.goto('/')
  await page.getByText('卡牌圖鑑').click()
  await page.getByText('彈跳護盾', { exact: true }).click()
  await expect(
    page.getByRole('dialog').getByText('彈跳護盾', { exact: true }),
  ).toBeVisible({ timeout: 2000 })
})
test('單人模式等待電腦行動後可回到玩家', async ({ page }) => {
  await page.goto('/')
  const press = (name: string) =>
    page.getByRole('button', { name, exact: true }).click({ timeout: 6000 })
  await press('開始遊戲')
  await press('單人遊玩')
  await press('公開')
  await press('開始對局')
  await press('換牌')
  await page.getByTestId('hand').locator('button').first().click()
  await press('確認換牌')
  await expect(page.getByText('換牌', { exact: true })).toBeVisible({
    timeout: 7000,
  })
  await press('對局紀錄')
  await expect(page.locator('.logs')).toContainText('花花')
})
test('平板混合對戰經過電腦與兩位真人，結束前可取消', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto('/')
  const press = (name: string) =>
    page.getByRole('button', { name, exact: true }).click({ timeout: 7000 })
  await press('開始遊戲')
  await press('混合對戰')
  await press('開始對局')
  for (let i = 0; i < 3; i++) {
    await press('查看手牌')
    await press('換牌')
    await page.getByTestId('hand').locator('button').first().click()
    await press('確認換牌')
  }
  await press('查看手牌')
  await press('對局紀錄')
  for (const name of ['粉粉', '花花', '奶油'])
    await expect(page.locator('.logs')).toContainText(name)
  await press('繼續對局')
  await press('查看手牌')
  await press('暫停')
  await press('結束對局')
  await press('繼續對局')
  await press('查看手牌')
  await press('暫停')
  await press('結束對局')
  await press('確定')
  await expect(page.getByText('建立對局')).toBeVisible()
})
