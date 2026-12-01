import { criarLeitorGamepad, mapaGamepad } from '../gamepad.js';

const saida = document.getElementById('resultado');
const status = document.getElementById('status');
const montagem = document.getElementById('montagem');
const direcao = ['subir','moverDireita','descer','moverEsquerda'];
const categoria = ['base','olhos','boca','acessorio'];
const troca = ['proximaBase','proximoOlhos','proximoBoca','proximoAcessorio'];
const total = [12,38,35,36];

function afirmar(ok, descricao) {
  if (!ok) throw new Error(descricao);
}

function montar(url, largura = 1280, altura = 800) {
  return new Promise(resolve => {
    const frame = document.createElement('iframe');
    frame.style.cssText = `width:${largura}px;height:${altura}px;max-width:none`;
    frame.title = 'Editor sob teste';
    frame.addEventListener('load', () => resolve(frame), { once: true });
    frame.src = url;
    montagem.replaceChildren(frame);
  });
}

async function testar() {
  const frame = await montar('../');
  const w = frame.contentWindow, d = frame.contentDocument;
  const el = id => d.getElementById(id);
  const click = id => el(id).click();
  const lerStatus = () => el('selecao').textContent;
  const semSelecao = () => lerStatus().startsWith('Nenhum elemento selecionado');
  const matriz = { catalogo:{}, viewport:[], comandos:[], tracos:[] };
  const pos = id => ['--deslocamento-x','--deslocamento-y','--espelho-x','--espelho-y']
    .map(p => el(id).style.getPropertyValue(p)).join(',');
  const ordem = () => [...categoria].sort((a,b)=> el(a).style.zIndex-el(b).style.zIndex).join(',');
  const esperar = async id => {
    if (!el(id).hidden) await el(id).decode();
    await new Promise(resolve => setTimeout(resolve,0));
  };

  afirmar(d.querySelectorAll('.seta').length === 8 && el('acessorio').hidden, 'Oito setas com vazio no catálogo');
  afirmar(semSelecao() && el('contornoEdicao').hidden && el('restaurar').disabled, 'Seleção e reset seguros na abertura');
  afirmar([...direcao,'espelharHorizontal','espelharVertical','avancarCamada','recuarCamada'].every(id=>el(id).disabled),
    'Ferramentas dependentes desabilitadas');
  click('proximoAcessorio'); await esperar('acessorio');
  afirmar(!el('acessorio').hidden && lerStatus().startsWith('Editando Acessório'), 'Acessório fica selecionado');
  click('anteriorAcessorio');
  afirmar(el('acessorio').hidden && semSelecao(), 'Volta a sem acessório');

  await Promise.all(['base','olhos'].map(esperar));
  function alpha(img) {
    const c = d.createElement('canvas'); c.width = c.height = 256;
    const cx = c.getContext('2d'); cx.drawImage(img,0,0,256,256);
    return cx.getImageData(0,0,256,256).data;
  }
  const basePixels = alpha(el('base')), olhosPixels = alpha(el('olhos'));
  let ponto;
  for (let y=28;y<155 && !ponto;y++) {
    for (let x=20;x<230 && !ponto;x++) {
      const interior = [-2,0,2].every(dy=>[-2,0,2].every(dx=>{
        const i = ((y+dy)*256+x+dx)*4+3;
        return basePixels[i] > 220 && olhosPixels[i] > 220;
      }));
      if (interior) ponto = [x,y];
    }
  }
  afirmar(Boolean(ponto), 'Ponto compartilhado entre olhos e base');
  function apontar(x,y) {
    const r = el('composicao').getBoundingClientRect();
    el('selecionarParte').dispatchEvent(new w.MouseEvent('click',{
      bubbles:true, detail:1, clientX:r.x+(x+.5)*r.width/256, clientY:r.y+(y+.5)*r.height/256
    }));
  }
  apontar(...ponto);
  afirmar(lerStatus().startsWith('Editando Olhos'), 'Clique pega a camada da frente');
  apontar(...ponto);
  afirmar(lerStatus().startsWith('Editando Base'), 'Repetição pega a base');
  click('avancarCamada');
  apontar(...ponto);
  afirmar(lerStatus().startsWith('Editando Base') && ordem() === 'olhos,base,boca,acessorio',
    'Acerto acompanha ordem da composição');
  click('restaurar');
  apontar(0,0);
  afirmar(semSelecao() && el('contornoEdicao').hidden, 'Região transparente desseleciona');
  click('selecionarParte');
  d.querySelector('main').click();
  afirmar(semSelecao(), 'Clique fora desseleciona');
  click('selecionarParte');
  d.body.dispatchEvent(new w.KeyboardEvent('keydown',{bubbles:true,key:'Escape'}));
  afirmar(semSelecao(), 'Escape desseleciona também sem foco no quadro');

  for (const [i,id] of categoria.entries()) {
    click(troca[i]);
    await esperar(id);
    click('espelharHorizontal'); click('espelharVertical'); click('moverDireita'); click('subir');
    afirmar(pos(id) === '1.5625%,-1.5625%,-1,-1', 'Passos e espelhos de ' + id);
    const selecionada = pos(id);
    const caminhos = new Set([el(id).currentSrc]);
    for (let n=1;n<total[i];n++) {
      click(troca[i]); await esperar(id);
      caminhos.add(el(id).hidden ? '<nenhum>' : el(id).currentSrc);
      afirmar(pos(id) === selecionada, 'Preserva transformação durante navegação de ' + id);
    }
    afirmar(caminhos.size === total[i], 'Todas as opções de ' + id);
    matriz.catalogo[id] = caminhos.size;

    if (el(id).hidden) { click(troca[i]); await esperar(id); }
    click('restaurar');
    for (const botao of direcao) {
      for (let passo=0;passo<10;passo++) click(botao);
      afirmar(el(botao).disabled, 'Limite de dez passos de ' + id + ' em ' + botao);
      click('restaurar');
    }
  }

  click(troca[0]); await esperar('base');
  click('moverDireita'); click('avancarCamada');
  const antes = pos('base'), camadas = ordem();
  const randomOriginal = w.Math.random;
  try { w.Math.random=()=>0; click('aleatorio'); } finally {w.Math.random=randomOriginal;}
  afirmar(el('acessorio').hidden && pos('base')===antes && ordem()===camadas, 'Sorteio inclui vazio e preserva edição');
  el('subir').focus();
  el('subir').dispatchEvent(new w.KeyboardEvent('keydown',{bubbles:true, key:'Escape'}));
  afirmar(semSelecao() && d.activeElement===el('selecionarParte'), 'Escape desseleciona e recupera o foco');
  click('restaurar');
  afirmar(pos('base')===antes && ordem()===camadas, 'Reset sem seleção é inerte');

  for (const [largura,altura] of [[3440,1440],[2560,1080],[1440,900],[1280,720],[1024,540],[901,425],[844,390],[390,844],[320,568],[320,180],[256,220]]) {
    frame.style.width = largura+'px'; frame.style.height=altura+'px';
    await new Promise(resolve=>requestAnimationFrame(resolve));
    const quadro = d.querySelector('.quadro').getBoundingClientRect();
    const borda = parseFloat(w.getComputedStyle(d.querySelector('.quadro')).borderLeftWidth);
    const nav = [...d.querySelectorAll('.seta')].map(b=>b.getBoundingClientRect());
    const cx = rect=>rect.left+rect.width/2;
    const cy = rect=>rect.top+rect.height/2;
    const margem = [quadro.left+borda/2,quadro.right-borda/2];
    const baixar = el('baixarEmoji').getBoundingClientRect();
    const copiar = el('copiarEmoji').getBoundingClientRect();
    afirmar(Math.abs(cy(baixar) - (quadro.bottom-borda/2)) < .15 &&
      Math.abs(cy(baixar) - cy(copiar)) < .15 &&
      Math.abs((cx(baixar) + cx(copiar))/2 - cx(quadro)) < .15 && cx(baixar) < cx(copiar),
      'Exportação centrada na borda inferior em '+largura);
    const passo = cy(nav[2])-cy(nav[0]);
    for (let i=0;i<8;i+=2) {
      afirmar(Math.abs(cx(nav[i])-margem[0])<.15 && Math.abs(cx(nav[i+1])-margem[1])<.15 &&
        Math.abs(cy(nav[i])-cy(nav[i+1]))<.15 && Math.abs(cy(nav[i])-cy(nav[0])-i/2*passo)<.15,
      'Centros simétricos na borda e intervalos iguais em '+largura);
    }
    const botoes = [...d.querySelectorAll('button:not(.seletor)')].map(b=>b.getBoundingClientRect());
    for (const [i,a] of botoes.entries()) {
      afirmar(a.width>=44 && a.height>=44 && a.x>=-.1 && a.right<=d.documentElement.clientWidth+.25,
        'Alvos no viewport e com pelo menos 44 px em '+largura);
      afirmar(botoes.slice(i+1).every(b=>a.right<=b.left+.25||b.right<=a.left+.25||a.bottom<=b.top+.25||b.bottom<=a.top+.25),
        'Alvos sem sobreposição em '+largura);
    }
    afirmar(d.documentElement.scrollWidth<=w.innerWidth+.25,'Sem transbordamento horizontal em '+largura);
    const cruz=d.querySelector('.cruz').getBoundingClientRect();
    const acoes=d.querySelector('.acoes').getBoundingClientRect();
    const centro=d.querySelector('.centro').getBoundingClientRect();
    if (w.matchMedia('(max-width:900px)').matches) {
      afirmar(cruz.top>=quadro.bottom && acoes.top>=quadro.bottom && acoes.left>cruz.right,
        'Grupos mobile abaixo e lado a lado');
      if (!w.matchMedia('(max-width:310px)').matches) afirmar(
        cruz.right < centro.left && centro.right < acoes.left,
        'Sorteio e reset entre os grupos no mobile em ' + largura + ' × ' + altura +
          ': ' + [w.innerWidth, d.documentElement.clientWidth, cruz.right, centro.left, centro.right, acoes.left].join(', ')
      );
    } else {
      afirmar(cruz.right<quadro.left && centro.left>quadro.right && centro.right<acoes.left &&
        Math.abs(centro.top-acoes.top)<.15 && Math.abs(centro.bottom-acoes.bottom)<.15,
        'Seis botões juntos à direita em '+largura);
      afirmar(centro.left-quadro.right<95 && Math.abs(cy(cruz)-cy(quadro))<.15,
        'Controles próximos e alinhados ao quadro em '+largura);
    }
    matriz.viewport.push({largura,altura,passo:Number(passo.toFixed(2))});
  }

  el('aleatorio').classList.remove('sorteando');
  const estiloReset = w.getComputedStyle(el('restaurar'));
  const estiloSorteio = w.getComputedStyle(el('aleatorio'));
  afirmar(['color','backgroundColor','borderTopColor'].every(prop => estiloReset[prop] === estiloSorteio[prop]),
    'Reset e sorteio usam a mesma paleta');

  for (const traco of ['7.5','8.5','9.5','10.5']) {
    d.documentElement.dataset.traco=traco;
    const setas = Number(traco), ferramentas = setas - 2, acoes = ferramentas - 1;
    afirmar([...d.querySelectorAll('button svg')].every(x => parseFloat(w.getComputedStyle(x).strokeWidth) ===
      (x.closest('.exportacao') ? 6.5 : x.closest('.seta') ? setas : x.closest('.acoes') ? acoes : ferramentas)), 'Traços da navegação e das ferramentas em '+traco);
    matriz.tracos.push({setas,ferramentas,acoes});
  }

  const emitidos = [];
  const simulado = { connected:true, index:0, mapping:'standard', id:'Simulado', axes:[0,0],
    buttons:Array.from({length:17},()=>({pressed:false,value:0})) };
  const ler = criarLeitorGamepad(comando=>{
    emitidos.push(comando);
    d.dispatchEvent(new w.CustomEvent('comando-arcade',{detail:comando}));
  });
  const pressionar = (indice, valor) => {
    simulado.buttons[indice] = {pressed:valor===1,value:valor};
  };
  pressionar(5,1); ler(simulado,0);
  afirmar(!emitidos.length,'Controle recém-conectado exige neutralidade');
  pressionar(5,0); ler(simulado,16);
  pressionar(5,1); ler(simulado,32); ler(simulado,48); ler(simulado,64);
  afirmar(emitidos.join(',') === 'categoria-seguinte' && lerStatus().startsWith('Editando Base'),'Mudança de categoria uma vez por pressão');
  pressionar(5,0); ler(simulado,80);
  simulado.axes=[.20,0]; ler(simulado,96);
  afirmar(emitidos.length===1,'Zona morta');
  simulado.axes=[.79,0]; ler(simulado,112); ler(simulado,400); ler(simulado,422); ler(simulado,527);
  afirmar(emitidos.slice(1).join(',')==='direita,direita,direita','Repetição controlada');
  simulado.axes=[0,0]; ler(simulado,540);
  pressionar(7,.69); ler(simulado,560); pressionar(7,.50); ler(simulado,580); pressionar(7,.7); ler(simulado,600);
  afirmar(emitidos.filter(x=>x==='parte-seguinte').length===1,'Histerese do gatilho');
  pressionar(7,0); ler(simulado,620);
  for (const [indice,comando] of mapaGamepad) {
    pressionar(indice,1); ler(simulado,640+indice*30);
    afirmar(emitidos.at(-1)===comando,'Mapeamento de '+comando);
    pressionar(indice,0); ler(simulado,650+indice*30);
  }
  ler(null,1000); pressionar(8,1); const eventos=emitidos.length; ler(simulado,1100);
  afirmar(emitidos.length===eventos,'Reconexão com botão preso não provoca sorteio');
  afirmar(typeof w.navigator.getGamepads==='function' || !w.navigator.getGamepads,'API pode estar indisponível');
  matriz.comandos=[...new Set(emitidos)];
  matriz.api=typeof w.navigator.getGamepads;
  return matriz;
}

