{
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nl=v=>esc(v).replace(/\n/g,'<br>');
const LS={get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};

/* Valori di riferimento: SRD Daggerheart, "Adversary Stats by Tier" */
const BENCH={1:{atk:1,diff:11,th:[7,12],dmg:['1d6+2','1d12+4'],mid:'1d8+3'},2:{atk:2,diff:14,th:[10,20],dmg:['2d6+3','2d12+4'],mid:'2d8+4'},3:{atk:3,diff:17,th:[20,32],dmg:['3d8+3','3d12+5'],mid:'3d10+4'},4:{atk:4,diff:20,th:[25,45],dmg:['4d8+10','4d12+15'],mid:'4d10+12'}};
const ADV_T={Bruiser:'Bruto: resistente, colpisce forte',Horde:'Orda: un gruppo che agisce come uno solo',Leader:'Leader: comanda e fa agire altri avversari',Minion:'Gregario: cade al primo danno, conta il numero',Ranged:'A distanza: fragile da vicino, pericoloso da lontano',Skulk:'Furtivo: si muove, sfrutta le aperture',Social:'Sociale: sfida fatta di parole e pressioni',Solo:'Solitario: regge una scena da solo',Standard:'Standard: il nemico tipico',Support:'Supporto: potenzia alleati o ostacola i PG'};
const COST={Minion:1,Social:1,Support:1,Horde:2,Ranged:2,Skulk:2,Standard:2,Leader:3,Bruiser:4,Solo:5};
const RANGES=['Melee','Very Close','Close','Far','Very Far'];
const ENV_T={Exploration:'Esplorazione',Social:'Sociale',Traversal:'Attraversamento',Event:'Evento'};
const IT={Bruiser:'Bruto',Horde:'Orda',Leader:'Capo',Minion:'Gregario',Ranged:'A distanza',Skulk:'Furtivo',Social:'Sociale',Solo:'Solitario',Support:'Supporto',Exploration:'Esplorazione',Traversal:'Attraversamento',Event:'Evento'};
const TL=t=>IT[t]?`${t} (${IT[t]})`:String(t??'');
const KIND={adv:'Avversario',env:'Ambiente',npc:'NPC',enc:'Incontro'};
const VIEW_KIND={avversario:'adv',ambiente:'env',npc:'npc'};
const FT=['Passiva','Azione','Reazione'];
const CDT=['Standard','Conseguenza','Progresso','Ciclico','Lungo termine'];
const CDH={Standard:'−1 a ogni tiro d\'azione',Conseguenza:'−2 fallimento con Speranza, −3 fallimento con Paura',Progresso:'−1 successo con Paura, −2 con Speranza, −3 critico',Ciclico:'riparte dal valore iniziale dopo l\'effetto','Lungo termine':'avanza con i riposi'};

const blank={
 adv:()=>({kind:'adv',nome:'',tier:1,tipo:'Standard',desc:'',motivi:'',diff:11,mag:7,gra:12,pf:'',stress:'',atk:1,attNome:'',gitt:'Melee',danno:'1d8+3',dt:'fis',x:'',hx:'',esp:'',feat:[{n:'',t:'Azione',p:false,d:''}],note:''}),
 env:()=>({kind:'env',nome:'',tier:1,tipo:'Exploration',desc:'',impulsi:'',diff:11,avv:'',feat:[{n:'',t:'Passiva',p:false,d:'',q:''}],avvRefs:[],cd:[],legami:'',segreti:''}),
 npc:()=>({kind:'npc',nome:'',parole:'',parla:'',ricordo:'',ruolo:'',luogo:'',fazione:'',ob:[{a:'',b:''}],aspetto:'',strani:'',probChi:'',probCome:'',leg:[{a:'',b:''}],segreto:'',emerge:'',chiSa:'',combatte:'',esp:'',reg:[{a:'',b:'',c:''}]})
};
const ROW={feat:k=>k==='env'?{n:'',t:'Passiva',p:false,d:'',q:''}:{n:'',t:'Azione',p:false,d:''},ob:()=>({a:'',b:''}),cd:()=>({n:'',v:'4',tipo:'Standard',desc:'',eff:''}),leg:()=>({a:'',b:''}),reg:()=>({a:'',b:'',c:''})};

let items=[],kind='adv',drafts=LS.get('forgia-drafts',{}),cur=null,filt='all';
const stable=o=>JSON.stringify(o,(k,v)=>k==='upd'?undefined:v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(x=>[x,v[x]])):v);
const isDirty=()=>{const s=cur.id&&items.find(i=>i.id===cur.id);return s?stable(s)!==stable(cur):stable(cur)!==stable(blank[kind]())};
const getCur=k=>drafts[k]||blank[k]();

/* ---------- dadi ---------- */
function dice(s){const m=String(s||'').replace(/\s/g,'').match(/^(\d*)d(\d+)([+-]\d+)?$/i);
 if(m){const n=+(m[1]||1),f=+m[2],b=+(m[3]||0);return{min:n+b,max:n*f+b,avg:n*(f+1)/2+b}}
 const k=String(s||'').match(/^\s*(\d+)\s*$/);return k?{min:+k[1],max:+k[1],avg:+k[1]}:null}

/* ---------- form ---------- */
function F(label,k,o={}){const v=cur[k]??'';let inp;
 if(o.sel)inp=`<select data-k="${k}"${o.num?' data-num':''}>${o.sel.map(([a,b])=>`<option value="${esc(a)}"${String(a)===String(v)?' selected':''}>${esc(b)}</option>`).join('')}</select>`;
 else if(o.area)inp=`<textarea data-k="${k}" placeholder="${esc(o.ph||'')}">${esc(v)}</textarea>`;
 else inp=`<input data-k="${k}"${o.num?' type="number" inputmode="numeric" data-num':''} value="${esc(v)}" placeholder="${esc(o.ph||'')}"${o.list?` list="${o.list}"`:''}>`;
 return `<label class="f${o.w?' w':''}${o.s2?' s2':''}"><span>${label}</span>${inp}</label>`}
function L(key,cols,add){if(!cur[key])cur[key]=[];const rows=cur[key];
 return rows.map((r,i)=>`<div class="lrow"><div class="lcols">${cols.map(([c,lab,t,opt])=>{const v=r[c]??'',a=`data-l="${key}" data-i="${i}" data-c="${c}"`;
  if(t==='chk')return `<label class="chk"><input type="checkbox" ${a}${v?' checked':''}>${lab}</label>`;
  if(t==='sel')return `<label class="f"><span>${lab}</span><select ${a}>${opt.map(o=>`<option${o===v?' selected':''}>${o}</option>`).join('')}</select></label>`;
  if(t==='area')return `<label class="f w"><span>${lab}</span><textarea ${a} placeholder="${esc(opt||'')}">${esc(v)}</textarea></label>`;
  return `<label class="f"><span>${lab}</span><input ${a} value="${esc(v)}" placeholder="${esc(opt||'')}"></label>`}).join('')}</div>
  <button type="button" class="x" data-del="${key}" data-i="${i}" aria-label="Rimuovi riga">✕</button></div>`).join('')+`<button type="button" data-add="${key}">+ ${add}</button>`}
const tierSel=()=>[1,2,3,4].map(t=>[t,'Tier '+t]);

function formHTML(){
 if(kind==='adv'){const x=cur.tipo==='Minion'?F('Minion (X): danno per abbatterne un altro','x',{num:1}):cur.tipo==='Horde'?F('Membri per PF','x',{num:1})+F('Danno ridotto (metà PF)','hx',{ph:'1d4+1'}):'';
  return `<fieldset><legend>Identità</legend><div class="g">${F('Nome','nome',{w:1,ph:'Es. Predone delle Paludi'})}${F('Tier','tier',{sel:tierSel(),num:1})}${F('Tipo','tipo',{sel:Object.keys(ADV_T).map(t=>[t,TL(t)]),s2:1})}${x}
  ${F('Descrizione','desc',{area:1,w:1,ph:'Aspetto, atteggiamento, una frase evocativa'})}${F('Motivazioni e tattiche','motivi',{w:1,ph:'Tendere agguati, rubare, fuggire nella nebbia'})}</div></fieldset>
  <fieldset><legend>Statistiche</legend><div class="g">${F('Difficoltà','diff',{num:1})}${F('Soglia Maggiore','mag',{num:1})}${F('Soglia Grave','gra',{num:1})}${F('PF','pf',{num:1})}${F('Stress','stress',{num:1})}${F('ATK','atk',{num:1})}</div></fieldset>
  <fieldset><legend>Attacco standard</legend><div class="g">${F('Nome attacco','attNome',{ph:'Lama arrugginita'})}${F('Gittata','gitt',{sel:RANGES.map(r=>[r,r])})}${F('Danno','danno',{ph:'1d8+3'})}${F('Tipo','dt',{sel:[['fis','Fisico'],['mag','Magico']]})}${F('Esperienze','esp',{w:1,ph:'Imboscate +2, Conoscere la palude +1'})}</div></fieldset>
  <fieldset><legend>Caratteristiche</legend>${L('feat',[['n','Nome','text','Colpo basso'],['t','Tipo','sel',FT],['p','Costa Paura','chk'],['d','Effetto','area','Quando…, il bersaglio…']],'Caratteristica')}</fieldset>
  <fieldset><legend>Note GM</legend>${F('Note','note',{area:1,w:1,ph:'Fazione, dove compare, bottino'})}</fieldset>`}
 if(kind==='env')return `<fieldset><legend>Identità</legend><div class="g">${F('Nome','nome',{w:1,ph:'Es. Il Guado delle Ossa'})}${F('Tier','tier',{sel:tierSel(),num:1})}${F('Tipo','tipo',{sel:Object.keys(ENV_T).map(a=>[a,TL(a)]),s2:1})}${F('Difficoltà','diff',{num:1})}
  ${F('Descrizione','desc',{area:1,w:1,ph:'Cosa si vede, si sente, si percepisce'})}${F('Impulsi','impulsi',{w:1,ph:'Inghiottire gli incauti, nascondere i segreti'})}</div></fieldset>
  <fieldset><legend>Avversari potenziali</legend><p class="hint">Collega gli avversari dell'archivio: nella scheda dell'ambiente diventano cliccabili.</p>
  <div class="chiprow">${(cur.avvRefs||[]).map((id,i)=>{const x=items.find(y=>y.id===id);return `<span class="achip">${esc(x?x.nome:'Scheda eliminata')}<button type="button" class="x" data-avvx="${i}" aria-label="Scollega">✕</button></span>`}).join('')||'<span class="st">Nessun avversario collegato</span>'}</div>
  <div class="g" style="margin-top:10px"><label class="f w"><span>Aggiungi dall'archivio</span><select data-avvadd="1"><option value="">Scegli un avversario…</option>${items.filter(i=>i.kind==='adv'&&!(cur.avvRefs||[]).includes(i.id)).sort((a,b)=>(a.nome||'').localeCompare(b.nome||'')).map(a=>`<option value="${esc(a.id)}">${esc(a.nome)} · T${esc(a.tier)} ${esc(TL(a.tipo))}</option>`).join('')}</select></label>
  ${F('Altri avversari (testo libero)','avv',{w:1,ph:'Es. sciame di sanguisughe, non ancora in archivio'})}</div></fieldset>
  <fieldset><legend>Caratteristiche</legend>${L('feat',[['n','Nome','text','Acque traditrici'],['t','Tipo','sel',FT],['p','Costa Paura','chk'],['d','Effetto','area','Quando un PG…, deve superare una prova di…'],['q','Domanda per il tavolo','area','Chi ha costruito questo luogo?']],'Caratteristica')}</fieldset>
  <fieldset><legend>Conti alla rovescia</legend><p class="hint">Facoltativi: nel Tracker li fai scendere con un tocco.</p>${L('cd',[['n','Nome','text','La piena arriva'],['v','Parte da','text','4'],['tipo','Tipo','sel',CDT],['desc','Descrizione','area','Cosa sta succedendo e cosa lo fa avanzare: l\'acqua sale dietro le chiuse incrinate'],['eff','Quando arriva a 0','area','L\'acqua travolge il guado']],'Conto alla rovescia')}</fieldset>
  <fieldset><legend>Campagna</legend><div class="g">${F('Legami con la campagna','legami',{area:1,w:1})}${F('Segreti e indizi','segreti',{area:1,w:1})}</div></fieldset>`;
 return `<fieldset><legend>Quick Reference</legend><p class="hint">Per ripescarlo al volo: queste parole entrano nella ricerca dell'archivio.</p><div class="g">${F('Nome','nome',{w:1})}${F('3 parole','parole',{ph:'Avido, zoppo, cortese'})}${F('Modo di parlare','parla',{ph:'Chiama tutti «mio caro»'})}${F('Si ricorda per','ricordo',{ph:'Il dente d\'oro'})}${F('Ruolo','ruolo')}${F('Dove si trova','luogo')}${F('Fazione','fazione')}</div></fieldset>
 <fieldset><legend>Obiettivi e come li raggiunge</legend>${L('ob',[['a','Obiettivo','text'],['b','Come li raggiunge','text']],'Obiettivo')}</fieldset>
 <fieldset><legend>Hooks</legend><div class="g">${F('Aspetto / oggetto distintivo','aspetto',{area:1})}${F('Dettagli strani','strani',{area:1})}</div></fieldset>
 <fieldset><legend>Problema attuale</legend><div class="g">${F('Chi / cosa riguarda','probChi',{area:1})}${F('Come prova a risolverlo','probCome',{area:1})}</div></fieldset>
 <fieldset><legend>Legami</legend>${L('leg',[['a','Con chi','text','PG / NPC / fazione'],['b','Tipo di legame','text','Debitore, rivale…']],'Legame')}</fieldset>
 <fieldset><legend>Segreto</legend><div class="g">${F('Segreto','segreto',{area:1,w:1})}${F('Come può emergere','emerge',{area:1})}${F('Chi altro lo sa','chiSa',{area:1})}</div></fieldset>
 <fieldset><legend>In gioco</legend><div class="g">${(()=>{const ref=cur.combatteRef||(items.find(i=>i.kind==='adv'&&(i.nome||'').trim().toLowerCase()===String(cur.combatte||'').trim().toLowerCase())||{}).id||'';const advs=items.filter(i=>i.kind==='adv').sort((a,b)=>(a.nome||'').localeCompare(b.nome||''));
  return `<label class="f"><span>Se combatte: usa</span><select data-cbref="1"><option value="">Nessun avversario</option>${advs.map(a=>`<option value="${esc(a.id)}"${a.id===ref?' selected':''}>${esc(a.nome)} · T${esc(a.tier)} ${esc(TL(a.tipo))}</option>`).join('')}</select></label>`})()}${F('Oppure Esperienza','esp',{ph:'Mercanteggiare +2'})}</div></fieldset>
 <fieldset><legend>Registro</legend>${L('reg',[['a','Sessione','text','5'],['b','Cosa è cambiato','text'],['c','Cosa sanno i PG','text']],'Voce di registro')}</fieldset>`}

/* ---------- carta ---------- */
const fl=(f,env)=>`<div class="feat"><p><b>${esc(f.n||'Senza nome')}</b> – ${esc(f.t)}${f.p?'<span class="fear">Paura</span>':''}</p>${f.d?`<p>${nl(f.d)}</p>`:''}${env&&f.q?`<p class="q">${nl(f.q)}</p>`:''}</div>`;
function autoFeat(a){if(a.tipo==='Minion'&&a.x)return[{n:`Minion (${a.x})`,t:'Passiva',d:`Sconfitto da qualsiasi danno. Ogni ${a.x} danni che un PG infligge, sconfiggi un altro Minion a portata dell'attacco.`}];
 if(a.tipo==='Horde'&&a.hx)return[{n:`Horde (${a.hx})`,t:'Passiva',d:`Quando ha segnato metà o più dei PF, l'attacco standard infligge ${a.hx} danni.`}];return[]}
