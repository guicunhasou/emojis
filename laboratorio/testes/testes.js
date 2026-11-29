const estadoTeste = document.querySelector('#estado');
const saida = document.querySelector('#resultado');
const montagem = document.querySelector('#montagem');
const ordemOriginal = ['base', 'olhos', 'boca', 'acessorio'];
const botoesDeTroca = ['proximaBase', 'proximoOlhos', 'proximoBoca', 'proximoAcessorio'];

function assert(condicao, descricao) {
  if (!condicao) throw new Error(descricao);
}

function montar(url, width = 1280, height = 800) {
  return new Promise(resolve => {
    const frame = document.createElement('iframe');
    frame.style.cssText = `width:${width}px;height:${height}px;max-width:none`;
    frame.title = 'Editor em teste';
    frame.addEventListener('load', () => resolve(frame), { once: true });
    frame.src = url;
    montagem.replaceChildren(frame);
  });
}

function medirAlpha(imagem) {
  const canvas = imagem.ownerDocument.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(imagem, 0, 0, 256, 256);
  return ctx.getImageData(0, 0, 256, 256).data;
}

async function testar() {
  const frame = await montar('../editor.html');
  const { contentDocument: d, contentWindow: w } = frame;
  const el = id => d.getElementById(id);
  const click = id => el(id).click();
  const status = () => el('selecao').textContent;
  const ordem = () => ordemOriginal.toSorted((a, b) => el(a).style.zIndex - el(b).style.zIndex).join(',');
  const selecionar = nome => {
    for (let i = 0; i < 4 && !status().startsWith('Editando ' + nome + ' '); i++) click('selecionarParte');
    assert(status().startsWith('Editando ' + nome + ' '), 'Selecionar ' + nome);
  };
  const ler = id => ['--deslocamento-x', '--deslocamento-y', '--espelho-x', '--espelho-y']
    .map(prop => el(id).style.getPropertyValue(prop)).join(',');
  const configurar = detail => d.dispatchEvent(new CustomEvent('configurar-editor', { detail }));
  const esperarImagem = async id => {
    await el(id).decode();
    await new Promise(resolve => setTimeout(resolve, 0));
  };
  const relatorio = { catalogos: {}, movimentos: [], layouts: [], tracos: [], ordem: [] };
  assert(!el('expressao').querySelectorAll('img[hidden]')[0].src, 'Não carregar acessório antes de ativar');
  assert(el('dupla-acessorio').hidden && el('barrasEdicao').hidden, 'Estado inicial');
  click('abrirAjustes');
  await Promise.all(['base', 'olhos'].map(esperarImagem));
  const alpha = medirAlpha(el('base'));
  const olhos = medirAlpha(el('olhos'));
  let sobreposto, transparente;
  for (let y = 14; y < 140; y++) {
    for (let x = 16; x < 232; x++) {
      const i = 4 * (y * 256 + x) + 3;
      if (olhos[i] > 245 && alpha[i] > 245) sobreposto ??= [x, y];
      if (y < 22 && alpha[i] === 0 && olhos[i] === 0) transparente ??= [x, y];
    }
  }
  assert(sobreposto && transparente, 'Pontos internos para seleção');
  const clicarPonto = ([x, y]) => {
    const r = el('composicao').getBoundingClientRect();
    el('selecionarParte').dispatchEvent(new w.MouseEvent('click', {
      bubbles: true, detail: 1,
      clientX: r.left + (x + 0.5) / 256 * r.width,
      clientY: r.top + (y + 0.5) / 256 * r.height
    }));
  };
  clicarPonto(sobreposto);
  assert(status().startsWith('Editando Olhos'), 'Olhos acima da base');
  clicarPonto(sobreposto);
  assert(status().startsWith('Editando Base'), 'Alternar seleção para base');
  clicarPonto(transparente);
  assert(status().startsWith('Editando Base'), 'A área transparente conserva seleção');
  assert(el('recuarCamada').disabled, 'Base no fundo inicialmente');
  click('avancarCamada');
  assert(ordem() === 'olhos,base,boca,acessorio', 'Avançar uma posição');
  clicarPonto(sobreposto);
  assert(status().startsWith('Editando Base'), 'Clique respeita a ordem modificada');
  click('avancarCamada');
  assert(el('avancarCamada').disabled && ordem() === 'olhos,boca,base,acessorio', 'Extremo visível com acessório oculto');
  relatorio.ordem.push(ordem());
  click('trocarAcessorio');
  assert(!el('avancarCamada').disabled && !el('dupla-acessorio').hidden, 'Acessórios reentram na pilha');
  click('avancarCamada');
  assert(el('avancarCamada').disabled && ordem() === 'olhos,boca,acessorio,base', 'Extremo frontal com quatro camadas');
  relatorio.ordem.push(ordem());
  selecionar('Boca');
  click('recuarCamada');
  selecionar('Base');
  click('restaurar');
  assert(ordem() === 'base,boca,olhos,acessorio', 'Reset restaura posição original da base, preservando a ordem dos demais');
  relatorio.ordem.push(ordem());
  selecionar('Olhos');
  click('restaurar');
  assert(ordem() === ordemOriginal.join(','), 'Ordem original recuperável');

  const nomes = ['Base', 'Olhos', 'Boca', 'Acessório'];
  for (const [i, id] of ordemOriginal.entries()) {
    selecionar(nomes[i]);
    await esperarImagem(id);
    const limiteBase = el('contornoEdicao').getBoundingClientRect();
    const pixels = medirAlpha(el(id));
    let minimo = 256, maximo = 0;
    for (let i = 0; i < 256*256; i++) {
      if (pixels[i*4+3] >= 16) {
        minimo = Math.min(minimo, i % 256);
        maximo = Math.max(maximo, i % 256 + 1);
      }
    }
    const escala = el('composicao').getBoundingClientRect().width / 256;
    assert(limiteBase.width > 0 && Math.abs(limiteBase.width - (maximo - minimo) * escala) <= 2.1 * escala,
      'Contorno segue área pintada de ' + id);
    for (const direcao of ['subir', 'moverDireita', 'descer', 'moverEsquerda']) {
      for (let contador = 0; contador < 10; contador++) click(direcao);
      assert(el(direcao).disabled, `Limite ${direcao} para ${id}`);
      click('restaurar');
      assert(!el(direcao).disabled, 'Restaurar movimento');
    }
    click('moverDireita');
    click('subir');
    click('espelharHorizontal');
    click('espelharVertical');
    assert(ler(id) === '1.5625%,-1.5625%,-1,-1', 'Passos e espelhos independentes ' + id);
    const pivoX = parseFloat(el(id).style.getPropertyValue('--pivo-x'));
    assert(pivoX > 0 && pivoX < 100, 'Centro visual válido');
    relatorio.movimentos.push(id);
    const total = [5, 38, 35, 34][i];
    const caminhos = new Set();
    for (let n = 0; n < total; n++) {
      click(botoesDeTroca[i]);
      await esperarImagem(id);
      caminhos.add(el(id).currentSrc);
      assert(!el('contornoEdicao').hidden && ler(id) === '1.5625%,-1.5625%,-1,-1', 'Transformação durante navegação ' + id);
    }
    assert(caminhos.size === total, 'Ciclo de todas as opções de ' + id);
    relatorio.catalogos[id] = caminhos.size;
  }

  selecionar('Base');
  click('avancarCamada');
  const identidade = () => [ordem(), ...ordemOriginal.map(ler)].join('|');
  const antes = identidade();
  const baseOriginal = el('base').src;
  const random = w.Math.random;
  try {
    w.Math.random = () => 0.99;
    click('aleatorio');
    await Promise.all(ordemOriginal.map(esperarImagem));
    assert(baseOriginal !== el('base').src, 'Sorteio inclui a base');
    assert(el('aleatorio').classList.contains('sorteando'), 'Feedback amarelo');
  } finally { w.Math.random = random; }
  assert(identidade() === antes, 'Sorteio mantém camadas e transformações');
  for (const opção of ['A', 'B', 'C', 'D', 'E']) configurar({ desktop: opção });
  configurar({ edicao: false, acessorios: false });
  configurar({ edicao: true, acessorios: true });
  assert(identidade() === antes, 'Estado preservado durante preferências, ocultação e reabertura');

  const dimensoes = [[1440,900],[1024,540],[860,420],[844,390],[680,700],[390,844],[320,568],[320,180],[256,220]];
  const quadro = () => d.querySelector('.fundo').getBoundingClientRect();
  for (const [largura, altura] of dimensoes) {
    frame.style.width = largura + 'px';
    frame.style.height = altura + 'px';
    await new Promise(resolve => requestAnimationFrame(resolve));
    const desktop = w.matchMedia('(min-width: 860px)').matches;
    for (const alternativa of desktop ? ['A','B','C','D','E'] : ['A','B','C','D']) {
      configurar({ [desktop ? 'desktop' : 'mobile']: alternativa, edicao: false });
      const normal = quadro();
      configurar({ edicao: true });
      const aberto = quadro();
      assert(['x','y','width','height'].every(k => Math.abs(normal[k]-aberto[k]) < 1), 'Quadro move quando abre em ' + largura + alternativa);
      for (const parametros of [{botao:32,espaco:2,grupos:6}, {botao:58,espaco:12,grupos:26}]) {
        configurar(parametros);
        const rects = [...d.querySelectorAll('button.botao')].map(b=>b.getBoundingClientRect()).filter(r=>r.width);
        assert(d.documentElement.scrollWidth <= w.innerWidth + 1, 'Sem overflow horizontal em ' + largura + alternativa);
        for (const [i, a] of rects.entries()) {
          assert(a.width >= 44 && a.height >= 44 && a.x >= -1 && a.right <= w.innerWidth + 1, 'Alvos confortáveis em ' + largura + alternativa);
          for (const b of rects.slice(i + 1)) {
            assert(a.right <= b.x+.25 || b.right <= a.x+.25 || a.bottom <= b.y+.25 || b.bottom <= a.y+.25, 'Alvos sobrepostos em ' + largura + alternativa);
          }
        }
        const f = quadro();
        const s = d.querySelector('.seletores').getBoundingClientRect();
        const ferramentas = d.querySelector('.ferramentas').getBoundingClientRect();
        if (!desktop || alternativa === 'E') {
          assert(s.top >= f.bottom && ferramentas.top >= f.bottom, 'Controles abaixo da composição');
        } else {
          const direita = grupo => grupo.x >= f.right;
          const esquerda = grupo => grupo.right <= f.x;
          assert((alternativa === 'A' ? esquerda(s) && direita(ferramentas)
            : alternativa === 'B' ? direita(s) && esquerda(ferramentas)
            : alternativa === 'C' ? esquerda(s) && esquerda(ferramentas)
            : direita(s) && direita(ferramentas)), `Posição lateral ${alternativa} em ${largura}x${altura}; frame ${w.innerWidth}; quadro ${f.left}..${f.right}; seletores ${s.left}..${s.right}; ferramentas ${ferramentas.left}..${ferramentas.right}`);
        }
      }
      configurar({botao:47,espaco:5,grupos:14});
      relatorio.layouts.push({ largura, altura, alternativa });
    }
  }
  for (const traco of [4.5, 5.5, 6.5, 7.5, 8.5]) {
    configurar({ traco });
    for (const svg of d.querySelectorAll('.botao svg')) {
      assert(parseFloat(w.getComputedStyle(svg).strokeWidth) === traco, 'Espessura compartilhada ' + traco);
    }
    relatorio.tracos.push(traco);
  }
  configurar({ edicao: true });
  el('subir').focus();
  el('subir').dispatchEvent(new w.KeyboardEvent('keydown',{ bubbles: true,key:'Escape' }));
  assert(el('barrasEdicao').hidden && d.activeElement === el('abrirAjustes'), 'Escape fecha e devolve o foco');
  assert([...d.querySelectorAll('.botao')].every(b => b.getAttribute('aria-label')?.length), 'Nomes em todos os controles');
  assert([...d.styleSheets[0].cssRules].some(r => r.conditionText === '(prefers-reduced-motion: reduce)'), 'Preferência por movimento reduzido');
  const comparador = await montar('../');
  const documentoLab = comparador.contentDocument;
  const janelaLab = comparador.contentWindow;
  const campo = nome => documentoLab.querySelector(`[name="${nome}"]`);
  const editorLab = documentoLab.getElementById('previa').contentDocument;
  campo('desktop').value = 'D';
  campo('traco').value = '8.5';
  campo('acessorios').checked = true;
  campo('edicao').checked = true;
  campo('traco').dispatchEvent(new janelaLab.Event('input', { bubbles: true }));
  assert(editorLab.documentElement.dataset.desktop === 'D' && !editorLab.getElementById('barrasEdicao').hidden,
    'Parâmetros alteram o editor real');
  editorLab.getElementById('abrirAjustes').click();
  assert(!campo('edicao').checked, 'Ajustes do editor atualizam o comparador');
  // Captura o arquivo gerado sem abrir a caixa de gravação do navegador.
  const clickAncora = janelaLab.HTMLAnchorElement.prototype.click;
  let arquivo;
  try {
    janelaLab.HTMLAnchorElement.prototype.click = function () {
      assert(this.download === 'emojis-parametros-etapa6.json', 'Nome do arquivo de parâmetros');
      arquivo = janelaLab.fetch(this.href).then(resposta => resposta.json());
    };
    documentoLab.getElementById('exportar').click();
    const exportados = await arquivo;
    assert(exportados.traco === 8.5 && exportados.desktop === 'D' && exportados.acessorios &&
      !exportados.edicao && exportados.borda === 3.75, 'Conteúdo do JSON exportado');
    relatorio.parametros = exportados;
  } finally {
    janelaLab.HTMLAnchorElement.prototype.click = clickAncora;
  }
  return relatorio;
}

