const frame = document.getElementById('arcade');
const painel = document.getElementById('resultado');
const status = document.getElementById('status');
const amostras = document.getElementById('amostras');

const pecas = ['base', 'olhos', 'boca', 'acessorio'];
const lado = 1024;
const margem = Math.ceil(lado * .05);

function afirmar(ok, descricao) {
  if (!ok) throw new Error(descricao);
}

function tela(largura, altura = largura) {
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  return canvas;
}

function limites(canvas) {
  const { width: w, height: h } = canvas;
  const { data } = canvas.getContext('2d').getImageData(0, 0, w, h);
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let i = 3, p = 0; i < data.length; i += 4, p++) {
    if (!data[i]) continue;
    const x = p % w, y = Math.floor(p / w);
    x0 = Math.min(x, x0);
    x1 = Math.max(x, x1);
    y0 = Math.min(y, y0);
    y1 = y;
  }
  return { x0, x1, y0, y1 };
}

async function carregarPNG(blob) {
  afirmar(blob?.type === 'image/png', 'Blob image/png');
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const canvas = tela(img.naturalWidth, img.naturalHeight);
    canvas.getContext('2d').drawImage(img, 0, 0);
    return canvas;
  } finally { URL.revokeObjectURL(url); }
}

function lerImagem(canvas) {
  const b = limites(canvas);
  afirmar(canvas.width === lado && canvas.height === lado, 'PNG 1024 × 1024');
  afirmar(b.x0 >= margem && b.y0 >= margem && b.x1 < lado-margem && b.y1 < lado-margem,
    'Margem transparente em todos os lados');
  afirmar(Math.abs(b.x0 + b.x1 - (lado - 1)) <= 1 && Math.abs(b.y0 + b.y1 - (lado - 1)) <= 1,
    'Área pintada centralizada');
  afirmar(Math.max(b.x1 - b.x0 + 1, b.y1 - b.y0 + 1) >= 918, 'Área útil preservada');
  return b;
}

// Comparação independente, usando matrizes e origens CSS medidas no editor.
function referencia(d, w) {
  const canvas = tela(1600);
  const ctx = canvas.getContext('2d');
  const ordem = pecas.map(id => d.getElementById(id)).filter(img => !img.hidden)
    .sort((a, b) => Number(a.style.zIndex) - Number(b.style.zIndex));
  for (const imagem of ordem) {
    const css = w.getComputedStyle(imagem);
    const matriz = new w.DOMMatrixReadOnly(css.transform);
    const [px, py] = css.transformOrigin.split(' ').map(parseFloat);
    const dimensao = parseFloat(css.width);
    const escala = 960 / dimensao;
    ctx.setTransform(matriz.a, 0, 0, matriz.d, 320 + (matriz.e + px * (1 - matriz.a)) * escala,
      320 + (matriz.f + py * (1 - matriz.d)) * escala);
    ctx.drawImage(imagem, 0, 0, 960, 960);
  }
  return canvas;
}

function comprimir(canvas, b) {
  const s = tela(64);
  s.getContext('2d').drawImage(canvas, b.x0, b.y0, b.x1 - b.x0 + 1, b.y1 - b.y0 + 1, 0, 0, 64, 64);
  const dados = s.getContext('2d').getImageData(0, 0, 64, 64).data;
  s.width = 0;
  return dados;
}

function comparar(referenciaCSS, png, caixa) {
  const r = limites(referenciaCSS);
  const proporcao = b => (b.x1 - b.x0 + 1) / (b.y1 - b.y0 + 1);
  afirmar(Math.abs(proporcao(r) - proporcao(caixa)) < .025, 'Proporções iguais às camadas CSS');
  const esperado = comprimir(referenciaCSS, r);
  const obtido = comprimir(png, caixa);
  let erro = 0;
  for (let i = 0; i < esperado.length; i += 4) {
    const a = esperado[i+3]/255, b = obtido[i+3]/255;
    erro += Math.abs(esperado[i+3] - obtido[i+3]);
    for (let c = 0; c < 3; c++) erro += Math.abs(esperado[i+c] * a - obtido[i+c] * b);
  }
  const media = erro/esperado.length;
  afirmar(media < 5, 'Diferença média contra composição CSS menor que 5/255: '+ media.toFixed(3));
  return Number(media.toFixed(3));
}