function card(a){if(!a)return'';
 if(a.kind==='enc'){const c=encCalc(a),en=items.find(i=>i.id===a.env);return `<article class="card"><header><h3>${esc(a.nome||'Senza nome')}</h3><p>Incontro · ${esc(a.pg)} PG · Tier ${esc(a.tier)}</p></header><div class="cb">
  ${en?`<p><b>Ambiente:</b> ${esc(en.nome)}</p>`:''}${(a.rows||[]).map(x=>`<p>${esc(x.n)}× <b>${esc(rowName(x))}</b> <span class="it">${esc(TL(x.tipo))} · T${esc(x.tier)}</span></p>`).join('')||'<p class="it">Nessun avversario</p>'}
  <p class="sec">Punti battaglia</p><p><b>${c.used} / ${c.budget}</b>${c.notes.length?` · ${esc(c.notes.join(' · '))}`:''}</p></div></article>`}
 if(a.kind==='adv')return `<article class="card"><header><h3>${esc(a.nome||'Senza nome')}</h3><p>Tier ${esc(a.tier)} · ${esc(TL(a.tipo))}${a.tipo==='Horde'&&a.x?` (${esc(a.x)}/PF)`:''}</p></header><div class="cb">
  ${a.desc?`<p class="it">${nl(a.desc)}</p>`:''}${a.motivi?`<p><b>Motivazioni e tattiche:</b> ${esc(a.motivi)}</p>`:''}
  <div class="stats"><div><b>${esc(a.diff)}</b><span>Difficoltà</span></div><div><b>${a.tipo==='Minion'?'—':esc(a.mag)+'/'+esc(a.gra)}</b><span>Soglie</span></div><div><b>${esc(a.pf||'—')}</b><span>PF</span></div><div><b>${esc(a.stress||'—')}</b><span>Stress</span></div></div>
  <p><b>ATK ${+a.atk>=0?'+':''}${esc(a.atk)}</b> · ${esc(a.attNome||'Attacco')}: ${esc(a.gitt)} · <b>${esc(a.danno)} ${esc(a.dt)}</b></p>${a.esp?`<p><b>Esperienza:</b> ${esc(a.esp)}</p>`:''}
  ${[...autoFeat(a),...(a.feat||[]).filter(f=>f.n||f.d)].map(f=>fl(f)).join('')}${a.note?`<p class="sec">Note GM</p><p>${nl(a.note)}</p>`:''}</div></article>`;
 if(a.kind==='env')return `<article class="card"><header><h3>${esc(a.nome||'Senza nome')}</h3><p>Tier ${esc(a.tier)} · ${esc(TL(a.tipo))}</p></header><div class="cb">
  ${a.desc?`<p class="it">${nl(a.desc)}</p>`:''}${a.impulsi?`<p><b>Impulsi:</b> ${esc(a.impulsi)}</p>`:''}<p><b>Difficoltà ${esc(a.diff)}</b></p>${advBox(a,'card')}
  ${(a.feat||[]).filter(f=>f.n||f.d).map(f=>fl(f,1)).join('')}${(a.cd||[]).filter(c=>c.n).map(c=>`<div class="feat"><p><b>${esc(c.n)}</b> – Conto alla rovescia ${esc(c.v)} <span class="it">(${esc(c.tipo)})</span></p>${c.desc?`<p>${nl(c.desc)}</p>`:''}${c.eff?`<p>A 0: ${nl(c.eff)}</p>`:''}</div>`).join('')}${a.legami?`<p class="sec">Legami con la campagna</p><p>${nl(a.legami)}</p>`:''}${a.segreti?`<p class="sec">Segreti e indizi</p><p>${nl(a.segreti)}</p>`:''}</div></article>`;
 const rows=(arr,f)=>(arr||[]).filter(r=>Object.values(r).some(Boolean)).map(f).join('');
 return `<article class="card"><header><h3>${esc(a.nome||'Senza nome')}</h3><p>${esc([a.ruolo,a.luogo,a.fazione].filter(Boolean).join(' · ')||'NPC')}</p></header><div class="cb">
  ${a.parole||a.parla||a.ricordo?`<dl class="ct">${a.parole?`<dt>3 parole</dt><dd>${esc(a.parole)}</dd>`:''}${a.parla?`<dt>Parla</dt><dd>${esc(a.parla)}</dd>`:''}${a.ricordo?`<dt>Si ricorda per</dt><dd>${esc(a.ricordo)}</dd>`:''}</dl>`:''}
  ${rows(a.ob,r=>`<p><b>Obiettivo:</b> ${esc(r.a)}${r.b?` — ${esc(r.b)}`:''}</p>`)}
  ${a.aspetto||a.strani?`<p class="sec">Hooks</p>${a.aspetto?`<p>${nl(a.aspetto)}</p>`:''}${a.strani?`<p class="it">${nl(a.strani)}</p>`:''}`:''}
  ${a.probChi||a.probCome?`<p class="sec">Problema attuale</p><p>${nl(a.probChi)}${a.probCome?` → ${nl(a.probCome)}`:''}</p>`:''}
  ${rows(a.leg,r=>`<p>• <b>${esc(r.a)}</b>${r.b?`: ${esc(r.b)}`:''}</p>`).replace(/^/,a.leg?.some(r=>r.a||r.b)?'<p class="sec">Legami</p>':'')}
  ${a.segreto?`<p class="sec">Segreto</p><p class="it">${nl(a.segreto)}</p>${a.emerge?`<p><b>Può emergere:</b> ${nl(a.emerge)}</p>`:''}${a.chiSa?`<p><b>Chi lo sa:</b> ${nl(a.chiSa)}</p>`:''}`:''}
  ${a.combatte||a.esp?`<p class="sec">In gioco</p><p>${a.combatte||a.combatteRef?(()=>{const x=a.combatteRef&&items.find(i=>i.id===a.combatteRef);return x?`Se combatte: <button type="button" class="alink" data-open="${esc(x.id)}">${esc(x.nome)}</button>`:`Se combatte: <b>${esc(a.combatte)}</b>`})():''}${a.combatte&&a.esp?' · ':''}${a.esp?`Esperienza: ${esc(a.esp)}`:''}</p>`:''}
  ${rows(a.reg,r=>`<p><b>S.${esc(r.a)}</b> ${esc(r.b)}${r.c?` <span class="it">(PG: ${esc(r.c)})</span>`:''}</p>`).replace(/^/,a.reg?.some(r=>r.a||r.b||r.c)?'<p class="sec">Registro</p>':'')}</div></article>`}

/* ---------- bilanciamento ---------- */
/* Minion: danno fisso; esempi dall'SRD (nessuna tabella ufficiale per Tier) */
const MINEX={1:{n:'Giant Rat',diff:10,atk:-4,dmg:1,x:3},2:{n:'Conscript',diff:12,atk:0,dmg:6},3:{n:'Elemental Spark',diff:15,atk:0,dmg:5},4:{n:'Hallowed Soldier',diff:18,atk:2,dmg:10}};
const sg=n=>(+n>=0?'+':'')+n;
function minionChecks(a){const E=MINEX[a.tier]||MINEX[1],B=BENCH[a.tier]||BENCH[1],out=[];const add=(s,t)=>out.push([s,t]);
 const dm=String(a.danno||'').trim();
 if(/d/i.test(dm))add('b',`Danno «${dm}»: i Minion infliggono danno fisso, senza dadi. Scrivi solo un numero (es. ${E.dmg})`);
 else if(!/^\d+$/.test(dm))add('b','Danno mancante: scrivi un numero fisso');
 else add('i',`Danno fisso ${dm} · esempio SRD Tier ${a.tier}: ${E.n} ${E.dmg}`);
 add('i',`ATK ${sg(a.atk)} · i Minion stanno spesso sotto la media del Tier (${sg(B.atk)}): ${E.n} ha ${sg(E.atk)}`);
 add('i',`Difficoltà ${a.diff||'—'} · ${E.n} ha ${E.diff} (media del Tier ${B.diff})`);
 if(!a.x)add('w','Indica la X di Minion (X): ogni X danni di un PG abbatte un altro Minion');
 add('i','Niente soglie: un Minion cade al primo danno');
 if(!(a.feat||[]).some(f=>f.p))add('w','Nessuna caratteristica che costa Paura: ad esempio un attacco di gruppo, come quello del Giant Rat');
 return out}
function checks(a){if(a.kind==='adv'&&a.tipo==='Minion')return minionChecks(a);const B=BENCH[a.tier]||BENCH[1],out=[];const add=(s,t)=>out.push([s,t]);
 const dd=+a.diff-B.diff;add(Math.abs(dd)<=1?'':Math.abs(dd)<=3?'w':'b',`Difficoltà ${a.diff||'—'} · riferimento ${B.diff}${dd>1?' (più difficile da colpire)':dd<-1?' (più facile da colpire)':''}`);
 const da=+a.atk-B.atk;add(da===0?'':Math.abs(da)===1?'w':'b',`ATK ${+a.atk>=0?'+':''}${a.atk} · riferimento +${B.atk}`);
 if(a.kind==='adv'){
  if(a.tipo!=='Minion'){const r1=+a.mag/B.th[0],r2=+a.gra/B.th[1],off=Math.max(Math.abs(1-r1),Math.abs(1-r2));
   add(off<=.2?'':off<=.4?'w':'b',`Soglie ${a.mag}/${a.gra} · riferimento ${B.th[0]}/${B.th[1]}`)}
  const d=dice(a.danno),lo=dice(B.dmg[0]).avg,hi=dice(B.dmg[1]).avg;
  if(!d)add('b',`Danno «${a.danno}» non leggibile: scrivi ad es. 2d8+3`);
  else{const t=Object.keys(BENCH).find(k=>d.avg>=dice(BENCH[k].dmg[0]).avg*.9&&d.avg<=dice(BENCH[k].dmg[1]).avg*1.1);
   add(d.avg>=lo*.9&&d.avg<=hi*1.1?'':d.avg>=lo*.75&&d.avg<=hi*1.25?'w':'b',`Danno ${a.danno}: media ${d.avg} (${d.min}–${d.max}) · riferimento ${B.dmg[0]} – ${B.dmg[1]}${t&&+t!==+a.tier?` · tipico del Tier ${t}`:''}`)}
  if(a.tipo==='Horde'&&(!a.x||!a.hx))add('w','Horde: indica membri per PF e danno ridotto');
  if(['Leader','Support'].includes(a.tipo)&&!(a.feat||[]).some(f=>/allea|altri|avversari|alleat/i.test(f.d)))add('w',`${TL(a.tipo)}: di solito ha una caratteristica che fa agire o potenzia altri avversari`);
  if(a.tipo==='Solo'&&!(a.feat||[]).some(f=>f.t==='Reazione'))add('w','Solo: una Reazione lo aiuta a non subire passivamente il turno dei PG')}
 if(!(a.feat||[]).some(f=>f.p))add('w','Nessuna caratteristica che costa Paura: manca un momento memorabile');
 if(a.kind==='env'&&!(a.feat||[]).some(f=>f.q))add('w','Nessuna domanda per il tavolo nelle caratteristiche');
 return out}
