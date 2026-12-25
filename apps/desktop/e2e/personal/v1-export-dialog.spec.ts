// The export dialog's size and rate controls, in Hebrew, clicked as a person would.
import { test, expect } from '@playwright/test'
import { launchApp, newProject, tmpDir } from '../electron/helpers/driver'

test('export dialog offers the social sizes, custom size and any rate', async ({}, info) => {
  test.setTimeout(240_000)
  const { app, page } = await launchApp({ locale: 'he-IL' })
  try {
    await newProject(page, { parentFolder: tmpDir('weftcut-dialog-'), name: 'd', canvas: { width: 1080, height: 1920, fpsNum: 30, fpsDen: 1 } })
    await page.locator('.menu-trigger').nth(0).click()
    await page.locator('.app-menu-item').filter({ hasText: /^ייצוא/ }).first().click()
    await page.locator('.settings-panel').getByRole('button', { name: 'וידאו' }).or(page.getByRole('tab', { name: 'וידאו' })).first().click()
    const size = page.getByRole('combobox', { name: 'רזולוציה' })
    await size.click()
    await page.getByRole('option', { name: '1920×1080' }).click()
    await expect(page.getByRole('combobox', { name: 'צורה שונה' })).toBeVisible()
    const rate = page.getByRole('combobox', { name: /FPS|קצב/ }).first()
    await rate.click()
    await page.getByRole('option', { name: '60 fps' }).click()
    await page.screenshot({ path: info.outputPath('dialog-landscape.png') })
    await size.click()
    await page.getByRole('option', { name: 'גודל מותאם…' }).click()
    await expect(page.getByRole('textbox', { name: 'רוחב' }).or(page.getByRole('spinbutton', { name: 'רוחב' }))).toBeVisible()
    await page.screenshot({ path: info.outputPath('dialog-custom.png') })
  } finally {
    await app.close()
  }
})
