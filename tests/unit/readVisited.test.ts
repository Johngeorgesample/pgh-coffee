// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest'
import { readVisited } from '@/app/utils/adventVisited'

afterEach(() => localStorage.clear())

test.each(['not json', '{}', 'null'])('falls back to no visits when storage holds %j', (stored) => {
  localStorage.setItem('advent:visited', stored)
  expect(readVisited()).toEqual([])
})
