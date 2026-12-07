import { toast as sonner, type ExternalToast } from 'sonner'

type Message = Parameters<typeof sonner.error>[0]

/** An error stays long enough to read and to act on (10 seconds, paused while the pointer is on it). Others use 4. */
const ERROR_MS = 10_000

/** The app's toast: the same calls as sonner's, with the app's timing for errors. */
export const toast = Object.assign((...args: Parameters<typeof sonner>) => sonner(...args), {
  success: sonner.success,
  warning: sonner.warning,
  info: sonner.info,
  dismiss: sonner.dismiss,
  error: (message: Message, data?: ExternalToast) => sonner.error(message, { duration: ERROR_MS, ...data }),
})