function balanceHTML(){if(kind==='npc'){const n=(cur.combatteRef&&items.find(i=>i.id===cur.combatteRef))||items.find(i=>i.kind==='adv'&&(i.nome||'').trim().toLowerCase()===String(cur.combatte||'').trim().toLowerCase());
  return `<div class="bal"><h3>In combattimento</h3><p class="ref">${n?'Collegato all\'avversario salvato:':cur.combatte?'Nessun avversario salvato con questo nome.':'Indica un avversario salvato in «Se combatte» per vederne qui la carta.'}</p>${n?card(n):''}</div>`}
 const B=BENCH[cur.tier]||BENCH[1];
 const env=kind==='env'?checks({...cur,atk:B.atk}).filter(c=>!/^ATK/.test(c[1])):checks(cur);
 return `<div class="bal"><h3>Bilancia del Tier ${esc(cur.tier)}</h3>
 ${kind==='adv'?`<p class="ref">${esc(ADV_T[cur.tipo]||'')}</p>`:`<p class="ref">Riferimento SRD per gli ambienti: Difficoltà 11, 14, 17, 20 dal Tier 1 al 4.</p>`}
 <ul class="chkl">${env.map(([s,t])=>`<li><span class="dot ${s}"></span><span>${esc(t)}</span></li>`).join('')}</ul>
 ${kind==='adv'&&cur.tipo==='Minion'?`<button type="button" data-act="bench">Usa i valori dell'esempio SRD (${esc((MINEX[cur.tier]||MINEX[1]).n)})</button>
 <p class="ref" style="margin-top:10px">Per i Minion l'SRD non ha una tabella per Tier: il confronto usa un Minion ufficiale dello stesso Tier come esempio. I punti grigi sono solo informativi.</p>`:`<button type="button" data-act="bench">Applica i valori del Tier ${esc(cur.tier)}</button>
 <p class="ref" style="margin-top:10px">Riferimenti: tabella «Adversary Stats by Tier» dell'SRD. PF e Stress non hanno un riferimento unico: dipendono dal tipo.</p>`}</div>`}

/* ---------- markdown ---------- */
function md(a){const L=[];
 if(a.kind==='enc'){const c=encCalc(a),en=items.find(i=>i.id===a.env);L.push(`### Incontro: ${a.nome||'Senza nome'}`,`**${a.pg} PG · Tier ${a.tier} · Punti battaglia ${c.used}/${c.budget}**`);if(en)L.push(`**Ambiente:** ${en.nome}`);L.push('');(a.rows||[]).forEach(x=>L.push(`- ${x.n}× ${rowName(x)} (${TL(x.tipo)}, Tier ${x.tier})`));return L.join('\n')+'\n'}
 if(a.kind==='adv'){L.push(`### ${a.nome||'Senza nome'}`,`**Tier ${a.tier} · ${TL(a.tipo)}${a.tipo==='Horde'&&a.x?` (${a.x}/HP)`:''}**`);if(a.desc)L.push(`*${a.desc}*`);if(a.motivi)L.push('',`**Motivazioni e Tattiche:** ${a.motivi}`);
  L.push('',`> **Difficoltà:** ${a.diff} | **Soglie:** ${a.tipo==='Minion'?'—':a.mag+'/'+a.gra} | **PF:** ${a.pf||'—'} | **Stress:** ${a.stress||'—'}`,`> **ATK:** ${+a.atk>=0?'+':''}${a.atk} | **${a.attNome||'Attacco'}:** ${a.gitt} | ${a.danno} ${a.dt}`);if(a.esp)L.push(`> **Esperienza:** ${a.esp}`);
  L.push('','#### CARATTERISTICHE');[...autoFeat(a),...(a.feat||[]).filter(f=>f.n||f.d)].forEach(f=>L.push('',`***${f.n} – ${f.t}:*** ${f.p?'**Spendi una Paura** · ':''}${f.d||''}`));if(a.note)L.push('','---',`**Note GM:** ${a.note}`)}
 else if(a.kind==='env'){L.push(`### ${a.nome||'Senza nome'}`,`**Tier ${a.tier} · ${TL(a.tipo)}**`);if(a.desc)L.push(`*${a.desc}*`);if(a.impulsi)L.push('',`**Impulsi:** ${a.impulsi}`);
  L.push('',`> **Difficoltà:** ${a.diff}`);{const av=[...linked(a).map(x=>`${x.nome} (${TL(x.tipo)})`),a.avv].filter(Boolean).join(', ');if(av)L.push(`> **Avversari potenziali:** ${av}`)}L.push('','#### CARATTERISTICHE');
  (a.feat||[]).filter(f=>f.n||f.d).forEach(f=>{L.push('',`***${f.n} – ${f.t}:*** ${f.p?'**Spendi una Paura** · ':''}${f.d||''}`);if(f.q)L.push(`*${f.q}*`)});
  (a.cd||[]).filter(c=>c.n).forEach(c=>L.push('',`***${c.n} – Conto alla rovescia ${c.v} (${c.tipo}):*** ${c.desc?c.desc+' ':''}${c.eff?'**A 0:** '+c.eff:''}`));
  if(a.legami||a.segreti)L.push('','---');if(a.legami)L.push(`**Legami con la campagna:** ${a.legami}`);if(a.segreti)L.push(`**Segreti / Indizi:** ${a.segreti}`)}
 else{const t=(h,rows)=>{const r=(rows||[]).filter(x=>Object.values(x).some(Boolean)).map(x=>h.map((_,j)=>x[['a','b','c'][j]]??''));if(!r.length)r.push(h.map(()=>''));return['| '+h.join(' | ')+' |','|'+h.map(()=>'---').join('|')+'|',...r.map(x=>'| '+x.map(v=>String(v).replace(/\|/g,'/').replace(/\n/g,' ')).join(' | ')+' |')]};
  L.push(`## ${a.nome||'Senza nome'}`,'','### Quick Reference','',...t(['3 parole','Modo di parlare','Si ricorda per'],[{a:a.parole,b:a.parla,c:a.ricordo}]),'',`**Ruolo:** ${a.ruolo} · **Dove si trova:** ${a.luogo} · **Fazione:** ${a.fazione}`,
  '','### Descrizione','',...t(['Obiettivi','Come li raggiunge'],a.ob),'','### Hooks','',...t(['Aspetto / Oggetto distintivo','Dettagli strani'],[{a:a.aspetto,b:a.strani}]),
  '','### Problema attuale','',...t(['Chi/Cosa riguarda','Come prova a risolverlo'],[{a:a.probChi,b:a.probCome}]),'','### Legami','',...t(['Con chi','Tipo di legame'],a.leg),
  '','### Segreto','',`*${a.segreto||''}*`,'',...t(['Come può emergere','Chi altro lo sa'],[{a:a.emerge,b:a.chiSa}]),'','### In gioco','',`**Se combatte:** ${(a.combatteRef&&(items.find(i=>i.id===a.combatteRef)||{}).nome)||a.combatte||'—'}${a.esp?` — **Esperienza:** ${a.esp}`:''}`,
  '','### Registro','',...t(['Sessione','Cosa è cambiato','Cosa sanno i PG'],a.reg))}
 return L.join('\n')+'\n'}

/* ---------- archivio ---------- */
const encN=e=>(e.rows||[]).reduce((s,x)=>s+(+x.n||0),0);
const rowName=x=>{const a=x.ref&&items.find(i=>i.id===x.ref);return a?a.nome:x.nome};
const linked=e=>(e.avvRefs||[]).map(id=>items.find(i=>i.id===id)).filter(Boolean);
const advLinks=e=>linked(e).map(x=>`<button type="button" class="alink" data-open="${esc(x.id)}" title="Apri la scheda">${esc(x.nome)} <small>${esc(TL(x.tipo))} · T${esc(x.tier)}</small></button>`).join('');
let aboxSt=LS.get('forgia-abox',{});
const advBox=(e,ctx,label)=>{const l=linked(e),n=l.length;if(!n&&!e.avv)return'';const key=ctx+':'+e.id,open=aboxSt[key]??n<=4;
 return `<details class="abox" data-abox="${esc(key)}"${open?' open':''}><summary>${label||'Avversari potenziali'}${n?` <span class="acount">${n}</span>`:''}</summary>${n?`<div class="chiprow">${advLinks(e)}</div>`:''}${e.avv?`<p class="s" style="margin:6px 0 0">${esc(e.avv)}</p>`:''}</details>`};
const sub=a=>a.kind==='enc'?[`${encN(a)} ${encN(a)===1?'avversario':'avversari'} · ${a.pg} PG · Tier ${a.tier}`,(items.find(i=>i.id===a.env)||{}).nome].filter(Boolean).join(' · '):a.kind==='adv'?`Tier ${a.tier} · ${TL(a.tipo)} · Diff ${a.diff} · ${a.danno} ${a.dt}`:a.kind==='env'?`Tier ${a.tier} · ${TL(a.tipo)} · Diff ${a.diff}`:[a.parole,a.ricordo].filter(Boolean).join(' — ')||a.ruolo||'';
let fOpen=LS.get('forgia-fopen',false);
let af=LS.get('forgia-fl',{tier:'',tipo:'',dmin:'',dmax:'',sort:'nome'});
function renderFilters2(){const types=filt==='adv'?Object.keys(ADV_T):filt==='env'?Object.keys(ENV_T):filt==='all'?[...Object.keys(ADV_T),...Object.keys(ENV_T).filter(t=>t!=='Social')]:[];
 if(af.tipo&&!types.includes(af.tipo))af.tipo='';const noTier=filt==='npc',noDiff=filt==='npc'||filt==='enc';
 $('#filters2').innerHTML=`${noTier?'':`<label class="f"><span>Tier</span><select data-fl="tier"><option value="">Tutti</option>${[1,2,3,4].map(t=>`<option value="${t}"${+af.tier===t?' selected':''}>Tier ${t}</option>`).join('')}</select></label>`}
 ${types.length?`<label class="f"><span>Tipo</span><select data-fl="tipo"><option value="">Tutti</option>${types.map(t=>`<option value="${t}"${af.tipo===t?' selected':''}>${TL(t)}</option>`).join('')}</select></label>`:''}
 ${noDiff?'':`<label class="f"><span>Difficoltà da</span><input type="number" inputmode="numeric" data-fl="dmin" value="${esc(af.dmin)}" placeholder="min"></label><label class="f"><span>a</span><input type="number" inputmode="numeric" data-fl="dmax" value="${esc(af.dmax)}" placeholder="max"></label>`}
 <label class="f"><span>Ordina per</span><select data-fl="sort">${[['nome','Nome'],['tier','Tier'],['diff','Difficoltà'],['recenti','Ultime modifiche']].map(([v,l])=>`<option value="${v}"${af.sort===v?' selected':''}>${l}</option>`).join('')}</select></label>
 <div class="f fend"><span id="fcount"></span><button data-act="flReset">Azzera filtri</button></div>`;
 if(noTier)af.tier='';if(noDiff){af.dmin='';af.dmax=''}}
function renderList(){const q=$('#q').value.trim().toLowerCase();if(!$('#filters2').children.length)renderFilters2();
 $('#filters').innerHTML=[['all','Tutte'],['adv','Avversari'],['env','Ambienti'],['npc','NPC'],['enc','Incontri']].map(([k,l])=>`<button aria-pressed="${filt===k}" data-filt="${k}">${l} (${k==='all'?items.length:items.filter(i=>i.kind===k).length})</button>`).join('')+(()=>{const n=[af.tier,af.tipo,af.dmin,af.dmax].filter(v=>v!==''&&v!=null).length;return `<button class="ftog" data-act="fTog" aria-expanded="${fOpen}" aria-controls="filters2">Filtri ${fOpen?'▴':'▾'}${n?` <span class="fbadge">${n}</span>`:''}</button>`})();
 $('#filters2').hidden=!fOpen;
 const F=af,num=v=>v===''||v==null?null:+v,dmin=num(F.dmin),dmax=num(F.dmax);
 const res=items.filter(i=>(filt==='all'||i.kind===filt)&&(!q||JSON.stringify(i).toLowerCase().includes(q))
  &&(!F.tier||+i.tier===+F.tier)&&(!F.tipo||i.tipo===F.tipo)
  &&(dmin==null||(i.diff!==undefined&&i.diff!==''&&+i.diff>=dmin))&&(dmax==null||(i.diff!==undefined&&i.diff!==''&&+i.diff<=dmax)))
  .sort(F.sort==='tier'?(a,b)=>(+a.tier||9)-(+b.tier||9)||(a.nome||'').localeCompare(b.nome||''):F.sort==='diff'?(a,b)=>(+a.diff||99)-(+b.diff||99)||(a.nome||'').localeCompare(b.nome||''):F.sort==='recenti'?(a,b)=>(b.upd||0)-(a.upd||0):(a,b)=>(a.nome||'').localeCompare(b.nome||''));
 const active=F.tier||F.tipo||F.dmin!==''||F.dmax!=='';$('#fcount').textContent=`${res.length} ${res.length===1?'risultato':'risultati'}${active?' con i filtri attivi':''}`;
 $('#list').innerHTML=res.length?`<div class="grid">${res.map(i=>`<div class="tile"><button class="tmain" data-open="${esc(i.id)}"><span class="k">${KIND[i.kind]}</span><b>${esc(i.nome||'Senza nome')}</b><span class="s">${esc(sub(i))}</span></button><div class="tacts"><button class="tedit" data-edit="${esc(i.id)}" aria-label="Modifica ${esc(i.nome||'scheda')}">Modifica</button><button class="tedit tdel" data-delask2="${esc(i.id)}" aria-label="Elimina ${esc(i.nome||'scheda')}">Elimina</button>${i.kind==='enc'?`<button class="tedit tgo" data-gotrk="${esc(i.id)}" aria-label="Apri ${esc(i.nome||'incontro')} nel Tracker">Tracker →</button>`:''}</div></div>`).join('')}</div>`
  :`<div class="empty">${items.length?'Nessuna scheda corrisponde alla ricerca.':'L\'archivio è vuoto: crea la prima scheda da Avversario, Ambiente o NPC e premi Salva.'}</div>`;
}
function openSheet(html){$('#sheetIn').innerHTML=html;$('#sheet').classList.add('on')}
function closeSheet(){$('#sheet').classList.remove('on');sheetCur=null;sheetBack=[]}
let sheetCur=null,sheetBack=[];
function showItem(id,confirmDel,fromSheet){const i=items.find(x=>x.id===id);if(!i)return;if(fromSheet==='back'){}else if(fromSheet&&sheetCur&&sheetCur!==id)sheetBack.push(sheetCur);else if(!fromSheet)sheetBack=[];sheetCur=id;
 openSheet(`<div class="acts">${sheetBack.length?`<button data-act="sback">← ${esc((items.find(x=>x.id===sheetBack[sheetBack.length-1])||{}).nome||'Indietro')}</button><button data-act="close">Chiudi</button>`:'<button data-act="close">← Indietro</button>'}${i.kind==='enc'?`<button class="pri" data-gotrk="${esc(id)}">Apri nel Tracker →</button>`:''}<button data-edit="${esc(id)}">Modifica</button><button data-copy="${esc(id)}">Copia markdown</button><button data-dl="${esc(id)}">Scarica .md</button><button data-dup="${esc(id)}">Duplica</button>
 ${confirmDel?`<button class="dan" data-delok="${esc(id)}">Conferma eliminazione</button>`:`<button class="dan" data-delask="${esc(id)}">Elimina</button>`}</div>${card(i)}`)}

/* ---------- salvataggio ---------- */
const uid=()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2));
/* Client for the local Express server: every card is saved in the JSON file of its kind (data/*.json). */
async function api(url,method='GET',body){
 const r=await fetch(url,{method,headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined});
 if(!r.ok){const e=new Error('HTTP '+r.status);if(r.status===413)e.code='quota_exceeded';throw e}
 return r.json()}
/* Redraws what depends on the cards after they change (it replaces the old live-sync callback). */
function itemsChanged(){const h=location.hash.slice(1)||'archivio';renderList();
 if(h==='incontro')renderEnc();else if(h==='tracker')renderTracker();
 else if(VIEW_KIND[h]){if(cur&&!$('#form').contains(document.activeElement))$('#form').innerHTML=formHTML();paint()}}
async function store(it){it.upd=Date.now();
 await api(`/api/schede/${it.kind}/${encodeURIComponent(it.id)}`,'PUT',JSON.parse(JSON.stringify(it)));
 items=items.filter(x=>x.id!==it.id).concat(it);itemsChanged()}
async function unstore(id){const it=items.find(x=>x.id===id);if(!it)return;
 await api(`/api/schede/${it.kind}/${encodeURIComponent(id)}`,'DELETE');
 items=items.filter(x=>x.id!==id);itemsChanged()}
const setSync=t=>$('#sync').textContent=t;

/* ---------- copia / scarica ---------- */
/** Downloads a file from the browser (Blob + temporary link). */
function saveFile(filename,text){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:filename.endsWith('.json')?'application/json':'text/markdown'}));a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function fallback(text){openSheet(`<div class="acts"><button data-act="close">← Chiudi</button></div><div class="bal"><h3>Markdown</h3><p class="ref">Seleziona e copia il testo.</p><textarea style="min-height:360px" readonly>${esc(text)}</textarea></div>`)}
function copy(text,btn){navigator.clipboard?.writeText(text).then(()=>{const o=btn.textContent;btn.textContent='Copiato ✓';setTimeout(()=>btn.textContent=o,1500)},()=>fallback(text))??fallback(text)}
async function download(it){const text=md(it);try{saveFile((it.nome||'scheda').replace(/[^\w\-àèéìòù ]/gi,'').trim().replace(/\s+/g,'-')+'.md',text)}catch{fallback(text)}}

/* ---------- editor ---------- */
function paint(){$('#preview').innerHTML=card(cur);$('#balance').innerHTML=balanceHTML();$('#dirty').textContent=isDirty()?'Modifiche non salvate':cur.id?'Salvata nell\'archivio':''}
function loadEditor(){cur=getCur(kind);$('#edTitle').textContent=(cur.id?'':'Nuovo ')+KIND[kind]+(cur.id&&cur.nome?' · '+cur.nome:'');$('#form').innerHTML=formHTML();paint()}
function touch(){drafts[kind]=cur;LS.set('forgia-drafts',drafts);paint()}
function onField(e){const t=e.target;
 if(t.dataset.k){let v=t.value;if(t.hasAttribute('data-num'))v=v===''?'':+v;cur[t.dataset.k]=v;
  touch();if(t.dataset.k==='tipo'&&kind==='adv'&&e.type==='input'){$('#form').innerHTML=formHTML();$('#form [data-k=tipo]').focus()}}
 else if(t.dataset.l){cur[t.dataset.l][+t.dataset.i][t.dataset.c]=t.type==='checkbox'?t.checked:t.value;touch()}}
$('#form').addEventListener('input',onField);
$('#form').addEventListener('change',e=>{const t=e.target;if(t.dataset.cbref!==undefined){const a=items.find(i=>i.id===t.value);cur.combatteRef=t.value;cur.combatte=a?a.nome:'';touch();return}if(!t.dataset.avvadd||!t.value)return;cur.avvRefs=[...(cur.avvRefs||[]),t.value];$('#form').innerHTML=formHTML();touch()});
$('#form').addEventListener('click',e=>{const b=e.target.closest('[data-avvx]');if(!b)return;cur.avvRefs.splice(+b.dataset.avvx,1);$('#form').innerHTML=formHTML();touch()});$('#form').addEventListener('change',e=>{if(e.target.type==='checkbox')onField(e)});
$('#form').addEventListener('click',e=>{const a=e.target.closest('[data-add]'),d=e.target.closest('[data-del]');
 if(a){cur[a.dataset.add].push(ROW[a.dataset.add](kind));$('#form').innerHTML=formHTML();touch()}
 if(d){cur[d.dataset.del].splice(+d.dataset.i,1);$('#form').innerHTML=formHTML();touch()}});

/* ---------- incontro ---------- */
const blankEnc=()=>({pg:4,tier:1,easy:false,hard:false,boost:false,env:'',rows:[],nome:'',id:''});
let enc=LS.get('forgia-enc',blankEnc());
function loadEnc(it){enc={...blankEnc(),...JSON.parse(JSON.stringify(it))};delete enc.kind;delete enc.upd;renderEnc()}
function encCalc(enc){const r=enc.rows.filter(x=>x.n>0),pg=Math.max(1,+enc.pg||1);let adj=0;const notes=[];
 if(enc.easy){adj-=1;notes.push('−1 più facile o breve')}if(enc.hard){adj+=2;notes.push('+2 più difficile o lungo')}if(enc.boost){adj-=2;notes.push('−2 danno potenziato')}
 if(r.filter(x=>x.tipo==='Solo').reduce((s,x)=>s+x.n,0)>=2){adj-=2;notes.push('−2 due o più Solo')}
 if(r.some(x=>+x.tier<+enc.tier)){adj+=1;notes.push('+1 avversari di Tier inferiore')}
 if(r.length&&!r.some(x=>['Bruiser','Horde','Leader','Solo'].includes(x.tipo))){adj+=1;notes.push('+1 nessun Bruiser, Horde, Leader o Solo')}
 const budget=3*pg+2+adj;const used=r.reduce((s,x)=>s+(x.tipo==='Minion'?Math.ceil(x.n/pg):x.n*COST[x.tipo]),0);return{budget,used,notes,pg}}
