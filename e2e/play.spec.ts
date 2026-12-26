import { test, expect } from '@playwright/test'
test('同機換牌後遮住下一手，暫停可返回', async ({ page }) => {
  await page.goto('/')
  const press = (name: string) =>
    page.getByRole('button', { name, exact: true }).click({ timeout: 6000 })
  await press('開始遊戲')
  await press('開始對局')
  const hand = page.getByTestId('hand')
  await expect(hand).toHaveCount(0)
  await press('查看手牌')
  await expect(hand.locator('button')).toHaveCount(4)
  await press('換牌')
  await hand.locator('button').first().click()
  await press('確認換牌')
  await expect(hand).toHaveCount(0)
  await press('查看手牌')
  await expect(
    page.getByRole('button', { name: '查看上一張牌' }),
  ).toBeDisabled()
  await press('暫停')
  await expect(hand).toHaveCount(0)
  await press('繼續對局')
})
test('公開模式連續換牌到第十五輪並重玩', async ({ page }) => {
  test.setTimeout(60000)
  await page.goto('/')
  const press = (name: string) =>
    page.getByRole('button', { name, exact: true }).click({ timeout: 3500 })
  await press('設定')
  await press('快速')
  await press('回主選單')
  await press('開始遊戲')
  await press('公開')
  await press('開始對局')
  const hand = page.getByTestId('hand')
  for (let i = 0; i < 34; i++) {
    await hand.or(page.getByText('再玩一局', { exact: true })).waitFor()
    if (!(await hand.count())) break
    const discard = await page.getByText('確認棄牌', { exact: true }).count()
    if (!discard) await press('換牌')
    await hand.locator('button').first().click()
    await press(discard ? '確認棄牌' : '確認換牌')
  }
  await expect(page.getByRole('region', { name: '個人統計' })).toContainText(
    '泥巴大王',
  )
  await expect(page.getByRole('region', { name: '個人統計' })).toContainText(
    '出牌 0',
  )
  await expect(page.getByRole('heading')).toContainText('共同獲勝')
  await press('再玩一局')
  await expect(page.getByText('第 1 輪', { exact: true })).toBeVisible()
})
