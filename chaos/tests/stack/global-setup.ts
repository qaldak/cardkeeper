import { compose, docker, IMAGE } from '../../lib/docker'

// Builds the image of this checkout and starts the chaos stack (own project, env file and names, decision D-17), and
// removes it again with its volumes and its image after the run.
export async function setup() {
  await compose(['down', '-v', '--remove-orphans'])
  await compose(['up', '-d', '--build', '--wait', '--wait-timeout', '300'], { timeoutMs: 900_000 })
}

export async function teardown() {
  if (process.env.CHAOS_KEEP_STACK === '1') {
    return
  }
  await compose(['down', '-v', '--remove-orphans'])
  await docker(['image', 'rm', IMAGE])
}
