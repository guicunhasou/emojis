const lista = document.getElementById('bases');
const resumo = document.getElementById('resumo');
const rotulos = {
  aprovada: 'Disponível para avaliação no laboratório',
  pendente: 'Pendente',
  rejeitada: 'Rejeitada nesta etapa'
};

function amostra(caminho, descricao) {
  const figura = document.createElement('figure');
  const imagem = new Image();
  imagem.src = caminho;
  imagem.alt = descricao;
  imagem.loading = 'lazy';
  const legenda = document.createElement('figcaption');
  legenda.textContent = descricao;
  figura.append(imagem, legenda);
  return figura;
}

async function exibirBases() {
  const resposta = await fetch('bases/inventario.json');
  if (!resposta.ok) throw new Error('Inventário indisponível');
  const itens = await resposta.json();
  const qtde = chave => itens.filter(item => item.status === chave).length;
  resumo.textContent = `${itens.length} famílias dos 108 SVGs originais. ${qtde('aprovada')} disponíveis, ${qtde('pendente')} pendentes e ${qtde('rejeitada')} rejeitadas nesta etapa.`;
  for (const item of itens) {
    const artigo = document.createElement('article');
    const titulo = document.createElement('h2');
    titulo.textContent = item.rotulo;
    const status = document.createElement('small');
    status.className = item.status;
    status.textContent = rotulos[item.status];
    const par = document.createElement('div');
    par.className = 'pares';
    par.append(
      amostra(`bases/avaliacao/${item.fonte}.svg`, 'Original'),
      amostra(item.caminho || `bases/avaliacao/${item.fonte}-amostra.svg`, 'Base avaliada')
    );
    const origem = document.createElement('small');
    origem.textContent = `${item.fonte} · ${item.origem}`;
    const analise = document.createElement('p');
    analise.textContent = item.nota;
    artigo.append(titulo, status, par, origem, analise);
    lista.append(artigo);
  }
}
exibirBases().catch(() => { resumo.textContent = 'O catálogo não pôde ser carregado.'; });
