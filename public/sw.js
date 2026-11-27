// Shows push notifications. It handles no requests and caches nothing.
self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data.json()
  } catch {
    // A push with no readable body still has to show something.
  }
  event.waitUntil(self.registration.showNotification(data.title || 'PQ Platform', { body: data.body || '', tag: data.tag, icon: '/favicon.svg' }))
})

// The server's link is a page of the old website, so a click opens the notification list here.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    self.clients.openWindow('/notifications'),
  )
})
