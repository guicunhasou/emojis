const { lado, analisar, centro, contem } = geometriaEdicao;
const ajuste = { passo: 0.5, limite: 5 };
const novaTransformacao = () => ({ x: 0, y: 0, espelhoX: false, espelhoY: false });

// Valores em unidades do SVG. O catálogo e os arquivos permanecem independentes.
const ordemOriginal = ['base', 'olhos', 'boca', 'acessorio'];
const grupos = Object.fromEntries([
  ['base', 'Base'],
  ['olhos', 'Olhos'],
  ['boca', 'Boca'],
  ['acessorio', 'Acessório']
].map(([id, rotulo]) => [id, {
  atual: 0,
  rotulo,
  imagem: document.getElementById(id),
  opcoes: id === 'base' ? catalogoBases : catalogoComponentes[id],
  transformacao: novaTransformacao()
}]));

const estado = {
  grupos,
  ordem: [...ordemOriginal],
  acessorioAtivo: false,
  emEdicao: false,
  parteSelecionada: 'olhos'
};
let ultimoToque = null;

const botoes = {
  acessorios: document.getElementById('trocarAcessorio'),
  sorteio: document.getElementById('aleatorio'),
  ajustes: document.getElementById('abrirAjustes'),
  seletor: document.getElementById('selecionarParte'),
  espelhoX: document.getElementById('espelharHorizontal'),
  espelhoY: document.getElementById('espelharVertical'),
  avancar: document.getElementById('avancarCamada'),
  recuar: document.getElementById('recuarCamada'),
  restaurar: document.getElementById('restaurar')
};
const composicao = document.getElementById('composicao');
const contorno = document.getElementById('contornoEdicao');
const barras = document.getElementById('barrasEdicao');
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
const ativo = id => id !== 'acessorio' || estado.acessorioAtivo;
const disponiveis = () => ordemOriginal.filter(ativo);
const ordemAtiva = () => estado.ordem.filter(ativo);
const vizinho = (id, sentido) => {
  const ordem = ordemAtiva();
  return ordem[ordem.indexOf(id) + sentido];
};

function atualizarCamadas() {
  for (const [posicao, id] of estado.ordem.entries()) {
    grupos[id].imagem.style.zIndex = posicao + 1;
  }
}

function mudarCamada(sentido) {
  if (!estado.emEdicao) return;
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

function atualizarContorno() {
  const grupo = grupos[estado.parteSelecionada];
  const limites = estado.emEdicao ? analisar(grupo.imagem)?.limites : null;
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
  grupo.imagem.hidden = id === 'acessorio' && !estado.acessorioAtivo;
  if (grupo.imagem.hidden) return;

  const opcao = grupo.opcoes[grupo.atual];
  const caminho = id === 'base' ? opcao.caminho : `../${opcao.caminho}`;
  if (grupo.imagem.getAttribute('src') !== caminho) grupo.imagem.src = caminho;
  atualizarTransformacao(grupo);
}

function descricaoDaParte(id) {
  if (id === 'acessorio' && !estado.acessorioAtivo) return 'Acessórios desativados';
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
  const { rotulo, transformacao } = grupos[estado.parteSelecionada];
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
  const id = estado.parteSelecionada;
  botoes.avancar.disabled = !vizinho(id, 1);
  botoes.recuar.disabled = !vizinho(id, -1);
  botoes.avancar.setAttribute('aria-label', `Avançar camada de ${parte}`);
  botoes.recuar.setAttribute('aria-label', `Recuar camada de ${parte}`);
  botoes.restaurar.disabled = !Object.values(transformacao).some(Boolean)
    && estado.ordem.indexOf(id) === ordemOriginal.indexOf(id);
  botoes.restaurar.setAttribute('aria-label', `Restaurar ${parte}`);
  atualizarContorno();
}

function atualizarSelecao() {
  const descricao = Object.keys(grupos).map(descricaoDaParte).join(' · ');
  expressao.setAttribute('aria-label', `Emoji: ${descricao}`);
  if (!estado.emEdicao) {
    selecao.textContent = descricao;
    return;
  }

  const visiveis = ordemAtiva();
  const id = estado.parteSelecionada;
  const camada = visiveis.indexOf(id) + 1;
  const ajuste = descricaoDoAjuste(grupos[id].transformacao);
  selecao.textContent = `Editando ${descricaoDaParte(id)} · ${ajuste} · camada ${camada} de ${visiveis.length}.`;
  atualizarEdicao();
}

function trocarParte(id, passo) {
  if (id === 'acessorio' && !estado.acessorioAtivo) return;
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
document.querySelector('.seletores').addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  const acao = atalhos[event.key.toLowerCase()];
  if (!acao) return;
  event.preventDefault();
  trocarParte(...acao);
});

