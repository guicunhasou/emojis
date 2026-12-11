// Coordenadas da composição, compartilhadas pela seleção e pelas transformações.
const geometriaEdicao = (() => {
  const lado = 32;
  const amostras = 256;
  const escala = amostras / lado;
  const alfaVisivel = 16;
  const maximoEmCache = 24;
  const cache = new Map();
  let contexto;

  function analisar(imagem) {
    const fonte = imagem.currentSrc;
    if (!fonte || fonte !== imagem.src || !imagem.complete || !imagem.naturalWidth) return null;

    if (cache.has(fonte)) {
      const resultado = cache.get(fonte);
      cache.delete(fonte);
      cache.set(fonte, resultado);
      return resultado;
    }

    if (!contexto) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = amostras;
      contexto = canvas.getContext('2d', { willReadFrequently: true });
    }
    if (!contexto) return null;

    contexto.clearRect(0, 0, amostras, amostras);
    contexto.drawImage(imagem, 0, 0, amostras, amostras);
    let pixels;
    try {
      pixels = contexto.getImageData(0, 0, amostras, amostras).data;
    } catch (erro) {
      // Em contextos que bloqueiam a leitura de pixels, a edição por teclado continua disponível.
      if (erro.name !== 'SecurityError') throw erro;
      contexto.canvas.width = amostras;
      return null;
    }

    const mascara = new Uint8Array(amostras * amostras);
    let esquerda = amostras;
    let topo = amostras;
    let direita = 0;
    let baixo = 0;
    for (let y = 0; y < amostras; y++) {
      for (let x = 0; x < amostras; x++) {
        const indice = y * amostras + x;
        if (pixels[indice * 4 + 3] < alfaVisivel) continue;
        mascara[indice] = 1;
        esquerda = Math.min(esquerda, x);
        topo = Math.min(topo, y);
        direita = Math.max(direita, x + 1);
        baixo = Math.max(baixo, y + 1);
      }
    }

    const limites = direita ? {
      x: esquerda / escala,
      y: topo / escala,
      largura: (direita - esquerda) / escala,
      altura: (baixo - topo) / escala
    } : null;
    const resultado = limites ? { limites, mascara } : null;
    if (cache.size === maximoEmCache) cache.delete(cache.keys().next().value);
    cache.set(fonte, resultado);
    return resultado;
  }

  function centro(limites) {
    return limites
      ? { x: limites.x + limites.largura / 2, y: limites.y + limites.altura / 2 }
      : { x: lado / 2, y: lado / 2 };
  }

  function contem(geometria, ponto, transformacao) {
    if (!geometria) return false;
    const pivo = centro(geometria.limites);
    const x = pivo.x + (ponto.x - transformacao.x - pivo.x) * (transformacao.espelhoX ? -1 : 1);
    const y = pivo.y + (ponto.y - transformacao.y - pivo.y) * (transformacao.espelhoY ? -1 : 1);
    if (x < 0 || x >= lado || y < 0 || y >= lado) return false;
    return geometria.mascara[Math.floor(y * escala) * amostras + Math.floor(x * escala)] !== 0;
  }

  return { lado, analisar, centro, contem };
})();
