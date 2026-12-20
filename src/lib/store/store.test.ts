import { describe, expect, it, vi } from 'vitest'
import { createMemoryAdapter } from './adapters/memory'
import { createStore, mergeLogs, mergeRecords } from './store'
import type { StoredRecord } from './types'

const fresh = () => {
  const adapter = createMemoryAdapter()
  return { adapter, store: createStore(adapter) }
}

describe('records', () => {
  it('sets, gets, lists and deletes with tombstones', () => {
    const { store } = fresh()
    store.set('toeic/quiz', 'a:set1/q1', { ok: true })
    store.set('toeic/quiz', 'a:set1/q2', { ok: false })
    store.set('toeic/quiz', 'other', 1)
    expect(store.get('toeic/quiz', 'a:set1/q1')).toEqual({ ok: true })
    expect(store.list('toeic/quiz', 'a:').map(([k]) => k)).toEqual(['a:set1/q1', 'a:set1/q2'])
    store.delete('toeic/quiz', 'a:set1/q1')
    expect(store.get('toeic/quiz', 'a:set1/q1')).toBeUndefined()
    expect(store.list('toeic/quiz', 'a:')).toHaveLength(1)
  })

  it('persists through the adapter after flush and reloads in a new store', () => {
    const { adapter, store } = fresh()
    store.set('app/ui', 'theme', 'dark')
    store.flush()
    const again = createStore(adapter)
    expect(again.get('app/ui', 'theme')).toBe('dark')
  })

  it('debounces writes', () => {
    vi.useFakeTimers()
    const { adapter, store } = fresh()
    store.set('app/ui', 'a', 1)
    expect(adapter.readNamespace('app/ui')).toBeNull()
    vi.advanceTimersByTime(150)
    expect(adapter.readNamespace('app/ui')?.records.a.v).toBe(1)
    vi.useRealTimers()
  })

  it('notifies subscribers once per batch and bumps the version', () => {
    const { store } = fresh()
    const fn = vi.fn()
    store.subscribe('toeic/plan', fn)
    const v0 = store.version('toeic/plan')
    store.batch(() => {
      store.set('toeic/plan', 'a', 1)
      store.set('toeic/plan', 'b', 2)
    })
    expect(fn).toHaveBeenCalledTimes(1)
    expect(store.version('toeic/plan')).toBeGreaterThan(v0)
  })
})

describe('logs', () => {
  it('appends with id, time and device, and reads back in order', () => {
    const { adapter, store } = fresh()
    store.append('toeic/flashcards', 'log', { card: 'd/a', rating: 3 })
    store.append('toeic/flashcards', 'log', { card: 'd/b', rating: 1 })
    store.flush()
    const log = createStore(adapter).readLog<{ card: string }>('toeic/flashcards', 'log')
    expect(log.map((e) => e.entry.card)).toEqual(['d/a', 'd/b'])
    expect(log[0].id).not.toBe(log[1].id)
    expect(log[0].device).toBe(store.deviceId())
  })
})

describe('migrations', () => {
  it('upgrades old data once and keeps a backup', () => {
    const adapter = createMemoryAdapter()
    adapter.writeNamespace('toeic/quiz', { schema: 1, records: { x: { v: 5, u: '2026-01-01T00:00:00.000Z' } } })
    const store = createStore(adapter)
    store.register('quiz', {
      schema: 2,
      migrations: { 1: (r) => Object.fromEntries(Object.entries(r).map(([k, rec]) => [k, { ...rec, v: { n: rec.v } }])) },
    })
    expect(store.get('toeic/quiz', 'x')).toEqual({ n: 5 })
    store.flush()
    expect(adapter.readNamespace('toeic/quiz')?.schema).toBe(2)
    expect(Object.keys(adapter.dump().backups as object)).toContain('toeic/quiz:1')
  })
})

describe('merge rules', () => {
  const rec = (v: unknown, u: string): StoredRecord => ({ v, u })
  it('per record, the newer update wins', () => {
    const m = mergeRecords({ a: rec(1, '2026-01-02'), b: rec(1, '2026-01-01') }, { a: rec(2, '2026-01-01'), b: rec(2, '2026-01-03'), c: rec(3, '2026-01-01') })
    expect(m.records.a.v).toBe(1)
    expect(m.records.b.v).toBe(2)
    expect(m.records.c.v).toBe(3)
    expect(m.written).toBe(2)
    expect(m.kept).toBe(1)
  })
  it('logs are unioned by id and sorted by time', () => {
    const e = (id: string, at: string) => ({ id, at, device: 'x', entry: null })
    const m = mergeLogs([e('1', '2026-01-01'), e('2', '2026-01-03')], [e('2', '2026-01-03'), e('3', '2026-01-02')])
    expect(m.entries.map((x) => x.id)).toEqual(['1', '3', '2'])
    expect(m.added).toBe(1)
  })
})

describe('export / import', () => {
  it('round-trips records and logs, merge keeps newer local records', () => {
    const a = fresh().store
    a.set('toeic/quiz', 'k', 'from-a')
    a.append('toeic/flashcards', 'log', { n: 1 })
    const file = a.export()
    expect(file.app).toBe('study-hub')
    expect(file.namespaces['app/device']).toBeUndefined()

    const b = fresh().store
    b.append('toeic/flashcards', 'log', { n: 2 })
    const report = b.import(file, 'merge')
    expect(b.get('toeic/quiz', 'k')).toBe('from-a')
    expect(b.readLog('toeic/flashcards', 'log')).toHaveLength(2)
    expect(report.logEntriesAdded).toBe(1)

    b.set('toeic/quiz', 'k', 'newer-in-b')
    b.import(file, 'merge')
    expect(b.get('toeic/quiz', 'k')).toBe('newer-in-b')

    b.import(file, 'replace')
    expect(b.get('toeic/quiz', 'k')).toBe('from-a')
    expect(b.readLog('toeic/flashcards', 'log')).toHaveLength(1)
  })

  it('reset removes namespaces under a prefix only', () => {
    const { store } = fresh()
    store.set('toeic/quiz', 'k', 1)
    store.set('app/ui', 'theme', 'dark')
    store.reset('toeic/')
    expect(store.get('toeic/quiz', 'k')).toBeUndefined()
    expect(store.get('app/ui', 'theme')).toBe('dark')
  })
})