function renderEnc(){LS.set('forgia-enc',enc);const c=encCalc(enc),advs=items.filter(i=>i.kind==='adv').sort((a,b)=>(a.nome||'').localeCompare(b.nome||''));
  $('#encForm').innerHTML=`<fieldset><legend>1 · Il gruppo</legend><p class="hint">Quanti PG combattono e quanto deve essere duro lo scontro.</p><div class="g">
 <label class="f"><span>PG in combattimento</span><input type="number" min="1" data-e="pg" value="${esc(enc.pg)}"></label>
 <label class="f"><span>Tier del gruppo</span><select data-e="tier">${[1,2,3,4].map(t=>`<option value="${t}"${+enc.tier===t?' selected':''}>Tier ${t}</option>`).join('')}</select></label></div>
 <label class="chk" style="color:var(--ink)"><input type="checkbox" data-e="easy"${enc.easy?' checked':''}>Scontro più facile o breve</label>
 <label class="chk" style="color:var(--ink)"><input type="checkbox" data-e="hard"${enc.hard?' checked':''}>Scontro più difficile o lungo</label>
 <label class="chk" style="color:var(--ink)"><input type="checkbox" data-e="boost"${enc.boost?' checked':''}>+1d4 (o +2) ai danni di tutti gli avversari</label></fieldset>
 <fieldset><legend>2 · Dove si combatte</legend><div class="g"><label class="f w"><span>Dove si svolge lo scontro</span><select data-env="1"><option value="">Nessun ambiente</option>${items.filter(i=>i.kind==='env').sort((a,b)=>(a.nome||'').localeCompare(b.nome||'')).map(a=>`<option value="${esc(a.id)}"${a.id===enc.env?' selected':''}>${esc(a.nome)} · T${esc(a.tier)} ${esc(TL(a.tipo))}</option>`).join('')}</select></label></div>
 ${(()=>{const e=items.find(i=>i.id===enc.env);return e?`<div style="margin-top:10px">${advBox(e,'enc','Avversari potenziali · tocca per consultarli')}</div>`:''})()}</fieldset>
 <fieldset><legend>3 · Avversari</legend><p class="hint">Punti battaglia: <b>${c.used} / ${c.budget}</b> · ${c.budget-c.used>0?`restano ${c.budget-c.used}`:c.budget-c.used===0?'budget esatto':`sforato di ${c.used-c.budget}`}</p>
 ${(()=>{const e=items.find(i=>i.id===enc.env),l=e?linked(e):[];return l.length?`<p class="hint" style="margin:4px 0 6px">Dall'ambiente, tocca per aggiungere:</p><div class="chiprow" style="margin-bottom:10px">${l.map(x=>`<button type="button" class="alink" data-eaddid="${esc(x.id)}">+ ${esc(x.nome)} <small>${esc(TL(x.tipo))}</small></button>`).join('')}</div>`:''})()}<div class="g">
 <label class="f w"><span>Aggiungi dall'archivio</span><select data-eadd="arch"><option value="">Scegli…</option>${advs.map(a=>`<option value="${esc(a.id)}">${esc(a.nome)} · T${esc(a.tier)} ${esc(TL(a.tipo))}</option>`).join('')}</select></label>
 <label class="f w"><span>Oppure un avversario generico</span><select data-eadd="gen"><option value="">Scegli il tipo…</option>${Object.keys(COST).map(t=>`<option value="${t}">${TL(t)}</option>`).join('')}</select></label></div>
 ${enc.rows.length?`<table class="stack etab" style="margin-top:14px"><colgroup><col><col class="c-tipo"><col class="c-n"><col class="c-p"><col class="c-x"></colgroup><thead><tr><th>Avversario</th><th>Tipo</th><th>Quanti</th><th class="n">Punti</th><th></th></tr></thead><tbody>${enc.rows.map((x,i)=>`<tr class="${x.n?'':'zero'}"><td>${esc(rowName(x))}</td><td>${esc(TL(x.tipo))} · T${esc(x.tier)}</td><td><span class="step"><button data-en="${i}" data-d="-1" aria-label="Meno"${x.n?'':' disabled'}>−</button><b class="cnt">${x.n}</b><button data-en="${i}" data-d="1" aria-label="Più">+</button></span></td><td class="n">${x.n?(x.tipo==='Minion'?Math.ceil(x.n/c.pg):x.n*COST[x.tipo]):0}</td><td><button class="x" data-enx="${i}" aria-label="Togli ${esc(rowName(x))} dall'incontro">✕</button></td></tr>`).join('')}</tbody></table>`:'<p class="hint" style="margin-top:12px">Nessun avversario ancora.</p>'}</fieldset>
 <fieldset><legend>4 · Salva e gioca</legend><div class="g">
 <label class="f w"><span>Nome dell'incontro</span><input data-encname="1" value="${esc(enc.nome||'')}" placeholder="Es. Agguato al Guado delle Ossa"></label></div>
 <div class="acts" style="margin-top:12px"><button class="pri" data-act="encSave">${enc.id?'Salva modifiche':'Salva in archivio'}</button>${enc.id?'<button data-act="encSaveNew">Salva come nuovo</button>':''}<button data-act="encGo">Vai al Tracker →</button><span class="st" id="encSt">${enc.id?'Caricato dall\'archivio':''}</span></div>
</fieldset>`;
 const left=c.budget-c.used,pct=Math.min(100,c.budget>0?c.used/c.budget*100:0);
 $('#encSum').innerHTML=`<h3>Punti battaglia</h3><p class="big">${c.used} <span style="font-size:22px;color:var(--mute)">/ ${c.budget}</span></p>
 <div class="meter" style="margin:12px 0"><i class="${left<0?'over':''}" style="width:${pct}%"></i></div>
 <p><b>${left>0?`Restano ${left} punti`:left===0?'Budget esatto':`Sforato di ${-left} punti`}</b></p>
 ${(()=>{const e=items.find(i=>i.id===enc.env);return e?`<p>Ambiente: <b>${esc(e.nome)}</b></p>`:''})()}<p class="ref">Budget: (3 × ${c.pg} PG) + 2${c.notes.length?' · '+esc(c.notes.join(' · ')):''}</p>
 <p class="ref">Costi: Minion 1 per gruppo grande quanto il party · Social, Support 1 · Horde, Ranged, Skulk, Standard 2 · Leader 3 · Bruiser 4 · Solo 5 (SRD).</p>`}
$('#encForm').addEventListener('input',e=>{if(e.target.dataset.encname){enc.nome=e.target.value;LS.set('forgia-enc',enc)}});
$('#encForm').addEventListener('change',e=>{const t=e.target;if(t.dataset.env){enc.env=t.value;renderEnc();return}
 if(t.dataset.e){enc[t.dataset.e]=t.type==='checkbox'?t.checked:+t.value;renderEnc()}
 if(t.dataset.eadd&&t.value){if(t.dataset.eadd==='arch'){const a=items.find(i=>i.id===t.value);const ex=enc.rows.find(r=>r.ref===a.id);ex?ex.n++:enc.rows.push({ref:a.id,nome:a.nome,tipo:a.tipo,tier:a.tier,n:1})}
  else{const ex=enc.rows.find(r=>!r.ref&&r.tipo===t.value);ex?ex.n++:enc.rows.push({nome:t.value+' generico',tipo:t.value,tier:enc.tier,n:1})}renderEnc()}});
$('#encForm').addEventListener('click',e=>{const q=e.target.closest('[data-eaddid]');if(q){const a=items.find(i=>i.id===q.dataset.eaddid);if(a){const ex=enc.rows.find(r=>r.ref===a.id);ex?ex.n++:enc.rows.push({ref:a.id,nome:a.nome,tipo:a.tipo,tier:a.tier,n:1});renderEnc()}return}
 const x=e.target.closest('[data-enx]');if(x){enc.rows.splice(+x.dataset.enx,1);renderEnc();return}
 const b=e.target.closest('[data-en]');if(!b)return;const r=enc.rows[+b.dataset.en];r.n=Math.max(0,r.n+ +b.dataset.d);renderEnc()});

/* ---------- tracker ---------- */
function gm(c){if(c.tipo==='Minion'&&c.mem==null){c.mem=1;c.dead=c.out?1:0}return c}
function mkG(a,generic,size){const c=mkC(a,generic),base=a.nome||a.tipo,k=trk.cs.filter(x=>x.ref===c.ref&&x.mem!=null).length+1;c.mem=Math.max(1,size);c.dead=0;c.nome=`${base} · gruppo ${k}`;return c}
function addMinions(a,generic,n,pg){pg=Math.max(1,+pg||4);let left=n;while(left>0){const sz=Math.min(pg,left);trk.cs.push(mkG(a,generic,sz));left-=sz}}
function importEnc(e){trk.cs=[];trk.ecd={};trk.env=e.env||'';(e.rows||[]).forEach(r=>{if(!(r.n>0))return;const a=r.ref&&items.find(i=>i.id===r.ref),src=a||genAdv(r.tipo,r.tier);
  if(r.tipo==='Minion')addMinions(src,!a,r.n,e.pg);else for(let k=0;k<r.n;k++)trk.cs.push(mkC(src,!a))});
 addLog(`Caricato l'incontro${e.nome?' «'+e.nome+'»':''}: ${(e.rows||[]).reduce((s,r)=>s+(+r.n||0),0)} avversari`);saveT()}
function goTracker(e){importEnc(e);closeSheet();if(location.hash==='#tracker')renderTracker();else location.hash='tracker'}
let trk=LS.get('forgia-trk',{tgt:{ev:12,mag:7,gra:14,mass:false},cds:[],cs:[],log:[],expr:'2d6+3'}),fear=LS.get('forgia-fear',0),fearTimer=null,lastFearSent=null;
const R=n=>1+Math.floor(Math.random()*n);
function roll(expr){const e=String(expr||'').replace(/\s/g,'');const m=e.match(/^(\d*)d(\d+)([+-]\d+)?$/i);
 if(m){const n=Math.min(+(m[1]||1),40),f=+m[2],b=+(m[3]||0),rolls=Array.from({length:n},()=>R(f));return{rolls,b,sum:rolls.reduce((a,x)=>a+x,0),max:n*f}}
 return /^-?\d+$/.test(e)?{rolls:[],b:+e,sum:0,max:0}:null}
const fmt=(r,crit)=>`[${r.rolls.join(', ')}]${crit&&r.max?` +${r.max} crit`:''}${r.b?(r.b>0?' +':' ')+r.b:''}`;
function marks(d,mag,gra,mass){if(d<=0)return 0;if(mass&&d>=2*gra)return 4;return d>=gra?3:d>=mag?2:1}
const MK=['nessun PF','1 PF (Minore)','2 PF (Maggiore)','3 PF (Grave)','4 PF (danno massiccio)'];
function saveT(){LS.set('forgia-trk',trk)}
function addLog(t,c=''){trk.log.unshift({t,c});trk.log=trk.log.slice(0,30)}
function mkC(a,generic){const same=trk.cs.filter(c=>c.ref===(a.id||a.tipo)).length;const est=!a.pf;
 return{cid:uid(),ref:a.id||a.tipo,orig:a.nome||a.tipo,nome:(a.nome||a.tipo)+(same?` #${same+1}`:''),tipo:a.tipo,diff:+a.diff||11,mag:+a.mag||0,gra:+a.gra||0,
  pfMax:+a.pf||(a.tipo==='Minion'?1:5),stMax:+a.stress||3,est:est||generic,atk:+a.atk||0,danno:a.danno||'1d6',dt:a.dt||'fis',attNome:a.attNome||'Attacco',gitt:a.gitt||'Melee',x:+a.x||0,hx:a.hx||'',pf:0,st:0,out:false,last:''}}
function genAdv(tipo,tier){const B=BENCH[tier]||BENCH[1];if(tipo==='Minion'){const E=MINEX[tier]||MINEX[1];return{tipo,nome:'Minion generico',diff:E.diff,atk:E.atk,danno:String(E.dmg),dt:'fis',x:E.x||0,pf:1,stress:1}}return{tipo,nome:tipo+' generico',diff:B.diff,mag:B.th[0],gra:B.th[1],atk:B.atk,danno:B.mid,dt:'fis'}}
function setFear(v){fear=Math.max(0,Math.min(12,v));LS.set('forgia-fear',fear);renderFear();
 clearTimeout(fearTimer);fearTimer=setTimeout(async()=>{if(lastFearSent===fear)return;lastFearSent=fear;try{await api('/api/stato','PUT',{paura:fear})}catch{}},500)}
function renderFear(){const fb=$('#fearbox');if(!fb)return;
 fb.innerHTML=`<h3>Paura</h3><button data-fear="-1" aria-label="Spendi una Paura">−</button><span class="big">${fear}</span><button data-fear="1" aria-label="Guadagna una Paura">+</button><div class="fpips">${Array.from({length:12},(_,i)=>`<i class="${i<fear?'on':''}"></i>`).join('')}</div><span style="font-size:14px;color:#b9b6c9">max 12 · resta tra le sessioni</span>`}
const DRE=/\b(\d*d\d+(?:\s*[+\-]\s*\d+(?!\d|\s*d\d))?)(?![\w])/gi;
const dl=(html,ctx,cid)=>String(html).replace(DRE,m=>{const e=m.replace(/\s/g,'');return `<button type="button" class="dlink" data-roll="${e}" data-ctx="${esc(ctx||'')}"${cid?` data-cid="${cid}"`:''} title="Tira ${e}">🎲 ${m}</button>`});
function cmbHTML(c){const horde=c.tipo==='Horde'&&c.hx&&c.pf>=Math.ceil(c.pfMax/2);const dmg=horde?c.hx:c.danno;
 const pips=(n,v,k)=>Array.from({length:n},(_,i)=>`<button class="${i<v?'on':''}" data-pip="${k}" data-c="${c.cid}" data-i="${i}" aria-label="${k==='pf'?'PF':k==='mem'?'Membro':'Stress'} ${i+1}">.</button>`).join('');
 const a=items.find(i=>i.id===c.ref),feats=a?[...autoFeat(a),...(a.feat||[]).filter(f=>f.n||f.d)]:autoFeat({tipo:c.tipo,x:c.x,hx:c.hx}),orig=a?a.nome:c.orig;
 const info=a&&(a.motivi||a.esp||a.desc);
 return `<article class="cmb${c.out?' out':''}"><div><div class="chead"><div class="cname"><input data-ren="${c.cid}" value="${esc(c.nome)}" aria-label="Nome in questo incontro" maxlength="60"><span class="pen" aria-hidden="true">✎</span></div><button class="x crm" data-rmc="${c.cid}" aria-label="Togli ${esc(c.nome)} dallo scontro" title="Togli dallo scontro">✕</button></div>
 ${orig&&!c.nome.startsWith(orig)?`<div class="s">Scheda: ${esc(orig)}</div>`:''}${c.est?'<span class="tag" style="margin:0">valori stimati</span>':''}
 <div class="s">${esc(TL(c.tipo))} · Diff <b>${c.diff}</b> · ${c.tipo==='Minion'?`Minion (${c.x||'?'})`:`Soglie <b>${c.mag}/${c.gra}</b>`} · ATK ${c.atk>=0?'+':''}${c.atk} · ${esc(c.attNome)} ${dl(esc(dmg),c.nome+' · '+c.attNome,c.cid)} ${esc(c.dt)}${horde?' (Horde ridotta)':''}</div></div>
 ${c.tipo==='Minion'?(gm(c),`<div class="pips mem"><span>Vivi ${c.mem-c.dead}/${c.mem}</span>${pips(c.mem,c.dead,'mem')}</div><div class="gline"><span class="s">Membri del gruppo</span><span class="step"><button class="gsz" data-gm="${c.cid}" data-d="-1" aria-label="Un membro in meno"${c.mem<=1?' disabled':''}>−</button><b class="cnt">${c.mem}</b><button class="gsz" data-gm="${c.cid}" data-d="1" aria-label="Un membro in più">+</button></span></div>`):`<div class="pips"><span>PF ${c.pf}/${c.pfMax}</span>${pips(c.pfMax,c.pf,'pf')}</div>`}
 <div class="pips st"><span>Stress ${c.st}/${c.stMax}</span>${pips(c.stMax,c.st,'st')}</div>
 <div class="cacts"><button class="pri" data-atk="${c.cid}">⚔ Attacca</button><div class="dmg"><input type="number" inputmode="numeric" min="0" data-dmgin="${c.cid}" placeholder="Danni" aria-label="Danni subiti da ${esc(c.nome)}"><button data-dmg="${c.cid}">Applica</button></div></div>
 ${feats.length||info?`<details class="cfeat" data-cfo="${c.cid}"${trk.openF?.[c.cid]?' open':''}><summary>Caratteristiche${feats.length?` (${feats.length})`:''}${feats.some(f=>f.p)?' <span class="fear">Paura</span>':''}</summary>
 ${a&&a.motivi?`<p><b>Motivazioni e tattiche:</b> ${esc(a.motivi)}</p>`:''}${a&&a.esp?`<p><b>Esperienza:</b> ${esc(a.esp)}</p>`:''}
 ${feats.map((f,i)=>`<div class="feat2"><p><b>${esc(f.n||'Senza nome')}</b> – ${esc(f.t)}${f.p?'<span class="fear">Paura</span>':''}</p>${f.d?`<p>${dl(nl(f.d),c.nome+' · '+(f.n||''),c.cid)}</p>`:''}
 ${f.p?`<div class="row"><button data-cfu="${c.cid}" data-i="${i}"${fear<1?' disabled':''}>Usa · spendi 1 Paura</button></div>`:f.t!=='Passiva'?`<div class="row"><button data-cfu="${c.cid}" data-i="${i}">Usa</button></div>`:''}</div>`).join('')}</details>`:''}
 ${c.last?`<p class="last">${esc(c.last)}</p>`:''}</article>`}
function envHTML(){const e=items.find(i=>i.id===trk.env);if(!e)return'';
 return `<details class="envb" open><summary><b>${esc(e.nome)}</b> <span class="s">Tier ${esc(e.tier)} · ${esc(TL(e.tipo))} · Diff ${esc(e.diff)}</span></summary>
 ${e.impulsi?`<p><b>Impulsi:</b> ${esc(e.impulsi)}</p>`:''}<div style="margin:6px 0">${advBox(e,'trk')}</div>
 ${(e.feat||[]).filter(f=>f.n||f.d).map((f,i)=>`<div class="feat2"><p><b>${esc(f.n||'Senza nome')}</b> – ${esc(f.t)}${f.p?'<span class="fear">Paura</span>':''}</p>${f.d?`<p>${dl(nl(f.d),e.nome+' · '+(f.n||''))}</p>`:''}${f.q?`<p class="q2">${nl(f.q)}</p>`:''}
 <div class="row">${f.p?`<button data-envf="${i}"${fear<1?' disabled':''}>Usa · spendi 1 Paura</button>`:`<button data-envf="${i}">Usa</button>`}</div></div>`).join('')}
 ${(e.cd||[]).filter(c=>c.n).map((c,i)=>{const k=e.id+':'+i,st=parseInt(c.v)||1,v=trk.ecd?.[k]??st;
  return `<div class="feat2 ecd${v<=0?' zero':''}"><div class="ecdh"><span class="ecdv">${v}</span><div><p><b>${esc(c.n)}</b> <span class="s">${esc(c.tipo)} · da ${st}</span></p><p class="q2">${esc(CDH[c.tipo]||'')}</p></div></div>
  ${c.desc?`<p>${dl(nl(c.desc),e.nome+' · '+c.n)}</p>`:''}${c.eff?`<p>${v<=0?'<b>Si attiva:</b> ':'A 0: '}${dl(nl(c.eff),e.nome+' · '+c.n)}</p>`:''}<div class="row"><button class="cdb" data-ecd="${i}" data-n="1" aria-label="Scendi di 1">−1</button><button class="cdb" data-ecd="${i}" data-n="-1" aria-label="Sali di 1">+1</button><button data-ecdr="${i}">Ricomincia</button></div></div>`}).join('')}</details>`}
function renderTracker(){if(!$('#v-tracker').classList.contains('on'))return;saveT();renderFear();
 $('#tEnv').innerHTML=`<option value="">Nessun ambiente</option>${items.filter(i=>i.kind==='env').sort((a,b)=>(a.nome||'').localeCompare(b.nome||'')).map(a=>`<option value="${esc(a.id)}"${a.id===trk.env?' selected':''}>${esc(a.nome)} · T${esc(a.tier)}</option>`).join('')}`;

 $('#tAdd').innerHTML=`<option value="">Scegli un avversario…</option>${items.filter(i=>i.kind==='adv').sort((a,b)=>(a.nome||'').localeCompare(b.nome||'')).map(a=>`<option value="${esc(a.id)}">${esc(a.nome)} · T${esc(a.tier)} ${esc(TL(a.tipo))}</option>`).join('')}<optgroup label="Generico (Tier del gruppo: ${enc.tier})">${Object.keys(COST).map(t=>`<option value="gen:${t}">${TL(t)} generico</option>`).join('')}</optgroup>`;
 $('#cmbs').innerHTML=trk.cs.length?`<div class="cgrid">${trk.cs.map(cmbHTML).join('')}</div>`:`<div class="empty">Nessun avversario in campo. Importa quelli preparati in «Incontro» o aggiungili dall'archivio.</div>`;
  $('#tSide').innerHTML=envHTML()+`<div class="bal"><h3>Tira i dadi</h3><div class="row"><input id="expr" value="${esc(trk.expr)}" style="width:140px" aria-label="Espressione"><button data-act="rollx">Tira</button><button data-act="d20">d20</button></div></div>
 <div class="bal"><h3>Conti alla rovescia</h3>${trk.cds.map((d,i)=>`<div class="row" style="align-items:center;margin-bottom:8px"><b style="flex:1">${esc(d.nome)}</b><span class="step"><button data-cd="${i}" data-d="-1" aria-label="Meno">−</button><b style="min-width:2ch;text-align:center${d.v<=0?';color:var(--fear)':''}">${d.v}</b><button data-cd="${i}" data-d="1" aria-label="Più">+</button></span><button class="x" data-cdx="${i}" aria-label="Rimuovi">✕</button></div>`).join('')}
 <div class="row"><input id="cdN" placeholder="Nome" style="flex:1;width:auto"><input id="cdV" type="number" value="4" style="width:70px" aria-label="Partenza"><button data-act="cdAdd">Aggiungi</button></div></div>
 <div class="bal"><h3>Registro tiri</h3>${trk.log.length?`<ul class="log">${trk.log.map(l=>`<li class="${l.c}">${esc(l.t)}</li>`).join('')}</ul>`:'<p class="ref">I risultati compariranno qui.</p>'}</div>`}
function attack(c){const d=R(20),tot=d+c.atk,crit=d===20;
 let t=`${c.nome} → d20 ${d} ${c.atk>=0?'+':''}${c.atk} = ${tot}${crit?'':' (colpisce se ≥ Evasione del PG)'} · `;
 const horde=c.tipo==='Horde'&&c.hx&&c.pf>=Math.ceil(c.pfMax/2);const r=roll(horde?c.hx:c.danno);
 if(!r){t+=`il danno «${c.danno}» non è leggibile`;c.last=t;addLog(t,'hit');return}
 const dmg=r.sum+r.b+(crit?r.max:0);
 t+=`${crit?'20 NATURALE, CRITICO! ':''}${r.rolls.length?`danno ${fmt(r,crit)} = ${dmg}`:`danno fisso ${dmg}`} ${c.dt}`;if(c.tipo==='Minion'){gm(c);const al=c.mem-c.dead;if(al>1)t+=` ciascuno · in gruppo (${al} vivi): ${al*dmg} ${c.dt}`}c.last=t;addLog(t,crit?'crit':'hit')}
function applyDmg(c,n){if(!(n>0))return;let t;
 if(c.tipo==='Minion'){gm(c);const al=c.mem-c.dead,kills=1+(c.x?Math.floor(n/c.x):0),act=Math.min(kills,al),over=kills-act;c.dead+=act;c.out=c.dead>=c.mem;c.pf=c.out?c.pfMax:0;
  t=`${c.nome} subisce ${n}: abbattuti ${act}${c.x?` (1 + ${Math.floor(n/c.x)} extra con Minion (${c.x}))`:''} · restano ${c.mem-c.dead}/${c.mem}${over>0?` · altri ${over} da abbattere in un gruppo vicino a portata`:''}`}
 else{const m=marks(n,c.mag,c.gra,false);c.pf=Math.min(c.pfMax,c.pf+m);if(c.pf>=c.pfMax)c.out=true;
  t=`${c.nome} subisce ${n} danni → segna ${MK[m]}${c.out?' · SCONFITTO':` (PF ${c.pf}/${c.pfMax})`}`}
 c.last=t;addLog(t,'hit')}
$('#tEnv').addEventListener('change',e=>{trk.env=e.target.value;renderTracker()});
$('#tAdd').addEventListener('change',e=>{const v=e.target.value;if(!v)return;
 if(v.startsWith('gen:')){const g=genAdv(v.slice(4),enc.tier);g.tipo==='Minion'?addMinions(g,true,enc.pg,enc.pg):trk.cs.push(mkC(g,true))}else{const a=items.find(i=>i.id===v);if(a)a.tipo==='Minion'?addMinions(a,false,enc.pg,enc.pg):trk.cs.push(mkC(a))}renderTracker()});
$('#v-tracker').addEventListener('toggle',e=>{const d=e.target;if(!d.dataset||!d.dataset.cfo)return;trk.openF=trk.openF||{};trk.openF[d.dataset.cfo]=d.open;saveT()},true);
$('#v-tracker').addEventListener('change',e=>{const t=e.target;if(t.dataset.ren){const c=trk.cs.find(x=>x.cid===t.dataset.ren);const v=t.value.trim();if(c&&v&&v!==c.nome){addLog(`${c.nome} ora si chiama «${v}»`);c.nome=v;renderTracker()}else if(c&&!v)t.value=c.nome;return}if(t.dataset.tg){trk.tgt[t.dataset.tg]=t.type==='checkbox'?t.checked:+t.value;saveT()}if(t.id==='expr'){trk.expr=t.value;saveT()}});
$('#v-tracker').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset.ren){e.preventDefault();e.target.blur();return}if(e.key==='Enter'&&e.target.dataset.dmgin){e.preventDefault();e.target.nextElementSibling.click()}if(e.key==='Enter'&&e.target.id==='expr'){e.preventDefault();$('[data-act=rollx]').click()}});
$('#v-tracker').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const D=b.dataset,C=id=>trk.cs.find(c=>c.cid===id);
 if(D.fear){setFear(fear+ +D.fear);renderTracker();return}
 if(D.ecd!==undefined||D.ecdr!==undefined){const en=items.find(i=>i.id===trk.env);const idx=+(D.ecd??D.ecdr),c=en&&(en.cd||[]).filter(x=>x.n)[idx];if(!c)return;
  trk.ecd=trk.ecd||{};const k=en.id+':'+idx,st=parseInt(c.v)||1;let v=trk.ecd[k]??st;
  if(D.ecdr!==undefined)v=st;else{const before=v;v=Math.max(0,v-(+D.n));if(+D.n<0)v=Math.min(v,st);
   if(before>0&&v===0){addLog(`Conto alla rovescia «${c.n}» arrivato a 0${c.eff?': '+c.eff:''}`,'crit');if(c.tipo==='Ciclico'){v=st;addLog(`«${c.n}» riparte da ${st}`)}}}
  trk.ecd[k]=v;renderTracker();return}
 if(D.roll){const x=roll(D.roll);if(!x)return;const txt=`${D.ctx?D.ctx+' → ':''}${D.roll}: ${fmt(x)} = ${x.sum+x.b}`;addLog(txt,'roll');const cc=D.cid&&trk.cs.find(q=>q.cid===D.cid);if(cc)cc.last=txt;renderTracker();return}
 if(D.cfu){const c=trk.cs.find(x=>x.cid===D.cfu),a=items.find(i=>i.id===c?.ref),fs=a?[...autoFeat(a),...(a.feat||[]).filter(f=>f.n||f.d)]:autoFeat({tipo:c?.tipo,x:c?.x,hx:c?.hx}),f=fs[+D.i];if(!f)return;
  if(f.p){if(fear<1)return;setFear(fear-1)}addLog(`${c.nome}: ${f.n}${f.p?' (−1 Paura)':''}`,f.p?'crit':'');renderTracker();return}
 if(D.envf!==undefined){const en=items.find(i=>i.id===trk.env),f=en&&en.feat.filter(x=>x.n||x.d)[+D.envf];if(!f)return;if(f.p){if(fear<1)return;setFear(fear-1)}addLog(`${en.nome}: ${f.n}${f.p?' (−1 Paura)':''}`,f.p?'crit':'');renderTracker();return}
 if(D.pip){const c=C(D.c),i=+D.i;let k=D.pip;if(k==='mem'){gm(c);c.dead=c.dead===i+1?i:i+1;c.out=c.dead>=c.mem}else{c[k]=c[k]===i+1?i:i+1;if(k==='pf')c.out=c.pf>=c.pfMax}}
 else if(D.gm){const c=gm(C(D.gm));c.mem=Math.max(1,c.mem+ +D.d);c.dead=Math.min(c.dead,c.mem);c.out=c.dead>=c.mem;addLog(`${c.nome}: ${+D.d>0?'aggiunto':'tolto'} un membro (${c.mem})`)}
 else if(D.atk)attack(C(D.atk));
 else if(D.dmg){const inp=b.previousElementSibling;applyDmg(C(D.dmg),+inp.value)}
 else if(D.rmc)trk.cs=trk.cs.filter(c=>c.cid!==D.rmc);
 else if(D.cd!==undefined&&D.d){trk.cds[+D.cd].v+=+D.d}
 else if(D.cdx!==undefined)trk.cds.splice(+D.cdx,1);
 else if(D.act==='cdAdd'){const n=$('#cdN').value.trim();if(!n)return;trk.cds.push({nome:n,v:+$('#cdV').value||1})}
 else if(D.act==='rollx'){const x=$('#expr').value;trk.expr=x;const r=roll(x);addLog(r?`${x}: ${fmt(r)} = ${r.sum+r.b}`:`«${x}» non leggibile: usa ad es. 2d6+3`)}
 else if(D.act==='d20'){addLog(`d20: ${R(20)}`)}
 else if(D.act==='tImport'){importEnc(enc)}
 else if(D.act==='tClear'){trk.cs=[];trk.log=[];trk.env='';trk.ecd={}}
 else return;renderTracker()});

