// As opções originais mantêm suas posições no catálogo.
function partesNumeradas(pasta, prefixo, total) {
  return Array.from({ length: total }, (_, indice) => ({
    caminho: `images/${pasta}/${prefixo}${String(indice + 1).padStart(2, '0')}.svg`
  }));
}

const catalogoComponentes = {
  olhos: [
    ...partesNumeradas('olhos', 'olhos', 31),
    { rotulo: "olhos grandes de alienígena", caminho: "images/olhos/olhos32.svg" },
    { rotulo: "olhos brancos sem pupila", caminho: "images/olhos/olhos33.svg" },
    { rotulo: "olhos em cifrão", caminho: "images/olhos/olhos34.svg" },
    { rotulo: "olhos assimétricos de fantasma", caminho: "images/olhos/olhos35.svg" },
    { rotulo: "olhos de ogro", caminho: "images/olhos/olhos36.svg" },
    { rotulo: "olhos em traços horizontais", caminho: "images/olhos/olhos37.svg" },
    { rotulo: "olhos semicerrados assimétricos", caminho: "images/olhos/olhos38.svg" }
  ],
  boca: [
    ...partesNumeradas('bocas', 'boca', 29),
    { rotulo: "boca com dentes incisivos", caminho: "images/bocas/boca30.svg" },
    { rotulo: "lábios de palhaço", caminho: "images/bocas/boca31.svg" },
    { rotulo: "boca e língua de dinheiro", caminho: "images/bocas/boca32.svg" },
    { rotulo: "boca de náusea", caminho: "images/bocas/boca33.svg" },
    { rotulo: "boca com presas", caminho: "images/bocas/boca34.svg" },
    { rotulo: "boca em zigue-zague", caminho: "images/bocas/boca35.svg" }
  ],
  acessorio: [
    { rotulo: 'óculos escuros', caminho: 'images/acessorios/oculos-escuros.svg' }
  ]
};
