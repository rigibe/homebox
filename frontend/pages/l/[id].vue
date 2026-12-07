<script setup lang="ts">
  definePageMeta({
    middleware: ["auth"],
  });

  const route = useRoute();
  const id = computed<string>(() => route.params.id as string);
  await navigateTo("/location/" + id.value, { replace: true, redirectCode: 301 });
</script>
