function cartao(lista, { rotulo, estado, nota, original, amostra }) {
  const artigo = document.createElement('article');
  const titulo = document.createElement('h3');
  titulo.textContent = rotulo;
  const situacao = document.createElement('small');
  situacao.textContent = estado;
  const par = document.createElement('div');
  par.className = 'pares';
  for (const [src, legenda] of [[original, 'Original'], [amostra, 'Peça isolada']]) {
    const figura = document.createElement('figure');
    const imagem = new Image();
    imagem.alt = rotulo + ' · ' + legenda;
    imagem.src = src;
    imagem.loading = 'lazy';
    const caption = document.createElement('figcaption');
    caption.textContent = legenda;
    figura.append(imagem, caption);
    par.append(figura);
  }
  const texto = document.createElement('p');
  texto.textContent = nota;
  artigo.append(titulo, situacao, par, texto);
  lista.append(artigo);
}

async function carregar(caminho) {
  const resposta = await fetch(caminho);
  if (!resposta.ok) throw new Error('Catálogo indisponível');
  return resposta.json();
}

const bases = document.querySelector('#bases');
Promise.all([carregar('../bases/revisao.json'), carregar('../../laboratorio/bases/inventario.json')])
  .then(([novas, anteriores]) => {
    for (const item of anteriores) {
      const revista = novas.find(nova => nova.fonte === item.fonte);
      const original = `../../laboratorio/bases/avaliacao/${item.fonte}.svg`;
      if (revista) {
        cartao(bases, { ...revista, estado: 'Nova no Arcade', original, amostra: '../' + revista.caminho });
      } else {
        const caminho = item.caminho?.startsWith('..')
          ? '../../images/bases/base01.png'
          : '../../laboratorio/' + (item.caminho || `bases/avaliacao/${item.fonte}-amostra.svg`);
        cartao(bases, { ...item, estado: item.caminho ? 'Preservada da Etapa 6' : 'Fora do seletor', original, amostra: caminho });
      }
    }
  }).catch(() => { bases.textContent = 'O catálogo de bases não pôde ser carregado.'; });

const acessorios = document.querySelector('#acessorios');
const palhaco = '../../laboratorio/bases/avaliacao/E008.svg';
for (const item of [
  { rotulo: 'Peruca de palhaço', estado: 'Nova no Arcade', original: palhaco, amostra: 'acessorios/A34.svg',
    nota: 'Reutiliza os vetores das mechas originais. Na montagem de origem, parte da peruca fica atrás do rosto. Recuar a peruca permite esse encaixe usando a ordenação do Arcade.' },
  { rotulo: 'Maquiagem de palhaço', estado: 'Pendente', original: palhaco, amostra: 'acessorios/A24.svg',
    nota: 'Os discos azuis também fazem parte dos olhos originais. A separação atual impõe o diâmetro das órbitas às outras expressões.' },
  { rotulo: 'Zíper', estado: 'Pendente', original: 'acessorios/E108.svg', amostra: 'acessorios/A41.svg',
    nota: 'O desenho é independente, mas substitui a boca na fonte. Como acessório, deixa bordas de bocas largas visíveis. Uma futura avaliação como boca pode resolver o encaixe.' },
  { rotulo: 'Efeito de vômito', estado: 'Pendente', original: 'acessorios/E026.svg', amostra: 'acessorios/A40.svg',
    nota: 'A sombra interna do filtro divergiu entre renderizadores na Etapa 4. A fidelidade desse passe ainda precisa ser comprovada para integrar o efeito.' }
]) cartao(acessorios, item);
