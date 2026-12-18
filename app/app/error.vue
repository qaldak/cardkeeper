<script setup lang="ts">
import type { NuxtError } from '#app'
import { errorCode, errorKey } from '#shared/utils/session'

const props = defineProps<{ error: NuxtError }>()
const { t, te } = useI18n()
const route = useRoute()

// The text of the error code (spec user-interface → Error page); an unknown page has no code and keeps its own text.
const message = computed(() => !errorCode(props.error) && props.error.statusCode === 404
  ? t('errors.card_not_found')
  : t(errorKey(props.error, key => te(key)), { min: 8 }))

// A database outage passes by itself: trying the same page again is more useful than going back to the overview, which
// needs the database too (decision D-10 of add-chaos-tests).
const canRetry = computed(() => errorCode(props.error) === 'database_unavailable')

const goHome = () => clearError({ redirect: '/' })
const tryAgain = () => reloadNuxtApp({ path: route.fullPath, force: true })
</script>

<template>
  <UApp>
    <div class="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <p class="text-5xl font-semibold text-primary">
        {{ error.statusCode }}
      </p>
      <p class="text-muted">
        {{ message }}
      </p>
      <UButton v-if="canRetry" @click="tryAgain">
        {{ t('common.tryAgain') }}
      </UButton>
      <UButton v-else @click="goHome">
        {{ t('common.back') }}
      </UButton>
    </div>
  </UApp>
</template>
