<script setup lang="ts">
const heading = ref<HTMLElement | null>(null)

useSeoMeta({
  title: 'Panier',
  description: 'Votre panier ChampaShop.',
  robots: 'noindex',
})
</script>

<template>
  <section>
    <h1 ref="heading" tabindex="-1">Mon panier</h1>
    <CartEditor @removed="heading?.focus()">
      <template #actions>
        <NuxtLink to="/commande" class="btn">Passer la commande</NuxtLink>
      </template>
    </CartEditor>
  </section>
</template>

<style scoped>
h1 {
  margin-top: 0;
}
</style>
