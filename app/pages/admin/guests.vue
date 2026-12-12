<script setup lang="ts">
import type { Guest, GuestListResponse } from '~/types/guest'

definePageMeta({ layout: 'admin' })

const { t } = useLocale()

// --- list state ------------------------------------------------------------
const search = ref('')
const rsvpFilter = ref<'' | Guest['rsvp_status']>('')
const invitationFilter = ref<'' | Guest['invitation_status']>('')
const page = ref(1)
const pageSize = 25

const items = ref<Guest[]>([])
const total = ref(0)
const loading = ref(false)
const loadError = ref(false)
const toast = ref('')

let searchTimer: ReturnType<typeof setTimeout> | undefined

async function load() {
  loading.value = true
  loadError.value = false
  try {
    const res = await $fetch<GuestListResponse>('/api/admin/guests', {
      query: {
        page: page.value,
        pageSize,
        q: search.value || undefined,
        rsvp: rsvpFilter.value || undefined,
        invitation: invitationFilter.value || undefined,
      },
    })
    items.value = res.items
    total.value = res.total
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

watch(search, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    page.value = 1
    load()
  }, 350)
})
watch([rsvpFilter, invitationFilter], () => {
  page.value = 1
  load()
})

onMounted(load)

const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))

// --- row actions ------------------------------------------------------------
const modalOpen = ref(false)
const editingGuest = ref<Guest | null>(null)

function openCreate() {
  editingGuest.value = null
  modalOpen.value = true
}
function openEdit(guest: Guest) {
  editingGuest.value = guest
  modalOpen.value = true
}
function onSaved() {
  modalOpen.value = false
  toast.value = t('guests.saved')
  load()
}

async function fetchInviteUrl(guest: Guest): Promise<string | null> {
  try {
    const res = await $fetch<{ inviteUrl: string }>(`/api/admin/guests/${guest.id}/link`)
    return res.inviteUrl
  } catch (err: unknown) {
    const status = (err as { statusCode?: number } | null)?.statusCode
    if (status === 409) {
      return regenerate(guest, { silent: true })
    }
    toast.value = t('guests.error')
    return null
  }
}

async function copyLink(guest: Guest) {
  const url = await fetchInviteUrl(guest)
  if (!url) return
  await navigator.clipboard.writeText(url)
  toast.value = t('guests.linkCopied')
}

async function shareWhatsApp(guest: Guest) {
  const url = await fetchInviteUrl(guest)
  if (!url) return
  const name = `${guest.first_name} ${guest.last_name}`.trim()
  const message = t('guests.whatsappMessage', { name, url })
  window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener')
}

async function markSent(guest: Guest) {
  try {
    await $fetch(`/api/admin/guests/${guest.id}`, {
      method: 'PATCH',
      body: { invitation_status: 'sent' },
    })
    load()
  } catch {
    toast.value = t('guests.error')
  }
}

async function regenerate(guest: Guest, opts: { silent?: boolean } = {}) {
  if (!opts.silent && !window.confirm(t('guests.regenerateConfirm'))) return null
  try {
    const res = await $fetch<{ inviteUrl: string }>(`/api/admin/guests/${guest.id}/regenerate-token`, {
      method: 'POST',
    })
    load()
    return res.inviteUrl
  } catch {
    if (!opts.silent) toast.value = t('guests.error')
    return null
  }
}

async function removeGuest(guest: Guest) {
  if (!window.confirm(t('guests.confirmDelete'))) return
  try {
    await $fetch(`/api/admin/guests/${guest.id}`, { method: 'DELETE' })
    load()
  } catch {
    toast.value = t('guests.error')
  }
}

const STATUS_KEYS = {
  rsvp: {
    pending: 'guests.rsvp.pending',
    confirmed: 'guests.rsvp.confirmed',
    declined: 'guests.rsvp.declined',
  },
  inv: {
    pending: 'guests.inv.pending',
    sent: 'guests.inv.sent',
    viewed: 'guests.inv.viewed',
  },
} as const

function statusLabel(kind: 'rsvp' | 'inv', value: Guest['rsvp_status'] | Guest['invitation_status']): string {
  const key = (STATUS_KEYS[kind] as Record<string, Parameters<typeof t>[0]>)[value] as Parameters<typeof t>[0]
  return t(key)
}
</script>

