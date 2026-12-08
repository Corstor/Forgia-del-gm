<script setup>
/**
 * Reference: the rules of the SRD in short (distances, Difficulties, rolls, Fear, damage, conditions, rest, death,
 * countdowns, economy), the campaign price list and the GM's notes. The price list and the notes are saved on the server.
 */
import { ref } from 'vue';
import { AVERAGE_COSTS, addAverageCosts } from '../domain/reference.js';
import { useCampaignStore } from '../stores/campaign.js';

const campaign = useCampaignStore();

/** Scrolls to the card that a link of the index points to (the address bar must not change: it holds the route). */
function scrollToCard(event) {
  const link = event.target.closest('a');
  if (!link) return;
  event.preventDefault();
  document.getElementById(link.getAttribute('href').slice(1)).scrollIntoView({
    block: 'start', inline: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  });
}

const addRow = () => { campaign.reference.listino.push({ v: '', p: '' }); campaign.saveReference(); };
const removeRow = (i) => { campaign.reference.listino.splice(i, 1); campaign.saveReference(); };

/** Text of the "copy" button, which says for a moment how many prices were added. */
const copyLabel = ref('Copia i costi medi nel listino');
function copyAverageCosts() {
  const { listino, added } = addAverageCosts(campaign.reference.listino);
  campaign.reference.listino = listino;
  campaign.saveReference();
  copyLabel.value = added ? `Aggiunte ${added} voci ✓` : 'Già tutte nel listino';
  setTimeout(() => { copyLabel.value = 'Copia i costi medi nel listino'; }, 2000);
}
</script>

