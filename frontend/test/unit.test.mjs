// Pure logic of the home page refactor. Run: node --test test/*.test.mjs
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { searchParamsFor } from '../src/features/catalog/catalogFilters.js'
import { pickGenres } from '../src/features/catalog/components/home/pickGenres.js'

const genre = (id, bookCount, children = []) => ({ id, name: `G${id}`, bookCount, children })

test('pickGenres: biggest roots first, capped at 8', () => {
  const tree = Array.from({ length: 10 }, (_, i) => genre(i, i))
  assert.deepEqual(pickGenres(tree).map((g) => g.id), [9, 8, 7, 6, 5, 4, 3, 2])
})

test('pickGenres: sub-genres only fill the gap after the roots', () => {
  const tree = [genre(1, 1, [genre(11, 50)]), genre(2, 5)]
  assert.deepEqual(pickGenres(tree).map((g) => g.id), [2, 1, 11])
})

test('pickGenres: empty tree, and the input is not reordered', () => {
  assert.deepEqual(pickGenres([]), [])
  const tree = [genre(1, 1), genre(2, 2)]
  pickGenres(tree)
  assert.deepEqual(tree.map((g) => g.id), [1, 2])
})

test('quick filter URLs are understood by the catalog', () => {
  const read = (query) => searchParamsFor(new URLSearchParams(query), 12)
  assert.equal(read('availability=AVAILABLE').availability, 'AVAILABLE')
  assert.equal(read('sort=createdAt,desc').sort, 'createdAt,desc')
  assert.deepEqual(read('genreId=7').genreId, [7])
})
