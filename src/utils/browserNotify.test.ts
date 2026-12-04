import { describe, it, expect, vi, afterEach } from 'vitest'
import {
  notificationPermission,
  requestNotificationPermission,
  showNotification,
} from './browserNotify'

/** Installs a fake `Notification` global with the given permission. */
function mockNotification(permission: NotificationPermission, requestResult = permission) {
  const ctor = vi.fn() as unknown as typeof Notification & ReturnType<typeof vi.fn>
  Object.assign(ctor, {
    permission,
    requestPermission: vi.fn().mockResolvedValue(requestResult),
  })
  vi.stubGlobal('Notification', ctor)
  return ctor
}

function mockServiceWorker(registration: unknown) {
  vi.stubGlobal('navigator', {
    ...navigator,
    serviceWorker: { getRegistration: vi.fn().mockResolvedValue(registration) },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('notificationPermission', () => {
  it('is unsupported without the Notification API', () => {
    vi.stubGlobal('Notification', undefined)
    expect(notificationPermission()).toBe('unsupported')
  })

  it('reports the browser permission', () => {
    mockNotification('denied')
    expect(notificationPermission()).toBe('denied')
  })
})

describe('requestNotificationPermission', () => {
  it('is unsupported without the Notification API', async () => {
    vi.stubGlobal('Notification', undefined)
    expect(await requestNotificationPermission()).toBe('unsupported')
  })

  it('asks only while the permission is still default', async () => {
    const ctor = mockNotification('default', 'granted')
    expect(await requestNotificationPermission()).toBe('granted')
    expect(ctor.requestPermission).toHaveBeenCalledOnce()
  })

  it('does not ask again once decided', async () => {
    const ctor = mockNotification('denied')
    expect(await requestNotificationPermission()).toBe('denied')
    expect(ctor.requestPermission).not.toHaveBeenCalled()
  })
})

describe('showNotification', () => {
  it('uses the active service worker registration when available', async () => {
    const ctor = mockNotification('granted')
    const showSw = vi.fn().mockResolvedValue(undefined)
    mockServiceWorker({ active: {}, showNotification: showSw })
    await showNotification('Sunset in Helsinki', { body: 'x', tag: 't' })
    expect(showSw).toHaveBeenCalledWith('Sunset in Helsinki', {
      icon: '/icon-192.png',
      badge: '/icon-192.png',
      body: 'x',
      tag: 't',
    })
    expect(ctor).not.toHaveBeenCalled()
  })

  it('falls back to the page-level constructor without a service worker', async () => {
    const ctor = mockNotification('granted')
    mockServiceWorker(undefined)
    await showNotification('Sunrise', { body: 'y' })
    expect(ctor).toHaveBeenCalledWith('Sunrise', expect.objectContaining({ body: 'y' }))
  })

  it('does nothing without permission', async () => {
    const ctor = mockNotification('denied')
    mockServiceWorker(undefined)
    await showNotification('Sunrise', {})
    expect(ctor).not.toHaveBeenCalled()
  })
})
