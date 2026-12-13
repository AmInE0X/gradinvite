<script setup lang="ts">
import { Check, Circle, Clock, Eye, ImagePlus, Link as LinkIcon, MessageCircle, Pencil, QrCode, RefreshCw, RotateCcw, Search, Send, Trash2, X } from 'lucide-vue-next'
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
let toastTimer: ReturnType<typeof setTimeout> | undefined

watch(toast, (message) => {
  clearTimeout(toastTimer)
  if (message) toastTimer = setTimeout(() => (toast.value = ''), 4000)
})
onUnmounted(() => {
  clearTimeout(searchTimer)
  clearTimeout(toastTimer)
})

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

// --- guest QR code ------------------------------------------------------------
const qrGuestId = ref<string | null>(null)
const qrUrl = ref<string | null>(null)
const qrGuest = computed(() => items.value.find((g) => g.id === qrGuestId.value) ?? null)

async function openQr(guest: Guest) {
  qrGuestId.value = guest.id
  qrUrl.value = null
  qrUrl.value = await fetchInviteUrl(guest)
}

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

// --- guest invitation image ---------------------------------------------------
const imageGuestId = ref<string | null>(null)
const imageGuest = computed(() => items.value.find((g) => g.id === imageGuestId.value) ?? null)

function openImage(guest: Guest) {
  imageGuestId.value = guest.id
}
function onImageChanged(action: 'uploaded' | 'deleted') {
  toast.value = t(action === 'uploaded' ? 'guests.image.uploaded' : 'guests.image.deleted')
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

const RSVP_PILL = {
  confirmed: { icon: Check, class: 'bg-royal-500/10 text-royal-600' },
  declined: { icon: X, class: 'bg-rose-50 text-rose-700' },
  pending: { icon: Clock, class: 'bg-paper text-ink-soft' },
} as const

const INV_STATE = {
  pending: { icon: Circle, class: 'text-ink-soft' },
  sent: { icon: Send, class: 'text-royal-500' },
  viewed: { icon: Eye, class: 'text-royal-600 font-medium' },
} as const

function statusLabel(kind: 'rsvp' | 'inv', value: Guest['rsvp_status'] | Guest['invitation_status']): string {
  const key = (STATUS_KEYS[kind] as Record<string, Parameters<typeof t>[0]>)[value] as Parameters<typeof t>[0]
  return t(key)
}
</script>

<template>
  <section>
    <div class="flex flex-wrap items-center gap-3">
      <h1 class="text-2xl font-bold">{{ t('guests.title') }}</h1>
      <span v-if="!loadError" class="rounded-full bg-royal-500/10 px-2.5 py-0.5 text-sm font-semibold tabular-nums text-royal-600">{{ total }}</span>
      <button class="btn btn-primary ms-auto" @click="openCreate">+ {{ t('guests.add') }}</button>
    </div>

    <div class="mt-6 flex flex-wrap items-center gap-3">
      <div class="relative w-full sm:w-72">
        <Search class="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
        <input v-model="search" type="search" :placeholder="t('guests.search')" :aria-label="t('guests.search')" class="field ps-9" />
      </div>
      <select v-model="rsvpFilter" :aria-label="t('guests.filter.rsvp')" class="field w-auto">
        <option value="">{{ t('guests.filter.rsvp') }}: {{ t('guests.filter.all') }}</option>
        <option value="pending">{{ t('guests.rsvp.pending') }}</option>
        <option value="confirmed">{{ t('guests.rsvp.confirmed') }}</option>
        <option value="declined">{{ t('guests.rsvp.declined') }}</option>
      </select>
      <select v-model="invitationFilter" :aria-label="t('guests.filter.invitation')" class="field w-auto">
        <option value="">{{ t('guests.filter.invitation') }}: {{ t('guests.filter.all') }}</option>
        <option value="pending">{{ t('guests.inv.pending') }}</option>
        <option value="sent">{{ t('guests.inv.sent') }}</option>
        <option value="viewed">{{ t('guests.inv.viewed') }}</option>
      </select>
      <button class="btn btn-quiet px-2.5" :disabled="loading" :aria-label="t('dashboard.refresh')" :title="t('dashboard.refresh')" @click="load">
        <RefreshCw class="size-4" :class="{ 'animate-spin': loading }" aria-hidden="true" />
      </button>
    </div>

    <p v-if="loadError" role="alert" class="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{{ t('guests.error') }}</p>

    <div v-if="loading && items.length === 0" class="mt-5 space-y-2" aria-busy="true">
      <div v-for="i in 6" :key="i" class="h-14 animate-pulse rounded-xl bg-paper-line/70" />
    </div>

    <div v-else-if="items.length === 0" class="panel mt-5 p-12 text-center text-ink-soft">
      <SharedHouseMark class="mx-auto size-10 text-royal-500/25" />
      <p class="mt-3">{{ t('guests.empty') }}</p>
    </div>

    <div v-else class="panel mt-5 overflow-x-auto transition-opacity" :class="{ 'opacity-60': loading }">
      <table class="w-full min-w-[880px] text-sm">
        <thead>
          <tr class="border-b border-paper-line bg-paper/70 text-ink-soft">
            <th class="px-4 py-3 text-start font-medium">{{ t('guests.table.name') }}</th>
            <th class="px-4 py-3 text-start font-medium">{{ t('guests.table.phone') }}</th>
            <th class="px-4 py-3 text-start font-medium">{{ t('guests.table.rsvp') }}</th>
            <th class="px-4 py-3 text-start font-medium">{{ t('guests.table.invitation') }}</th>
            <th class="px-4 py-3 text-start font-medium">{{ t('guests.table.max') }}</th>
            <th class="px-4 py-3 text-start font-medium">{{ t('guests.table.actions') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="guest in items" :key="guest.id" class="border-b border-paper-line last:border-0 hover:bg-paper/50">
            <td class="px-4 py-3">
              <span class="font-semibold">{{ guest.first_name }} {{ guest.last_name }}</span>
              <span v-if="guest.email" class="block text-xs text-ink-soft" dir="ltr">{{ guest.email }}</span>
            </td>
            <td class="px-4 py-3 text-ink-soft" dir="ltr">{{ guest.phone || '—' }}</td>
            <td class="px-4 py-3">
              <span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold" :class="RSVP_PILL[guest.rsvp_status].class">
                <component :is="RSVP_PILL[guest.rsvp_status].icon" class="size-3.5" aria-hidden="true" />
                {{ statusLabel('rsvp', guest.rsvp_status) }}
              </span>
            </td>
            <td class="px-4 py-3">
              <span class="inline-flex items-center gap-1.5" :class="INV_STATE[guest.invitation_status].class">
                <component :is="INV_STATE[guest.invitation_status].icon" class="size-3.5" aria-hidden="true" />
                {{ statusLabel('inv', guest.invitation_status) }}
              </span>
            </td>
            <td class="px-4 py-3 tabular-nums">{{ guest.max_attendees }}</td>
            <td class="px-4 py-2">
              <div class="flex items-center gap-0.5">
                <button class="btn-icon" :title="t('guests.actions.copyLink')" :aria-label="t('guests.actions.copyLink')" @click="copyLink(guest)">
                  <LinkIcon class="size-4" aria-hidden="true" />
                </button>
                <button class="btn-icon" :title="t('guests.actions.whatsapp')" :aria-label="t('guests.actions.whatsapp')" @click="shareWhatsApp(guest)">
                  <MessageCircle class="size-4" aria-hidden="true" />
                </button>
                <button
                  v-if="guest.invitation_status === 'pending'"
                  class="btn-icon"
                  :title="t('guests.actions.markSent')"
                  :aria-label="t('guests.actions.markSent')"
                  @click="markSent(guest)"
                >
                  <Send class="size-4" aria-hidden="true" />
                </button>
                <span class="mx-1.5 h-5 w-px bg-paper-line" aria-hidden="true" />
                <button class="btn-icon" :title="t('guests.qr.title')" :aria-label="t('guests.qr.title')" @click="openQr(guest)">
                  <QrCode class="size-4" aria-hidden="true" />
                </button>
                <button class="btn-icon" :title="t('guests.image.title')" :aria-label="t('guests.image.title')" @click="openImage(guest)">
                  <ImagePlus class="size-4" aria-hidden="true" />
                </button>
                <button class="btn-icon" :title="t('guests.actions.regenerate')" :aria-label="t('guests.actions.regenerate')" @click="regenerate(guest)">
                  <RotateCcw class="size-4" aria-hidden="true" />
                </button>
                <button class="btn-icon" :title="t('common.edit')" :aria-label="t('common.edit')" @click="openEdit(guest)">
                  <Pencil class="size-4" aria-hidden="true" />
                </button>
                <button class="btn-icon btn-icon-danger" :title="t('common.delete')" :aria-label="t('common.delete')" @click="removeGuest(guest)">
                  <Trash2 class="size-4" aria-hidden="true" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="pageCount > 1" class="mt-5 flex items-center justify-center gap-4 text-sm">
      <button class="btn btn-quiet" :disabled="page <= 1 || loading" @click="page--; load()">{{ t('guests.prev') }}</button>
      <span class="tabular-nums text-ink-soft">{{ page }} / {{ pageCount }}</span>
      <button class="btn btn-quiet" :disabled="page >= pageCount || loading" @click="page++; load()">{{ t('guests.next') }}</button>
    </div>

    <!-- toast -->
    <Transition
      enter-active-class="transition duration-200"
      enter-from-class="translate-y-2 opacity-0"
      leave-active-class="transition duration-200"
      leave-to-class="opacity-0"
    >
      <p v-if="toast" role="status" class="fixed inset-x-0 bottom-6 z-40 mx-auto w-fit max-w-[90vw] rounded-full bg-royal-900 px-5 py-2.5 text-sm font-medium text-white shadow-xl">
        {{ toast }}
      </p>
    </Transition>

    <AdminGuestFormModal v-if="modalOpen" :guest="editingGuest" @close="modalOpen = false" @saved="onSaved" />
    <AdminGuestImageUploader v-if="imageGuest" :guest="imageGuest" @close="imageGuestId = null" @changed="onImageChanged" />
    <AdminGuestQrModal v-if="qrGuest" :guest="qrGuest" :url="qrUrl" @close="qrGuestId = null" />
  </section>
</template>
