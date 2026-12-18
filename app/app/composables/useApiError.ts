import { errorKey } from '#shared/utils/session'

/** Turns a failed API call into a translated, user facing message based on the error `code`. */
export function useApiError() {
  const { t, te } = useI18n()
  const user = useState('auth-user')

  return (error: unknown): string => {
    const code = (error as { data?: { data?: { code?: string } } })?.data?.data?.code
    // An expired session: the next page leads to the login.
    if (code === 'unauthenticated' && import.meta.client) {
      user.value = null
      void navigateTo('/login')
    }
    // A database outage, a call without any answer and every known code have their own text (D-02, D-14).
    return t(errorKey(error, key => te(key)), { min: 8 })
  }
}