async function medir() {
  const urls={etapa5:'../../',etapa6:'../../laboratorio/editor.html',etapa7:'../'};
  const serie={etapa5:[],etapa6:[],etapa7:[]};
  const chaves=Object.keys(urls);
  for(let rodada=0;rodada<=12;rodada++){
    for(let i=0;i<3;i++){
      const etapa=chaves[(i+rodada)%3];
      const frame=await montar(urls[etapa]);
      const doc=frame.contentDocument;
      const nav=frame.contentWindow.performance.getEntriesByType('navigation')[0];
      const anterior=doc.getElementById('anteriorOlhos'), proximo=doc.getElementById('proximoOlhos');
      proximo.click(); anterior.click();
      const inicio=performance.now();
      for(let j=0;j<250;j++){proximo.click();anterior.click();}
      doc.getElementById('expressao').getBoundingClientRect();
      const trocas=performance.now()-inicio;
      if(rodada)serie[etapa].push({carregamentoMs:nav.loadEventStart-nav.startTime,troca500Ms:trocas,imagens:doc.images.length});
    }
  }
  const mediana=itens=>{const ordenada=[...itens].sort((a,b)=>a-b);return (ordenada[5]+ordenada[6])/2;};
  return {medianas:Object.fromEntries(chaves.map(k=>[k,{
    carregamentoMs:mediana(serie[k].map(x=>x.carregamentoMs)),troca500Ms:mediana(serie[k].map(x=>x.troca500Ms)),imagens:serie[k][0].imagens
  }])),serie};
}

async function executar(acao) {
  status.textContent='Executando…';
  saida.textContent='';
  try {
    const resultado = await acao();
    saida.textContent = JSON.stringify(resultado, null, 2);
    const resumo = resultado.viewport
      ? ` ${resultado.viewport.length} tamanhos, ${Object.values(resultado.catalogo).reduce((a,b)=>a+b,0)} opções e ${resultado.comandos.length} comandos de gamepad simulados.`
      : '';
    status.textContent = 'Concluído.' + resumo;
  }
  catch(e){ saida.textContent=e.message; status.textContent='Falha. '+e.message; }
}
document.getElementById('testar').addEventListener('click',()=>executar(testar));
document.getElementById('medir').addEventListener('click',()=>executar(medir));
