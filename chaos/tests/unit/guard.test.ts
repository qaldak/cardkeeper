import { describe, expect, it } from 'vitest'
import { assertChaosProject, cleanEnv, composeArgs, ENV_FILE, PROJECT } from '../../lib/docker'

// The chaos tests must never touch an installation on the same host (decision D-17 of add-chaos-tests).
describe('guard of the chaos stack', () => {
  it('refuses every project other than the chaos project', () => {
    expect(PROJECT).toBe('cardkeeper-chaos')
    expect(() => assertChaosProject('cardkeeper')).toThrow(/cardkeeper-chaos/)
    expect(() => assertChaosProject('cardkeeper-test')).toThrow()
    expect(() => composeArgs(['down', '-v'], 'cardkeeper')).toThrow()
    expect(() => assertChaosProject(PROJECT)).not.toThrow()
  })

  it('always names the project, its own env file and the chaos overlay', () => {
    const args = composeArgs(['ps'])
    expect(args.slice(0, 5)).toEqual(['compose', '-p', 'cardkeeper-chaos', '--env-file', ENV_FILE])
    expect(ENV_FILE.endsWith('chaos/chaos.env')).toBe(true)
    expect(args.filter(arg => arg.endsWith('docker-compose.yml') || arg.endsWith('compose.chaos.yml'))).toHaveLength(2)
    expect(args.at(-1)).toBe('ps')
  })

  it('starts docker without the settings of the shell', () => {
    const env = cleanEnv({
      PATH: '/usr/bin',
      HOME: '/home/dev',
      DOCKER_HOST: 'unix:///run/user/1000/docker.sock',
      XDG_RUNTIME_DIR: '/run/user/1000',
      COMPOSE_FILE: 'docker-compose.yml:docker-compose.labels.yml',
      COMPOSE_PROJECT_NAME: 'cardkeeper',
      APP_PORT: '3000',
      APP_IMAGE: 'ghcr.io/qaldak/cardkeeper:latest',
      CONTAINER_PREFIX: 'cardkeeper',
      SESSION_SECRET: 'real-secret',
    })
    expect(env).toEqual({
      PATH: '/usr/bin',
      HOME: '/home/dev',
      DOCKER_HOST: 'unix:///run/user/1000/docker.sock',
      XDG_RUNTIME_DIR: '/run/user/1000',
    })
  })
})
