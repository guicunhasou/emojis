const { lado, analisar, centro, contem } = geometriaEdicao;
const ajuste = { passo: 0.5, limite: 5 };
const novaTransformacao = () => ({ x: 0, y: 0, espelhoX: false, espelhoY: false });

// Valores em unidades do SVG. O catálogo e os arquivos permanecem independentes.
const grupos = Object.fromEntries([
  ['olhos', 'Olhos'],
  ['boca', 'Boca'],
  ['acessorio', 'Acessório']
].map(([id, rotulo]) => [id, {
  atual: 0,
  rotulo,
  imagem: document.getElementById(id),
  opcoes: catalogoComponentes[id],
  transformacao: novaTransformacao()
}]));

let acessorioAtivo = false;
let emEdicao = false;
let parteSelecionada = 'olhos';
let ultimoToque = null;

const botoes = {
  acessorios: document.getElementById('trocarAcessorio'),
  sorteio: document.getElementById('aleatorio'),
  ajustes: document.getElementById('abrirAjustes'),
  seletor: document.getElementById('selecionarParte'),
  espelhoX: document.getElementById('espelharHorizontal'),
  espelhoY: document.getElementById('espelharVertical'),
  restaurar: document.getElementById('restaurar')
};
const composicao = document.getElementById('composicao');
const contorno = document.getElementById('contornoEdicao');
const barras = document.getElementById('barrasEdicao');
const expressao = document.getElementById('expressao');
const selecao = document.getElementById('selecao');
const formatar = new Intl.NumberFormat('pt-BR');

const navegacao = {
  anteriorOlhos: ['olhos', -1], proximoOlhos: ['olhos', 1],
  anteriorBoca: ['boca', -1], proximoBoca: ['boca', 1],
  anteriorAcessorio: ['acessorio', -1], proximoAcessorio: ['acessorio', 1]
};
const movimentos = [
  { id: 'subir', eixo: 'y', sentido: -1, nome: 'cima', oposto: 'descer' },
  { id: 'moverDireita', eixo: 'x', sentido: 1, nome: 'direita', oposto: 'moverEsquerda' },
  { id: 'descer', eixo: 'y', sentido: 1, nome: 'baixo', oposto: 'subir' },
  { id: 'moverEsquerda', eixo: 'x', sentido: -1, nome: 'esquerda', oposto: 'moverDireita' }
];
const disponiveis = () => acessorioAtivo ? ['olhos', 'boca', 'acessorio'] : ['olhos', 'boca'];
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

function atualizarContorno() {
  const grupo = grupos[parteSelecionada];
  const limites = emEdicao ? analisar(grupo.imagem)?.limites : null;
  contorno.hidden = !limites;
  if (!limites) return;

  // A reflexão no centro visual preserva os limites da parte.
  const { x, y } = grupo.transformacao;
  contorno.style.left = porcentagem(limites.x + x);
  contorno.style.top = porcentagem(limites.y + y);
  contorno.style.width = porcentagem(limites.largura);
  contorno.style.height = porcentagem(limites.altura);
}

function atualizarImagem(id) {
  const grupo = grupos[id];
  grupo.imagem.hidden = id === 'acessorio' && !acessorioAtivo;
  if (grupo.imagem.hidden) return;

  const { caminho } = grupo.opcoes[grupo.atual];
  if (grupo.imagem.getAttribute('src') !== caminho) grupo.imagem.src = caminho;
  atualizarTransformacao(grupo);
}

