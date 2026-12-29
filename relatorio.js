// Relatório, checklist da visita e leitura do extrato. Só monta textos e contas: quem grava é o app.js.
const Rel=(()=>{
const e=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),dd=s=>s.split('-').reverse().join('/'),ch=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60);
const pl=(n,a,b)=>`${n} ${n===1?a:b}`,D2=n=>String(n).padStart(2,'0'),MES='jan fev mar abr mai jun jul ago set out nov dez'.split(' ');
const tempo=ms=>{let m=Math.floor(ms/6e4);const d=Math.floor(m/1440),h=Math.floor(m%1440/60);m%=60;return d?`${d}d ${h}h${D2(m)}`:h?`${h}h${D2(m)}`:m?`${m} min`:'menos de 1 min'};
const iso=d=>[d.getFullYear(),D2(d.getMonth()+1),D2(d.getDate())].join('-'),hm=d=>D2(d.getHours())+':'+D2(d.getMinutes());

// ---------- extrato colado do Elleven ----------
function extrato(txt,agora=new Date()){
  const q='(\\d\\d)/(\\d\\d)/(\\d{4})\\s+(\\d\\d):(\\d\\d):(\\d\\d)',re=new RegExp(q+'(?:\\s+'+q+')?\\s+\\d+:\\d\\d\\s*h','g'),dt=(m,i)=>m[i]?new Date(+m[i+2],m[i+1]-1,+m[i],+m[i+3],+m[i+4],+m[i+5]):null,l=[...txt.matchAll(re)],S=new Map();
  l.forEach((m,i)=>{const resto=txt.slice(m.index+m[0].length,l[i+1]?.index??txt.length),a=dt(m,1),b=dt(m,7),mt=(resto.match(/Lost-Carrier|User-Request|Admin-Re\w+|Session-Timeout|Idle-Timeout|NAS-\w+-?\w*(?=\s)/)||[''])[0];S.set(+a,{a,b,m:mt})});
  const s=[...S.values()].sort((x,y)=>x.a-y.a);if(!s.length)return null;
  const G=s.map((x,i)=>x.b&&{a:x.b,b:s[i+1]?.a||agora,m:x.m}).filter(Boolean),Q=G.filter(g=>g.m==='Lost-Carrier'),on=!s.at(-1).b,soma=l=>l.reduce((t,g)=>t+Math.max(0,g.b-g.a),0),maior=G.reduce((m,g)=>g.b-g.a>m?g.b-g.a:m,0);
  const mes={};for(let d=new Date(s[0].a.getFullYear(),s[0].a.getMonth(),1);d<=agora;d.setMonth(d.getMonth()+1))mes[iso(d).slice(0,7)]=0;Q.forEach(g=>mes[iso(g.a).slice(0,7)]++);
  // crise: 5 ou mais quedas com menos de 2 dias entre uma e outra
  const gr=[];Q.forEach(g=>{const u=gr.at(-1);u&&g.a-u.at(-1).a<2*864e5?u.push(g):gr.push([g])});
  const crit=gr.filter(g=>g.length>4).map(g=>({p:iso(g[0].a)===iso(g.at(-1).a)?dd(iso(g[0].a)):`${dd(iso(g[0].a)).slice(0,5)} a ${dd(iso(g.at(-1).a))}`,q:g.length,f:tempo(soma(g)),m:tempo(Math.max(...g.map(x=>x.b-x.a))),o:''}));
  const longas=[...G].filter(g=>g.b-g.a>36e5).sort((x,y)=>(y.b-y.a)-(x.b-x.a)).slice(0,3).map(g=>`${dd(iso(g.a)).slice(0,5)} às ${hm(g.a)} (${tempo(g.b-g.a)})`),L=s.at(-1);
  const diag=[on?`Situação na consulta: conectado desde ${dd(iso(L.a))} às ${hm(L.a)}.`:`Situação na consulta: fora do ar desde ${dd(iso(L.b))} às ${hm(L.b)}.`,`Quedas: ${Q.length} por perda de portadora e ${tempo(soma(G))} sem conexão no período.`];
  if(longas.length)diag.push(`Maiores paradas: ${longas.join(', ')}.`);if(crit.length)diag.push(`Crises: ${crit.map(c=>`${c.p}, com ${c.q} quedas e ${c.f} fora`).join('; ')}.`);
  const ot=G.length-Q.length;if(ot)diag.push(`Outras reconexões: ${ot}, por comando da rede, do equipamento ou por outro motivo. Não entram na conta de quedas.`);
  const conc=!on?`Ponto fora do ar na consulta. Foram ${pl(Q.length,'queda','quedas')} por perda de portadora no período.`:Q.length?`Foram ${pl(Q.length,'queda','quedas')} por perda de portadora e ${tempo(soma(G))} sem conexão no período. A maior parada durou ${tempo(maior)}. A causa precisa ser confirmada em campo.`:'Nenhuma queda por perda de portadora no período. Se o cliente reclama de lentidão, confira Wi-Fi, repetidor e aparelho, com medição.';
  return{ses:s.length,quedas:Q.length,fora:tempo(soma(G)),maior:G.length?tempo(maior):'-',on,per:`${dd(iso(s[0].a)).slice(0,5)} a ${dd(iso(agora))}`,mes:Object.entries(mes).slice(-14).map(([m,q])=>({m,q})),crit:crit.slice(-8),diag,conc}}

