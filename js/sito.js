/* Vecchi link con # alla home lunga: portano alla pagina giusta. */
(function(){var m={tu:'gioca.html',sem:'gioca.html',ot:'regole.html',ban:'regole.html',we:'regole.html',glo:'regole.html',cla:'stagione.html',cal:'stagione.html'},h=location.hash.slice(1);if(document.body.className==='home'){if(m[h])location.replace(m[h]+'#'+h);else if(/^c[1-7]$/.test(h))location.replace('auto.html#'+h);}})();
{
// Metti qui gli indirizzi dei profili: compaiono da soli a fondo pagina.
const SOCIAL=[/* ['Instagram','https://...'],['TikTok','https://...'],['YouTube','https://...'] */];
const $=i=>document.getElementById(i);
const V=[['Overtake Mode','Il DRS non c’è più. Ecco come si sorpassa adesso.','40 s'],['Una batteria, due rettilinei','Sei in testa e hai energia per uno solo. Dove la usi?','44 s'],['Freni tardi o esci forte?','Stessa auto, stessa curva, due modi di farla.','40 s'],['Ti fermi o resti fuori?','L’undercut, e perché a volte non funziona.','41 s']];
const R='#e10600',B='#3d6bf0';
const Q=[
{n:2,t:'Due rettilinei',q:'Sei in testa, con un rivale attaccato e due rettilinei di fila. La batteria a piena potenza dura 11 secondi. Dove la usi?',o:[['A','Tutta sul primo','#ffd21a','#0c0c13'],['B','Metà e metà','#ff8a1f','#0c0c13'],['C','Tutta sul secondo','#3dff8b','#0c0c13']],
a:{A:['Resti davanti, ma per poco','Sul primo scappi. Sul secondo sei scarico e lui ti torna addosso.'],B:['Ti passa alla fine','Ti difendi a metà su tutti e due i rettilinei, e non basta.'],C:['È la scelta migliore','Sul primo ti passa subito. Sul secondo la batteria ce l’hai solo tu, e lo ripassi.']},
h:'Il tuo vantaggio alla fine dei due rettilinei',m:.5,u:' s',d:2,r:[['A, tutta sul primo',.11],['B, metà e metà',-.44],['C, tutta sul secondo',.41]],f:'Da una nostra simulazione semplificata: auto identiche, 4 MJ a testa, senza ricarica.'},
{n:3,t:'La curva',q:'Tornante, poi rettilineo. Stacchi all’ultimo o freni prima per tornare prima sul gas?',o:[['A','Freni tardi',R],['B','Esci forte',B]],
a:{A:['Davanti in curva, dietro in rettilineo','In staccata voli davanti. Ma sei ancora in curva quando la B è già sul gas.'],B:['Passi, se il rettilineo è lungo','Stesso motore, usato prima. Se però subito dopo c’è un’altra curva, davanti resta la A.']},
h:'Quanto è avanti la B rispetto alla A',m:15,u:' m',d:0,r:[['A fine curva',-9],['Dopo 50 metri',-3],['Dopo 1 chilometro',14]],f:'Da una nostra simulazione semplificata con auto identiche. Il sorpasso arriva dopo circa 75 metri.'},
{n:4,t:'Il pit stop',q:'Sei secondo, a 1,5 secondi dal primo, con le gomme finite. Ti fermi subito o resti fuori più di lui?',o:[['A','Ti fermi subito',R],['B','Resti fuori',B]],
a:{A:['Funziona, se trovi pista libera','Con le gomme nuove voli e lui ti esce dietro: è l’undercut. Nel traffico invece resti bloccato.'],B:['Funziona, se lui trova traffico','Lui si ferma prima e resta bloccato, tu esci davanti. Se trova pista libera, hai perso tempo.']},
h:'Il tuo distacco dopo le soste',m:4,u:' s',d:1,r:[['A, pista libera',.6],['A, traffico',-3.4],['B, lui ha pista libera',-3.6],['B, lui trova traffico',.4]],f:'Esempio con tempi inventati, a parità di auto.'}];
const dlg=$('dlg'),pl=$('pl');
const rest=document.querySelectorAll('header,main,footer');let back=null;
const play=n=>{back=document.activeElement;pl.poster='img/cover-'+n+'.jpg';pl.src='media/video-'+n+'.mp4';dlg.setAttribute('aria-label',V[n-1][0]);dlg.className='on';rest.forEach(e=>e.setAttribute('inert',''));$('x').focus();const p=pl.play();if(p&&p.catch)p.catch(()=>{});};
const shut=()=>{if(!dlg.className)return;dlg.className='';rest.forEach(e=>e.removeAttribute('inert'));pl.pause();pl.removeAttribute('src');pl.load();if(back)back.focus();};
$('x').onclick=shut;dlg.onclick=e=>{if(e.target===dlg)shut();};document.addEventListener('keydown',e=>{if(e.key==='Escape')shut();});
if($('vids'))$('vids').innerHTML=V.map((v,i)=>`<button class="v" type="button" data-v="${i+1}"><span class="c"><img src="img/cover-${i+1}.jpg" alt="" width="720" height="1280"></span><h3>${v[0]}</h3><small>${v[1]}</small><u>Guarda, ${v[2]}</u></button>`).join('');
if($('b1'))$('b1').dataset.v=1;
document.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(b)play(+b.dataset.v);});
if($('quiz')){
let cur=0;const pick={};
const num=(v,d,u)=>(v<0?'−':'+')+Math.abs(v).toFixed(d).replace('.',',')+u;
const quiz=()=>{const q=Q[cur],p=pick[cur];
 $('tabs').innerHTML=Q.map((x,i)=>`<button type="button" id="t${i}" data-t="${i}" aria-pressed="${i===cur}">${x.t}</button>`).join('');
 $('quiz').innerHTML=`<div class="q">${q.q}</div><div class="opts">${q.o.map(o=>`<button type="button" id="o${o[0]}" data-o="${o[0]}" aria-pressed="${p===o[0]}" class="${p?'off':''}" style="--c:${o[2]};--t:${o[3]||'#fff'}"><b>${o[0]}</b>${o[1]}</button>`).join('')}</div>`+(p?`<div class="ans"><b class="k">${q.a[p][0]}</b><p>${q.a[p][1]}</p><strong>${q.h}</strong>${q.r.map(([l,v])=>{const w=Math.abs(v)/q.m*50;return `<div class="row"><span>${l}</span><div><i class="${v<0?'n':''}" style="left:${v<0?50-w:50}%;width:${w}%"></i></div><strong>${num(v,q.d,q.u)}</strong></div>`;}).join('')}<p class="note">${q.f}</p><div><button type="button" id="qv" data-v="${q.n}">Guarda il video</button></div></div>`:'<p>Scegli, poi ti facciamo vedere come va a finire.</p>');};
$('tabs').onclick=e=>{const b=e.target.closest('[data-t]');if(b){cur=+b.dataset.t;quiz();$('t'+cur).focus();}};
$('quiz').onclick=e=>{const b=e.target.closest('[data-o]');if(b){pick[cur]=b.dataset.o;quiz();$('o'+pick[cur]).focus({preventScroll:true});}};
quiz();
}
if($('speed')){
const sp=$('speed'),draw=()=>{const v=+sp.value,b=v<=290?350:1800-5*v;$('sv').textContent=v;$('ba').style.width='100%';$('ba').textContent='350 kW';$('bb').style.width=b/3.5+'%';$('bb').textContent=b+' kW';sp.setAttribute('aria-valuetext',`${v} km/h: tu 350 kW, chi è davanti ${b} kW`);};
sp.oninput=draw;draw();
}
$('soc').innerHTML=SOCIAL.map(s=>`<a href="${s[1]}">${s[0]}</a>`).join('');

