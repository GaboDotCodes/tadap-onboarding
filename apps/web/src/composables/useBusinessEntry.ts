import { BusinessInput } from '@tadap/schemas'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCreateResearchMutation } from '../queries/research.ts'
import { useAnalytics } from './useAnalytics.ts'

/** Landing logic: the Lead types their Business and starts a Research. */
export function useBusinessEntry() {
  const analytics = useAnalytics()
  const router = useRouter()
  const createResearch = useCreateResearchMutation()

  const business = ref('')
  const invalid = ref(false)

  onMounted(() => analytics.capture('landing_viewed'))

  async function submit() {
    const parsed = BusinessInput.safeParse(business.value)
    invalid.value = !parsed.success
    if (!parsed.success) return

    analytics.capture('business_submitted')
    const { researchId } = await createResearch.mutateAsync({ business: parsed.data })
    await router.push({ name: 'research', params: { researchId } })
  }

  const errorMessage = computed(() => {
    if (invalid.value) return 'Escribe la web o el usuario de tu negocio.'
    if (createResearch.isError.value) return 'No pudimos empezar la investigación. Intenta de nuevo.'
    return undefined
  })

  return {
    business,
    submit: () => submit().catch(() => {}),
    isSubmitting: createResearch.isPending,
    errorMessage,
  }
}
