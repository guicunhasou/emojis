const tamanhoPNG = 1024;
const margem = Math.ceil(tamanhoPNG * 0.05);
const tipoPNG = 'image/png';
const intervaloFeedback = 2400;

async function prepararCamada(camada, { lado, analisar, centro }) {
  const imagem = new Image();
  imagem.src = camada.fonte;
  await imagem.decode();

  const { x, y, espelhoX, espelhoY } = camada;
  const pivo = espelhoX || espelhoY ? centro(analisar(imagem)?.limites) : centro();
  const sx = espelhoX ? -1 : 1;
  const sy = espelhoY ? -1 : 1;
  // A mesma operação do editor: refletir pelo centro visual e depois deslocar.
  const tx = x + (1 - sx) * pivo.x;
  const ty = y + (1 - sy) * pivo.y;
  return { imagem, sx, sy, tx, ty,
    esquerda: tx + (sx < 0 ? -lado : 0), topo: ty + (sy < 0 ? -lado : 0) };
}

function limitesPintados(ctx, largura, altura) {
  const { data } = ctx.getImageData(0, 0, largura, altura);
  let esquerda = largura;
  let topo = altura;
  let direita = 0;
  let baixo = 0;
  for (let y = 0; y < altura; y++) {
    for (let x = 0, i = (y * largura) * 4 + 3; x < largura; x++, i += 4) {
      if (data[i] === 0) continue;
      esquerda = Math.min(esquerda, x);
      direita = Math.max(direita, x + 1);
      topo = Math.min(topo, y);
      baixo = y + 1;
    }
  }
  if (!direita) throw new Error('Composição vazia.');
  return { esquerda, topo, largura: direita - esquerda, altura: baixo - topo };
}

async function renderizarPNG(composicao, geometria) {
  const camadas = await Promise.all(composicao.map(camada => prepararCamada(camada, geometria)));
  const { lado } = geometria;
  const escala = (tamanhoPNG * 1.5) / lado;
  const inicioX = Math.floor(Math.min(...camadas.map(camada => camada.esquerda)) * escala) - 2;
  const inicioY = Math.floor(Math.min(...camadas.map(camada => camada.topo)) * escala) - 2;
  const fimX = Math.ceil(Math.max(...camadas.map(camada => camada.esquerda + lado)) * escala) + 2;
  const fimY = Math.ceil(Math.max(...camadas.map(camada => camada.topo + lado)) * escala) + 2;

  const amostra = document.createElement('canvas');
  const png = document.createElement('canvas');
  try {
    amostra.width = fimX - inicioX;
    amostra.height = fimY - inicioY;
    const ctx = amostra.getContext('2d', { willReadFrequently: true });
    for (const { imagem, sx, sy, tx, ty } of camadas) {
      ctx.setTransform(sx * escala, 0, 0, sy * escala, tx * escala - inicioX, ty * escala - inicioY);
      ctx.drawImage(imagem, 0, 0, lado, lado);
    }

    // Medir toda a área pintada, incluindo pixels com alfa baixo fora da área do editor.
    const caixa = limitesPintados(ctx, amostra.width, amostra.height);
    const fator = (tamanhoPNG - 2 * margem) / Math.max(caixa.largura, caixa.altura);
    const largura = caixa.largura * fator;
    const altura = caixa.altura * fator;
    png.width = png.height = tamanhoPNG;
    const saida = png.getContext('2d');
    saida.imageSmoothingQuality = 'high';
    saida.drawImage(amostra, caixa.esquerda, caixa.topo, caixa.largura, caixa.altura,
      (tamanhoPNG - largura) / 2, (tamanhoPNG - altura) / 2, largura, altura);
    amostra.width = amostra.height = 0;
    return await new Promise((resolver, rejeitar) => {
      png.toBlob(blob => blob ? resolver(blob) : rejeitar(new Error('PNG indisponível.')), tipoPNG);
    });
  } finally {
    amostra.width = amostra.height = png.width = png.height = 0;
  }
}

function nomePNG(data) {
  const dois = valor => String(valor).padStart(2, '0');
  const dia = [data.getFullYear(), dois(data.getMonth() + 1), dois(data.getDate())].join('');
  const hora = [data.getHours(), data.getMinutes(), data.getSeconds()].map(dois).join('');
  return `emoji-${dia}-${hora}.png`;
}

async function baixar(gerar, grupo, data) {
  const png = await gerar();
  const url = URL.createObjectURL(png);
  const link = document.createElement('a');
  try {
    link.href = url;
    link.download = nomePNG(data);
    link.hidden = true;
    grupo.append(link);
    link.click();
  } finally {
    link.remove();
    // O navegador ainda precisa ler o Blob depois do clique, especialmente no Safari.
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
}

function copiar(gerar) {
  if (!navigator.clipboard?.write || typeof ClipboardItem !== 'function' ||
      (ClipboardItem.supports && !ClipboardItem.supports(tipoPNG))) {
    throw new Error('Cópia de PNG indisponível. Use o download.');
  }

  // WebKit exige iniciar a escrita durante o gesto. O PNG resolve depois.
  const png = gerar();
  png.catch(() => {}); // Também consumir a rejeição caso o navegador recuse antes de ler a promessa.
  return navigator.clipboard.write([new ClipboardItem({ [tipoPNG]: png })]);
}

export function conectarExportacao(capturarComposicao, geometria) {
  const grupo = document.querySelector('.exportacao');
  const aviso = document.getElementById('avisoExportacao');
  const acoes = [
    { id: 'baixarEmoji', executar: baixar, sucesso: 'Download do PNG iniciado.',
      falha: 'Falha ao gerar ou iniciar o download do PNG.' },
    { id: 'copiarEmoji', executar: copiar, sucesso: 'Imagem PNG copiada.',
      falha: 'Não foi possível copiar a imagem PNG. O download continua disponível.' }
  ];

  for (const { id, executar, sucesso, falha } of acoes) {
    const botao = document.getElementById(id);
    const icone = botao.querySelector('use');
    const original = icone.getAttribute('href');
    let timer;

    function limpar() {
      delete botao.dataset.resultado;
      icone.setAttribute('href', original);
    }

    botao.addEventListener('click', async () => {
      if (botao.getAttribute('aria-busy') === 'true') return;
      clearTimeout(timer);
      limpar();
      botao.setAttribute('aria-busy', 'true');
      aviso.textContent = '';
      const data = new Date();
      try {
        const camadas = capturarComposicao();
        await executar(() => renderizarPNG(camadas, geometria), grupo, data);
        botao.dataset.resultado = 'sucesso';
        icone.setAttribute('href', '#ico-exportacao-sucesso');
        aviso.textContent = sucesso;
      } catch {
        botao.dataset.resultado = 'falha';
        icone.setAttribute('href', '#ico-exportacao-falha');
        aviso.textContent = falha;
      } finally {
        botao.removeAttribute('aria-busy');
        timer = setTimeout(limpar, intervaloFeedback);
      }
    });
  }
}