/* ---------- menu ---------- */
const nav=$('nav'),mb=$('mb'),menu=v=>{nav.classList.toggle('on',v);mb.setAttribute('aria-expanded',v);};
mb.onclick=()=>menu(!nav.classList.contains('on'));nav.onclick=()=>menu(false);
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false);});
const press=(box,sel,on)=>box.querySelectorAll(sel).forEach(b=>b.setAttribute('aria-pressed',on(b)));

/* ---------- auto 3D: completa in auto.html, solo l'apertura nella home ---------- */
if($('tour')){
let auto=null;const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const steps=[...document.querySelectorAll('.step')],dots=[...document.querySelectorAll('#ch a')];
const TAGS=[['Ala anteriore','fw',[0,.2,2.6]],['Halo','halo',[0,.97,.3]],['Pilota','driver',[0,.85,.05]],['Motore V6 e cambio','engine',[0,.5,-1.2]],['Batteria','battery',[.2,.2,-.3]],['Fondo','floor',[.7,.08,-.5]],['Ala posteriore','rw',[0,1,-2.2]],['Gomma da 18 pollici','wheel',[.95,.36,1.7]],
['3,40 m di passo',null,[1.3,.05,0],'dim'],['1,90 m',null,[0,.05,2.95],'dim'],['Motore V6 turbo','engine',[0,.6,-.95],'pu'],['Batteria','battery',[.2,.32,-.32],'pu']];
const where=()=>{const y=innerHeight*0+61;let p=0;steps.forEach((s,i)=>{const r=s.getBoundingClientRect();if(r.top<=y)p=i+Math.min(1,(y-r.top)/r.height);});p=Math.min(p,steps.length-1);
 const c=Math.round(p);dots.forEach((d,i)=>{d.classList.toggle('on',i===c);i===c?d.setAttribute('aria-current','step'):d.removeAttribute('aria-current');});
 // il testo sfuma mentre il capitolo cambia
 steps.forEach((s,i)=>{const d=p-i,o=d>=0?1-(d-.22)*5:1+(d+.22)*5;s.querySelector('.txt').style.opacity=still?1:Math.max(0,Math.min(1,o));});
 if(auto)auto.vai(p);};
addEventListener('scroll',where,{passive:true});addEventListener('resize',where);where();
import('./auto.js').then(m=>{const box=$('tags');const labels=TAGS.map(([t,part,at,kind])=>{const el=document.createElement('span');el.className='tag'+(kind==='dim'?' d':!kind&&/Pilota|Fondo|Batt|Gomma/.test(t)?' x':'');el.textContent=t;box.append(el);return{el,part,at,kind};});
 auto=m.avvia({canvas:$('cv'),stage:$('stage'),labels,still});$('stage').classList.add('ok');auto.gomma('#ff2a1c');where();}).catch(e=>{auto=null;console.warn('3D non disponibile',e);});
let G,gomma;const tour=$('tour');
tour.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.m){press(tour,'[data-m]',x=>x.dataset.m===b.dataset.m);if(auto)auto.rettilineo(b.dataset.m==='1');}
 if(b.dataset.g&&auto)auto.gira(+b.dataset.g);
 if(b.dataset.c){press(tour,'[data-c]',x=>x===b);if(auto)auto.colore(b.dataset.c,b.dataset.k);}
 if(b.dataset.gm)gomma(+b.dataset.gm);});
