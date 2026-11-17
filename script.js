// Somente os grupos disponíveis participam da navegação e do sorteio.
const grupos = {
  olhos: {
    atual: 1,
    total: 31,
    rotulo: 'Olhos',
    imagem: document.getElementById('olhos'),
    caminho: numero => `images/olhos/olhos${numero}.svg`
  },
  boca: {
    atual: 1,
    total: 29,
    rotulo: 'Boca',
    imagem: document.getElementById('boca'),
    caminho: numero => `images/bocas/boca${numero}.svg`
  },
  acessorio: {
    atual: 1,
    get total() { return this.opcoes.length; },
    rotulo: 'Acessório',
    imagem: document.getElementById('acessorio'),
    opcoes: [
      { rotulo: 'nenhum', caminho: null },
      { rotulo: 'óculos escuros', caminho: 'images/acessorios/oculos-escuros.svg', cobreOlhos: true }
    ]
  }
};

function atualizarSelecao() {
  const acessorio = grupos.acessorio;
  const opcao = acessorio.opcoes[acessorio.atual - 1];
  // As lentes substituem visualmente os olhos, sem perder a seleção individual.
  grupos.olhos.imagem.hidden = Boolean(opcao.cobreOlhos);
  const descricao = Object.values(grupos)
    .map(grupo => grupo.opcoes
      ? `${grupo.rotulo}: ${grupo.opcoes[grupo.atual - 1].rotulo}`
      : `${grupo.rotulo} ${grupo.atual} de ${grupo.total}${grupo === grupos.olhos && opcao.cobreOlhos ? ' (cobertos pelo acessório)' : ''}`)
    .join(' · ');
  document.getElementById('selecao').textContent = descricao;
  document.querySelector('.emoji').setAttribute('aria-label', `Emoji: ${descricao}`);

  const botao = document.getElementById('trocarAcessorio');
  const proximo = acessorio.opcoes[acessorio.atual % acessorio.total];
  const rotulo = `Acessório: ${opcao.rotulo}. Trocar para ${proximo.rotulo}`;
  botao.setAttribute('aria-label', rotulo);
  botao.title = rotulo;
  botao.classList.toggle('sem-acessorio', !opcao.caminho);
}

function atualizarImagem(grupo) {
  const caminho = grupo.opcoes
    ? grupo.opcoes[grupo.atual - 1].caminho
    : grupo.caminho(String(grupo.atual).padStart(2, '0'));
  grupo.imagem.hidden = !caminho;
  if (caminho) grupo.imagem.src = caminho;
  else grupo.imagem.removeAttribute('src');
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
  proximoBoca: ['boca', 1],
  trocarAcessorio: ['acessorio', 1]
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

document.getElementById('trocarAcessorio').addEventListener('keydown', function(event) {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  const passo = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (passo) {
    event.preventDefault();
    trocarParte('acessorio', passo);
  }
});

atualizarSelecao();
