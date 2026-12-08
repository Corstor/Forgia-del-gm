<script setup>
/** Window to create or edit a domain card of a group. */
import { onMounted, reactive, ref } from 'vue';
import { CORE_DOMAINS, DOMAIN_CARD_TYPES, HOPE_AND_FEAR_DOMAINS, splitDomainFields } from '../../domain/domains.js';
import { newId } from '../../domain/cards.js';
import { useUiStore } from '../../stores/ui.js';
import { useDomainsStore } from '../../stores/collections.js';

const props = defineProps({
  groupId: { type: String, required: true },
  /** The card to edit, or null for a new one. */
  card: { type: Object, default: null },
  /** Domain to start from when the "+ Carta" button of a domain section was pressed. */
  domain: { type: String, default: '' },
  onSaved: { type: Function, default: () => {} },
});

const ui = useUiStore();
const domains = useDomainsStore();
const group = domains.find(props.groupId);

const { dom, domc } = props.card ? splitDomainFields(props.card.dom, props.card.domc) : splitDomainFields(props.domain);
const form = reactive({
  nome: props.card?.nome ?? '', dom, domc, liv: props.card?.liv ?? '', tipo: props.card?.tipo ?? '',
  rc: props.card?.rc ?? '', eff: props.card?.eff ?? '', desc: props.card?.desc ?? '',
});
const status = ref('');
const saving = ref(false);
const first = ref(null);
onMounted(() => setTimeout(() => first.value?.querySelector('[data-ef=nome]')?.focus(), 30));

async function save() {
  const values = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, String(v).trim()]));
  if (!values.nome) { status.value = 'Dai un nome alla carta'; return; }
  if (!values.dom && !values.domc) { status.value = 'Scegli un dominio o scrivine uno personalizzato'; return; }
  saving.value = true;
  try {
    const updated = JSON.parse(JSON.stringify(group));
    updated.cards = updated.cards || [];
    if (props.card) {
      const index = updated.cards.findIndex((x) => x.id === props.card.id);
      if (index >= 0) updated.cards[index] = { ...updated.cards[index], ...values };
    } else {
      updated.cards.push({ id: newId(), ...values });
    }
    await domains.save(updated);
    props.onSaved(values.domc || values.dom);
    ui.closeSheet();
  } catch (err) {
    saving.value = false;
    status.value = err?.code === 'quota_exceeded' ? 'Spazio esaurito: elimina qualcosa' : 'Salvataggio non riuscito, riprova';
  }
}
</script>

<template>
  <div class="bal">
    <h3>{{ card ? 'Modifica carta' : 'Nuova carta di dominio' }}</h3>
    <p class="st">Gruppo: {{ group.nome }}</p>
    <div ref="first" class="g">
      <label class="f w"><span>Nome della carta</span><input v-model="form.nome" data-ef="nome" placeholder="Es. Lama del crepuscolo"></label>
      <label class="f">
        <span>Dominio</span>
        <select v-model="form.dom" data-ef="dom">
          <option value="">—</option>
          <optgroup label="Manuale base"><option v-for="d in CORE_DOMAINS" :key="d.name">{{ d.name }}</option></optgroup>
          <optgroup label="Hope & Fear"><option v-for="d in HOPE_AND_FEAR_DOMAINS" :key="d.name">{{ d.name }}</option></optgroup>
        </select>
      </label>
      <label class="f"><span>Oppure dominio personalizzato</span><input v-model="form.domc" data-ef="domc" placeholder="Es. Tempesta"></label>
      <label class="f">
        <span>Livello</span>
        <select v-model="form.liv" data-ef="liv"><option value="">—</option><option v-for="n in 10" :key="n" :value="String(n)">{{ n }}</option></select>
      </label>
      <label class="f">
        <span>Tipo</span>
        <select v-model="form.tipo" data-ef="tipo"><option value="">—</option><option v-for="t in DOMAIN_CARD_TYPES" :key="t">{{ t }}</option></select>
      </label>
      <label class="f"><span>Costo di richiamo (Stress)</span><input v-model="form.rc" data-ef="rc" type="number" inputmode="numeric" placeholder="0"></label>
      <label class="f w"><span>Effetto</span><textarea v-model="form.eff" data-ef="eff" placeholder="Cosa fa la carta: costi, condizioni, tiri…"></textarea></label>
      <label class="f w"><span>Descrizione o note</span><textarea v-model="form.desc" data-ef="desc" placeholder="Aspetto, origine, a chi è destinata"></textarea></label>
    </div>
    <p class="ref">Il dominio personalizzato, se compilato, ha la precedenza sul menu.</p>
    <div class="acts" style="margin-top: 12px">
      <button @click="ui.closeSheet()">Annulla</button>
      <button class="pri" data-dmact="csave" :disabled="saving" @click="save">Salva</button>
    </div>
    <p id="eqSt" class="st">{{ status }}</p>
  </div>
</template>