if($('ex')){
$('ex').oninput=e=>{if(auto)auto.smonta(e.target.value/100);};
$('sw').innerHTML=[['Rosso','#e10600','#ffd21a'],['Blu','#1f4fd8','#ffffff'],['Verde','#00805a','#d4ff3a'],['Bianco','#e8ebf2','#e10600'],['Arancione','#ff7a00','#1a1a22']].map((c,i)=>`<button type="button" class="sw" style="--c:${c[1]}" data-c="${c[1]}" data-k="${c[2]}" aria-label="${c[0]}" aria-pressed="${!i}"></button>`).join('');
G=[['Soft','#ff2a1c','La più morbida e la più veloce sul giro secco. Si consuma presto: perfetta in qualifica o per un attacco breve.'],['Medium','#ffd21a','Il compromesso. Abbastanza veloce, abbastanza resistente: spesso è la gomma della partenza.'],['Hard','#ffffff','La più dura. Ci mette di più a scaldarsi, ma dura a lungo e può farti saltare una sosta.'],['Intermedia','#3dff8b','Ha gli intagli per l’asfalto umido, quando piove poco o la pista si sta asciugando.'],['Bagnato','#3d8bff','Scolpita in profondità per la pioggia forte: butta via l’acqua e tiene l’auto attaccata all’asfalto.']];
gomma=i=>{$('gm').innerHTML=G.map((g,k)=>`<button type="button" class="gm" style="--c:${g[1]}" data-gm="${k}" aria-pressed="${k===i}">${g[0]}</button>`).join('');$('gt').textContent=G[i][2]+(i<3?' Pirelli porta tre mescole a ogni gara, scelte tra cinque.':'');if(auto)auto.gomma(G[i][1]);const f=$('gm').children[i];if(gomma.on)f.focus({preventScroll:true});gomma.on=1;};gomma(0);
}
}