/* ---------- riferimento ---------- */
let refData=LS.get('forgia-ref',{listino:[{v:'',p:''}],note:''}),refTimer=null;
function renderRef(){const L=refData.listino;
 $('#listino').innerHTML=L.map((r,i)=>`<div class="lrow2"><input data-lv="${i}" data-c="v" value="${esc(r.v)}" placeholder="Voce (pasto, locanda, cavallo…)" aria-label="Voce"><input data-lv="${i}" data-c="p" value="${esc(r.p)}" placeholder="Prezzo" aria-label="Prezzo"><button class="x" data-lx="${i}" aria-label="Rimuovi">✕</button></div>`).join('')+'<button data-act="lAdd">+ Voce</button>';
 if(document.activeElement!==$('#refNote'))$('#refNote').value=refData.note||''}
function saveRef(){LS.set('forgia-ref',refData);$('#refSt').textContent='Salvataggio…';clearTimeout(refTimer);refTimer=setTimeout(async()=>{try{await api('/api/stato','PUT',{riferimento:JSON.parse(JSON.stringify(refData))});$('#refSt').textContent='Salvato'}catch{$('#refSt').textContent='Non salvato, riprova'}},800)}
$('#v-riferimento').addEventListener('input',e=>{const t=e.target;if(t.id==='refNote'){refData.note=t.value;saveRef()}if(t.dataset.lv!==undefined){refData.listino[+t.dataset.lv][t.dataset.c]=t.value;saveRef()}});
const COSTI=[...document.querySelectorAll('#r-eco .ptab tbody tr')].map(tr=>({v:tr.cells[0].textContent.trim(),p:tr.cells[1].textContent.trim()}));
$('#v-riferimento').addEventListener('click',e=>{const cb=e.target.closest('[data-act="costi2listino"]');if(cb){const have=new Set(refData.listino.map(x=>(x.v||'').trim().toLowerCase()));const add=COSTI.filter(c=>!have.has(c.v.toLowerCase()));refData.listino=refData.listino.filter(x=>x.v||x.p).concat(add);renderRef();saveRef();cb.textContent=add.length?`Aggiunte ${add.length} voci ✓`:'Già tutte nel listino';setTimeout(()=>cb.textContent='Copia i costi medi nel listino',2000);return}const a=e.target.closest('#refnav a');if(a){e.preventDefault();document.getElementById(a.getAttribute('href').slice(1)).scrollIntoView({block:'start',inline:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});return}
 const b=e.target.closest('button');if(!b)return;if(b.dataset.act==='lAdd'){refData.listino.push({v:'',p:''});renderRef();saveRef()}if(b.dataset.lx!==undefined){refData.listino.splice(+b.dataset.lx,1);renderRef();saveRef()}});

