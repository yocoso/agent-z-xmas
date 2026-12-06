export async function prepareOffline(report: (status: string) => void) {
  if (!import.meta.env.PROD) {
    report('Offline check needs a production build')
    return
  }
  if (!('serviceWorker' in navigator)) {
    report('Offline needs a secure connection')
    return
  }
  try {
    report('Preparing offline files…')
    const registration = await navigator.serviceWorker.register('./sw.js')
    let worker = registration.installing ?? registration.waiting ?? registration.active
    if (!worker) throw new Error('No offline worker')
    if (worker.state !== 'activated') {
      await new Promise<void>((resolve, reject) => {
        const check = () => {
          if (worker.state === 'activated' || worker.state === 'redundant') {
            worker.removeEventListener('statechange', check)
            if (worker.state === 'activated') resolve()
            else reject(new Error('Offline installation failed'))
          }
        }
        worker.addEventListener('statechange', check)
        check()
      })
    }
    const channel = new MessageChannel()
    const ready = await new Promise<boolean>((resolve, reject) => {
      const timeout = window.setTimeout(() => {
        channel.port1.close()
        reject(new Error('Offline status timed out'))
      }, 8000)
      channel.port1.onmessage = event => {
        window.clearTimeout(timeout)
        channel.port1.close()
        resolve(event.data === true)
      }
      worker.postMessage('CHECK_OFFLINE', [channel.port2])
    })
    report(ready ? 'Ready offline' : 'Offline files missing · retry online')
  } catch {
    report('Offline files unavailable · retry online')
  }
}