/* ---------- semaforo ---------- */
if($('pad')){
const pad=$('pad'),lamps=[...$('gan').children];let st='idle',tm=[],t0=0,best=null;
try{best=+localStorage.getItem('f1g-riflessi')||null;}catch(e){}
const sec=v=>(v/1000).toFixed(3).replace('.',',');
const showBest=()=>{$('best').textContent=best?`Il tuo record su questo dispositivo: ${sec(best)} secondi.`:'';};showBest();
const wipe=()=>{tm.forEach(clearTimeout);tm=[];};
const go=()=>{wipe();st='wait';$('rt').textContent='0,000';$('rm').textContent='Aspetta che si spengano tutte.';lamps.forEach(l=>l.className='');
 lamps.forEach((l,i)=>tm.push(setTimeout(()=>{l.className='on';},700+i*900)));
 tm.push(setTimeout(()=>{lamps.forEach(l=>l.className='');requestAnimationFrame(()=>{t0=performance.now();st='go';});},700+4*900+800+Math.random()*2600));};
const hit=()=>{if(st==='idle')return go();
 if(st==='wait'){wipe();st='idle';$('rt').textContent='Troppo presto';$('rm').textContent='Partenza anticipata: in gara arriva una penalità. Tocca per riprovare.';return;}
 const v=performance.now()-t0,m=Math.round(v*83.333/1000);st='idle';$('rt').textContent=sec(v);
 $('rm').textContent=(v<200?'Riflessi da prima fila.':v<270?'Buona partenza, sei nel gruppo.':v<380?'Ti hanno passato in due.':'Il gruppo è già alla prima curva.')+` A 300 km/h in quel tempo fai ${m} metri. Tocca per riprovare.`;
 if(!best||v<best){best=v;try{localStorage.setItem('f1g-riflessi',v);}catch(e){}showBest();}};
pad.addEventListener('pointerdown',e=>{if(!e.button)hit();});
pad.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')){e.preventDefault();if(!e.repeat)hit();}});
pad.addEventListener('click',e=>{if(e.detail===0)hit();});
}

