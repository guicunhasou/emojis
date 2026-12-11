import { conectarExportacao } from './exportacao.js';

const { lado, analisar, centro, contem } = geometriaEdicao;
const ajuste = { passo: 0.5, limite: 5 };
const novaTransformacao = () => ({ x: 0, y: 0, espelhoX: false, espelhoY: false });

// Valores em unidades do SVG. O catálogo e os arquivos permanecem independentes.
const ordemOriginal = ['base', 'olhos', 'boca', 'acessorio'];
const ordemNavegacao = ['base', 'olhos', 'acessorio', 'boca'];
const grupos = Object.fromEntries([
  ['base', 'Base'],
  ['olhos', 'Olhos'],
  ['boca', 'Boca'],
  ['acessorio', 'Acessório']
].map(([id, rotulo]) => [id, {
  atual: 0,
  rotulo,
  imagem: document.getElementById(id),
  opcoes: catalogoArcade[id],
  transformacao: novaTransformacao()
}]));

const estado = {
  grupos,
  ordem: [...ordemOriginal],
  parteSelecionada: null
};
let ultimoToque = null;
let remocaoPendente = null;
let prazoDesfazer;

const botoes = {
  sorteio: document.getElementById('aleatorio'),
  seletor: document.getElementById('selecionarParte'),
  espelhoX: document.getElementById('espelharHorizontal'),
  espelhoY: document.getElementById('espelharVertical'),
  avancar: document.getElementById('avancarCamada'),
  recuar: document.getElementById('recuarCamada'),
  restaurar: document.getElementById('restaurar'),
  removerParte: document.getElementById('removerParte'),
  desfazerRemocao: document.getElementById('desfazerRemocao'),
  baixar: document.getElementById('baixarEmoji'),
  copiar: document.getElementById('copiarEmoji')
};
const composicao = document.getElementById('composicao');
const contorno = document.getElementById('contornoEdicao');
const setasDireitas = document.querySelectorAll('.navegacao .proximo');
const expressao = document.getElementById('expressao');
const selecao = document.getElementById('selecao');
const formatar = new Intl.NumberFormat('pt-BR');

const navegacao = {
  anteriorBase: ['base', -1], proximaBase: ['base', 1],
  anteriorOlhos: ['olhos', -1], proximoOlhos: ['olhos', 1],
  anteriorBoca: ['boca', -1], proximoBoca: ['boca', 1],
  anteriorAcessorio: ['acessorio', -1], proximoAcessorio: ['acessorio', 1]
};
const movimentos = [
  { id: 'subir', eixo: 'y', sentido: -1, nome: 'cima', oposto: 'descer' },
  { id: 'moverDireita', eixo: 'x', sentido: 1, nome: 'a direita', oposto: 'moverEsquerda' },
  { id: 'descer', eixo: 'y', sentido: 1, nome: 'baixo', oposto: 'subir' },
  { id: 'moverEsquerda', eixo: 'x', sentido: -1, nome: 'a esquerda', oposto: 'moverDireita' }
];
const visivel = id => Boolean(grupos[id]?.opcoes[grupos[id].atual]?.caminho);
const ordemAtiva = () => estado.ordem.filter(visivel);

function selecionar(id) {
  estado.parteSelecionada = visivel(id) ? id : null;
  ultimoToque = null;
  atualizarSelecao();
}

function selecionarVizinho(sentido) {
  const opcoes = ordemNavegacao.filter(visivel);
  if (!opcoes.length) return;
  const atual = opcoes.indexOf(estado.parteSelecionada);
  selecionar(opcoes[((atual === -1 && sentido < 0 ? 0 : atual) + sentido + opcoes.length) % opcoes.length]);
}
const vizinho = (id, sentido) => {
  const ordem = ordemAtiva();
  return ordem[ordem.indexOf(id) + sentido];
};

function atualizarCamadas() {
  for (const [posicao, id] of estado.ordem.entries()) {
    grupos[id].imagem.style.zIndex = posicao + 1;
  }
}

