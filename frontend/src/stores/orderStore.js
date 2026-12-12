import { defineStore } from 'pinia';

// Small helper around fetch. If the server says no, we throw an Error
// that carries the server's message (and the list of form errors, if any).
async function callApi(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.message || 'Something went wrong.');
    error.errors = data.errors || [];
    throw error;
  }
  return data;
}

export const useOrderStore = defineStore('orders', {
  state: () => ({
    orders: [],
    loading: false,
    error: '',
  }),

  actions: {
    async loadOrders() {
      this.loading = true;
      this.error = '';
      try {
        this.orders = await callApi('/api/orders');
      } catch {
        this.error = 'Could not load orders. Is the backend running?';
      }
      this.loading = false;
    },

    // The form catches errors from this one, so it can show them next to the fields.
    async addOrder(order) {
      const created = await callApi('/api/orders', {
        method: 'POST',
        body: JSON.stringify(order),
      });
      this.orders.unshift(created); // put the new order at the top
    },

    async changeStatus(id, status) {
      this.error = '';
      try {
        const updated = await callApi(`/api/orders/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        });
        const index = this.orders.findIndex((order) => order.id === id);
        this.orders[index] = updated;
      } catch (error) {
        this.error = error.message;
      }
    },
  },
});