/* ---------- bandiere ---------- */
if($('flag')){
const solid=c=>`linear-gradient(${c},${c})`;
const F=[['Verde',solid('#00a651'),'Pista libera','Il pericolo è passato. Si torna a correre e a sorpassare.'],['Gialla',solid('#ffd21a'),'Rallenta, c’è un pericolo','Qualcosa è successo più avanti. Alzi il piede e non puoi sorpassare. Se le bandiere sono due, preparati a fermarti.'],['Rossa',solid('#e10600'),'Sessione sospesa','Si rallenta e si rientra ai box. Succede dopo incidenti gravi o con troppa pioggia.'],['Blu',solid('#2456e6'),'Fai passare','Ti sta doppiando un’auto più veloce. Se la ignori, arriva una penalità.'],['Bianca',solid('#f4f5f9'),'Auto lenta davanti','C’è un veicolo molto più lento in pista, per esempio un’auto che rientra ai box.'],['Bianca e nera','linear-gradient(to bottom right,#f4f5f9 50%,#08080c 50.2%)','Ultimo avviso','È il cartellino giallo della Formula 1: comportamento scorretto. La prossima volta c’è la penalità.'],['Nera',solid('#08080c'),'Squalificato','Devi rientrare ai box, la tua gara è finita. Si vede rarissimamente.'],['A scacchi','conic-gradient(#08080c 25%,#f4f5f9 0 50%,#08080c 0 75%,#f4f5f9 0)','È finita','Fine della sessione. In gara, il primo che la vede ha vinto.']];
const N=26,flag=$('flag');flag.innerHTML=Array.from({length:N},(_,i)=>`<i style="--n:${i}"></i>`).join('');
let fl=1;const slices=()=>{const w=(flag.clientWidth-10)/N;[...flag.children].forEach((s,i)=>{const c=fl===7;s.style.backgroundImage=F[fl][1];s.style.backgroundSize=c?`${w*N/6*1}px 25%`:`${w*N}px 100%`;s.style.backgroundPosition=`${-i*w}px 0`;});};
const bandiera=()=>{$('fb').innerHTML=F.map((f,i)=>`<button type="button" data-f="${i}" aria-pressed="${i===fl}">${f[0]}</button>`).join('');$('fx').innerHTML=`<h3>${F[fl][2]}</h3><p class="lead">${F[fl][3]}</p>`;slices();};
$('fb').onclick=e=>{const b=e.target.closest('[data-f]');if(b){fl=+b.dataset.f;bandiera();$('fb').children[fl].focus({preventScroll:true});}};bandiera();addEventListener('resize',slices);
}

/* ---------- weekend ---------- */
if($('wd')){
const WK=[['Weekend normale',[['Venerdì',[['Prove libere 1 e 2','Due ore in tutto per trovare l’assetto e provare le gomme.']]],['Sabato',[['Prove libere 3','L’ultima ora per sistemare l’auto.'],['Qualifiche','Tre manche. Nelle prime due escono i sei più lenti, poi i dieci rimasti si giocano la pole.']]],['Domenica',[['Gara','Circa 305 chilometri, a Monaco 260. Con l’asciutto devi usare almeno due mescole diverse.']]]],[25,18,15,12,10,8,6,4,2,1],'I punti della gara'],
['Weekend Sprint',[['Venerdì',[['Prove libere','Una sola ora: chi sbaglia assetto se lo tiene.'],['Qualifiche Sprint','Decidono la griglia della Sprint.']]],['Sabato',[['Sprint','Circa 100 chilometri, senza soste obbligatorie.'],['Qualifiche','Decidono la griglia della domenica.']]],['Domenica',[['Gara','Uguale a tutte le altre, con gli stessi punti.']]]],[8,7,6,5,4,3,2,1],'I punti della Sprint']];
let wk=0;const week=()=>{const w=WK[wk];$('wb').innerHTML=WK.map((x,i)=>`<button type="button" data-w="${i}" aria-pressed="${i===wk}">${x[0]}</button>`).join('');$('wd').innerHTML=w[1].map(d=>`<div><h3>${d[0]}</h3><dl>${d[1].map(s=>`<div><dt>${s[0]}</dt><dd>${s[1]}</dd></div>`).join('')}</dl></div>`).join('');$('ph').textContent=w[3];$('pts').innerHTML=w[2].map((p,i)=>`<div>${p}<i style="--h:${p}"></i><small>${i+1}º</small></div>`).join('');};
$('wb').onclick=e=>{const b=e.target.closest('[data-w]');if(b){wk=+b.dataset.w;week();$('wb').children[wk].focus({preventScroll:true});}};week();
}