function posicionarCamada(id, posicao) {
  estado.ordem.splice(estado.ordem.indexOf(id), 1);
  estado.ordem.splice(posicao, 0, id);
  atualizarCamadas();
}

function mudarCamada(sentido) {
  if (!estado.parteSelecionada) return;
  const id = estado.parteSelecionada;
  const outro = vizinho(id, sentido);
  if (!outro) return;
  const a = estado.ordem.indexOf(id);
  const b = estado.ordem.indexOf(outro);
  [estado.ordem[a], estado.ordem[b]] = [estado.ordem[b], estado.ordem[a]];
  ultimoToque = null;
  const foco = document.activeElement;
  atualizarCamadas();
  atualizarSelecao();
  if (foco?.disabled) (sentido > 0 ? botoes.recuar : botoes.avancar).focus();
}
const porcentagem = valor => `${valor * 100 / lado}%`;

function atualizarTransformacao(grupo) {
  const { x, y, espelhoX, espelhoY } = grupo.transformacao;
  const espelhado = espelhoX || espelhoY;
  const geometria = espelhado ? analisar(grupo.imagem) : null;
  const pivo = centro(geometria?.limites);
  const estilo = grupo.imagem.style;
  estilo.setProperty('--deslocamento-x', porcentagem(x));
  estilo.setProperty('--deslocamento-y', porcentagem(y));
  estilo.setProperty('--espelho-x', espelhoX ? -1 : 1);
  estilo.setProperty('--espelho-y', espelhoY ? -1 : 1);
  estilo.setProperty('--pivo-x', porcentagem(pivo.x));
  estilo.setProperty('--pivo-y', porcentagem(pivo.y));
}

function posicionarRemover() {
  if (contorno.hidden) return;

  const remover = botoes.removerParte;
  const alvo = remover.getBoundingClientRect();
  const recuoAtual = Number.parseFloat(remover.style.getPropertyValue('--recuo-remocao')) || 0;
  const cantoEsquerdo = alvo.left + recuoAtual;
  const cantoDireito = alvo.right + recuoAtual;
  const folga = 2;
  let recuo = 0;

  // Recoloca a área de clique na parte interna do canto quando ela alcança uma seta.
  for (const seta of setasDireitas) {
    const limite = seta.getBoundingClientRect();
    const mesmaAltura = alvo.top < limite.bottom + folga && alvo.bottom > limite.top - folga;
    if (mesmaAltura && cantoEsquerdo < limite.right) {
      recuo = Math.max(recuo, cantoDireito - limite.left + folga);
    }
  }
  remover.style.setProperty('--recuo-remocao', `${recuo}px`);
}

window.addEventListener('resize', posicionarRemover);

function atualizarContorno() {
  const grupo = grupos[estado.parteSelecionada];
  const limites = grupo ? analisar(grupo.imagem)?.limites : null;
  contorno.hidden = !limites;
  if (!limites) return;

  // A reflexão no centro visual preserva os limites da parte.
  const { x, y } = grupo.transformacao;
  contorno.style.left = porcentagem(limites.x + x);
  contorno.style.top = porcentagem(limites.y + y);
  contorno.style.width = porcentagem(limites.largura);
  contorno.style.height = porcentagem(limites.altura);
  posicionarRemover();
}

function atualizarImagem(id) {
  const grupo = grupos[id];
  const caminho = grupo.opcoes[grupo.atual]?.caminho;
  grupo.imagem.hidden = !caminho;
  if (!caminho) return;
  if (grupo.imagem.getAttribute('src') !== caminho) grupo.imagem.src = caminho;
  atualizarTransformacao(grupo);
}

function descricaoDaParte(id) {
  const grupo = grupos[id];
  if (!visivel(id)) return `Sem ${grupo.rotulo.toLowerCase()}`;
  const opcao = grupo.opcoes[grupo.atual];
  const base = `${grupo.rotulo} ${grupo.atual + 1} de ${grupo.opcoes.length}`;
  return opcao.rotulo ? `${base}: ${opcao.rotulo}` : base;
}

