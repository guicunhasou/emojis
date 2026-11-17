// Somente os grupos disponíveis participam da navegação e do sorteio.
const grupos = {
  olhos: {
    atual: 1,
    total: 30,
    rotulo: 'Olhos',
    imagem: document.getElementById('olhos'),
    caminho: numero => `images/olhos/olhos${numero}.svg`
  },
  boca: {
    atual: 1,
    total: 28,
    rotulo: 'Boca',
    imagem: document.getElementById('boca'),
    caminho: numero => `images/bocas/boca${numero}.svg`
  }
};

function atualizarSelecao() {
  const descricao = Object.values(grupos)
    .map(grupo => `${grupo.rotulo} ${grupo.atual} de ${grupo.total}`)
    .join(' · ');
  document.getElementById('selecao').textContent = descricao;
  document.querySelector('.emoji').setAttribute('aria-label', `Emoji: ${descricao}`);
}

function atualizarImagem(grupo) {
  grupo.imagem.src = grupo.caminho(String(grupo.atual).padStart(2, '0'));
}

function trocarParte(nome, passo) {
  const grupo = grupos[nome];
  grupo.atual = (grupo.atual - 1 + passo + grupo.total) % grupo.total + 1;
  atualizarImagem(grupo);
  atualizarSelecao();
}

const controles = {
  anteriorOlhos: ['olhos', -1],
  proximoOlhos: ['olhos', 1],
  anteriorBoca: ['boca', -1],
  proximoBoca: ['boca', 1]
};

Object.entries(controles).forEach(([id, [nome, passo]]) => {
  document.getElementById(id).addEventListener('click', () => trocarParte(nome, passo));
});

document.getElementById('aleatorio').addEventListener('click', function() {
  Object.values(grupos).forEach(grupo => {
    grupo.atual = Math.floor(Math.random() * grupo.total) + 1;
    atualizarImagem(grupo);
  });
  atualizarSelecao();
});

const atalhos = { i: controles.anteriorOlhos, o: controles.proximoOlhos,
  v: controles.anteriorBoca, b: controles.proximoBoca };

document.querySelector('.navegacao').addEventListener('keydown', function(event) {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  const acao = atalhos[event.key.toLowerCase()];
  if (acao) {
    event.preventDefault();
    trocarParte(...acao);
  }
});
