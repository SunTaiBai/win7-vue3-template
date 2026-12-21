/**
 * @file 项目基础测试入口。
 * @author SGJ
 */
import assert from 'node:assert/strict'
import test from 'node:test'

import { cn } from '@/core/utils/cn'
void test('class merge', () => {
  assert.equal(cn('text-body text-secondary', 'text-primary'), 'text-body text-primary')
})
import './theme'
import './themeEditor'
import './firstPaint'
import './rules'
import './storage'
import './dock'
import './iconLibrary.test'
import './iconCollection'
import './iconDetails'
import './iconAnalysis'
