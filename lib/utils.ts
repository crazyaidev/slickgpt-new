import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const inDollars = (amount: number) => amount.toLocaleString("en-US", { style: "currency", currency: "USD" })

/** Saves a text as a file on the person's own device. */
export function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }))
  Object.assign(document.createElement("a"), { href: url, download: name }).click()
  URL.revokeObjectURL(url)
}

/** Waits for something, but not longer than this. Then there is no result. */
export const atMost = <T>(milliseconds: number, work: Promise<T>) =>
  Promise.race([work, new Promise<undefined>((resolve) => setTimeout(resolve, milliseconds))])

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