function definirAcessorios(ativo) {
  if (estado.acessorioAtivo === ativo) return;
  estado.acessorioAtivo = ativo;
  ultimoToque = null;
  if (!estado.acessorioAtivo && estado.parteSelecionada === 'acessorio') estado.parteSelecionada = 'olhos';
  botoes.acessorios.setAttribute('aria-pressed', String(estado.acessorioAtivo));
  document.getElementById('dupla-acessorio').hidden = !estado.acessorioAtivo;
  for (const id of ['anteriorAcessorio', 'proximoAcessorio']) {
    const seta = document.getElementById(id);
    seta.hidden = !estado.acessorioAtivo;
    seta.disabled = !estado.acessorioAtivo || grupos.acessorio.opcoes.length < 2;
  }
  atualizarImagem('acessorio');
  atualizarSelecao();
  notificarPreferencias();
}
botoes.acessorios.addEventListener('click', () => definirAcessorios(!estado.acessorioAtivo));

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
  if (estado.emEdicao === aberto) return;
  estado.emEdicao = aberto;
  ultimoToque = null;
  botoes.ajustes.setAttribute('aria-expanded', String(aberto));
  botoes.ajustes.setAttribute('aria-label', aberto ? 'Fechar ajustes' : 'Abrir ajustes');
  botoes.ajustes.querySelector('use').setAttribute('href', aberto ? '#ico-fechar' : '#ico-ajustes');
  barras.hidden = !aberto;
  botoes.seletor.hidden = !aberto;
  contorno.hidden = !aberto;
  atualizarSelecao();
  notificarPreferencias();
}

botoes.ajustes.addEventListener('click', () => alternarEdicao(!estado.emEdicao));
document.querySelector('.editor').addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !estado.emEdicao) return;
  event.preventDefault();
  alternarEdicao(false);
  botoes.ajustes.focus();
});

botoes.seletor.addEventListener('click', event => {
  if (!estado.emEdicao) return;

  if (event.detail === 0) {
    const opcoes = disponiveis();
    estado.parteSelecionada = opcoes[(opcoes.indexOf(estado.parteSelecionada) + 1) % opcoes.length];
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
  const partes = ordemAtiva().reverse().filter(id => {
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
    if (!estado.emEdicao) return;
    const transformacao = grupos[estado.parteSelecionada].transformacao;
    const proxima = transformacao[eixo] + ajuste.passo * sentido;
    transformacao[eixo] = Math.max(-ajuste.limite, Math.min(ajuste.limite, proxima));
    aplicarEdicao(document.getElementById(oposto));
  });
}
for (const eixo of ['espelhoX', 'espelhoY']) {
  botoes[eixo].addEventListener('click', () => {
    if (!estado.emEdicao) return;
    const transformacao = grupos[estado.parteSelecionada].transformacao;
    transformacao[eixo] = !transformacao[eixo];
    aplicarEdicao();
  });
}
botoes.avancar.addEventListener('click', () => mudarCamada(1));
botoes.recuar.addEventListener('click', () => mudarCamada(-1));
botoes.restaurar.addEventListener('click', () => {
  if (!estado.emEdicao) return;
  const id = estado.parteSelecionada;
  grupos[id].transformacao = novaTransformacao();
  estado.ordem.splice(estado.ordem.indexOf(id), 1);
  estado.ordem.splice(ordemOriginal.indexOf(id), 0, id);
  atualizarCamadas();
  aplicarEdicao(document.getElementById('subir'));
});

for (const [id, grupo] of Object.entries(grupos)) {
  grupo.imagem.addEventListener('load', () => {
    if (grupo.transformacao.espelhoX || grupo.transformacao.espelhoY) atualizarTransformacao(grupo);
    if (estado.emEdicao && id === estado.parteSelecionada) atualizarContorno();
  });
}

atualizarCamadas();
atualizarSelecao();

// As preferências do laboratório não recriam o documento nem a composição.
function notificarPreferencias() {
  document.dispatchEvent(new CustomEvent('preferencias-editor', {
    detail: { edicao: estado.emEdicao, acessorios: estado.acessorioAtivo }
  }));
}

document.addEventListener('configurar-editor', ({ detail }) => {
  const raiz = document.documentElement;
  for (const chave of ['desktop', 'mobile', 'alinhamento', 'marcas']) {
    if (detail[chave] !== undefined) raiz.dataset[chave] = detail[chave];
  }
  for (const chave of ['borda', 'contorno', 'botao', 'espaco', 'grupos']) {
    if (detail[chave] !== undefined) raiz.style.setProperty('--' + chave, detail[chave] + 'px');
  }
  if (detail.traco !== undefined) raiz.style.setProperty('--traco-svg', String(detail.traco));
  if (detail.quadro !== undefined) raiz.style.setProperty('--fator-quadro', String(detail.quadro / 100));
  if (detail.acessorios !== undefined) definirAcessorios(detail.acessorios);
  if (detail.edicao !== undefined) alternarEdicao(detail.edicao);
});

const consulta = new URLSearchParams(location.search);
if (consulta.size) {
  const opcoes = {};
  for (const [chave, validos] of Object.entries({
    desktop: ['A', 'B', 'C', 'D', 'E'],
    mobile: ['A', 'B', 'C', 'D'],
    alinhamento: ['topo', 'centro', 'baixo'],
    marcas: ['simbolos', 'cores', 'divisoes']
  })) {
    if (validos.includes(consulta.get(chave))) opcoes[chave] = consulta.get(chave);
  }
  for (const [chave, [minimo, maximo]] of Object.entries({
    traco: [4.5, 8.5], borda: [1, 6], contorno: [2, 6], botao: [32, 58],
    espaco: [2, 12], grupos: [6, 26], quadro: [74, 100]
  })) {
    const valor = Number(consulta.get(chave));
    if (valor >= minimo && valor <= maximo) opcoes[chave] = valor;
  }
  for (const chave of ['edicao', 'acessorios']) {
    if (consulta.has(chave)) opcoes[chave] = consulta.get(chave) === 'true';
  }
  document.dispatchEvent(new CustomEvent('configurar-editor', { detail: opcoes }));
}