// ---------- checklist ----------
const INT=[['Entrada da caixa baixa ou variando','Rede antes da caixa. Escalar para o NOC'],['Sinal muda ao mexer na porta ou no acoplador','Defeito na caixa. Trocar o acoplador ou a porta e registrar'],['Porta boa e cliente com sinal baixo','Conector interno ou drop'],['Sinal bom, mas a ONT reinicia','Fonte, tomada ou ONT'],['Cabo na ONT abaixo do plano','ONT, porta, fibra ou rede'],['Cabo bom e Wi-Fi ruim','Canal, interferência ou posição do equipamento'],['Ruim em um só aparelho','O aparelho']];
const MED=['Cabo na ONT','Wi-Fi 5 GHz ao lado da ONT','Wi-Fi no cômodo com problema','Aparelho reclamado'];
// monta a lista pelas caixas e causas do cliente; se a análise trouxe uma lista própria, ela vale
function lista(r,casos,guia){if(r.chk?.length)return r.chk;const cx=[...new Set(r.con.map(c=>c.caixa).filter(Boolean))],ca=[...new Set(casos.map(c=>c.causa))].filter(c=>c!=='Em investigação'&&guia[c]);
  return[{t:'Antes de sair',i:[{t:'Agenda confirmada com o cliente',n:'Horário'},{t:'Endereço, telefone e ponto de referência vistos no Elleven',n:''},{t:'Material e equipamentos de teste separados',n:''},{t:'Potência atual e outros clientes da caixa conferidos na UNM',n:'Resultado'}]},
  {t:cx.length===1?`Caixa ${cx[0]} e fibra`:'Caixa e fibra',i:[...(cx.length>1?cx.map(c=>({t:`Caixa ${c}: porta conferida e etiquetada`,n:'Porta'})):[{t:'Porta conferida e etiquetada',n:'Porta'}]),{t:'Caixa fechando bem, sem umidade ou sujeira',n:''},{t:'Potência na caixa e no cliente',n:'Caixa e cliente'},{t:'Conectores, acoplador, dobras e emendas',n:''},{t:'Travessia e fixação do drop',n:'Altura'}]},
  ...(ca.length?[{t:'O que já deu problema aqui',i:ca.map(c=>({t:`${c}: ${guia[c][1]}`,n:pl(casos.filter(x=>x.causa===c).length,'registro anterior','registros anteriores')}))}]:[]),
  {t:'Equipamento e casa',i:[{t:'Tomada, fonte e fixação da ONT',n:''},{t:'Modelo e firmware, sem aquecer ou travar',n:'Modelo'},{t:'Algo é desligado nos horários das quedas?',n:'Resposta'},{t:'Acesso remoto habilitado',n:''}]},
  {t:'Antes de encerrar',i:[{t:'30 minutos conectado, sem queda, depois do último ajuste',n:''},{t:'Cliente testou e confirmou',n:''},{t:'Causa, medições e fotos na OS',n:''},{t:'Caixa e porta corrigidas no cadastro',n:''},{t:'Retorno combinado com o cliente',n:'Data'}]}]}
