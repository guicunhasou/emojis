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
    { rotulo: 'óculos escuros', caminho: 'images/acessorios/oculos-escuros.svg' },
    { rotulo: "óculos redondos", caminho: "images/acessorios/oculos-redondos.svg" },
    { rotulo: "auréola", caminho: "images/acessorios/aureola.svg" },
    { rotulo: "chapéu de cowboy", caminho: "images/acessorios/chapeu-cowboy.svg" },
    { rotulo: "chapéu de festa", caminho: "images/acessorios/chapeu-de-festa.svg" },
    { rotulo: "monóculo", caminho: "images/acessorios/monoculo.svg" },
    { rotulo: "bandagem", caminho: "images/acessorios/bandagem.svg" },
    { rotulo: "máscara cirúrgica", caminho: "images/acessorios/mascara-cirurgica.svg" },
    { rotulo: "corações", caminho: "images/acessorios/coracoes.svg" },
    { rotulo: "lágrima", caminho: "images/acessorios/lagrima.svg" },
    { rotulo: "ZZZ", caminho: "images/acessorios/zzz.svg" },
    { rotulo: "bigode", caminho: "images/acessorios/bigode.svg" },
    { rotulo: "bolha nasal", caminho: "images/acessorios/bolha-nasal.svg" },
    { rotulo: "placa de censura", caminho: "images/acessorios/placa-de-censura.svg" },
    { rotulo: "chifres", caminho: "images/acessorios/chifres.svg" },
    { rotulo: "confetes", caminho: "images/acessorios/confetes.svg" },
    { rotulo: "dedo de silêncio", caminho: "images/acessorios/dedo-de-silencio.svg" },
    { rotulo: "lenço", caminho: "images/acessorios/lenco.svg" },
    { rotulo: "língua de festa", caminho: "images/acessorios/lingua-de-festa.svg" },
    { rotulo: "mão sobre a boca", caminho: "images/acessorios/mao-cobre-boca.svg" },
    { rotulo: "continência", caminho: "images/acessorios/continencia.svg" },
    { rotulo: "mão pensativa", caminho: "images/acessorios/mao-pensativa.svg" },
    { rotulo: "mãos de abraço", caminho: "images/acessorios/maos-de-abraco.svg" },
    { rotulo: "mãos espiando", caminho: "images/acessorios/maos-espiando.svg" },
    { rotulo: "mãos de medo", caminho: "images/acessorios/maos-de-medo.svg" },
    { rotulo: "nariz longo", caminho: "images/acessorios/nariz-longo.svg" },
    { rotulo: "nariz de palhaço", caminho: "images/acessorios/nariz-de-palhaco.svg" },
    { rotulo: "nariz postiço", caminho: "images/acessorios/nariz-postico.svg" },
    { rotulo: "nuvens", caminho: "images/acessorios/nuvens.svg" },
    { rotulo: "rubor", caminho: "images/acessorios/rubor.svg" },
    { rotulo: "sobrancelhas postiças", caminho: "images/acessorios/sobrancelhas-posticas.svg" },
    { rotulo: "sopro", caminho: "images/acessorios/sopro.svg" },
    { rotulo: "termômetro", caminho: "images/acessorios/termometro.svg" },
    { rotulo: "vapor do nariz", caminho: "images/acessorios/vapor-do-nariz.svg" }
  ]
};