async function medir() {
  const series = { etapa5: [], etapa6: [] };
  for (let tentativa = 0; tentativa < 13; tentativa++) {
    for (const etapa of (tentativa % 2 ? ['etapa6','etapa5'] : ['etapa5','etapa6'])) {
      const frame = await montar(etapa === 'etapa5' ? '../../' : '../editor.html');
      const d = frame.contentDocument;
      const performanceLocal = frame.contentWindow.performance;
      const navegacao = performanceLocal.getEntriesByType('navigation')[0];
      const posterior = d.getElementById('proximoOlhos');
      const anterior = d.getElementById('anteriorOlhos');
      posterior.click(); anterior.click();
      const inicio = performance.now();
      for (let i = 0; i < 250; i++) { posterior.click(); anterior.click(); }
      d.getElementById('expressao').getBoundingClientRect();
      const trocas = performance.now() - inicio;
      if (tentativa > 0) series[etapa].push({
        carregamentoMs: navegacao.loadEventStart - navegacao.startTime,
        troca500Ms: trocas,
        imagens: d.images.length
      });
    }
  }
  const mediana = lista => lista.sort((a,b) => a-b)[Math.floor(lista.length/2)];
  const medianas = Object.fromEntries(Object.entries(series).map(([etapa, amostras]) => [
    etapa,
    Object.fromEntries(Object.keys(amostras[0]).map(metrica => [metrica, mediana(amostras.map(a => a[metrica]))]))
  ]));
  return { medianas, series, observacao: 'Servidor local e cache quente. Trocas síncronas, com uma leitura de layout ao final.' };
}

async function executar(funcao) {
  estadoTeste.textContent = 'Executando…';
  saida.textContent = '';
  const botoes = document.querySelectorAll('main > button');
  botoes.forEach(b => b.disabled = true);
  try {
    saida.textContent = JSON.stringify(await funcao(), null, 2);
    estadoTeste.textContent = 'Concluído.';
  } catch (erro) {
    saida.textContent = String(erro);
    estadoTeste.textContent = 'Falha.';
  } finally {
    botoes.forEach(b => b.disabled = false);
  }
}
document.querySelector('#rodar').addEventListener('click', () => executar(testar));
document.querySelector('#perf').addEventListener('click', () => executar(medir));