function descricaoDaParte(id) {
  if (id === 'acessorio' && !acessorioAtivo) return 'Acessórios desativados';
  const grupo = grupos[id];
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

function atualizarEdicao() {
  const { rotulo, transformacao } = grupos[parteSelecionada];
  const parte = rotulo.toLowerCase();

  for (const { id, eixo, sentido, nome } of movimentos) {
    const botao = document.getElementById(id);
    botao.disabled = transformacao[eixo] * sentido >= ajuste.limite;
    botao.setAttribute('aria-label', `Mover ${parte} para ${nome}`);
  }
  for (const [eixo, rotuloEspelho] of [['espelhoX', 'horizontalmente'], ['espelhoY', 'verticalmente']]) {
    botoes[eixo].setAttribute('aria-pressed', String(transformacao[eixo]));
    botoes[eixo].setAttribute('aria-label', `Espelhar ${parte} ${rotuloEspelho}`);
  }
  botoes.restaurar.disabled = !Object.values(transformacao).some(Boolean);
  botoes.restaurar.setAttribute('aria-label', `Restaurar ${parte}`);
  atualizarContorno();
}

function atualizarSelecao() {
  const descricao = Object.keys(grupos).map(descricaoDaParte).join(' · ');
  expressao.setAttribute('aria-label', `Emoji: ${descricao}`);
  selecao.textContent = emEdicao
    ? `Editando ${descricaoDaParte(parteSelecionada)} · ${descricaoDoAjuste(grupos[parteSelecionada].transformacao)}.`
    : descricao;
  if (emEdicao) atualizarEdicao();
}

function trocarParte(id, passo) {
  if (id === 'acessorio' && !acessorioAtivo) return;
  const grupo = grupos[id];
  const total = grupo.opcoes.length;
  grupo.atual = (grupo.atual + passo + total) % total;
  ultimoToque = null;
  atualizarImagem(id);
  atualizarSelecao();
}

for (const [id, acao] of Object.entries(navegacao)) {
  document.getElementById(id).addEventListener('click', () => trocarParte(...acao));
}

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

botoes.acessorios.addEventListener('click', () => {
  acessorioAtivo = !acessorioAtivo;
  ultimoToque = null;
  if (!acessorioAtivo && parteSelecionada === 'acessorio') parteSelecionada = 'olhos';
  botoes.acessorios.setAttribute('aria-pressed', String(acessorioAtivo));
  for (const id of ['anteriorAcessorio', 'proximoAcessorio']) {
    const seta = document.getElementById(id);
    seta.hidden = !acessorioAtivo;
    seta.disabled = !acessorioAtivo || grupos.acessorio.opcoes.length < 2;
  }
  atualizarImagem('acessorio');
  atualizarSelecao();
});

let retornoSorteio;
botoes.sorteio.addEventListener('click', () => {
  ultimoToque = null;
  for (const id of disponiveis()) {
    const grupo = grupos[id];
    grupo.atual = Math.floor(Math.random() * grupo.opcoes.length);
    atualizarImagem(id);
  }
  atualizarSelecao();
  clearTimeout(retornoSorteio);
  botoes.sorteio.classList.add('sorteando');
  retornoSorteio = setTimeout(() => botoes.sorteio.classList.remove('sorteando'), 500);
});

function alternarEdicao(aberto) {
  emEdicao = aberto;
  ultimoToque = null;
  botoes.ajustes.setAttribute('aria-expanded', String(aberto));
  botoes.ajustes.setAttribute('aria-label', aberto ? 'Fechar ajustes' : 'Abrir ajustes');
  barras.inert = !aberto;
  barras.setAttribute('aria-hidden', String(!aberto));
  botoes.seletor.hidden = !aberto;
  contorno.hidden = !aberto;
  atualizarSelecao();
}

botoes.ajustes.addEventListener('click', () => alternarEdicao(!emEdicao));
document.querySelector('.area-editor').addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !emEdicao) return;
  event.preventDefault();
  alternarEdicao(false);
  botoes.ajustes.focus();
});

botoes.seletor.addEventListener('click', event => {
  if (!emEdicao) return;

  if (event.detail === 0) {
    const opcoes = disponiveis();
    parteSelecionada = opcoes[(opcoes.indexOf(parteSelecionada) + 1) % opcoes.length];
    ultimoToque = null;
    atualizarSelecao();
    return;
  }

  const area = composicao.getBoundingClientRect();
  const { clientX, clientY } = event;
  const ponto = {
    x: (clientX - area.left) * lado / area.width,
    y: (clientY - area.top) * lado / area.height
  };
  const partes = disponiveis().reverse().filter(id => {
    const grupo = grupos[id];
    return contem(analisar(grupo.imagem), ponto, grupo.transformacao);
  });

  if (!partes.length) {
    ultimoToque = null;
    return;
  }

  const pilha = partes.join(',');
  // Cliques próximos na mesma pilha alternam frente e fundo.
  const repetido = ultimoToque?.pilha === pilha &&
    Math.hypot(clientX - ultimoToque.x, clientY - ultimoToque.y) <= 12;
  parteSelecionada = partes[repetido ? (partes.indexOf(parteSelecionada) + 1) % partes.length : 0];
  ultimoToque = { pilha, x: clientX, y: clientY };
  atualizarSelecao();
});

function aplicarEdicao(destinoDeFoco) {
  const foco = document.activeElement;
  ultimoToque = null;
  atualizarTransformacao(grupos[parteSelecionada]);
  atualizarSelecao();
  if (foco?.disabled) destinoDeFoco?.focus();
}

for (const { id, eixo, sentido, oposto } of movimentos) {
  document.getElementById(id).addEventListener('click', () => {
    if (!emEdicao) return;
    const transformacao = grupos[parteSelecionada].transformacao;
    const proxima = transformacao[eixo] + ajuste.passo * sentido;
    transformacao[eixo] = Math.max(-ajuste.limite, Math.min(ajuste.limite, proxima));
    aplicarEdicao(document.getElementById(oposto));
  });
}
for (const eixo of ['espelhoX', 'espelhoY']) {
  botoes[eixo].addEventListener('click', () => {
    if (!emEdicao) return;
    const transformacao = grupos[parteSelecionada].transformacao;
    transformacao[eixo] = !transformacao[eixo];
    aplicarEdicao();
  });
}
botoes.restaurar.addEventListener('click', () => {
  if (!emEdicao) return;
  grupos[parteSelecionada].transformacao = novaTransformacao();
  aplicarEdicao(document.getElementById('subir'));
});

for (const [id, grupo] of Object.entries(grupos)) {
  grupo.imagem.addEventListener('load', () => {
    if (grupo.transformacao.espelhoX || grupo.transformacao.espelhoY) atualizarTransformacao(grupo);
    if (emEdicao && id === parteSelecionada) atualizarContorno();
  });
}

atualizarSelecao();