<template>
  <section>
    <div class="flex flex-wrap items-center gap-3">
      <h1 class="text-2xl font-semibold">{{ t('guests.title') }}</h1>
      <button
        class="ms-auto rounded-lg bg-lavender px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
        @click="openCreate"
      >
        + {{ t('guests.add') }}
      </button>
    </div>

    <div class="mt-4 flex flex-wrap items-center gap-3">
      <input
        v-model="search"
        type="search"
        :placeholder="t('guests.search')"
        class="w-64 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-sm outline-none focus:border-lavender"
      />
      <select
        v-model="rsvpFilter"
        :aria-label="t('guests.filter.rsvp')"
        class="rounded-lg border border-white/15 bg-royal-700 px-3 py-2 text-sm outline-none focus:border-lavender"
      >
        <option value="">{{ t('guests.filter.rsvp') }} — {{ t('guests.filter.all') }}</option>
        <option value="pending">{{ t('guests.rsvp.pending') }}</option>
        <option value="confirmed">{{ t('guests.rsvp.confirmed') }}</option>
        <option value="declined">{{ t('guests.rsvp.declined') }}</option>
      </select>
      <select
        v-model="invitationFilter"
        :aria-label="t('guests.filter.invitation')"
        class="rounded-lg border border-white/15 bg-royal-700 px-3 py-2 text-sm outline-none focus:border-lavender"
      >
        <option value="">{{ t('guests.filter.invitation') }} — {{ t('guests.filter.all') }}</option>
        <option value="pending">{{ t('guests.inv.pending') }}</option>
        <option value="sent">{{ t('guests.inv.sent') }}</option>
        <option value="viewed">{{ t('guests.inv.viewed') }}</option>
      </select>
      <button
        class="rounded-lg border border-white/15 px-3 py-2 text-sm text-mist transition-colors hover:bg-white/10"
        :disabled="loading"
        @click="load"
      >
        ↻
      </button>
    </div>

    <p v-if="toast" role="status" class="mt-3 text-sm text-lavender">{{ toast }}</p>
    <p v-if="loadError" role="alert" class="mt-3 text-sm text-red-300">{{ t('guests.error') }}</p>

    <div v-if="loading" class="mt-4 space-y-2" aria-busy="true">
      <div v-for="i in 5" :key="i" class="h-12 animate-pulse rounded-lg bg-white/5" />
    </div>

    <div v-else-if="items.length === 0" class="mt-10 text-center text-mist">
      {{ t('guests.empty') }}
    </div>

    <div v-else class="mt-4 overflow-x-auto rounded-xl border border-white/10">
      <table class="w-full min-w-[860px] text-sm">
        <thead class="bg-white/5 text-start text-mist">
          <tr>
            <th class="px-4 py-3 text-start">{{ t('guests.table.name') }}</th>
            <th class="px-4 py-3 text-start">{{ t('guests.table.phone') }}</th>
            <th class="px-4 py-3 text-start">{{ t('guests.table.rsvp') }}</th>
            <th class="px-4 py-3 text-start">{{ t('guests.table.invitation') }}</th>
            <th class="px-4 py-3 text-start">{{ t('guests.table.max') }}</th>
            <th class="px-4 py-3 text-start">{{ t('guests.table.actions') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="guest in items" :key="guest.id" class="border-t border-white/10">
            <td class="px-4 py-3">
              <span class="font-medium">{{ guest.first_name }} {{ guest.last_name }}</span>
              <span v-if="guest.email" class="block text-xs text-mist" dir="ltr">{{ guest.email }}</span>
            </td>
            <td class="px-4 py-3" dir="ltr">{{ guest.phone || '—' }}</td>
            <td class="px-4 py-3">{{ statusLabel('rsvp', guest.rsvp_status) }}</td>
            <td class="px-4 py-3">{{ statusLabel('inv', guest.invitation_status) }}</td>
            <td class="px-4 py-3">{{ guest.max_attendees }}</td>
            <td class="px-4 py-3">
              <div class="flex flex-wrap gap-1.5 text-xs">
                <button class="rounded-md border border-white/15 px-2 py-1 hover:bg-white/10" @click="copyLink(guest)">
                  {{ t('guests.actions.copyLink') }}
                </button>
                <button class="rounded-md border border-white/15 px-2 py-1 hover:bg-white/10" @click="shareWhatsApp(guest)">
                  {{ t('guests.actions.whatsapp') }}
                </button>
                <button
                  v-if="guest.invitation_status === 'pending'"
                  class="rounded-md border border-white/15 px-2 py-1 hover:bg-white/10"
                  @click="markSent(guest)"
                >
                  {{ t('guests.actions.markSent') }}
                </button>
                <button class="rounded-md border border-white/15 px-2 py-1 hover:bg-white/10" @click="regenerate(guest)">
                  {{ t('guests.actions.regenerate') }}
                </button>
                <button class="rounded-md border border-white/15 px-2 py-1 hover:bg-white/10" @click="openEdit(guest)">
                  {{ t('common.edit') }}
                </button>
                <button class="rounded-md border border-red-400/40 px-2 py-1 text-red-300 hover:bg-red-400/10" @click="removeGuest(guest)">
                  {{ t('common.delete') }}
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="pageCount > 1" class="mt-4 flex items-center justify-center gap-4 text-sm">
      <button
        class="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
        :disabled="page <= 1 || loading"
        @click="page--; load()"
      >
        {{ t('guests.prev') }}
      </button>
      <span class="text-mist">{{ page }} / {{ pageCount }}</span>
      <button
        class="rounded-lg border border-white/15 px-3 py-1.5 disabled:opacity-40"
        :disabled="page >= pageCount || loading"
        @click="page++; load()"
      >
        {{ t('guests.next') }}
      </button>
    </div>

    <GuestFormModal v-if="modalOpen" :guest="editingGuest" @close="modalOpen = false" @saved="onSaved" />
  </section>
</template>