function descricaoDoAjuste(transformacao) {
  const { x, y, espelhoX, espelhoY } = transformacao;
  const detalhes = [];
  if (x) detalhes.push(`${formatar.format(Math.abs(x))} para a ${x < 0 ? 'esquerda' : 'direita'}`);
  if (y) detalhes.push(`${formatar.format(Math.abs(y))} para ${y < 0 ? 'cima' : 'baixo'}`);
  if (espelhoX) detalhes.push('espelho horizontal');
  if (espelhoY) detalhes.push('espelho vertical');
  return detalhes.join(', ') || 'posição e orientação originais';
}

function atualizarDesfazer() {
  const botao = botoes.desfazerRemocao;
  const tinhaFoco = document.activeElement === botao;
  botao.disabled = !remocaoPendente;
  if (botao.disabled && tinhaFoco) botoes.seletor.focus();
}

function atualizarEdicao() {
  const id = estado.parteSelecionada;
  const grupo = grupos[id];
  const parte = grupo?.rotulo.toLowerCase() || 'componente';
  const transformacao = grupo?.transformacao;
  for (const { id: botaoId, eixo, sentido, nome } of movimentos) {
    const botao = document.getElementById(botaoId);
    botao.disabled = !transformacao || transformacao[eixo] * sentido >= ajuste.limite;
    botao.setAttribute('aria-label', `Mover ${parte} para ${nome}`);
  }
  for (const [eixo, rotulo] of [['espelhoX', 'horizontalmente'], ['espelhoY', 'verticalmente']]) {
    botoes[eixo].disabled = !transformacao;
    botoes[eixo].setAttribute('aria-pressed', String(Boolean(transformacao?.[eixo])));
    botoes[eixo].setAttribute('aria-label', `Espelhar ${parte} ${rotulo}`);
  }
  botoes.avancar.disabled = !id || !vizinho(id, 1);
  botoes.recuar.disabled = !id || !vizinho(id, -1);
  botoes.restaurar.disabled = !id || (!Object.values(transformacao).some(Boolean)
    && estado.ordem.indexOf(id) === ordemOriginal.indexOf(id));
  botoes.restaurar.setAttribute('aria-label', `Restaurar ${parte}`);
  const rotuloRemocao = `Remover ${parte}`;
  botoes.removerParte.setAttribute('aria-label', rotuloRemocao);
  botoes.removerParte.title = rotuloRemocao;
  atualizarDesfazer();
  atualizarContorno();
}

function atualizarSelecao() {
  const descricao = Object.keys(grupos).map(descricaoDaParte).join(' · ');
  expressao.setAttribute('aria-label', `Emoji: ${descricao}`);
  const visiveis = ordemAtiva();
  botoes.baixar.disabled = botoes.copiar.disabled = visiveis.length === 0;
  atualizarEdicao();
  if (!estado.parteSelecionada) {
    selecao.textContent = `Nenhum elemento selecionado. ${descricao}`;
    return;
  }

  const id = estado.parteSelecionada;
  const camada = visiveis.indexOf(id) + 1;
  const ajuste = descricaoDoAjuste(grupos[id].transformacao);
  selecao.textContent = `Editando ${descricaoDaParte(id)} · ${ajuste} · camada ${camada} de ${visiveis.length}.`;
}

function definirParte(id, indice, selecionarParte = true) {
  grupos[id].atual = indice;
  ultimoToque = null;
  atualizarImagem(id);
  const temParte = visivel(id);
  if (temParte && selecionarParte) selecionar(id);
  else if (!temParte && estado.parteSelecionada === id) selecionar(null);
  else atualizarSelecao();
}

