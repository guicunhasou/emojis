// Posições em unidades do canvas original 32 × 32, independentes por categoria.
const ajuste = { passo: 0.5, limite: 3 };
const grupos = {
  olhos: {
    atual: 1, total: 31, posicao: 0, rotulo: 'Olhos',
    imagem: document.getElementById('olhos'),
    caminho: numero => `images/olhos/olhos${numero}.svg`
  },
  boca: {
    atual: 1, total: 29, posicao: 0, rotulo: 'Boca',
    imagem: document.getElementById('boca'),
    caminho: numero => `images/bocas/boca${numero}.svg`
  },
  acessorio: {
    atual: 1, posicao: 0, ativo: false, rotulo: 'Acessório',
    get total() { return this.opcoes.length; },
    imagem: document.getElementById('acessorio'),
    opcoes: [
      { rotulo: 'óculos escuros', caminho: 'images/acessorios/oculos-escuros.svg' }
    ]
  }
};

const seletorAjuste = document.getElementById('parteAjuste');
const opcaoAcessorio = document.getElementById('opcaoAcessorio');
const painelAjustes = document.getElementById('painelAjustes');
const abrirAjustes = document.getElementById('abrirAjustes');

function descreverPosicao(posicao) {
  if (!posicao) return 'posição original';
  const passos = Math.abs(posicao / ajuste.passo);
  return `${passos} ${passos === 1 ? 'passo' : 'passos'} ${posicao < 0 ? 'acima' : 'abaixo'}`;
}

function atualizarPainel() {
  if (grupos.acessorio.ativo) {
    if (opcaoAcessorio.parentElement !== seletorAjuste) seletorAjuste.append(opcaoAcessorio);
  }
  else {
    if (seletorAjuste.value === 'acessorio') seletorAjuste.value = 'olhos';
    opcaoAcessorio.remove();
  }
  const grupo = grupos[seletorAjuste.value];
  document.getElementById('posicaoAtual').textContent = descreverPosicao(grupo.posicao);
  for (const [id, verbo] of [['subir', 'Subir'], ['descer', 'Descer'], ['restaurar', 'Restaurar posição de']]) {
    document.getElementById(id).setAttribute('aria-label', `${verbo} ${grupo.rotulo.toLowerCase()}`);
  }
  document.getElementById('subir').disabled = grupo.posicao <= -ajuste.limite;
  document.getElementById('descer').disabled = grupo.posicao >= ajuste.limite;
  document.getElementById('restaurar').disabled = grupo.posicao === 0;
}

function atualizarSelecao() {
  const acessorio = grupos.acessorio;
  const descricao = Object.values(grupos).map(grupo => {
    if (grupo === acessorio && !grupo.ativo) return 'Acessórios desativados';
    const parte = grupo.opcoes
      ? `${grupo.rotulo}: ${grupo.opcoes[grupo.atual - 1].rotulo}`
      : `${grupo.rotulo} ${grupo.atual} de ${grupo.total}`;
    return grupo.posicao ? `${parte}, ${descreverPosicao(grupo.posicao)}` : parte;
  }).join(' · ');
  document.getElementById('selecao').textContent = descricao;
  document.getElementById('expressao').setAttribute('aria-label', `Emoji: ${descricao}`);
  const botao = document.getElementById('trocarAcessorio');
  botao.setAttribute('aria-pressed', String(acessorio.ativo));
  botao.title = acessorio.ativo ? 'Desativar acessórios' : 'Ativar acessórios';
  for (const id of ['anteriorAcessorio', 'proximoAcessorio']) {
    const seta = document.getElementById(id);
    seta.hidden = !acessorio.ativo;
    seta.disabled = !acessorio.ativo || acessorio.total < 2;
    seta.title = acessorio.total < 2 ? 'Apenas um acessório disponível' : seta.getAttribute('aria-label');
  }
  atualizarPainel();
}

function atualizarImagem(grupo) {
  const caminho = grupo.opcoes
    ? grupo.opcoes[grupo.atual - 1].caminho
    : grupo.caminho(String(grupo.atual).padStart(2, '0'));
  if (grupo.imagem.getAttribute('src') !== caminho) grupo.imagem.src = caminho;
  grupo.imagem.hidden = grupo === grupos.acessorio && !grupo.ativo;
  // A porcentagem se refere à altura da própria camada, preservando a escala responsiva.
  grupo.imagem.style.setProperty('--deslocamento-y', `${grupo.posicao * 100 / 32}%`);
}

function trocarParte(nome, passo) {
  const grupo = grupos[nome];
  if (grupo.total < 2 || (grupo === grupos.acessorio && !grupo.ativo)) return;
  grupo.atual = (grupo.atual - 1 + passo + grupo.total) % grupo.total + 1;
  atualizarImagem(grupo);
  atualizarSelecao();
}

const controles = {
  anteriorOlhos: ['olhos', -1], proximoOlhos: ['olhos', 1],
  anteriorBoca: ['boca', -1], proximoBoca: ['boca', 1],
  anteriorAcessorio: ['acessorio', -1], proximoAcessorio: ['acessorio', 1]
};
Object.entries(controles).forEach(([id, acao]) => {
  document.getElementById(id).addEventListener('click', () => trocarParte(...acao));
});

document.getElementById('trocarAcessorio').addEventListener('click', () => {
  grupos.acessorio.ativo = !grupos.acessorio.ativo;
  atualizarImagem(grupos.acessorio);
  atualizarSelecao();
});

let retornoSorteio;
document.getElementById('aleatorio').addEventListener('click', function() {
  Object.values(grupos).forEach(grupo => {
    if (grupo === grupos.acessorio && !grupo.ativo) return;
    grupo.atual = Math.floor(Math.random() * grupo.total) + 1;
    atualizarImagem(grupo);
  });
  atualizarSelecao();
  clearTimeout(retornoSorteio);
  this.classList.add('sorteando');
  retornoSorteio = setTimeout(() => this.classList.remove('sorteando'), 500);
});

const atalhos = { i: controles.anteriorOlhos, o: controles.proximoOlhos,
  v: controles.anteriorBoca, b: controles.proximoBoca };
document.querySelector('.navegacao').addEventListener('keydown', function(event) {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  const acao = atalhos[event.key.toLowerCase()];
  if (acao) { event.preventDefault(); trocarParte(...acao); }
});

function ajustarPosicao(passo) {
  const grupo = grupos[seletorAjuste.value];
  grupo.posicao = Math.max(-ajuste.limite, Math.min(ajuste.limite, grupo.posicao + passo));
  atualizarImagem(grupo);
  atualizarSelecao();
}
seletorAjuste.addEventListener('change', atualizarPainel);
document.getElementById('subir').addEventListener('click', () => ajustarPosicao(-ajuste.passo));
document.getElementById('descer').addEventListener('click', () => ajustarPosicao(ajuste.passo));
document.getElementById('restaurar').addEventListener('click', () => {
  const grupo = grupos[seletorAjuste.value];
  grupo.posicao = 0;
  atualizarImagem(grupo);
  atualizarSelecao();
});
function alternarPainel(aberto) {
  painelAjustes.hidden = !aberto;
  abrirAjustes.setAttribute('aria-expanded', String(aberto));
}
abrirAjustes.addEventListener('click', () => alternarPainel(painelAjustes.hidden));
painelAjustes.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    alternarPainel(false);
    abrirAjustes.focus();
  }
});

Object.values(grupos).forEach(atualizarImagem);
atualizarSelecao();
