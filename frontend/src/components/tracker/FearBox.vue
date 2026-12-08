<script setup>
/** The GM's Fear counter (0 to 12). It stays between sessions. */
import { useCampaignStore } from '../../stores/campaign.js';

const campaign = useCampaignStore();
</script>

<template>
  <div id="fearbox" class="fearbox">
    <h3>Paura</h3>
    <button aria-label="Spendi una Paura" @click="campaign.setFear(campaign.fear - 1)">−</button>
    <span class="big">{{ campaign.fear }}</span>
    <button aria-label="Guadagna una Paura" @click="campaign.setFear(campaign.fear + 1)">+</button>
    <div class="fpips"><i v-for="n in campaign.MAX_FEAR" :key="n" :class="{ on: n <= campaign.fear }"></i></div>
    <span style="font-size: 14px; color: #b9b6c9">max 12 · resta tra le sessioni</span>
  </div>
</template>