/* ---------- versione ---------- */
/* MAJOR: cambiamenti che rompono i dati salvati o richiedono di rifarli · MINOR: nuove funzioni · PATCH: correzioni e ritocchi */
const CHANGELOG=[
 ['1.23.0','2026-12-01','Riferimento: sezione Danni ampliata','Ordine di applicazione (somma, resistenza, armatura, soglie), tabella dei PF, tiro di danno con Competenza e critico, tipi di danno e regole da ricordare.'],
 ['1.22.0','2026-12-01','Costi medi dal manuale','Nel Riferimento, sezione Economia, la tabella dei costi medi del manuale (sacco al posto di sacchetto) e un pulsante per copiarli nel listino della campagna.'],
 ['1.21.2','2026-12-01','Riferimento: Difficoltà più leggibile','La scala della Difficoltà è una griglia di riquadri; la tabella per Tier ha colonne centrate e allineate.'],
 ['1.21.1','2026-12-01','«Se combatte» negli NPC sistemato','Il campo è ora un menu con gli avversari dell\'archivio, che funziona anche su tablet; nella carta dell\'NPC l\'avversario è cliccabile.'],
 ['1.21.0','2026-12-01','Tab riorganizzate in 4 sezioni','Archivio, Crea (Avversario, Ambiente, NPC), Gioca (Incontro, Tracker) e Compendio (Equipaggiamento, Carte di dominio, Riferimento), con sotto-tab che ricordano l\'ultima aperta; pulsante «+ Nuovo» nell\'archivio.'],
 ['1.20.1','2026-12-01','Editor che parte vuoto','Aprendo Avversario, Ambiente o NPC dal menu si parte da una scheda nuova; l\'ultima scheda resta caricata solo se ha modifiche non salvate o se arrivi da «Modifica».'],
 ['1.20.0','2026-12-01','Tab Carte di dominio','Nuova tab organizzata come l\'equipaggiamento: gruppi con titolo e descrizione, carte divise per dominio con livello, tipo, costo di richiamo ed effetto; ricerca, sincronizzazione e JSON inclusi.'],
 ['1.19.1','2026-12-01','Via la sezione Consumabili','Consumabili accorpati in Provviste, che ora hanno anche un campo Effetto; eventuali consumabili già creati passano da soli in Provviste.'],
 ['1.19.0','2026-12-01','Tab Equipaggiamento','Nuova tab con gruppi (titolo e descrizione) di armi, armature, provviste, consumabili, tesori e oggetti magici: consulta, aggiungi, modifica ed elimina; ricerca, sincronizzazione e JSON inclusi.'],
 ['1.18.2','2026-12-01','Avversari potenziali comprimibili','L\'elenco degli avversari collegati a un ambiente si apre e chiude con un tocco; con più di 4 avversari parte chiuso e il tool ricorda la scelta.'],
 ['1.18.1','2026-12-01','Conti alla rovescia con −1 e +1','Nel Tracker i conti alla rovescia degli ambienti si muovono con due soli pulsanti, −1 e +1, per qualsiasi tipo.'],
 ['1.18.0','2026-12-01','Minion in gruppi nel Tracker','I Minion entrano nel Tracker in gruppi grandi quanto il numero di PG: ogni gruppo mostra i membri vivi, il danno abbatte 1 + danno/X membri e l\'attacco somma il danno dei vivi.'],
 ['1.17.3','2026-12-01','Tabella avversari dell\'incontro stabile','Colonne a larghezza fissa: cambiando i numeri i pulsanti non si spostano più. A 0 la riga resta (in grigio) e si toglie solo con la ✕.'],
 ['1.17.2','2026-12-01','Descrizione nei conti alla rovescia','I conti alla rovescia degli ambienti hanno un campo Descrizione prima di «Quando arriva a 0», mostrato anche nella carta, nel markdown e nel Tracker.'],
 ['1.17.1','2026-12-01','Bilancia corretta per i Minion','I Minion hanno danno fisso: la bilancia non usa più i dadi del Tier ma li confronta con un Minion ufficiale dell\'SRD dello stesso Tier; anche i Minion generici usano danno fisso.'],
 ['1.17.0','2026-12-01','Dadi cliccabili nel Tracker','Ogni espressione XdY+Z nelle schede degli avversari e dell\'ambiente (danni, caratteristiche, effetti dei conti alla rovescia) si tocca per tirarla e scriverla nel registro.'],
 ['1.16.1','2026-12-01','Schede del Tracker più ordinate','La ✕ per togliere un avversario è in alto accanto al nome; «Attacca» e il campo danni con «Applica» stanno su una riga sola, uniti.'],
 ['1.16.0','2026-12-01','Tracker: abilità e nomi per l\'incontro','Ogni avversario in campo mostra le sue caratteristiche (con «Usa» e spesa di Paura) e si può rinominare solo per l\'incontro, ad esempio per abbinarlo alle miniature sul tavolo.'],
 ['1.15.0','2026-12-01','Incontro costruito a passi','La tab Incontro segue 4 passi dall\'alto: gruppo, ambiente, avversari (con aggiunta rapida da quelli dell\'ambiente), salva e gioca.'],
 ['1.14.0','2026-12-01','Avversari dell\'archivio negli ambienti','Gli ambienti collegano avversari presi dall\'archivio; nella scheda, in Incontro e nel Tracker sono cliccabili e si aprono per consultarli.'],
 ['1.13.0','2026-11-30','Filtri avanzati a comparsa','Nell\'archivio i filtri si aprono e chiudono con il pulsante «Filtri», che mostra quanti filtri sono attivi.'],
 ['1.12.1','2026-11-30','Solo la data','Accanto alla versione e nelle novità resta solo la data, senza l\'orario.'],
 ['1.12.0','2026-11-30','Data di ultima modifica','La data dell\'ultimo aggiornamento compare accanto alla versione e in ogni voce delle novità.'],
 ['1.11.1','2026-11-30','Versionamento riallineato alle richieste','Ogni versione corrisponde a una tua richiesta, con il livello deciso in base all\'impatto.'],
 ['1.11.0','2026-11-30','Numero di versione vicino al titolo','Badge con la versione e l\'elenco delle novità; la versione viene scritta anche nei JSON esportati.'],
 ['1.10.0','2026-11-30','Elimina dall\'archivio e filtri più ricchi','Pulsante Elimina con conferma; filtri per Tier, tipo, Difficoltà da/a e ordinamento.'],
 ['1.9.0','2026-11-30','Import ed export in JSON','Esporta tutto l\'archivio con listino e note; importa con riepilogo e scelta tra solo nuove o aggiorna esistenti.'],
 ['1.8.1','2026-11-30','Archivio meno schiacciato','Pulsanti spostati in una barra in fondo alle schede, colonne più larghe.'],
 ['1.8.0','2026-11-30','Passare subito al Tracker','Pulsanti «Vai al Tracker» da Incontro e dall\'archivio, che caricano la scelta; tolta la tendina di caricamento.'],
 ['1.7.0','2026-11-30','Salvare gli incontri con un nome','Incontri in archivio con nome a scelta; caricarne uno svuota prima quello precedente, anche nel Tracker.'],
 ['1.6.1','2026-11-30','Nomi italiani tra parentesi','Tutti i tipi di avversari e ambienti mostrano il nome italiano, es. Skulk (Furtivo).'],
 ['1.6.0','2026-11-30','Modificare partendo dall\'archivio','Pulsante Modifica che porta alla tab giusta, con avviso se c\'è una bozza non salvata.'],
 ['1.5.0','2026-11-30','Conto alla rovescia negli ambienti','Conti alla rovescia per ambiente (standard, conseguenza, progresso, ciclici, a lungo termine) gestiti dal Tracker.'],
 ['1.4.0','2026-11-30','Tracker più snello','Tolto il riquadro PG bersaglio (e con esso il calcolo dei PF del PG e il danno massiccio); scheda dell\'ambiente nella colonna laterale.'],
 ['1.3.0','2026-11-30','Ambiente negli incontri','Scelta dell\'ambiente in Incontro, mostrato nel Tracker con caratteristiche e pulsanti per usarle.'],
 ['1.2.0','2026-11-30','Tab con informazioni utili al GM','Scheda Riferimento: distanze, Difficoltà, tiri, Paura e mosse, danni, condizioni, riposo, morte, conti alla rovescia, economia, listino e note.'],
 ['1.1.0','2026-11-30','Tracker e calcolo dei risultati','Paura, PF e Stress, attacchi con critico, danni applicati sulle soglie, tiro dei dadi, conti alla rovescia e registro.'],
 ['1.0.0','2026-11-30','Tool per avversari, ambienti e NPC','Editor con anteprima della carta, bilancia del Tier dall\'SRD, calcolo dei punti battaglia e archivio sincronizzato su PC e tablet.']];
const VERSION=CHANGELOG[0][0],fmtD=d=>{const[a,b]=d.split(' ');const[y,m,g]=a.split('-');return `${g}/${m}/${y}${b?' '+b:''}`};
$('#ver').textContent=`v${VERSION} · ${fmtD(CHANGELOG[0][1])}`;$('#ver').setAttribute('aria-label',`Versione ${VERSION}, aggiornata il ${fmtD(CHANGELOG[0][1])}. Apri le novità`);
const lvl=v=>v.endsWith('.0.0')?'maj':v.endsWith('.0')?'min':'';
function showChangelog(){openSheet(`<div class="bal"><h3>Versione ${VERSION}</h3><p class="st">Ultima modifica: ${fmtD(CHANGELOG[0][1])}</p><p class="ref">Maggiore: cambia il modo in cui sono salvati i dati · Minore: nuove funzioni · Correzione: ritocchi e sistemazioni.</p>
 <ul class="chg">${CHANGELOG.map(([v,dt,t,d])=>`<li class="${lvl(v)}"><b>${v}</b> <span class="st">${lvl(v)==='maj'?'maggiore':lvl(v)==='min'?'nuove funzioni':'correzione'} · ${fmtD(dt)}</span><p><b style="font-family:inherit">${esc(t)}</b></p><p>${esc(d)}</p></li>`).join('')}</ul>
 <div class="acts" style="margin-top:14px"><button data-act="close">Chiudi</button></div></div>`)}

/* ---------- equipaggiamento ---------- */
const TRAITS=[['Agility','Agilità'],['Strength','Forza'],['Finesse','Finezza'],['Instinct','Istinto'],['Presence','Presenza'],['Knowledge','Conoscenza']];
const RAR=['Comune','Non comune','Raro','Leggendario'];
const ECAT=[
 ['arma','Armi','Arma',[['nome','Nome','text','Spada lunga'],['tier','Tier','tier'],['slot','Uso','sel',['Primaria','Secondaria']],['tratto','Tratto','sel',TRAITS.map(([a,b])=>a+' ('+b+')')],['gitt','Gittata','sel',RANGES],['danno','Danno','text','d8+3'],['dt','Tipo danno','sel',['fis','mag']],['imp','Impugnatura','sel',['Una mano','Due mani']],['feat','Caratteristica','area','Es. Affidabile: +1 ai tiri d\'attacco'],['prezzo','Prezzo','text','2 manciate'],['desc','Descrizione','area','']]],
 ['armatura','Armature','Armatura',[['nome','Nome','text','Cotta di maglia'],['tier','Tier','tier'],['mag','Soglia Maggiore base','num','7'],['gra','Soglia Grave base','num','15'],['punti','Punteggio armatura','num','4'],['feat','Caratteristica','area','Es. Pesante: −1 all\'Evasione'],['prezzo','Prezzo','text','2 manciate'],['desc','Descrizione','area','']]],
 ['provvista','Provviste','Provvista',[['nome','Nome','text','Razioni da viaggio, pozione minore'],['qta','Quantità','text','5'],['effetto','Effetto (se ne ha uno)','area','Es. Libera 1d4 PF'],['prezzo','Prezzo','text','1 manciata'],['desc','Descrizione','area','']]],
 ['tesoro','Tesori','Tesoro',[['nome','Nome','text','Calice d\'argento'],['valore','Valore','text','1 sacco'],['luogo','Dove si trova','text','Cripta sotto il guado'],['desc','Descrizione','area','']]],
 ['magico','Oggetti magici','Oggetto magico',[['nome','Nome','text','Anello del silenzio'],['tier','Tier','tier'],['rar','Rarità','sel',RAR],['effetto','Effetto','area','Es. Una volta per riposo diventi Hidden'],['prezzo','Prezzo o valore','text',''],['desc','Descrizione','area','']]]];
const CATM=Object.fromEntries(ECAT.map(c=>[c[0],c]));
const eqNorm=g=>{(g.items||[]).forEach(o=>{if(o.cat==='consumabile')o.cat='provvista'});return g};
let equip=[],eqQ='',eqOpen=LS.get('forgia-eqopen',{});
const eqLine=o=>{const v=[];
 if(o.cat==='arma')v.push(o.tier&&'T'+o.tier,o.slot,o.tratto,o.gitt,o.danno&&o.danno+' '+(o.dt||''),o.imp);
 else if(o.cat==='armatura')v.push(o.tier&&'T'+o.tier,(o.mag||o.gra)&&`Soglie ${o.mag||'—'}/${o.gra||'—'}`,o.punti&&`Armatura ${o.punti}`);
 else if(o.cat==='provvista')v.push(o.rar,o.qta&&'×'+o.qta);
 else if(o.cat==='tesoro')v.push(o.valore,o.luogo);
 else v.push(o.tier&&'T'+o.tier,o.rar);
 if(o.prezzo&&o.cat!=='tesoro')v.push(o.prezzo);return v.filter(Boolean).join(' · ')};
const eqText=o=>[o.feat,o.effetto].filter(Boolean).join(' — ');
function eqMatch(o,g){if(!eqQ)return true;return JSON.stringify(o).toLowerCase().includes(eqQ)}
function renderEquip(){const box=$('#eqList');if(!box)return;const q=eqQ;
 const gs=equip.slice().sort((a,b)=>(a.nome||'').localeCompare(b.nome||''));
 const vis=gs.map(g=>({g,its:(g.items||[]).filter(o=>eqMatch(o,g)),gm:q&&((g.nome||'')+' '+(g.desc||'')).toLowerCase().includes(q)})).filter(x=>!q||x.its.length||x.gm);
 box.innerHTML=!equip.length?`<div class="empty">Nessun gruppo ancora. Crea il primo con «+ Nuovo gruppo»: ad esempio una località («Mercato di Valdora») o una fase della campagna.</div>`
 :!vis.length?`<div class="empty">Nessun oggetto corrisponde alla ricerca.</div>`
 :vis.map(({g,its,gm})=>{const all=q&&!gm?its:(g.items||[]);const op=q?true:(eqOpen[g.id]??true);
  return `<details class="grp" data-eqg="${esc(g.id)}"${op?' open':''}><summary><div><b>${esc(g.nome||'Senza titolo')}</b><span class="acount">${(g.items||[]).length}</span>${g.desc?`<p class="s">${esc(g.desc)}</p>`:''}</div></summary>
  <div class="grpacts"><button data-eqact="gedit" data-g="${esc(g.id)}">Modifica gruppo</button><button class="dan" data-eqact="gdel" data-g="${esc(g.id)}">Elimina gruppo</button></div>
  ${ECAT.map(([k,pl,sg])=>{const list=all.filter(o=>o.cat===k);if(q&&!list.length)return'';const ok=g.id+':'+k,o2=q?true:(eqOpen[ok]??list.length>0);
   return `<details class="ecat" data-eqc="${esc(ok)}"${o2?' open':''}><summary>${pl} <span class="acount">${list.length}</span><button class="eqadd" data-eqact="inew" data-g="${esc(g.id)}" data-c="${k}" aria-label="Aggiungi ${sg.toLowerCase()}">+ ${sg}</button></summary>
   ${list.map(o=>`<div class="eqi"><div><b>${esc(o.nome||'Senza nome')}</b>${eqLine(o)?`<p class="s">${esc(eqLine(o))}</p>`:''}${eqText(o)?`<p>${esc(eqText(o))}</p>`:''}${o.desc?`<p class="it">${esc(o.desc)}</p>`:''}</div>
   <div class="eqb"><button data-eqact="iedit" data-g="${esc(g.id)}" data-i="${esc(o.id)}">Modifica</button><button class="dan" data-eqact="idel" data-g="${esc(g.id)}" data-i="${esc(o.id)}" aria-label="Elimina ${esc(o.nome||'oggetto')}">✕</button></div></div>`).join('')}${list.length?'':'<p class="s" style="margin:0 0 8px">Nessun oggetto: usa il pulsante qui sopra.</p>'}</details>`}).join('')}</details>`}).join('')}
async function saveGrp(g){g.upd=Date.now();eqNorm(g);await api(`/api/gruppi/equip/${encodeURIComponent(g.id)}`,'PUT',JSON.parse(JSON.stringify(g)));equip=equip.filter(x=>x.id!==g.id).concat(g);if($('#v-equipaggiamento').classList.contains('on'))renderEquip()}
async function delGrp(id){await api(`/api/gruppi/equip/${encodeURIComponent(id)}`,'DELETE');equip=equip.filter(x=>x.id!==id);if($('#v-equipaggiamento').classList.contains('on'))renderEquip()}
function eqField([k,l,t,o],v){v=v??'';const a=`data-ef="${k}"`;
 if(t==='tier')return `<label class="f"><span>${l}</span><select ${a}><option value="">—</option>${[1,2,3,4].map(n=>`<option value="${n}"${+v===n?' selected':''}>Tier ${n}</option>`).join('')}</select></label>`;
 if(t==='sel')return `<label class="f"><span>${l}</span><select ${a}><option value="">—</option>${o.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('')}</select></label>`;
 if(t==='area')return `<label class="f w"><span>${l}</span><textarea ${a} placeholder="${esc(o||'')}">${esc(v)}</textarea></label>`;
 return `<label class="f${k==='nome'?' w':''}"><span>${l}</span><input ${a}${t==='num'?' type="number" inputmode="numeric"':''} value="${esc(v)}" placeholder="${esc(o||'')}"></label>`}
function grpForm(g){openSheet(`<div class="bal"><h3>${g?'Modifica gruppo':'Nuovo gruppo'}</h3><div class="g">
 <label class="f w"><span>Titolo</span><input data-ef="nome" value="${esc(g?.nome||'')}" placeholder="Es. Mercato di Valdora, Bottino della cripta"></label>
 <label class="f w"><span>Descrizione</span><textarea data-ef="desc" placeholder="Località, momento della campagna, chi vende…">${esc(g?.desc||'')}</textarea></label></div>
 <div class="acts" style="margin-top:12px"><button data-act="close">Annulla</button><button class="pri" data-eqact="gsave" data-g="${esc(g?.id||'')}">Salva</button></div><p class="st" id="eqSt"></p></div>`);setTimeout(()=>$('#sheetIn [data-ef=nome]')?.focus(),30)}
function itemForm(g,cat,o){const C=CATM[cat];openSheet(`<div class="bal"><h3>${o?'Modifica':'Nuovo'}: ${esc(C[2].toLowerCase())}</h3><p class="st">Gruppo: ${esc(g.nome)}</p><div class="g">${C[3].map(f=>eqField(f,o?.[f[0]])).join('')}</div>
 <div class="acts" style="margin-top:12px"><button data-act="close">Annulla</button><button class="pri" data-eqact="isave" data-g="${esc(g.id)}" data-c="${cat}" data-i="${esc(o?.id||'')}">Salva</button></div><p class="st" id="eqSt"></p></div>`);setTimeout(()=>$('#sheetIn [data-ef=nome]')?.focus(),30)}
