export type MaybeError<T extends Error = Error> = T | null

export type ErrorCallback<T extends Error = Error> = (
  error: MaybeError<T>,
) => void