<template>
<section id="v-riferimento" class="view on">
    <div class="bar"><h2>Riferimento</h2><span class="st">Regole dall'SRD di Daggerheart, in breve</span></div>
    <div id="refnav" class="scroll chips" @click="scrollToCard">
      <a href="#r-dist">Distanze</a><a href="#r-diff">Difficoltà</a><a href="#r-tiri">Tiri</a><a href="#r-paura">Paura e mosse</a><a href="#r-danno">Danni</a><a href="#r-cond">Condizioni</a><a href="#r-riposo">Riposo</a><a href="#r-morte">Morte</a><a href="#r-count">Conti alla rovescia</a><a href="#r-eco">Economia</a><a href="#r-note">Note mie</a>
    </div>
    <div class="refgrid">
      <article class="ref-c" id="r-dist"><h3>Distanze</h3>
        <table class="stack"><thead><tr><th>Gittata</th><th>Cosa vedi</th><th>Circa</th></tr></thead><tbody>
        <tr><td><b>Melee</b></td><td>Abbastanza vicino da toccare</td><td class="n">pochi passi</td></tr>
        <tr><td><b>Very Close</b></td><td>Vedi i dettagli fini</td><td class="n">1,5–3 m</td></tr>
        <tr><td><b>Close</b></td><td>Vedi i dettagli evidenti</td><td class="n">3–9 m</td></tr>
        <tr><td><b>Far</b></td><td>Vedi pochi dettagli</td><td class="n">9–30 m</td></tr>
        <tr><td><b>Very Far</b></td><td>Nessun dettaglio</td><td class="n">30–90 m</td></tr>
        <tr><td><b>Fuori portata</b></td><td>Oltre Very Far: di solito non bersagliabile</td><td class="n">—</td></tr></tbody></table>
        <ul><li>Con un'azione sotto pressione ci si può spostare entro Close come parte dell'azione.</li><li>Da Very Close o Close si entra in Melee come parte dell'azione; da Far o Very Far serve un tiro di Agilità per farlo in sicurezza.</li></ul>
        <p class="ref">Metri convertiti dai piedi dell'SRD (5–10, 10–30, 30–100, 100–300 ft).</p></article>

      <article class="ref-c" id="r-diff"><h3>Difficoltà</h3>
        <div class="dscale"><div><b>5</b><span>Molto facile</span></div><div><b>10</b><span>Facile</span></div><div><b>15</b><span>Media</span></div><div><b>20</b><span>Difficile</span></div><div><b>25</b><span>Molto difficile</span></div><div><b>30</b><span>Quasi impossibile</span></div></div>
        <p>Esempio di Agilità: a 5 camminare piano su una trave stretta; a 30 correre su una trave larga un pollice, unta d'olio, sotto un temporale.</p>
        <h4>Per Tier</h4>
        <table class="ctab"><thead><tr><th>Tier</th><th>Livelli PG</th><th>Difficoltà avversari e ambienti</th></tr></thead><tbody>
        <tr><td>1</td><td>1</td><td><b>11</b></td></tr><tr><td>2</td><td>2–4</td><td><b>14</b></td></tr><tr><td>3</td><td>5–7</td><td><b>17</b></td></tr><tr><td>4</td><td>8–10</td><td><b>20</b></td></tr></tbody></table>
        <p class="ref">Contro un avversario la Difficoltà del tiro d'attacco è la sua Difficoltà.</p></article>

      <article class="ref-c" id="r-tiri"><h3>Tiri</h3>
        <table class="stack"><thead><tr><th>Esito</th><th>Cosa fai da GM</th></tr></thead><tbody>
        <tr><td><b>Critico</b> (dadi uguali)</td><td>Il giocatore descrive il successo, tu aggiungi un'opportunità o un vantaggio</td></tr>
        <tr><td><b>Successo con Speranza</b></td><td>«Sì, e…»: mostra come il mondo reagisce</td></tr>
        <tr><td><b>Successo con Paura</b></td><td>«Sì, ma…»: guadagni una Paura e introduci una conseguenza minore</td></tr>
        <tr><td><b>Fallimento con Speranza</b></td><td>«No, ma…»: descrivi il fallimento e fai una mossa con conseguenza minore</td></tr>
        <tr><td><b>Fallimento con Paura</b></td><td>«No, e…»: le cose vanno male, mossa con conseguenza maggiore</td></tr></tbody></table>
        <ul><li><b>Vantaggio:</b> +1d6 al tiro. <b>Svantaggio:</b> −1d6. Si annullano uno a uno.</li>
        <li><b>Reazione:</b> come un tiro d'azione ma non genera Speranza o Paura; niente Aiutare un alleato.</li>
        <li><b>Azione di gruppo:</b> un capo tira, gli altri fanno reazioni: +1 al capo per ogni successo, −1 per ogni fallimento.</li>
        <li><b>Tag Team:</b> una volta a sessione per giocatore, 3 Speranza; entrambi tirano e scelgono quale risultato vale per tutti e due.</li>
        <li><b>Il tuo d20:</b> con un 20 naturale l'attacco riesce e fa danno critico (tiro + massimo dei dadi). Un 20 su una reazione riesce ma senza altri benefici.</li></ul></article>

      <article class="ref-c" id="r-paura"><h3>Paura e mosse del GM</h3>
        <p><b>Guadagni Paura</b> quando un PG tira con Paura, quando i PG riposano (breve: 1d4; lungo: 1d4 + numero di PG; pausa prolungata: 1d6 per PG) o quando un effetto lo dice. Massimo 12, resta tra le sessioni.</p>
        <p><b>Spendi Paura per:</b> interrompere i giocatori e fare una mossa; fare una mossa aggiuntiva; usare una caratteristica con Paura di un avversario o di un ambiente; aggiungere un'Esperienza di un avversario al tiro.</p>
        <p><b>Mosse morbide</b> danno informazioni e lasciano reagire i PG (dopo tiri con Speranza). <b>Mosse dure</b> non lasciano scampo (dopo tiri con Paura).</p>
        <ul class="cols"><li>Mostra come reagisce il mondo</li><li>Fai una domanda e costruisci sulla risposta</li><li>Fai agire un NPC secondo il suo motivo</li><li>Sventola davanti a un PG i suoi obiettivi</li><li>Segnala una minaccia fuori scena</li><li>Rivela una verità sgradita o un pericolo</li><li>Costringi il gruppo a dividersi</li><li>Fai segnare Stress a un PG</li><li>Fai una mossa che i PG non vedono</li><li>Mostra i danni collaterali</li><li>Rimuovi una condizione a un avversario</li><li>Cambia l'ambiente</li><li>Metti sotto i riflettori un avversario</li><li>Cattura qualcuno o qualcosa di importante</li><li>Usa il passato di un PG contro di lui</li><li>Togli per sempre un'opportunità</li></ul></article>

      <article class="ref-c" id="r-danno"><h3>Danni</h3>
        <h4 style="margin-top:0">In che ordine si applicano</h4>
        <ol class="steps">
          <li><b>Somma</b> i danni simultanei da più fonti: si confronta il totale.</li>
          <li><b>Resistenza</b> al tipo di danno: dimezza. <b>Immunità</b>: ignora. Più resistenze allo stesso tipo non si sommano; con danno misto serve essere resistenti o immuni a entrambi i tipi.</li>
          <li><b>Confronta con le soglie</b> per sapere quanti PF segnare (tabella sotto).</li>
          <li><b>Armatura</b> (solo PG): segnando 1 slot si scende di un livello, ad esempio da 3 PF a 2. Il <b>danno diretto</b> non si riduce con l'armatura. Poi si segnano i PF.</li>
        </ol>
        <table class="ctab"><thead><tr><th>Danno finale</th><th>PF segnati</th></tr></thead><tbody>
        <tr><td>0 o meno</td><td>0</td></tr><tr><td>Sotto la soglia Maggiore</td><td><b>1</b></td></tr><tr><td>Maggiore o più</td><td><b>2</b></td></tr><tr><td>Grave o più</td><td><b>3</b></td></tr><tr><td>2× Grave (regola opzionale)</td><td><b>4</b></td></tr></tbody></table>
        <p class="ref">Soglie dei PG: livello + soglie dell'armatura indossata. Gli avversari funzionano allo stesso modo e il Tracker applica queste regole da solo.</p>
        <h4>Tiro di danno</h4>
        <ul>
          <li>Formato <b>XdY+mod</b>. La <b>Competenza</b> (Proficiency) moltiplica il numero di dadi, non il modificatore.</li>
          <li>Senz'armi: <b>[Competenza]d4</b>. Incantesimi: tanti dadi quanto il tratto da Incantatore; con +0 o meno non si tira.</li>
          <li><b>Critico:</b> tira normalmente e aggiungi il massimo dei dadi (non del modificatore).</li>
          <li><b>Tipi:</b> fisico (fis) per armi comuni e colpi senz'armi, magico (mag) per gli incantesimi, salvo indicazioni diverse.</li>
        </ul>
        <h4>Da ricordare</h4>
        <ul><li>Se devi segnare Stress ma non hai spazio, segni invece 1 PF.</li><li>Quando un PG segna l'ultimo PF, sceglie una mossa di morte (vedi «Morte»).</li></ul></article>

      <article class="ref-c" id="r-cond"><h3>Condizioni</h3>
        <ul><li><b>Hidden (nascosto):</b> i tiri contro di lui hanno svantaggio.</li><li><b>Restrained (trattenuto):</b> non si muove, ma può agire da dove si trova.</li><li><b>Vulnerable (vulnerabile):</b> i tiri contro di lui hanno vantaggio.</li></ul></article>

      <article class="ref-c" id="r-riposo"><h3>Riposo</h3>
        <p>Ogni PG sceglie <b>due</b> mosse (anche la stessa due volte).</p>
        <table class="stack"><thead><tr><th>Breve (circa 1 ora)</th><th>Lungo</th></tr></thead><tbody>
        <tr><td>Curare ferite: 1d4+Tier PF</td><td>Curare tutte le ferite</td></tr><tr><td>Liberarsi dallo Stress: 1d4+Tier</td><td>Liberarsi da tutto lo Stress</td></tr>
        <tr><td>Riparare l'armatura: 1d4+Tier slot</td><td>Riparare tutta l'armatura</td></tr><tr><td>Prepararsi: +1 Speranza (+2 a testa se in gruppo)</td><td>Prepararsi, oppure lavorare a un progetto (con un conto alla rovescia)</td></tr></tbody></table>
        <p class="ref">Dopo tre riposi brevi di fila, il successivo deve essere lungo.</p></article>

      <article class="ref-c" id="r-morte"><h3>Morte</h3>
        <ul><li><b>Gloria finale:</b> un'ultima azione che riesce con un critico (con l'ok del GM), poi il PG muore.</li><li><b>Evitare la morte:</b> sviene e la situazione peggiora; se il dado Speranza è pari o inferiore al livello, prende una cicatrice.</li><li><b>Rischiare tutto:</b> tira i dadi Dualità. Speranza più alta: resta in piedi e libera PF o Stress. Paura più alta: muore. Dadi uguali: libera tutti PF e Stress.</li></ul></article>

      <article class="ref-c" id="r-count"><h3>Conti alla rovescia</h3>
        <ul><li><b>Standard:</b> scendono di 1 a ogni tiro d'azione.</li><li><b>Dinamici:</b> scendono fino a 3 in base all'esito.</li>
        <li><b>Di conseguenza</b> (verso un danno): −3 su fallimento con Paura, −2 su fallimento con Speranza.</li><li><b>Di progresso</b> (verso un obiettivo): −1 su successo con Paura, −2 con Speranza, −3 su critico.</li>
        <li><b>Ciclici:</b> ripartono dal valore iniziale dopo l'effetto.</li><li><b>A lungo termine:</b> avanzano con i riposi invece che con i tiri.</li></ul></article>

      <article class="ref-c" id="r-eco"><h3>Economia</h3>
        <table><thead><tr><th>Unità</th><th>Equivale a</th></tr></thead><tbody>
        <tr><td>Moneta (opzionale)</td><td>10 = 1 manciata</td></tr><tr><td>Manciata</td><td>10 = 1 sacco</td></tr><tr><td>Sacco</td><td>10 = 1 forziere</td></tr><tr><td>Forziere</td><td>Se ne porta al massimo uno</td></tr></tbody></table>
        <p>Quando una categoria è piena e se ne guadagna ancora, si segna uno slot in quella successiva e si azzera quella attuale.</p>
        <h4>Costi medi</h4>
        <table class="ptab"><thead><tr><th>Acquisto</th><th>Oro</th></tr></thead><tbody>
        <tr v-for="cost in AVERAGE_COSTS" :key="cost.v"><td>{{ cost.v }}</td><td>{{ cost.p }}</td></tr></tbody></table>
        <p class="ref">Dal manuale: sono prezzi indicativi, da adeguare all'importanza dell'oro nella tua campagna.</p>
        <button data-act="costi2listino" style="margin-top:6px" @click="copyAverageCosts">{{ copyLabel }}</button>
        <h4>Listino della campagna</h4><div id="listino">
          <div v-for="(row, i) in campaign.reference.listino" :key="i" class="lrow2">
            <input v-model="row.v" placeholder="Voce (pasto, locanda, cavallo…)" aria-label="Voce" @input="campaign.saveReference()">
            <input v-model="row.p" placeholder="Prezzo" aria-label="Prezzo" @input="campaign.saveReference()">
            <button class="x" aria-label="Rimuovi" @click="removeRow(i)">✕</button>
          </div>
          <button data-act="lAdd" @click="addRow">+ Voce</button>
        </div></article>

      <article class="ref-c" id="r-note"><h3>Note mie</h3><p class="ref">Regole della casa, nomi da ricordare, promemoria. Sincronizzate su PC e tablet.</p>
        <textarea id="refNote" v-model="campaign.reference.note" style="min-height:200px" placeholder="Es. Al tavolo usiamo il danno massiccio. La capitale è a 3 giorni di cammino." @input="campaign.saveReference()"></textarea><p id="refSt" class="st">{{ campaign.referenceStatus }}</p></article>
    </div>
  </section>
</template>
