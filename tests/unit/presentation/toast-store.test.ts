import { describe, expect, it, vi } from 'vitest'
import {
  lifetimeOf,
  SUCCESS_TOAST_MS,
  TOAST_LIMIT,
  ToastStore,
} from '@/presentation/feedback/toast-store'

const messagesOf = (store: ToastStore) => store.snapshot().toasts.map(({ message }) => message)

describe('ToastStore', () => {
  it('queues each message with its tone, oldest first', () => {
    const store = new ToastStore()

    store.show('success', 'Enregistré.')
    store.show('error', 'Refusé.')

    expect(store.snapshot().toasts).toMatchObject([
      { tone: 'success', message: 'Enregistré.' },
      { tone: 'error', message: 'Refusé.' },
    ])
  })

  it(`keeps only the ${TOAST_LIMIT} newest messages`, () => {
    const store = new ToastStore()

    for (const n of [1, 2, 3, 4]) store.show('success', `Message ${n}`)

    expect(messagesOf(store)).toEqual(['Message 2', 'Message 3', 'Message 4'])
  })

  it('removes a closed message and leaves the others', () => {
    const store = new ToastStore()
    store.show('success', 'Premier')
    store.show('success', 'Second')

    store.dismiss(store.snapshot().toasts[0]!.id)

    expect(messagesOf(store)).toEqual(['Second'])
  })

  it('tells its listeners of every change, until they leave', () => {
    const store = new ToastStore()
    const listener = vi.fn()
    const leave = store.subscribe(listener)

    store.show('success', 'Un')
    leave()
    store.show('success', 'Deux')

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('hands the toasts to the newest region, then back when it leaves', () => {
    const store = new ToastStore()
    store.claimHost('page')
    const releaseModal = store.claimHost('modal')
    const whileModalOpen = store.snapshot().host

    releaseModal()

    expect([whileModalOpen, store.snapshot().host]).toEqual(['modal', 'page'])
  })

  it('has no region once every one has left', () => {
    const store = new ToastStore()
    const release = store.claimHost('page')

    release()

    expect(store.snapshot().host).toBeNull()
  })
})

describe('lifetimeOf', () => {
  it('lets a success fade on its own, but keeps an error until it is closed', () => {
    expect([lifetimeOf('success'), lifetimeOf('error')]).toEqual([SUCCESS_TOAST_MS, null])
  })
})