function confirmSheet(title,txt,btn,attrs){openSheet(`<div class="bal"><h3>${title}</h3><p>${txt}</p><div class="acts"><button data-act="close">Annulla</button><button class="pri dangerbtn" ${attrs}>${btn}</button></div></div>`)}
const readForm=()=>Object.fromEntries([...document.querySelectorAll('#sheetIn [data-ef]')].map(x=>[x.dataset.ef,x.value.trim()]));
document.addEventListener('click',async e=>{const b=e.target.closest('[data-eqact]');if(!b)return;if(b.closest('summary'))e.preventDefault();const D=b.dataset,g=equip.find(x=>x.id===D.g);
 const fail=m=>{const s=$('#eqSt');if(s)s.textContent=m};
 try{
 if(D.eqact==='gnew')grpForm(null);
 else if(D.eqact==='gedit'&&g)grpForm(g);
 else if(D.eqact==='gsave'){const v=readForm();if(!v.nome){fail('Dai un titolo al gruppo');return}const ng=g?{...JSON.parse(JSON.stringify(g)),nome:v.nome,desc:v.desc}:{id:uid(),nome:v.nome,desc:v.desc,items:[]};b.disabled=true;await saveGrp(ng);eqOpen[ng.id]=true;LS.set('forgia-eqopen',eqOpen);closeSheet()}
 else if(D.eqact==='gdel'&&g)confirmSheet('Eliminare il gruppo?',`Il gruppo <b>«${esc(g.nome)}»</b> e i suoi ${(g.items||[]).length} oggetti verranno eliminati su tutti i dispositivi. Non si può annullare.`,'Elimina gruppo',`data-eqact="gdelok" data-g="${esc(g.id)}"`);
 else if(D.eqact==='gdelok'&&g){b.disabled=true;await delGrp(g.id);closeSheet()}
 else if(D.eqact==='inew'&&g)itemForm(g,D.c,null);
 else if(D.eqact==='iedit'&&g){const o=(g.items||[]).find(x=>x.id===D.i);if(o)itemForm(g,o.cat,o)}
 else if(D.eqact==='isave'&&g){const v=readForm();if(!v.nome){fail('Dai un nome all\'oggetto');return}const ng=JSON.parse(JSON.stringify(g));ng.items=ng.items||[];
  if(D.i){const k=ng.items.findIndex(x=>x.id===D.i);if(k>=0)ng.items[k]={...ng.items[k],...v,cat:D.c}}else ng.items.push({id:uid(),cat:D.c,...v});
  b.disabled=true;await saveGrp(ng);eqOpen[g.id+':'+D.c]=true;LS.set('forgia-eqopen',eqOpen);closeSheet()}
 else if(D.eqact==='idel'&&g){const o=(g.items||[]).find(x=>x.id===D.i);if(o)confirmSheet('Eliminare l\'oggetto?',`<b>«${esc(o.nome)}»</b> verrà tolto dal gruppo «${esc(g.nome)}».`,'Elimina',`data-eqact="idelok" data-g="${esc(g.id)}" data-i="${esc(o.id)}"`)}
 else if(D.eqact==='idelok'&&g){const ng=JSON.parse(JSON.stringify(g));ng.items=(ng.items||[]).filter(x=>x.id!==D.i);b.disabled=true;await saveGrp(ng);closeSheet()}
 }catch(err){b.disabled=false;fail(err?.code==='quota_exceeded'?'Spazio esaurito: elimina qualcosa':'Salvataggio non riuscito, riprova')}});
document.addEventListener('toggle',e=>{const d=e.target;if(!d.dataset)return;const k=d.dataset.eqg||d.dataset.eqc;if(!k||eqQ)return;eqOpen[k]=d.open;LS.set('forgia-eqopen',eqOpen)},true);
$('#eqQ').addEventListener('input',e=>{eqQ=e.target.value.trim().toLowerCase();renderEquip()});

/* ---------- carte di dominio ---------- */
const DOMS=[['Arcana','#7b4fa8'],['Blade','#b8323b'],['Bone','#8a8f98'],['Codex','#2f6fb3'],['Grace','#c4508f'],['Midnight','#3a3550'],['Sage','#3f8a4f'],['Splendor','#c9a227'],['Valor','#d8742c']];
const DCOL=Object.fromEntries(DOMS);
const DTYPE=['Ability (Abilità)','Spell (Incantesimo)','Grimoire (Grimorio)'];
let doms=[],dmQ='',dmOpen=LS.get('forgia-dmopen',{});
const domOf=c=>(c.domc||'').trim()||c.dom||'Senza dominio';
const dmSort=(a,b)=>(+a.liv||0)-(+b.liv||0)||(a.nome||'').localeCompare(b.nome||'');
function dcard(c,g){const d=domOf(c),col=DCOL[d]||'#8a6d3b';
 return `<div class="dcard" style="--dc:${col}"><div class="dtop"><span class="dlv" title="Livello">${esc(c.liv||'—')}</span><span class="ddom">${esc(d)}</span><span class="drc" title="Costo di richiamo">⚡ ${esc(c.rc===''||c.rc==null?'—':c.rc)}</span></div>
 <div class="dtype">${esc(c.tipo||'Carta')}</div><b class="dname">${esc(c.nome||'Senza nome')}</b>${c.eff?`<p>${nl(c.eff)}</p>`:''}${c.desc?`<p class="it">${nl(c.desc)}</p>`:''}
 <div class="eqb"><button data-dmact="cedit" data-g="${esc(g.id)}" data-i="${esc(c.id)}">Modifica</button><button class="dan" data-dmact="cdel" data-g="${esc(g.id)}" data-i="${esc(c.id)}" aria-label="Elimina ${esc(c.nome||'carta')}">✕</button></div></div>`}
function renderDom(){const box=$('#dmList');if(!box)return;const q=dmQ;
 const gs=doms.slice().sort((a,b)=>(a.nome||'').localeCompare(b.nome||''));
 const vis=gs.map(g=>{const gm=q&&((g.nome||'')+' '+(g.desc||'')).toLowerCase().includes(q);const cs=(g.cards||[]).filter(c=>!q||gm||JSON.stringify(c).toLowerCase().includes(q)||domOf(c).toLowerCase().includes(q));return{g,cs,gm}}).filter(x=>!q||x.cs.length||x.gm);
 box.innerHTML=!doms.length?`<div class="empty">Nessun gruppo ancora. Crea il primo con «+ Nuovo gruppo»: ad esempio «Carte di Alarian» o le carte di un PG.</div>`
 :!vis.length?`<div class="empty">Nessuna carta corrisponde alla ricerca.</div>`
 :vis.map(({g,cs})=>{const op=q?true:(dmOpen[g.id]??true);const byD={};cs.forEach(c=>(byD[domOf(c)]=byD[domOf(c)]||[]).push(c));
  const order=[...DOMS.map(d=>d[0]).filter(d=>byD[d]),...Object.keys(byD).filter(d=>!DCOL[d]).sort()];
  return `<details class="grp" data-dmg="${esc(g.id)}"${op?' open':''}><summary><div><b>${esc(g.nome||'Senza titolo')}</b><span class="acount">${(g.cards||[]).length}</span>${g.desc?`<p class="s">${esc(g.desc)}</p>`:''}</div></summary>
  <div class="grpacts"><button class="pri" data-dmact="cnew" data-g="${esc(g.id)}">+ Carta di dominio</button><button data-dmact="gedit" data-g="${esc(g.id)}">Modifica gruppo</button><button class="dan" data-dmact="gdel" data-g="${esc(g.id)}">Elimina gruppo</button></div>
  ${order.length?order.map(d=>{const list=byD[d].sort(dmSort),ok=g.id+':'+d,o2=q?true:(dmOpen[ok]??true);
   return `<details class="ecat" data-dmc="${esc(ok)}"${o2?' open':''}><summary><span class="ddot" style="background:${DCOL[d]||'#8a6d3b'}"></span>${esc(d)} <span class="acount">${list.length}</span><button class="eqadd" data-dmact="cnew" data-g="${esc(g.id)}" data-d="${esc(d)}" aria-label="Aggiungi carta ${esc(d)}">+ Carta</button></summary>
   <div class="dgrid">${list.map(c=>dcard(c,g)).join('')}</div></details>`}).join(''):'<p class="s" style="margin:4px 0 10px">Nessuna carta in questo gruppo: usa «+ Carta di dominio».</p>'}</details>`}).join('')}
async function saveDG(g){g.upd=Date.now();await api(`/api/gruppi/domini/${encodeURIComponent(g.id)}`,'PUT',JSON.parse(JSON.stringify(g)));doms=doms.filter(x=>x.id!==g.id).concat(g);if($('#v-domini').classList.contains('on'))renderDom()}
async function delDG(id){await api(`/api/gruppi/domini/${encodeURIComponent(id)}`,'DELETE');doms=doms.filter(x=>x.id!==id);if($('#v-domini').classList.contains('on'))renderDom()}
function dgForm(g){openSheet(`<div class="bal"><h3>${g?'Modifica gruppo':'Nuovo gruppo'}</h3><div class="g">
 <label class="f w"><span>Titolo</span><input data-ef="nome" value="${esc(g?.nome||'')}" placeholder="Es. Carte di Alarian, Grimorio di Kaela"></label>
 <label class="f w"><span>Descrizione</span><textarea data-ef="desc" placeholder="Per chi sono, da dove vengono, quando si sbloccano…">${esc(g?.desc||'')}</textarea></label></div>
 <div class="acts" style="margin-top:12px"><button data-act="close">Annulla</button><button class="pri" data-dmact="gsave" data-g="${esc(g?.id||'')}">Salva</button></div><p class="st" id="eqSt"></p></div>`);setTimeout(()=>$('#sheetIn [data-ef=nome]')?.focus(),30)}
function dcForm(g,c,dom){const std=c?(DCOL[c.dom]?c.dom:''):(DCOL[dom]?dom:''),cust=c?(c.domc||(!DCOL[c.dom]?c.dom||'':'')):(!DCOL[dom]&&dom?dom:'');
 openSheet(`<div class="bal"><h3>${c?'Modifica carta':'Nuova carta di dominio'}</h3><p class="st">Gruppo: ${esc(g.nome)}</p><div class="g">
 ${eqField(['nome','Nome della carta','text','Es. Lama del crepuscolo'],c?.nome)}
 <label class="f"><span>Dominio</span><select data-ef="dom"><option value="">—</option>${DOMS.map(([d])=>`<option${d===std?' selected':''}>${d}</option>`).join('')}</select></label>
 ${eqField(['domc','Oppure dominio personalizzato','text','Es. Tempesta'],cust)}
 <label class="f"><span>Livello</span><select data-ef="liv"><option value="">—</option>${Array.from({length:10},(_,i)=>`<option${+c?.liv===i+1?' selected':''}>${i+1}</option>`).join('')}</select></label>
 ${eqField(['tipo','Tipo','sel',DTYPE],c?.tipo)}
 ${eqField(['rc','Costo di richiamo (Stress)','num','0'],c?.rc)}
 ${eqField(['eff','Effetto','area','Cosa fa la carta: costi, condizioni, tiri…'],c?.eff)}
 ${eqField(['desc','Descrizione o note','area','Aspetto, origine, a chi è destinata'],c?.desc)}</div>
 <p class="ref">Il dominio personalizzato, se compilato, ha la precedenza sul menu.</p>
 <div class="acts" style="margin-top:12px"><button data-act="close">Annulla</button><button class="pri" data-dmact="csave" data-g="${esc(g.id)}" data-i="${esc(c?.id||'')}">Salva</button></div><p class="st" id="eqSt"></p></div>`);setTimeout(()=>$('#sheetIn [data-ef=nome]')?.focus(),30)}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-dmact]');if(!b)return;if(b.closest('summary'))e.preventDefault();const D=b.dataset,g=doms.find(x=>x.id===D.g);
 const fail=m=>{const s=$('#eqSt');if(s)s.textContent=m};
 try{
 if(D.dmact==='gnew')dgForm(null);
 else if(D.dmact==='gedit'&&g)dgForm(g);
 else if(D.dmact==='gsave'){const v=readForm();if(!v.nome){fail('Dai un titolo al gruppo');return}const ng=g?{...JSON.parse(JSON.stringify(g)),nome:v.nome,desc:v.desc}:{id:uid(),nome:v.nome,desc:v.desc,cards:[]};b.disabled=true;await saveDG(ng);dmOpen[ng.id]=true;LS.set('forgia-dmopen',dmOpen);closeSheet()}
 else if(D.dmact==='gdel'&&g)confirmSheet('Eliminare il gruppo?',`Il gruppo <b>«${esc(g.nome)}»</b> e le sue ${(g.cards||[]).length} carte verranno eliminati su tutti i dispositivi. Non si può annullare.`,'Elimina gruppo',`data-dmact="gdelok" data-g="${esc(g.id)}"`);
 else if(D.dmact==='gdelok'&&g){b.disabled=true;await delDG(g.id);closeSheet()}
 else if(D.dmact==='cnew'&&g)dcForm(g,null,D.d);
 else if(D.dmact==='cedit'&&g){const c=(g.cards||[]).find(x=>x.id===D.i);if(c)dcForm(g,c)}
 else if(D.dmact==='csave'&&g){const v=readForm();if(!v.nome){fail('Dai un nome alla carta');return}if(!v.dom&&!v.domc){fail('Scegli un dominio o scrivine uno personalizzato');return}
  const ng=JSON.parse(JSON.stringify(g));ng.cards=ng.cards||[];if(D.i){const k=ng.cards.findIndex(x=>x.id===D.i);if(k>=0)ng.cards[k]={...ng.cards[k],...v}}else ng.cards.push({id:uid(),...v});
  b.disabled=true;await saveDG(ng);dmOpen[g.id+':'+(v.domc||v.dom)]=true;LS.set('forgia-dmopen',dmOpen);closeSheet()}
 else if(D.dmact==='cdel'&&g){const c=(g.cards||[]).find(x=>x.id===D.i);if(c)confirmSheet('Eliminare la carta?',`<b>«${esc(c.nome)}»</b> verrà tolta dal gruppo «${esc(g.nome)}».`,'Elimina',`data-dmact="cdelok" data-g="${esc(g.id)}" data-i="${esc(c.id)}"`)}
 else if(D.dmact==='cdelok'&&g){const ng=JSON.parse(JSON.stringify(g));ng.cards=(ng.cards||[]).filter(x=>x.id!==D.i);b.disabled=true;await saveDG(ng);closeSheet()}
 }catch(err){b.disabled=false;fail(err?.code==='quota_exceeded'?'Spazio esaurito: elimina qualcosa':'Salvataggio non riuscito, riprova')}});
document.addEventListener('toggle',e=>{const d=e.target;if(!d.dataset)return;const k=d.dataset.dmg||d.dataset.dmc;if(!k||dmQ)return;dmOpen[k]=d.open;LS.set('forgia-dmopen',dmOpen)},true);
$('#dmQ').addEventListener('input',e=>{dmQ=e.target.value.trim().toLowerCase();renderDom()});

/* ---------- nuovo dall'archivio ---------- */
const KHASH={adv:'avversario',env:'ambiente',npc:'npc'};
function draftDirty(k){const d=drafts[k];if(!d)return false;const sv=d.id&&items.find(i=>i.id===d.id);return sv?stable(sv)!==stable(d):stable(d)!==stable(blank[k]())}
function newOf(k,force){if(k==='enc'){if(!force&&(enc.rows.length||enc.nome)){openSheet(`<div class="bal"><h3>Incontro in preparazione</h3><p>In Incontro c'è già ${enc.nome?`«${esc(enc.nome)}»`:'un incontro'} con ${encN(enc)} avversari${enc.id?'':' non salvato'}.</p><div class="acts"><button data-act="close">Annulla</button><button data-newk="enc" data-keep="1">Apri quello</button><button class="pri dangerbtn" data-newk="enc" data-force="1">Svuota e crea nuovo</button></div></div>`);return}
  if(force)enc=blankEnc();LS.set('forgia-enc',enc);closeSheet();location.hash='incontro';if(location.hash==='#incontro')renderEnc();return}
 if(!force&&draftDirty(k)){openSheet(`<div class="bal"><h3>Bozza non salvata</h3><p>Nella scheda ${esc(KIND[k])} c'è «${esc(drafts[k].nome||'Senza nome')}» con modifiche non salvate.</p><div class="acts"><button data-act="close">Annulla</button><button data-newk="${k}" data-keep="1">Riprendi la bozza</button><button class="pri dangerbtn" data-newk="${k}" data-force="1">Scarta e crea nuova</button></div></div>`);return}
 if(force||!draftDirty(k))drafts[k]=blank[k]();LS.set('forgia-drafts',drafts);keepDraft=true;closeSheet();if(location.hash==='#'+KHASH[k])route();else location.hash=KHASH[k]}
