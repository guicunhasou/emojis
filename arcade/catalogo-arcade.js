const ativosArcade = opcoes => opcoes.map(opcao => ({ ...opcao, caminho: '../' + opcao.caminho }));

const catalogoArcade = {
  base: [
    ...catalogoBases.map((opcao, i) => i === 0 ? opcao : { ...opcao, caminho: '../laboratorio/' + opcao.caminho }),
    {"rotulo": "Roxa com chifres", "caminho": "bases/roxa-chifres.svg"},
    {"rotulo": "Palhaço", "caminho": "bases/palhaco.svg"},
    {"rotulo": "Fantasma", "caminho": "bases/fantasma.svg"},
    {"rotulo": "Derretida", "caminho": "bases/derretida.svg"},
    {"rotulo": "Verde enjoada", "caminho": "bases/verde-enjoada.svg"},
    {"rotulo": "Ogro", "caminho": "bases/ogro.svg"},
    {"rotulo": "Marrom espiral", "caminho": "bases/marrom-espiral.svg"}
  ],
  olhos: ativosArcade(catalogoComponentes.olhos),
  boca: ativosArcade(catalogoComponentes.boca),
  acessorio: [
    { caminho: null, rotulo: 'Sem acessório' },
    ...ativosArcade(catalogoComponentes.acessorio),
    { rotulo: 'Peruca de palhaço', caminho: 'avaliacao/acessorios/A34.svg' }
  ]
};
