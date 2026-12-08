/**
 * The fight in progress (Tracker view): the combatants with their HP and Stress, the countdowns,
 * the countdowns of the environment and the log of rolls. It is kept on this device (localStorage).
 * The Fear counter is part of the campaign (see campaign.js).
 */
import { defineStore } from 'pinia';
import { ref, watch } from 'vue';
import { plain } from '../api/client.js';
import { readLocal, writeLocal } from '../lib/localStore.js';
import {
  attackWith, combatantFeatures, createCombatant, createMinionGroups, damageCombatant, describeRoll, ensureGroup,
  genericAdversary, rollDice, rollDie, rollTotal,
} from '../domain/combat.js';
import { featureCost } from '../domain/features.js';
import { useCardsStore } from './cards.js';
import { useCampaignStore } from './campaign.js';
import { useEncounterStore } from './encounter.js';

/** How many lines the log keeps. */
const LOG_SIZE = 30;

const blankFight = () => ({
  /** Target settings of older versions, kept so old saved fights still load. */
  tgt: { ev: 12, mag: 7, gra: 14, mass: false },
  /** Free countdowns: [{ nome, v }]. */
  cds: [],
  /** The combatants. */
  cs: [],
  /** Log, newest first: [{ t: text, c: level }]. */
  log: [],
  /** Last dice expression typed. */
  expr: '2d6+3',
  /** Id of the environment of the fight. */
  env: '',
  /** Current value of the countdowns of the environment, by "environmentId:index". */
  ecd: {},
  /** Whether the features of each combatant are open, by combatant id. */
  openF: {},
});

