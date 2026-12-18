import type { NuxtError } from '#app'
import type { SessionUserDto } from '#shared/types/api'

// Every page needs a login, and a user who still has the initial password can only reach the password change.
// The session is asked again on each navigation in the browser, so an expired session leads to the login page.
// When the session cannot be asked (the database is not reachable, no answer), the error page shows why; the user stays
// signed in.
export default defineNuxtRouteMiddleware(async (to, from) => {
  let user: SessionUserDto | null
  try {
    user = await useAuth().load(import.meta.client && !!from)
  }
  catch (error) {
    return abortNavigation(error as NuxtError)
  }

  if (!user) {
    return to.path === '/login' ? undefined : navigateTo({ path: '/login', query: to.path === '/' ? undefined : { next: to.fullPath } })
  }
  if (user.mustChangePassword) {
    return to.path === '/account' ? undefined : navigateTo('/account')
  }
  if (to.path === '/login') {
    return navigateTo('/')
  }
})
