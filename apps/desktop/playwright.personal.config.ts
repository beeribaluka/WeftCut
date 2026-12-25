// The end-to-end specs of this personal build (e2e/personal). They live apart
// from e2e/electron so the upstream suite, and its split across CI runners,
// stay as upstream ships them. Run: npx playwright test -c playwright.personal.config.ts
import { defineConfig } from '@playwright/test'
import base from './playwright.config'

export default defineConfig({ ...base, testDir: 'e2e/personal', testMatch: '**/*.spec.ts' })
