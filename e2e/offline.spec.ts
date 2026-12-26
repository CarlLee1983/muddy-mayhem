import { expect, test, type Page } from '@playwright/test'

function press(page: Page, name: string) {
  return page
    .getByRole('button', { name, exact: true })
    .click({ timeout: 5000 })
}

test('關閉分頁後可斷網續玩，公開模式也要先交接，再玩到結算', async ({
  page,
  context,
}) => {
  test.setTimeout(90000)
  await page.goto('/')
  await press(page, '設定')
  await press(page, '快速')
  await press(page, '回主選單')
  await press(page, '開始遊戲')
  await press(page, '公開')
  await press(page, '開始對局')
  const hand = page.getByTestId('hand')
  await press(page, '換牌')
  await hand.locator('button').first().click()
  await press(page, '確認換牌')
  await expect(hand.locator('button')).toHaveCount(4)
  await expect(page.getByTestId('saved')).toBeVisible()
  const cards = await hand.locator('button').allTextContents()
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.close()
  await context.setOffline(true)

  const offline = await context.newPage()
  await offline.goto('/')
  await press(offline, '繼續遊戲')
  const restored = offline.getByTestId('hand')
  await expect(offline.getByText('查看手牌', { exact: true })).toBeVisible()
  await expect(restored).toHaveCount(0)
  await press(offline, '查看手牌')
  await expect(restored.locator('button')).toHaveText(cards)
  const replay = offline.getByRole('button', { name: '再玩一局', exact: true })
  for (let i = 0; i < 34; i++) {
    await restored.or(replay).waitFor()
    if (await replay.isVisible()) break
    const discard = await offline
      .getByText('確認棄牌', { exact: true })
      .isVisible()
    if (!discard) await press(offline, '換牌')
    await restored.locator('button').first().click()
    await press(offline, discard ? '確認棄牌' : '確認換牌')
  }
  await expect(replay).toBeVisible()
  await offline.reload()
  await expect(
    offline.getByRole('button', { name: '開始遊戲', exact: true }),
  ).toBeVisible()
  await expect(
    offline.getByRole('button', { name: '繼續遊戲', exact: true }),
  ).toHaveCount(0)
})

test('隱藏模式重整後遮住本人的手牌，換牌後繼續遮住下一手', async ({ page }) => {
  await page.goto('/')
  await press(page, '開始遊戲')
  await press(page, '開始對局')
  await press(page, '查看手牌')
  const hand = page.getByTestId('hand')
  await expect(hand.locator('button')).toHaveCount(4)
  const cards = await hand.locator('button').allTextContents()
  await expect(page.getByTestId('saved')).toBeVisible()
  await page.reload()
  await press(page, '繼續遊戲')
  const handoff = page.getByText('查看手牌', { exact: true })
  await expect(handoff).toBeVisible()
  await expect(hand).toHaveCount(0)
  await press(page, '查看手牌')
  await expect(hand.locator('button')).toHaveText(cards)
  await press(page, '換牌')
  await hand.locator('button').first().click()
  await press(page, '確認換牌')
  await expect(handoff).toBeVisible()
  await expect(hand).toHaveCount(0)
})

test('離線提示、音量偏好及取消覆蓋既有進度', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByText('可離線遊玩', { exact: true })).toBeVisible({
    timeout: 15000,
  })
  await press(page, '設定')
  await press(page, '音效靜音')
  await press(page, '回主選單')
  await press(page, '開始遊戲')
  await press(page, '開始對局')
  await expect(page.getByTestId('saved')).toBeVisible()
  await page.reload()
  await press(page, '設定')
  await expect(page.getByRole('button', { name: '音效靜音' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await expect(page.getByRole('button', { name: '音樂靜音' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await press(page, '回主選單')
  await press(page, '開始遊戲')
  await press(page, '開始對局')
  await press(page, '取消')
  await press(page, '回主選單')
  await press(page, '繼續遊戲')
  await expect(page.getByTestId('hand')).toHaveCount(0)
  await press(page, '查看手牌')
  await expect(page.getByTestId('hand').locator('button')).toHaveCount(4)
})