/* ---------- classifiche 2026 ---------- */
if($('ct')){
const CL=[['Piloti',[['Kimi Antonelli','Mercedes',442],['Max Verstappen','Red Bull',341],['George Russell','Mercedes',294],['Lando Norris','McLaren',284],['Lewis Hamilton','Ferrari',283],['Charles Leclerc','Ferrari',262],['Oscar Piastri','McLaren',200],['Isack Hadjar','Red Bull',130],['Liam Lawson','Racing Bulls',91],['Pierre Gasly','Alpine',54]]],
['Costruttori',[['Mercedes','',736],['Ferrari','',545],['Red Bull','',485],['McLaren','',484],['Racing Bulls','',116],['Alpine','',89],['Haas','',32],['Audi','',29],['Williams','',16],['Aston Martin','',7],['Cadillac','',0]]]];
let cl=0;const tab=()=>{const c=CL[cl][1];$('cb').innerHTML=CL.map((x,i)=>`<button type="button" data-l="${i}" aria-pressed="${i===cl}">${x[0]}</button>`).join('');$('ct').innerHTML=`<thead><tr><th>Pos.</th><th>${cl?'Squadra':'Pilota'}</th><th aria-hidden="true"></th><th style="text-align:right">Punti</th></tr></thead><tbody>${c.map((x,i)=>`<tr class="${i?'':'w'}"><td class="n">${i+1}</td><td><b>${x[0]}</b>${x[1]?`<em>${x[1]}</em>`:''}</td><td class="b" aria-hidden="true"><i style="width:${x[2]/c[0][2]*100}%"></i></td><td class="p">${x[2]}</td></tr>`).join('')}</tbody>`;};
$('cb').onclick=e=>{const b=e.target.closest('[data-l]');if(b){cl=+b.dataset.l;tab();$('cb').children[cl].focus({preventScroll:true});}};tab();
}

/* ---------- calendario 2027: mese-giorno, gara, pista, sprint ---------- */
const C=[['03-14','Bahrain','Sakhir',1],['03-21','Arabia Saudita','Gedda'],['04-04','Australia','Melbourne',1],['04-11','Giappone','Suzuka',1],['04-18','Cina','Shanghai'],['05-02','Miami','Miami'],['05-23','Canada','Montréal',1],['06-06','Monaco','Monte Carlo',1],['06-20','Portogallo','Portimão'],['07-04','Gran Bretagna','Silverstone',1],['07-11','Austria','Spielberg'],['07-25','Belgio','Spa-Francorchamps'],['08-01','Ungheria','Hungaroring'],['09-05','Italia','Monza',1],['09-12','Spagna','Madrid'],['09-26','Azerbaigian','Baku'],['10-03','Turchia','Istanbul'],['10-10','Singapore','Marina Bay'],['10-24','Stati Uniti','Austin'],['10-31','Messico','Città del Messico'],['11-07','San Paolo','Interlagos',1],['11-20','Las Vegas','Las Vegas'],['12-05','Qatar','Lusail',1],['12-12','Abu Dhabi','Yas Marina',1]].map(c=>({d:new Date(`2027-${c[0]}T12:00:00`),n:c[1],p:c[2],s:!!c[3]}));
const oggi=new Date();oggi.setHours(12,0,0,0);const nx=C.find(c=>c.d>=oggi);
if($('hr')&&nx){const g=Math.round((nx.d-oggi)/864e5);$('hr').textContent=`${nx.n}, ${nx.d.toLocaleDateString('it-IT',{day:'numeric',month:'long'})}: `+(g?`${g===1?'manca':'mancano'} ${g} ${g===1?'giorno':'giorni'}.`:'è oggi!');}
if($('nx')){let tutte=false;
if(nx){const g=Math.round((nx.d-oggi)/864e5);$('nx').innerHTML=`<div><p>Prossima gara, ${nx.d.toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'})}</p><h3>${nx.n}, ${nx.p}</h3></div><div class="big">${g||'Oggi'}<small>${g?(g===1?'giorno':'giorni'):''}</small></div>`;}else $('nx').innerHTML='<h3>La stagione 2027 è finita</h3>';
const gare=()=>{const s=$('so').getAttribute('aria-pressed')==='true';const l=C.filter(c=>!s||c.s),f=l.filter(c=>c.d>=oggi),v=tutte||s||f.length<7?l:f.slice(0,6);$('sa').style.display=s||f.length<7?'none':'';$('sa').textContent=tutte?'Mostra meno gare':'Tutte le 24 gare';$('ra').innerHTML=v.map(c=>`<li class="${c.d<oggi?'gone':''}"><time datetime="${c.d.toISOString().slice(0,10)}">${c.d.toLocaleDateString('it-IT',{day:'numeric',month:'short'})}</time><div><b>${c.n}</b><span>${c.p}</span></div>${c.s?'<u>Sprint</u>':''}</li>`).join('');};
$('so').onclick=()=>{$('so').setAttribute('aria-pressed',$('so').getAttribute('aria-pressed')!=='true');gare();};$('sa').onclick=()=>{tutte=!tutte;gare();};gare();
}