function trocarParte(id, passo) {
  const grupo = grupos[id];
  const total = grupo.opcoes.length;
  if (remocaoPendente?.id === id) cancelarDesfazer();
  const atual = grupo.atual ?? (passo > 0 ? -1 : 0);
  definirParte(id, (atual + passo + total) % total);
}

for (const [id, acao] of Object.entries(navegacao)) {
  document.getElementById(id).addEventListener('click', () => trocarParte(...acao));
}

function cancelarDesfazer() {
  clearTimeout(prazoDesfazer);
  remocaoPendente = null;
}

function agendarDesfazer() {
  clearTimeout(prazoDesfazer);
  prazoDesfazer = setTimeout(() => {
    cancelarDesfazer();
    atualizarDesfazer();
  }, 8000);
}

botoes.removerParte.addEventListener('click', () => {
  const id = estado.parteSelecionada;
  if (!id || contorno.hidden) return;
  const tinhaFoco = document.activeElement === botoes.removerParte;
  const { atual, transformacao } = grupos[id];
  cancelarDesfazer();
  remocaoPendente = { id, atual, transformacao: { ...transformacao }, camada: estado.ordem.indexOf(id) };
  definirParte(id, id === 'acessorio' ? 0 : null);
  if (tinhaFoco) botoes.desfazerRemocao.focus();
  else agendarDesfazer();
});

botoes.desfazerRemocao.addEventListener('click', () => {
  if (!remocaoPendente) return;
  const { id, atual, transformacao, camada } = remocaoPendente;
  cancelarDesfazer();
  grupos[id].transformacao = transformacao;
  posicionarCamada(id, camada);
  definirParte(id, atual, !estado.parteSelecionada);
});

botoes.desfazerRemocao.addEventListener('focus', () => clearTimeout(prazoDesfazer));
botoes.desfazerRemocao.addEventListener('blur', () => {
  if (remocaoPendente) agendarDesfazer();
});

const atalhos = {
  i: navegacao.anteriorOlhos, o: navegacao.proximoOlhos,
  v: navegacao.anteriorBoca, b: navegacao.proximoBoca
};
document.querySelector('.navegacao').addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  const acao = atalhos[event.key.toLowerCase()];
  if (!acao) return;
  event.preventDefault();
  trocarParte(...acao);
});

let retornoSorteio;
botoes.sorteio.addEventListener('click', () => {
  cancelarDesfazer();
  ultimoToque = null;
  for (const id of ordemOriginal) {
    const grupo = grupos[id];
    grupo.atual = Math.floor(Math.random() * grupo.opcoes.length);
    atualizarImagem(id);
  }
  if (!visivel(estado.parteSelecionada)) estado.parteSelecionada = null;
  atualizarSelecao();
  clearTimeout(retornoSorteio);
  botoes.sorteio.classList.add('sorteando');
  retornoSorteio = setTimeout(() => botoes.sorteio.classList.remove('sorteando'), 500);
});

const setasTeclado = {
  ArrowUp: 'subir', ArrowDown: 'descer', ArrowLeft: 'moverEsquerda', ArrowRight: 'moverDireita'
};
document.addEventListener('keydown', event => {
  if (!estado.parteSelecionada || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'Escape') {
    const foco = document.activeElement;
    selecionar(null);
    if (foco?.disabled) botoes.seletor.focus();
  } else if (setasTeclado[event.key]) {
    event.preventDefault();
    document.getElementById(setasTeclado[event.key]).click();
  }
});

document.addEventListener('click', event => {
  if (estado.parteSelecionada && !event.target.closest('#selecionarParte, [data-controles]')) selecionar(null);
});

