/** Notification permission, or `unsupported` where the API is missing (e.g. iOS Safari tabs). */
export type NotifyPermission = NotificationPermission | 'unsupported'

export function notificationPermission(): NotifyPermission {
  return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
}

/** Asks for permission (must run inside a user gesture, e.g. a checkbox change). */
export async function requestNotificationPermission(): Promise<NotifyPermission> {
  if (typeof Notification === 'undefined') return 'unsupported'
  if (Notification.permission !== 'default') return Notification.permission
  return Notification.requestPermission()
}

/**
 * Shows a notification through the service worker when one is active (required on Android
 * Chrome, and lets a click focus the app), else with the page-level constructor.
 */
export async function showNotification(title: string, options: NotificationOptions) {
  if (notificationPermission() !== 'granted') return
  const opts: NotificationOptions = { icon: '/icon-192.png', badge: '/icon-192.png', ...options }
  const registration = await navigator.serviceWorker?.getRegistration()
  if (registration?.active) {
    await registration.showNotification(title, opts)
    return
  }
  new Notification(title, opts)
}
