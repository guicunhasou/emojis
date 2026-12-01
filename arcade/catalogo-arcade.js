const ativosArcade = opcoes => opcoes.map(opcao => ({ ...opcao, caminho: '../' + opcao.caminho }));

const catalogoArcade = {
  base: [
    ...catalogoBases.map((opcao, i) => i === 0 ? opcao : { ...opcao, caminho: '../laboratorio/' + opcao.caminho })
  ],
  olhos: ativosArcade(catalogoComponentes.olhos),
  boca: ativosArcade(catalogoComponentes.boca),
  acessorio: [
    { caminho: null, rotulo: 'Sem acessório' },
    ...ativosArcade(catalogoComponentes.acessorio)
  ]
};