botoes.seletor.addEventListener('click', event => {
  if (event.detail === 0) {
    selecionarVizinho(1);
    return;
  }

  const area = composicao.getBoundingClientRect();
  const { clientX, clientY } = event;
  const ponto = {
    x: (clientX - area.left) * lado / area.width,
    y: (clientY - area.top) * lado / area.height
  };
  const partes = ordemAtiva().reverse().filter(id => {
    const grupo = grupos[id];
    return contem(analisar(grupo.imagem), ponto, grupo.transformacao);
  });

  if (!partes.length) {
    selecionar(null);
    return;
  }

  const pilha = partes.join(',');
  // Cliques próximos na mesma pilha alternam frente e fundo.
  const repetido = ultimoToque?.pilha === pilha &&
    Math.hypot(clientX - ultimoToque.x, clientY - ultimoToque.y) <= 12;
  estado.parteSelecionada = partes[repetido ? (partes.indexOf(estado.parteSelecionada) + 1) % partes.length : 0];
  ultimoToque = { pilha, x: clientX, y: clientY };
  atualizarSelecao();
});

function aplicarEdicao(destinoDeFoco) {
  const foco = document.activeElement;
  ultimoToque = null;
  atualizarTransformacao(grupos[estado.parteSelecionada]);
  atualizarSelecao();
  if (foco?.disabled) destinoDeFoco?.focus();
}

for (const { id, eixo, sentido, oposto } of movimentos) {
  document.getElementById(id).addEventListener('click', () => {
    if (!estado.parteSelecionada) return;
    const transformacao = grupos[estado.parteSelecionada].transformacao;
    const proxima = transformacao[eixo] + ajuste.passo * sentido;
    transformacao[eixo] = Math.max(-ajuste.limite, Math.min(ajuste.limite, proxima));
    aplicarEdicao(document.getElementById(oposto));
  });
}
for (const eixo of ['espelhoX', 'espelhoY']) {
  botoes[eixo].addEventListener('click', () => {
    if (!estado.parteSelecionada) return;
    const transformacao = grupos[estado.parteSelecionada].transformacao;
    transformacao[eixo] = !transformacao[eixo];
    aplicarEdicao();
  });
}
botoes.avancar.addEventListener('click', () => mudarCamada(1));
botoes.recuar.addEventListener('click', () => mudarCamada(-1));
botoes.restaurar.addEventListener('click', () => {
  if (!estado.parteSelecionada) return;
  const id = estado.parteSelecionada;
  grupos[id].transformacao = novaTransformacao();
  posicionarCamada(id, ordemOriginal.indexOf(id));
  aplicarEdicao(document.getElementById('subir'));
});

for (const [id, grupo] of Object.entries(grupos)) {
  grupo.imagem.addEventListener('load', () => {
    if (grupo.transformacao.espelhoX || grupo.transformacao.espelhoY) atualizarTransformacao(grupo);
    if (id === estado.parteSelecionada) atualizarContorno();
  });
}

atualizarCamadas();
atualizarSelecao();


const selecaoDeTraco = new URLSearchParams(location.search).get('traco');
if (['7.5', '8.5', '9.5', '10.5'].includes(selecaoDeTraco)) {
  document.documentElement.dataset.traco = selecaoDeTraco;
}

document.addEventListener('comando-arcade', ({ detail: comando }) => {
  if (comando === 'categoria-anterior') selecionarVizinho(-1);
  else if (comando === 'categoria-seguinte') selecionarVizinho(1);
  else if (comando === 'parte-anterior' || comando === 'parte-seguinte') {
    trocarParte(estado.parteSelecionada || 'base', comando === 'parte-anterior' ? -1 : 1);
  } else {
    const controles = {
      subir: 'subir', descer: 'descer', esquerda: 'moverEsquerda', direita: 'moverDireita',
      'espelho-h': 'espelharHorizontal', 'espelho-v': 'espelharVertical',
      avancar: 'avancarCamada', recuar: 'recuarCamada', sorteio: 'aleatorio', reset: 'restaurar'
    };
    if (Object.hasOwn(controles, comando)) document.getElementById(controles[comando]).click();
  }
});

conectarExportacao(() => ordemAtiva().map(id => {
  const grupo = grupos[id];
  return { fonte: grupo.imagem.src, ...grupo.transformacao };
}), geometriaEdicao);
