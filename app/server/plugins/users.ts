// Creates the users of the USERS list that do not exist yet. The configuration has already been checked by the plugin
// 00.config.ts; a failure of the database here is only logged, so the app still starts and answers 503 until it is back.
export default defineNitroPlugin(async () => {
  const services = useServices()
  try {
    const created = await services.users.ensure(services.config.users)
    if (created.length > 0) {
      console.info(`Created users with the initial password: ${created.join(', ')}`)
    }
    if (await services.users.count() === 0) {
      console.warn('There is no user yet, so nobody can log in. Set USERS in the .env file (e.g. USERS=anna,max).')
    }
  }
  catch (error) {
    console.error('Could not create the users from USERS', error)
  }
})
