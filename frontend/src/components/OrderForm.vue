<script setup>
import { ref } from 'vue';
import { useOrderStore } from '../stores/orderStore';

const store = useOrderStore();
const dialog = ref(null); // the <dialog> element

const productName = ref('');
const quantity = ref(1);
const dueDate = ref('');
const errors = ref([]);
const saving = ref(false);

// The parent (App.vue) calls this to show the popup.
function open() {
  productName.value = '';
  quantity.value = 1;
  dueDate.value = '';
  errors.value = [];
  dialog.value.showModal();
}
defineExpose({ open });

// Browsers let you type e, +, - and . in a number box. Quantity is a whole
// number, so we stop those keys before they appear.
function blockNonDigits(event) {
  if (['e', 'E', '+', '-', '.', ','].includes(event.key)) {
    event.preventDefault();
  }
}

// Same idea for pasting: only allow digits.
function blockBadPaste(event) {
  const text = event.clipboardData.getData('text');
  if (!/^\d+$/.test(text)) {
    event.preventDefault();
  }
}

async function save() {
  saving.value = true;
  errors.value = [];
  try {
    await store.addOrder({
      productName: productName.value,
      quantity: Number(quantity.value),
      dueDate: dueDate.value,
    });
    dialog.value.close();
  } catch (error) {
    errors.value = error.errors.length ? error.errors : [error.message];
  }
  saving.value = false;
}
</script>

<template>
  <dialog ref="dialog" aria-labelledby="form-title">
    <form @submit.prevent="save">
      <h2 id="form-title">New production order</h2>

      <div v-if="errors.length" class="form-errors" role="alert">
        <p v-for="message in errors" :key="message">{{ message }}</p>
      </div>

      <label for="productName">Product name</label>
      <input id="productName" v-model="productName" required maxlength="100" />

      <label for="quantity">Quantity</label>
      <input
        id="quantity"
        v-model="quantity"
        type="number"
        inputmode="numeric"
        min="1"
        step="1"
        required
        @keydown="blockNonDigits"
        @paste="blockBadPaste"
      />

      <label for="dueDate">Due date</label>
      <input id="dueDate" v-model="dueDate" type="date" required />

      <div class="form-actions">
        <button type="button" class="btn" @click="dialog.close()">Cancel</button>
        <button type="submit" class="btn btn-primary" :disabled="saving">
          {{ saving ? 'Saving...' : 'Create order' }}
        </button>
      </div>
    </form>
  </dialog>
</template>
