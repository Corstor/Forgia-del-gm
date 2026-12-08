<script setup>
/** Text with its line breaks kept: each line is separated from the next by a <br>. */
defineProps({ text: { type: String, default: '' } });
</script>

<template>
  <template v-for="(line, i) in String(text ?? '').split('\n')" :key="i"><br v-if="i">{{ line }}</template>
</template>