document.addEventListener('click',e=>{const b=e.target.closest('[data-newk],[data-act="newMenu"]');if(!b)return;
 if(b.dataset.act==='newMenu'){openSheet(`<div class="bal"><h3>Cosa vuoi creare?</h3><div class="newgrid">${[['adv','Avversario','Statistiche, attacco, caratteristiche'],['env','Ambiente','Impulsi, caratteristiche, conti alla rovescia'],['npc','NPC','Obiettivi, hooks, segreto'],['enc','Incontro','Gruppo, ambiente, avversari']].map(([k,l,d])=>`<button class="newopt" data-newk="${k}"><b>${l}</b><span>${d}</span></button>`).join('')}</div><div class="acts" style="margin-top:12px"><button data-act="close">Annulla</button></div></div>`);return}
 const k=b.dataset.newk;if(b.dataset.keep){keepDraft=true;closeSheet();location.hash=k==='enc'?'incontro':KHASH[k];return}newOf(k,!!b.dataset.force)});

/* ---------- JSON ---------- */
const KINDS=['adv','env','npc','enc'];
async function jsonOut(){const data={app:'forgia-del-gm',versione:1,app_versione:VERSION,app_data:CHANGELOG[0][1],esportato:new Date().toISOString(),schede:items.map(i=>JSON.parse(JSON.stringify(i))),equipaggiamento:equip.map(g=>JSON.parse(JSON.stringify(g))),carte_dominio:doms.map(g=>JSON.parse(JSON.stringify(g))),riferimento:refData};
 const text=JSON.stringify(data,null,2),name=`forgia-archivio-${new Date().toISOString().slice(0,10)}.json`;
 try{saveFile(name,text)}catch{fallback(text)}}
let pending=null;
function jsonParse(text){let d;try{d=JSON.parse(text)}catch{return{err:'Il file non è un JSON valido.'}}
 const arr=Array.isArray(d)?d:Array.isArray(d?.schede)?d.schede:Array.isArray(d?.equipaggiamento)||Array.isArray(d?.carte_dominio)?[]:null;if(!arr)return{err:'Non trovo un elenco di schede nel file.'};
 const ok=arr.filter(x=>x&&typeof x==='object'&&KINDS.includes(x.kind)&&typeof x.nome==='string').map(x=>{const c=JSON.parse(JSON.stringify(x));c.id=typeof c.id==='string'&&/^[\w\-.~:@+]{1,120}$/.test(c.id)?c.id:uid();return c});
 const eq=(!Array.isArray(d)&&Array.isArray(d?.equipaggiamento)?d.equipaggiamento:[]).filter(g=>g&&typeof g==='object'&&typeof g.nome==='string').map(g=>{const c=JSON.parse(JSON.stringify(g));c.id=typeof c.id==='string'&&/^[\w\-.~:@+]{1,120}$/.test(c.id)?c.id:uid();c.items=Array.isArray(c.items)?c.items.map(o=>o&&o.cat==='consumabile'?{...o,cat:'provvista'}:o).filter(o=>o&&typeof o==='object'&&CATM[o.cat]).map(o=>({...o,id:typeof o.id==='string'?o.id:uid()})):[];return c});
 const dg=(!Array.isArray(d)&&Array.isArray(d?.carte_dominio)?d.carte_dominio:[]).filter(g=>g&&typeof g==='object'&&typeof g.nome==='string').map(g=>{const c=JSON.parse(JSON.stringify(g));c.id=typeof c.id==='string'&&/^[\w\-.~:@+]{1,120}$/.test(c.id)?c.id:uid();c.cards=Array.isArray(c.cards)?c.cards.filter(o=>o&&typeof o==='object'&&typeof o.nome==='string').map(o=>({...o,id:typeof o.id==='string'?o.id:uid()})):[];return c});
 return{ok,eq,dg,skip:arr.length-ok.length,ref:d&&!Array.isArray(d)&&d.riferimento&&typeof d.riferimento==='object'?d.riferimento:null}}
function jsonPreview(res){if(res.err){openSheet(`<div class="bal"><h3>Importazione non riuscita</h3><p>${esc(res.err)}</p><div class="acts"><button data-act="close">Chiudi</button></div></div>`);return}
 pending=res;const ex=res.ok.filter(x=>items.some(i=>i.id===x.id)).length+res.eq.filter(g=>equip.some(x=>x.id===g.id)).length+res.dg.filter(g=>doms.some(x=>x.id===g.id)).length,nw=res.ok.length+res.eq.length+res.dg.length-ex,cnt=k=>res.ok.filter(x=>x.kind===k).length;
 openSheet(`<div class="bal"><h3>Importa JSON</h3><p>Trovate <b>${res.ok.length}</b> schede: ${cnt('adv')} avversari, ${cnt('env')} ambienti, ${cnt('npc')} NPC, ${cnt('enc')} incontri.${res.skip?` ${res.skip} elementi non riconosciuti verranno ignorati.`:''}${res.eq.length?` Inoltre <b>${res.eq.length}</b> gruppi di equipaggiamento (${res.eq.filter(g=>equip.some(x=>x.id===g.id)).length} già presenti).`:''}${res.dg.length?` E <b>${res.dg.length}</b> gruppi di carte di dominio (${res.dg.filter(g=>doms.some(x=>x.id===g.id)).length} già presenti).`:''}</p>
 <p><b>${nw}</b> nuove · <b>${ex}</b> già presenti nell'archivio (stesso identificativo).</p>
 ${res.ref?`<label class="chk" style="color:var(--ink)"><input type="checkbox" id="impRef">Sostituisci anche listino e note del Riferimento</label>`:''}
 <div class="acts" style="margin-top:12px"><button data-act="close">Annulla</button>${nw&&ex?`<button data-act="impNew">Importa solo le nuove (${nw})</button>`:''}${ex?`<button class="pri" data-act="impAll">Importa e aggiorna le esistenti (${res.ok.length+res.eq.length+res.dg.length})</button>`:`<button class="pri" data-act="impAll">Importa (${res.ok.length+res.eq.length+res.dg.length})</button>`}</div><p class="st" id="impSt"></p></div>`)}
async function jsonImport(onlyNew){const res=pending;if(!res)return;const list=onlyNew?res.ok.filter(x=>!items.some(i=>i.id===x.id)):res.ok;const withRef=$('#impRef')?.checked;
 let n=0,fail=0;for(const it of list){try{await store(it);n++}catch(e){fail++;if(e?.code==='quota_exceeded')break}$('#impSt').textContent=`Importate ${n} di ${list.length}…`}
 for(const g of (onlyNew?res.eq.filter(x=>!equip.some(y=>y.id===x.id)):res.eq)){try{await saveGrp(g);n++}catch{fail++}}
 for(const g of (onlyNew?res.dg.filter(x=>!doms.some(y=>y.id===x.id)):res.dg)){try{await saveDG(g);n++}catch{fail++}}
 if(withRef&&res.ref){refData={listino:Array.isArray(res.ref.listino)?res.ref.listino.map(x=>({v:String(x?.v??''),p:String(x?.p??'')})):[],note:String(res.ref.note??'')};saveRef();renderRef()}
 pending=null;$('#impSt').textContent=`Fatto: ${n} elementi importati${fail?`, ${fail} non riuscite`:''}.`;renderList()}
$('#jsonIn').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(f.size>20e6){jsonPreview({err:'Il file è troppo grande.'});return}jsonPreview(jsonParse(await f.text()))});

/* ---------- azioni ---------- */
document.addEventListener('click',async e=>{const t=e.target.closest('button,[data-open]');if(!t)return;const D=t.dataset;
 if(D.filt){filt=D.filt;renderFilters2();renderList()}
 if(D.act==='fTog'){fOpen=!fOpen;LS.set('forgia-fopen',fOpen);renderList()}
 if(D.act==='flReset'){af={tier:'',tipo:'',dmin:'',dmax:'',sort:af.sort};LS.set('forgia-fl',af);renderFilters2();renderList()}
 if(D.open)showItem(D.open,false,!!t.closest('#sheet')&&$('#sheet').classList.contains('on'));
 if(D.act==='sback'){const p=sheetBack.pop();if(p)showItem(p,false,'back')}
 if(D.act==='close')closeSheet();
 if(D.act==='ver')showChangelog();
 if(D.act==='jsonOut')jsonOut();
 if(D.act==='impNew'||D.act==='impAll'){t.disabled=true;await jsonImport(D.act==='impNew')}
 if(D.delask)showItem(D.delask,true);
 if(D.delask2){const i=items.find(x=>x.id===D.delask2);if(i)openSheet(`<div class="bal"><h3>Eliminare questa scheda?</h3><p>La scheda <b>«${esc(i.nome||'Senza nome')}»</b> (${esc(KIND[i.kind])}) verrà eliminata dall'archivio su tutti i dispositivi. L'operazione non si può annullare.</p><p class="ref">Se vuoi conservarla, prima fai «Esporta JSON».</p><div class="acts"><button data-act="close">Annulla</button><button class="pri dangerbtn" data-delok="${esc(i.id)}">Elimina definitivamente</button></div></div>`)}
 if(D.delok){if(enc.id===D.delok){enc.id='';LS.set('forgia-enc',enc)}await unstore(D.delok).catch(()=>setSync('Eliminazione non riuscita'));closeSheet()}
 if(D.edit||D.dup){const i=items.find(x=>x.id===(D.edit||D.dup));if(i&&i.kind==='enc'){loadEnc(i);if(D.dup){enc.id='';enc.nome+=' (copia)'}closeSheet();location.hash==='#incontro'?renderEnc():location.hash='incontro';return}}
 if(D.edit&&!D.force){const i=items.find(x=>x.id===D.edit),d=i&&drafts[i.kind];
  if(d&&d.id!==i.id){const sv=d.id&&items.find(x=>x.id===d.id);if(sv?stable(sv)!==stable(d):stable(d)!==stable(blank[i.kind]())){
   openSheet(`<div class="bal"><h3>Modifiche non salvate</h3><p>Nella scheda ${esc(KIND[i.kind])} c'è «${esc(d.nome||'Senza nome')}» con modifiche non salvate. Se apri «${esc(i.nome)}» andranno perse.</p><div class="acts"><button data-act="close">Annulla</button><button class="dan" data-edit="${esc(i.id)}" data-force="1">Apri comunque</button></div></div>`);return}}}
 if(D.edit||D.dup){const i=items.find(x=>x.id===(D.edit||D.dup));const c=JSON.parse(JSON.stringify(i));if(D.dup){delete c.id;c.nome+=' (copia)'}drafts[i.kind]=c;LS.set('forgia-drafts',drafts);keepDraft=true;closeSheet();location.hash=Object.keys(VIEW_KIND).find(k=>VIEW_KIND[k]===i.kind)}
 if(D.copy)copy(md(items.find(x=>x.id===D.copy)),t);
 if(D.dl)download(items.find(x=>x.id===D.dl));
 if(D.act==='copy')copy(md(cur),t);
 if(D.act==='exportAll')copy(items.slice().sort((a,b)=>a.kind.localeCompare(b.kind)||(a.nome||'').localeCompare(b.nome||'')).map(md).join('\n---\n\n'),t);
 if(D.act==='new'){drafts[kind]=blank[kind]();LS.set('forgia-drafts',drafts);loadEditor()}
 if(D.act==='bench'){const B=BENCH[cur.tier];if(kind==='adv'&&cur.tipo==='Minion'){const E=MINEX[cur.tier]||MINEX[1];cur.diff=E.diff;cur.atk=E.atk;cur.danno=String(E.dmg);if(!cur.x&&E.x)cur.x=E.x;cur.pf=1;$('#form').innerHTML=formHTML();touch();return}cur.diff=B.diff;if(kind==='adv'){cur.atk=B.atk;cur.mag=B.th[0];cur.gra=B.th[1];cur.danno=B.mid}$('#form').innerHTML=formHTML();touch()}
 if(D.act==='save'){if(!cur.nome?.trim()){$('#form [data-k=nome]').focus();$('#dirty').textContent='Dai un nome prima di salvare';return}
  cur.id=cur.id||uid();t.disabled=true;try{await store(cur);drafts[kind]=cur;LS.set('forgia-drafts',drafts);loadEditor()}catch(err){$('#dirty').textContent=err?.code==='quota_exceeded'?'Archivio pieno: elimina qualche scheda':'Salvataggio non riuscito, riprova'}t.disabled=false}
 if(D.act==='encReset'){enc=blankEnc();renderEnc()}
 if(D.act==='encGo'){goTracker(enc)}
 if(D.gotrk){const it=items.find(x=>x.id===D.gotrk);if(it){loadEnc(it);goTracker(it)}}
 if(D.act==='encSave'||D.act==='encSaveNew'){if(!(enc.nome||'').trim()){$('[data-encname]').focus();$('#encSt').textContent='Dai un nome all\'incontro';return}
  const it={...JSON.parse(JSON.stringify(enc)),kind:'enc'};if(D.act==='encSaveNew'||!it.id)it.id=uid();if(D.act==='encSaveNew'&&enc.id&&it.nome===(items.find(i=>i.id===enc.id)||{}).nome)it.nome+=' (copia)';
  t.disabled=true;try{await store(it);enc.id=it.id;enc.nome=it.nome;renderEnc();$('#encSt').textContent='Salvato in archivio ✓'}catch{$('#encSt').textContent='Salvataggio non riuscito'}t.disabled=false}});
$('#sheet').addEventListener('click',e=>{if(e.target.id==='sheet')closeSheet()});
document.addEventListener('toggle',e=>{const d=e.target;if(!d.dataset||!d.dataset.abox)return;aboxSt[d.dataset.abox]=d.open;LS.set('forgia-abox',aboxSt)},true);
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeSheet()});
$('#q').addEventListener('input',renderList);
$('#filters2').addEventListener('input',e=>{const k=e.target.dataset.fl;if(!k)return;af[k]=e.target.value;LS.set('forgia-fl',af);renderList()});

/* ---------- viste ---------- */
const SECS=[['archivio','Archivio',[['archivio','Archivio']]],['crea','Crea',[['avversario','Avversario'],['ambiente','Ambiente'],['npc','NPC']]],['gioca','Gioca',[['incontro','Incontro'],['tracker','Tracker']]],['compendio','Compendio',[['equipaggiamento','Equipaggiamento'],['domini','Carte di dominio'],['riferimento','Riferimento']]]];
let secLast=LS.get('forgia-seclast',{});
function renderNav(h){const sec=SECS.find(x=>x[2].some(y=>y[0]===h))||SECS[0];if(sec[2].length>1){secLast[sec[0]]=h;LS.set('forgia-seclast',secLast)}
 document.querySelectorAll('#nav a').forEach(a=>{const S=SECS.find(x=>x[0]===a.dataset.sec);a.setAttribute('href','#'+(secLast[S[0]]||S[2][0][0]));a.toggleAttribute('aria-current',S===sec)});
 $('#subnav').innerHTML=sec[2].length>1?sec[2].map(([k,l])=>`<a href="#${k}"${k===h?' aria-current="page"':''}>${l}</a>`).join(''):''}
{const top=document.querySelector('.top');const setH=()=>document.documentElement.style.setProperty('--hh',top.offsetHeight+'px');new ResizeObserver(setH).observe(top);setH()}
let keepDraft=false;
function route(){closeSheet();const h=location.hash.slice(1)||'archivio';const v=VIEW_KIND[h]?'editor':(['archivio','incontro','tracker','riferimento','equipaggiamento','domini'].includes(h)?h:'archivio');
 document.querySelectorAll('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v));
 renderNav(VIEW_KIND[h]||['archivio','incontro','tracker','riferimento','equipaggiamento','domini'].includes(h)?h:'archivio');
 renderList();if(v==='editor'){kind=VIEW_KIND[h];if(!keepDraft){const d=drafts[kind],sv=d&&d.id&&items.find(i=>i.id===d.id);if(sv&&stable(sv)===stable(d)){drafts[kind]=blank[kind]();LS.set('forgia-drafts',drafts)}}keepDraft=false;loadEditor()}
if(v==='incontro')renderEnc();if(v==='tracker')renderTracker();if(v==='riferimento')renderRef();if(v==='equipaggiamento')renderEquip();if(v==='domini')renderDom();window.scrollTo(0,0)}
addEventListener('hashchange',route);route();

/* ---------- caricamento iniziale dal server ---------- */
(async()=>{
 try{
  const [schede,gEquip,gDomini,stato]=await Promise.all([api('/api/schede'),api('/api/gruppi/equip'),api('/api/gruppi/domini'),api('/api/stato')]);
  items=schede;equip=gEquip.map(eqNorm);doms=gDomini;
  if(stato.riferimento){refData={listino:Array.isArray(stato.riferimento.listino)?stato.riferimento.listino.map(x=>({...x})):[],note:String(stato.riferimento.note||'')};LS.set('forgia-ref',refData)}
  if(typeof stato.paura==='number'){fear=stato.paura;lastFearSent=fear;LS.set('forgia-fear',fear)}
  setSync('Salvato sul server locale')
 }catch{items=[];equip=[];doms=[];setSync('Server non raggiungibile: le modifiche non verranno salvate')}
 route();renderFear()})();
}
