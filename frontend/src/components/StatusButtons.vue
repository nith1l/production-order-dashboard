<script setup>
import { computed } from 'vue';

const props = defineProps({ order: Object });
const emit = defineEmits(['change']);

const isCompleted = computed(() => props.order.status === 'Completed');

function toggleCompleted(event) {
  // Put the box back for now. Once the server agrees, the store updates and it flips itself.
  const wantsCompleted = event.target.checked;
  event.target.checked = isCompleted.value;
  // Ticking completes the order. Unticking reopens it as In Progress.
  emit('change', wantsCompleted ? 'Completed' : 'In Progress');
}
</script>

<template>
  <div class="status-cell">
    <div class="segmented" role="group" :aria-label="'Status for ' + order.orderId">
      <button
        type="button"
        class="seg seg-pending"
        :class="{ active: order.status === 'Pending' }"
        :aria-pressed="order.status === 'Pending'"
        :disabled="isCompleted"
        @click="emit('change', 'Pending')"
      >
        Pending
      </button>
      <button
        type="button"
        class="seg seg-progress"
        :class="{ active: order.status === 'In Progress' }"
        :aria-pressed="order.status === 'In Progress'"
        :disabled="isCompleted"
        @click="emit('change', 'In Progress')"
      >
        In Progress
      </button>
    </div>

    <label class="done">
      <input type="checkbox" :checked="isCompleted" @change="toggleCompleted" />
      Completed
    </label>
  </div>
</template>
