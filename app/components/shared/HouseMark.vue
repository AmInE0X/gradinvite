<script setup lang="ts">
// Soft-shouldered house silhouette, drawn after the TecHouse mark.
// Decorative unless a title is passed. `outline` draws a hairline instead of a fill.
withDefaults(defineProps<{ title?: string; outline?: boolean }>(), { title: undefined, outline: false })
</script>

<template>
  <svg
    viewBox="0 0 100 100"
    :fill="outline ? 'none' : 'currentColor'"
    :stroke="outline ? 'currentColor' : 'none'"
    stroke-width="1"
    vector-effect="non-scaling-stroke"
    :role="title ? 'img' : undefined"
    :aria-label="title"
    :aria-hidden="title ? undefined : 'true'"
  >
    <path
      d="M50 5C54 5 58 6.6 62 10L87 31C91.5 34.8 94 39.5 94 45V70C94 82 88 88 77 88C66 88 59 84.5 50 84.5C41 84.5 34 88 23 88C12 88 6 82 6 70V45C6 39.5 8.5 34.8 13 31L38 10C42 6.6 46 5 50 5Z"
      :vector-effect="outline ? 'non-scaling-stroke' : undefined"
    />
  </svg>
</template>