const kI=(s,i)=>ch(s.t+' '+i.t),feitos=(L,v)=>[L.reduce((n,s)=>n+s.i.filter(i=>v?.mk?.[kI(s,i)]).length,0),L.reduce((n,s)=>n+s.i.length,0)];
const CM=[['d','Download'],['u','Upload'],['p','Ping'],['l','Perda']];
const tab=(h,l,x='')=>`<table class="dtb ${x}"><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${l.map(r=>`<tr>${r.map((c,i)=>i?`<td>${c}</td>`:`<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
const topo=(t,r,nm)=>`<header class="drh"><h2>${t}</h2><p>${nm}. ${e(r.bairro)}, ${e(r.cidade)}. ${r.con.length===1?'Contrato '+e(r.con[0].ct):pl(r.con.length,'contrato','contratos')}. Análise de ${dd(r.dia)}${r.hora?' às '+e(r.hora):''}.</p></header>`;
function checklist(r,nm,L,modo){const v=r.vis||{},pap=modo==='papel',ro=modo==='le'?'disabled':'',linha=x=>x?`<b>${e(x)}</b>`:'<i class="dln"></i>';
  const cp=(id,l,val,tp='text',mx=80)=>pap?`<p class="drc"><span>${l}</span>${linha(tp==='date'&&val?dd(val):val)}</p>`:`<label>${l}<input id="${id}" type="${tp}" value="${e(val)}" maxlength="${mx}" ${ro}></label>`;
  return topo('Checklist da visita',r,nm)+`<div class="${pap?'dl3':'cp fcp'}">${cp('v-dia','Data da visita',v.dia,'date')}${cp('v-os','Número da OS',v.os,'text',30)}${pap?`<p class="drc"><span>Técnico</span><i class="dln"></i></p>`:''}</div>`
  +L.map(s=>`<section class="dsc"><h3>${e(s.t)}</h3>${s.i.map(i=>{const k=kI(s,i),ok=!!v.mk?.[k],nt=v.nt?.[k]||'';return pap?`<p class="dck"><i class="dbx">${ok?'✓':''}</i><span>${e(i.t)}</span><span class="dnt">${i.n||nt?(i.n?e(i.n)+': ':'')+linha(nt):''}</span></p>`:`<div class="dck"><label><input type="checkbox" data-mk="${k}" ${ok?'checked':''} ${ro}><span>${e(i.t)}</span></label><input data-nt="${k}" value="${e(nt)}" maxlength="120" placeholder="${e(i.n||'Observação')}" aria-label="Anotação: ${e(i.t)}" ${ro}></div>`}).join('')}</section>`).join('')
  +`<section class="dsc"><h3>Medições</h3>${tab(['Teste',...CM.map(c=>c[1])],MED.map(m=>[m,...CM.map(([c,n])=>{const x=v.med?.[ch(m)]?.[c]||'';return pap?e(x)||'&nbsp;':`<input data-md="${ch(m)}" data-c="${c}" value="${e(x)}" maxlength="12" aria-label="${n}, ${m}" ${ro}>`})]),'livre med')}</section>`
  +`<section class="dsc"><h3>Como interpretar</h3>${tab(['Resultado','Caminho provável'],INT,'livre')}</section>`
  +`<section class="dsc"><h3>Resultado da visita</h3>${pap?`<p class="drc"><span>Causa encontrada</span>${linha(v.causa)}</p><p class="drc"><span>O que foi feito</span>${linha(v.feito)}</p><p class="drc" style="margin-top:22px"><span>Cliente</span><i class="dln"></i><span>Técnico</span><i class="dln"></i></p>`:`<div class="cp"><label>Causa encontrada<input id="v-causa" list="v-cs" value="${e(v.causa)}" maxlength="120" ${ro}></label><label>O que foi feito, sem nome de técnico<textarea id="v-feito" maxlength="500" ${ro}>${e(v.feito)}</textarea></label></div>`}</section>`}

// ---------- relatório ----------
const neg=t=>{const m=/^([^:.]{2,42}):\s+(.+)$/s.exec(t);return m?`<b>${e(m[1])}:</b> ${e(m[2])}`:e(t)};
function relatorio(r,nm,casos,mel,resu){const f=r.con.filter(c=>!c.on),q=r.con.reduce((a,c)=>a+c.quedas,0),mx=Math.max(1,...(r.mes||[]).map(m=>m.q)),vv=casos.filter(c=>c.sol&&c.volta!==null&&c.volta<=30).length,cs=casos.filter(c=>c.sol).length;let n=0;const h=t=>`<h3>${++n}. ${t}</h3>`,P=[];
  if(f.length)P.push(`<p class="dal"><b>${pl(f.length,'ponto fora do ar','pontos fora do ar')} na consulta:</b> ${f.map(c=>e(c.ct)+(c.caixa?` (caixa ${e(c.caixa)})`:'')).join(', ')}.</p>`);
  P.push(h('Diagnóstico')+`<p><b>${e(r.conc)}</b></p>`+(r.diag?.length?`<ul>${r.diag.map(x=>`<li>${neg(x)}</li>`).join('')}</ul>`:`<ul><li><b>Quedas:</b> ${q} no período de ${e(r.per)}.</li>${cs?`<li><b>Consertos:</b> ${vv} de ${cs} voltaram a dar problema em até 30 dias.</li>`:''}</ul>`));
  if(r.int?.length)P.push(h('Pontos para tratar internamente')+`<ol>${r.int.map(x=>`<li>${neg(x)}</li>`).join('')}</ol>`);
  P.push(h('Conexões')+`<p>${e(r.olt)}. Período analisado: ${e(r.per)}${r.fora?`, com ${e(r.fora)} sem conexão`:''}.</p>`+tab(['Contrato','Bairro','Caixa','Quedas','Maior parada','Na consulta'],r.con.map(c=>[e(c.ct),e(c.bairro),e(c.caixa||'Sem registro'),c.quedas,e(c.maior),c.on?'Online':'<b>Fora do ar</b>']),'livre'));
  if(r.os?.length)P.push(h('OS de campo')+tab(['Visita','Protocolo','Motivo','O que foi registrado','Porta','Potência'],r.os.map(o=>[dd(o.d),e(o.p),e(o.m),e(o.r),e(o.x||'-'),e(o.w||'-')])));
  if(casos.length)P.push(h('Problemas e soluções')+tab(['Data','Contrato','Causa','Solução','Resultado'],casos.map(c=>[dd(c.dia),e(c.ct),`${e(c.causa)}<br><span class="mu">${e(c.det)}</span>`,e(c.sol||'Sem solução ainda'),resu(c)])));
  if(r.mes?.length||r.crit?.length)P.push(h('Extrato da conexão')+(r.mes?.length?`<p><b>Quedas por mês</b>, por perda de portadora</p><div class="dgm">${r.mes.map(m=>`<div><b>${m.q}</b><i style="height:${Math.round(m.q/mx*84)}px"></i><span>${MES[+m.m.slice(5)-1]||''}<br>${e(m.m.slice(0,4))}</span></div>`).join('')}</div>`:'')+(r.crit?.length?tab(['Período crítico','Quedas','Tempo fora','Maior','Observação'],r.crit.map(c=>[e(c.p),c.q,e(c.f),e(c.m),e(c.o||'-')])):''));
  if(r.pts.length)P.push(h('Pendências')+tab(['Pendência','Setor','Situação'],r.pts.map(p=>[e(p.t),e(p.s),p.ok?'Concluída':'<b>Aberta</b>']),'livre'));
  if(mel.length)P.push(h('Melhorias ligadas a este caso')+`<ul>${mel.map(m=>`<li><b>${e(m.t)}.</b> ${e(m.a)} (${e(m.st)})</li>`).join('')}</ul>`);
  if(r.vis)P.push(h('Resultado da visita')+`<p>${r.vis.dia?dd(r.vis.dia)+'. ':''}${r.vis.os?'OS '+e(r.vis.os)+'. ':''}<b>Causa:</b> ${e(r.vis.causa||'não informada')}. <b>Feito:</b> ${e(r.vis.feito||'não informado')}</p>`);
  return topo('Relatório técnico de conexão',r,nm)+P.map(x=>`<section>${x}</section>`).join('')+'<p class="drf">Uso interno. Sem telefone, endereço e nome de técnico.</p>'}
return{extrato,lista,checklist,relatorio,feitos}})();