export const useTrackerStore = defineStore('tracker', () => {
  const cards = useCardsStore();
  const campaign = useCampaignStore();
  const encounter = useEncounterStore();

  const fight = ref({ ...blankFight(), ...readLocal('forgia-trk', {}) });
  fight.value.cs.forEach(ensureGroup);
  watch(fight, (value) => writeLocal('forgia-trk', plain(value)), { deep: true });

  const combatant = (cid) => fight.value.cs.find((c) => c.cid === cid);

  /** Adds a line at the top of the log. `level` colours it: '', 'hit', 'crit' or 'roll'. */
  function addLog(text, level = '') {
    fight.value.log.unshift({ t: text, c: level });
    fight.value.log = fight.value.log.slice(0, LOG_SIZE);
  }

  /** Starts a new fight from an encounter: its adversaries (Minions in groups as big as the party) and its environment. */
  function importEncounter(source) {
    fight.value.cs = [];
    fight.value.ecd = {};
    fight.value.env = source.env || '';
    (source.rows || []).forEach((row) => {
      if (!(row.n > 0)) return;
      const card = row.ref && cards.find(row.ref);
      const adversary = card || genericAdversary(row.tipo, row.tier);
      if (row.tipo === 'Minion') fight.value.cs.push(...createMinionGroups(adversary, !card, row.n, source.pg, fight.value.cs));
      else for (let k = 0; k < row.n; k++) fight.value.cs.push(createCombatant(adversary, !card, fight.value.cs));
    });
    const total = (source.rows || []).reduce((sum, r) => sum + (+r.n || 0), 0);
    addLog(`Caricato l'incontro${source.nome ? ' «' + source.nome + '»' : ''}: ${total} avversari`);
  }

  /**
   * Adds to the fight what was chosen in the "Aggiungi avversario" menu: the id of a card,
   * or "gen:Type" for a generic adversary of the party's Tier.
   */
  function addFromChoice(value) {
    const party = encounter.enc.pg;
    let adversary;
    let generic = false;
    if (value.startsWith('gen:')) {
      adversary = genericAdversary(value.slice(4), encounter.enc.tier);
      generic = true;
    } else {
      adversary = cards.find(value);
      if (!adversary) return;
    }
    if (adversary.tipo === 'Minion') fight.value.cs.push(...createMinionGroups(adversary, generic, party, party, fight.value.cs));
    else fight.value.cs.push(createCombatant(adversary, generic, fight.value.cs));
  }

  function clear() {
    fight.value.cs = [];
    fight.value.log = [];
    fight.value.env = '';
    fight.value.ecd = {};
  }

  /* ---------- combatants ---------- */
  const removeCombatant = (cid) => { fight.value.cs = fight.value.cs.filter((c) => c.cid !== cid); };

  /** Renames a combatant for this fight; an empty name is ignored. Returns false if nothing changed. */
  function rename(cid, name) {
    const c = combatant(cid);
    const value = name.trim();
    if (!c || !value || value === c.nome) return false;
    addLog(`${c.nome} ora si chiama «${value}»`);
    c.nome = value;
    return true;
  }

  /** Marks or clears a pip: clicking the last marked one clears it. `kind` is 'pf', 'st' or 'mem' (defeated Minion members). */
  function togglePip(cid, kind, index) {
    const c = combatant(cid);
    if (kind === 'mem') {
      ensureGroup(c);
      c.dead = c.dead === index + 1 ? index : index + 1;
      c.out = c.dead >= c.mem;
    } else {
      c[kind] = c[kind] === index + 1 ? index : index + 1;
      if (kind === 'pf') c.out = c.pf >= c.pfMax;
    }
  }

  /** Adds or removes a member of a Minion group. */
  function changeGroupSize(cid, delta) {
    const c = ensureGroup(combatant(cid));
    c.mem = Math.max(1, c.mem + delta);
    c.dead = Math.min(c.dead, c.mem);
    c.out = c.dead >= c.mem;
    addLog(`${c.nome}: ${delta > 0 ? 'aggiunto' : 'tolto'} un membro (${c.mem})`);
  }

  function attack(cid) {
    const result = attackWith(combatant(cid));
    addLog(result.text, result.level);
  }

  function applyDamage(cid, amount) {
    const result = damageCombatant(combatant(cid), amount);
    if (result) addLog(result.text, result.level);
  }

  /** The features of a combatant (see combatantFeatures). */
  const featuresOf = (c) => combatantFeatures(c, cards.find(c.ref));

  /** Uses a feature of a combatant: spends its Fear and marks its Stress. Does nothing if there is not enough of either. */
  function useFeature(cid, index) {
    const c = combatant(cid);
    const feature = c && featuresOf(c)[index];
    if (!feature) return;
    const { pc, sc } = featureCost(feature);
    if (campaign.fear < pc) return;
    if (pc) campaign.setFear(campaign.fear - pc);
    if (sc > Math.max(0, c.stMax - c.st)) return;
    c.st += sc;
    const spent = [pc && `−${pc} Paura`, sc && `+${sc} Stress`].filter(Boolean).join(', ');
    addLog(`${c.nome}: ${feature.n}${pc || sc ? ` (${spent})` : ''}`, pc ? 'crit' : '');
  }

  function setFeaturesOpen(cid, open) {
    fight.value.openF[cid] = open;
  }

  /* ---------- environment ---------- */
  const environment = () => cards.find(fight.value.env);

  /** Uses a feature of the environment (those with a name or an effect, in order): spends its Fear. */
  function useEnvironmentFeature(index) {
    const env = environment();
    const feature = env && env.feat.filter((f) => f.n || f.d)[index];
    if (!feature) return;
    const { pc } = featureCost(feature);
    if (campaign.fear < pc) return;
    if (pc) campaign.setFear(campaign.fear - pc);
    addLog(`${env.nome}: ${feature.n}${pc ? ` (−${pc} Paura)` : ''}`, pc ? 'crit' : '');
  }

  /** Where a countdown of the environment is now (its start value if it was never moved). */
  function environmentCountdownValue(env, index, start) {
    return fight.value.ecd?.[`${env.id}:${index}`] ?? start;
  }

  /**
   * Lowers (positive `step`) or raises (negative) a countdown of the environment. Reaching 0 is logged,
   * and a "Ciclico" countdown starts again. Countdowns count the ones with a name, in order.
   */
  function stepEnvironmentCountdown(index, step) {
    const env = environment();
    const countdown = env && (env.cd || []).filter((x) => x.n)[index];
    if (!countdown) return;
    const start = parseInt(countdown.v) || 1;
    const key = `${env.id}:${index}`;
    const before = fight.value.ecd[key] ?? start;
    let value = Math.max(0, before - step);
    if (step < 0) value = Math.min(value, start);
    if (before > 0 && value === 0) {
      addLog(`Conto alla rovescia «${countdown.n}» arrivato a 0${countdown.eff ? ': ' + countdown.eff : ''}`, 'crit');
      if (countdown.tipo === 'Ciclico') {
        value = start;
        addLog(`«${countdown.n}» riparte da ${start}`);
      }
    }
    fight.value.ecd[key] = value;
  }

  /** Puts a countdown of the environment back to its start value. */
  function resetEnvironmentCountdown(index) {
    const env = environment();
    const countdown = env && (env.cd || []).filter((x) => x.n)[index];
    if (countdown) fight.value.ecd[`${env.id}:${index}`] = parseInt(countdown.v) || 1;
  }

  /* ---------- dice ---------- */
  /** Rolls a dice expression found in a text (a button), logs it and shows it on the combatant it belongs to. */
  function rollFromText(expression, context, cid) {
    const roll = rollDice(expression);
    if (!roll) return;
    const text = `${context ? context + ' → ' : ''}${expression}: ${describeRoll(roll)} = ${rollTotal(roll)}`;
    addLog(text, 'roll');
    const c = cid && combatant(cid);
    if (c) c.last = text;
  }

  /** Rolls what was typed in the dice box. */
  function rollExpression(expression) {
    fight.value.expr = expression;
    const roll = rollDice(expression);
    addLog(roll ? `${expression}: ${describeRoll(roll)} = ${rollTotal(roll)}` : `«${expression}» non è leggibile: usa ad es. 2d6+3`);
  }

  const rollD20 = () => addLog(`d20: ${rollDie(20)}`);

  /* ---------- free countdowns ---------- */
  function addCountdown(name, start) {
    const nome = name.trim();
    if (!nome) return;
    fight.value.cds.push({ nome, v: +start || 1 });
  }
  const changeCountdown = (index, delta) => { fight.value.cds[index].v += delta; };
  const removeCountdown = (index) => { fight.value.cds.splice(index, 1); };

  return {
    fight, addLog, importEncounter, addFromChoice, clear,
    removeCombatant, rename, togglePip, changeGroupSize, attack, applyDamage, featuresOf, useFeature, setFeaturesOpen,
    useEnvironmentFeature, environmentCountdownValue, stepEnvironmentCountdown, resetEnvironmentCountdown,
    rollFromText, rollExpression, rollD20, addCountdown, changeCountdown, removeCountdown,
  };
});
