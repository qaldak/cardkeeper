import { checkConfigAtStartup } from '../lib/startup'

// The first plugin: Nitro runs the plugins in the order of their file names. It throws synchronously on a bad value, so
// the start ends before any other plugin or request uses the configuration (decision D-05 of the change add-chaos-tests).
export default defineNitroPlugin(() => {
  checkConfigAtStartup()
})