function exibirAmostra(nome, blob) {
  return new Promise((res, rej) => {
    const leitor = new FileReader();
    leitor.onload = () => {
      const dado = document.createElement('textarea');
      dado.dataset.nome = nome;
      dado.value = leitor.result;
      amostras.append(dado);
      res();
    };
    leitor.onerror = rej;
    leitor.readAsDataURL(blob);
  });
}

async function testar() {
  await new Promise(resolve => {
    frame.addEventListener('load', resolve, { once:true });
    frame.contentWindow.location.reload();
  });
  const w = frame.contentWindow, d = frame.contentDocument;
  const el = id => d.getElementById(id);
  const click = id => el(id).click();
  const origClick = w.HTMLAnchorElement.prototype.click;
  const propriedade = Object.getOwnPropertyDescriptor(w.navigator, 'clipboard');
  let modoCopia = 'png';
  let itensCopiados, arquivo;
  let erroAoAnexar;
  const resultados = { bases:[], remocao:[], extremos:[], copiaSimulada:[], sequencias:[], milissegundos:[] };

  w.HTMLAnchorElement.prototype.click = function () {
    if (!this.download) return origClick.call(this);
    erroAoAnexar = !this.closest('[data-controles]');
    arquivo = { nome:this.download, png:w.fetch(this.href).then(res => res.blob()) };
  };

  Object.defineProperty(w.navigator, 'clipboard', {
    configurable: true, value:{ write(itens) {
      itensCopiados = itens;
      if (modoCopia === 'falha') return Promise.reject(new Error('Permissão recusada'));
      return itens[0].getType('image/png').then(() => {});
    } }
  });

  const repetir = (id, n) => { for(let i = 0; i < n; i++) click(id); };
  const lerEstado = () => [el('selecao').textContent, ...pecas.map(id => [el(id).src, el(id).hidden, el(id).style.cssText])];
  const pronto = async () => {
    await Promise.all(pecas.filter(id => !el(id).hidden).map(id => el(id).decode()));
    await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));
  };

  function acompanhar(id) {
    return new Promise((res, rej) => {
      const limite = setTimeout(() => { obs.disconnect(); rej(new Error('Tempo excedido em ' + id)); }, 8000);
      const obs = new w.MutationObserver(() => {
        if (!el(id).dataset.resultado) return;
        clearTimeout(limite);
        obs.disconnect();
        res(el(id).dataset.resultado);
      });
      obs.observe(el(id), { attributes:true, attributeFilter:['data-resultado'] });
      click(id);
    });
  }

  async function baixar(legenda, verificar = false, salvar = false, verificarPixels) {
    const antes = JSON.stringify(lerEstado());
    const css = verificar ? referencia(d, w) : null;
    arquivo = null;
    const inicio = performance.now();
    afirmar(await acompanhar('baixarEmoji') === 'sucesso', 'Download bem-sucedido: '+legenda);
    resultados.milissegundos.push(Number((performance.now() - inicio).toFixed(1)));
    afirmar(!erroAoAnexar && /^emoji-\d{8}-\d{6}\.png$/.test(arquivo?.nome), 'Nome e âncora temporária');
    afirmar(!d.querySelector('.exportacao a[download]'), 'Âncora removida após uso');
    afirmar(antes === JSON.stringify(lerEstado()), 'Download preserva a composição e a seleção');
    const blob = await arquivo.png;
    const png = await carregarPNG(blob);
    try {
      const b = lerImagem(png);
      verificarPixels?.(png);
      const erro = css ? comparar(css, png, b) : null;
      if (salvar) await exibirAmostra(legenda, blob);
      return { legenda, bytes:blob.size, caixa:b, erro };
    } finally { png.width = 0; if(css)css.width = 0; }
  }

  async function copiar(nome, sucesso = true) {
    const antes = JSON.stringify(lerEstado());
    itensCopiados = null;
    afirmar(await acompanhar('copiarEmoji') === (sucesso ? 'sucesso' : 'falha'), 'Status de cópia: '+nome);
    afirmar(antes === JSON.stringify(lerEstado()), 'Cópia preserva edição');
    afirmar(itensCopiados?.length === 1 && itensCopiados[0].types.join() === 'image/png',
      'Cópia solicita apenas image/png');
    if (!sucesso) {
      afirmar(/download continua disponível/i.test(el('avisoExportacao').textContent), 'Falha anuncia alternativa');
      resultados.copiaSimulada.push({nome, retorno:'falha'});
      return;
    }
    const png = await carregarPNG(await itensCopiados[0].getType('image/png'));
    try { resultados.copiaSimulada.push({nome, caixa:lerImagem(png)}); }
    finally { png.width = 0; }
  }

  async function testarRemocao() {
    const pixels = canvas => canvas.getContext('2d').getImageData(0, 0, lado, lado).data;
    let original, comOculos;
    await pronto();
    resultados.remocao.push(await baixar('sem-acessorio', false, false, png => {
      original = pixels(png);
    }));

    click('proximoAcessorio');
    await pronto();
    resultados.remocao.push(await baixar('com-oculos', false, false, png => {
      comOculos = pixels(png);
      afirmar(comOculos.some((valor, i) => valor !== original[i]), 'Os óculos aparecem no PNG');
    }));

    afirmar(!el('contornoEdicao').hidden, 'O X aparece no contorno dos óculos');
    click('removerParte');
    resultados.remocao.push(await baixar('apos-apagar', false, false, png => {
      afirmar(pixels(png).every((valor, i) => valor === original[i]),
        'O PNG após apagar é idêntico ao original, pixel a pixel');
    }));

    click('desfazerRemocao');
    await pronto();
    resultados.remocao.push(await baixar('apos-desfazer', false, false, png => {
      afirmar(pixels(png).every((valor, i) => valor === comOculos[i]),
        'Desfazer restaura o mesmo PNG com óculos, pixel a pixel');
    }));
    click('anteriorAcessorio');
  }

  try {
    await testarRemocao();
    const totalBases = 11;
    const primeiraBase = el('base').src;
    const basesVisitadas = new Set();
    for (let i = 0; i < totalBases; i++) {
      await pronto();
      basesVisitadas.add(el('base').currentSrc);
      resultados.bases.push(await baixar('base-'+String(i+1).padStart(2,'0'), i===0 || i===8, i===0 || i===8));
      click('proximaBase');
      repetir('proximoOlhos',3);
      repetir('anteriorBoca',2);
      repetir('proximoAcessorio',3);
    }
    afirmar(basesVisitadas.size === totalBases && el('base').src === primeiraBase,
      'O teste percorre as 11 bases distintas e volta à primeira');

    // Composições assimétricas com partes afastadas em direções opostas.
    click('proximoAcessorio');
    repetir('moverDireita',10); repetir('subir',10);
    click('espelharHorizontal'); click('espelharVertical');
    click('anteriorBase'); repetir('moverEsquerda',10); repetir('descer',10);
    click('espelharHorizontal'); click('espelharVertical');
    click('anteriorBoca');
    repetir('moverDireita',10); repetir('descer',10);
    click('proximoOlhos');
    repetir('moverEsquerda',10); repetir('subir',10);
    await pronto();
    resultados.extremos.push(await baixar('deslocamentos-e-espelhos', true, true));
    click('proximaBase');
    repetir('avancarCamada',3);
    await pronto();
    resultados.extremos.push(await baixar('camadas-parcialmente-ocultas', true, true));
    await copiar('primeira');
    click('proximaBase'); await pronto(); await copiar('consecutiva');
    modoCopia = 'falha'; await copiar('permissao-recusada',false);
    resultados.sequencias.push(await baixar('download-apos-falha-da-copia'));
    resultados.sequencias.push(await baixar('download-consecutivo'));
    return resultados;
  } finally {
    w.HTMLAnchorElement.prototype.click = origClick;
    if (propriedade) Object.defineProperty(w.navigator, 'clipboard', propriedade);
    else delete w.navigator.clipboard;
  }
}

document.getElementById('testarPNG').addEventListener('click', async event => {
  event.currentTarget.disabled = true;
  const botao = event.currentTarget;
  painel.textContent = '';
  status.textContent = 'Executando…';
  amostras.replaceChildren();
  try {
    const resultado = await testar();
    painel.textContent = JSON.stringify(resultado, null, 2);
    status.textContent = `Concluído. ${resultado.bases.length} bases, ${resultado.milissegundos.length} PNGs e ${resultado.copiaSimulada.length} cenários simulados de cópia.`;
  } catch (e) {
    status.textContent = 'Falha.';
    painel.textContent = e.message;
  } finally { botao.disabled = false; }
});