/* ---------- glossario ---------- */
if($('gl')){
$('gl').innerHTML=[['Undercut','Ti fermi prima del rivale e usi le gomme nuove per girare più forte mentre lui è ancora in pista. Quando si ferma, gli esci davanti.'],['Overcut','Il contrario: resti fuori più a lungo, con pista libera, e guadagni mentre l’altro scalda le gomme.'],['Carico aerodinamico','La forza con cui l’aria schiaccia l’auto a terra. Più ce n’è, più vai forte in curva.'],['Scia','Dietro un’auto l’aria oppone meno resistenza. In rettilineo ti risucchia, in curva invece perdi aderenza.'],['Pit stop','Il cambio gomme. Il record è di 1,80 secondi: McLaren, Qatar 2023.'],['Safety car','Un’auto di sicurezza che guida il gruppo piano dopo un incidente. Annulla i distacchi, e fermarsi costa meno tempo.'],['Virtual safety car','Tutti devono restare sopra un tempo minimo, ognuno al suo posto. I distacchi restano quasi uguali.'],['Parco chiuso','Dalle qualifiche in poi l’assetto è quasi del tutto bloccato: l’auto non si può più modificare liberamente.'],['Graining','La gomma si strappa e forma piccoli riccioli sulla superficie. Scivoli finché non si pulisce.'],['Boost','Il pulsante che dà più energia elettrica, per attaccare o per difendersi.'],['Super clipping','Il motore elettrico ricarica la batteria anche a gas spalancato. L’auto rallenta in fondo al rettilineo.'],['Pole position','Il primo posto in griglia. La prende chi fa il miglior tempo in qualifica.']].map(g=>`<details><summary>${g[0]}</summary><p>${g[1]}</p></details>`).join('');
}

}
/* Contatore visite: nessun cookie, nessun dato salvato sul dispositivo. Un numero al giorno, uno totale e uno per provenienza. */
(function(){try{
if(!/(^|\.)f1graphic\.it$/.test(location.hostname)||navigator.webdriver)return;
if(/^https?:\/\/(www\.)?f1graphic\.it(\/|$)/.test(document.referrer))return; // passaggi tra le pagine del sito: la visita è già contata
var d=new Date(),day;
try{var p={};new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).forEach(function(x){p[x.type]=x.value;});day=p.year+'-'+p.month+'-'+p.day;}catch(e){day=d.toISOString().slice(0,10);}
var r=(document.referrer+' '+navigator.userAgent).toLowerCase(),src=/instagram/.test(r)?'instagram':/facebook|fban|fbav|fb\.me/.test(r)?'facebook':/tiktok|musical_ly|bytedance/.test(r)?'tiktok':/youtu/.test(r)?'youtube':/google\.|bing\.|duckduckgo/.test(document.referrer.toLowerCase())?'ricerca':'altro';
['totale',day,day+'-'+src].forEach(function(k){(new Image()).src='https://abacus.jasoncameron.dev/hit/f1graphic-sito/'+k+'?t='+d.getTime();});
}catch(e){}})();
