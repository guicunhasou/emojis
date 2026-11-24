// As opções originais mantêm suas posições no catálogo.
function partesNumeradas(pasta, prefixo, total) {
  return Array.from({ length: total }, (_, indice) => ({
    caminho: `images/${pasta}/${prefixo}${String(indice + 1).padStart(2, '0')}.svg`
  }));
}

const catalogoComponentes = {
  olhos: [
    ...partesNumeradas('olhos', 'olhos', 31)
  ],
  boca: [
    ...partesNumeradas('bocas', 'boca', 29)
  ],
  acessorio: [
    { rotulo: 'óculos escuros', caminho: 'images/acessorios/oculos-escuros.svg' }
  ]
};
