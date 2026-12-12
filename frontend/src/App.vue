<script setup>
import { onMounted, ref } from 'vue';
import { useOrderStore } from './stores/orderStore';
import StatusButtons from './components/StatusButtons.vue';
import OrderForm from './components/OrderForm.vue';

const store = useOrderStore();
const orderForm = ref(null);

// Load the orders as soon as the page opens
onMounted(() => store.loadOrders());

// "2026-12-20" -> "20 Dec 2026"
function formatDate(text) {
  return new Date(text + 'T00:00:00').toLocaleDateString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
</script>

<template>
  <main class="page">
    <header class="topbar">
      <div>
        <h1>Production Orders</h1>
        <p class="subtitle">Track and update manufacturing orders</p>
      </div>
      <button class="btn btn-primary" @click="orderForm.open()">+ Add new</button>
    </header>

    <p v-if="store.error" class="banner" role="alert">{{ store.error }}</p>
    <p v-if="store.loading">Loading orders...</p>

    <div v-else class="table-wrap">
      <table>
        <caption class="sr-only">Production orders</caption>
        <thead>
          <tr>
            <th scope="col">Order ID</th>
            <th scope="col">Product Name</th>
            <th scope="col">Quantity</th>
            <th scope="col">Status</th>
            <th scope="col">Due Date</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="order in store.orders" :key="order.id">
            <td>{{ order.orderId }}</td>
            <td>{{ order.productName }}</td>
            <td>{{ order.quantity }}</td>
            <td>
              <StatusButtons :order="order" @change="(status) => store.changeStatus(order.id, status)" />
            </td>
            <td>{{ formatDate(order.dueDate) }}</td>
          </tr>
          <tr v-if="store.orders.length === 0">
            <td colspan="5" class="empty">No production orders yet.</td>
          </tr>
        </tbody>
      </table>
    </div>

    <OrderForm ref="orderForm" />
  </main>
</template>
