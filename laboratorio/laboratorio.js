const formulario = document.getElementById('preferencias');
const previa = document.getElementById('previa');
const resultado = document.getElementById('resultado');
const parametros = document.getElementById('parametros');
const janela = document.getElementById('janela');
const campo = nome => formulario.elements.namedItem(nome);

function lerPreferencias() {
  const form = new FormData(formulario);
  const dados = Object.fromEntries(form);
  for (const chave of ['traco', 'borda', 'contorno', 'botao', 'espaco', 'grupos', 'quadro']) {
    dados[chave] = Number(dados[chave]);
  }
  dados.edicao = campo('edicao').checked;
  dados.acessorios = campo('acessorios').checked;
  return dados;
}

function atualizar(aplicarNoEditor = true) {
  const dados = lerPreferencias();
  const { tela, ...opcoes } = dados;
  const [largura, altura] = tela === 'auto' ? [] : tela.split('x');
  previa.style.setProperty('--largura-previa', largura ? largura + 'px' : '');
  previa.style.setProperty('--altura-previa', altura ? altura + 'px' : '');

  for (const output of formulario.querySelectorAll('output')) {
    const chave = output.htmlFor.value;
    output.value = dados[chave].toLocaleString('pt-BR') + (chave === 'quadro' ? '%' : ' px');
  }
  const url = new URL('editor.html', location.href);
  url.search = new URLSearchParams(opcoes);
  janela.href = url.href;
  if (aplicarNoEditor) {
    previa.contentDocument?.dispatchEvent(new CustomEvent('configurar-editor', { detail: opcoes }));
  }
  if (!parametros.hidden) parametros.value = JSON.stringify(dados, null, 2);
}

previa.addEventListener('load', () => {
  previa.contentDocument.addEventListener('preferencias-editor', ({ detail }) => {
    campo('edicao').checked = detail.edicao;
    campo('acessorios').checked = detail.acessorios;
    atualizar(false);
  });
  atualizar();
});

formulario.addEventListener('input', event => {
  if (event.target.name === 'traco') {
    campo('borda').value = Math.round(Number(event.target.value) * 2 / 4.5 * 4) / 4;
  }
  resultado.textContent = '';
  atualizar();
});

const serializar = () => JSON.stringify(lerPreferencias(), null, 2);

document.getElementById('copiar').addEventListener('click', async () => {
  const json = serializar();
  try {
    await navigator.clipboard.writeText(json);
    parametros.hidden = true;
    resultado.textContent = 'Parâmetros copiados.';
  } catch {
    parametros.value = json;
    parametros.hidden = false;
    parametros.select();
    resultado.textContent = 'Parâmetros selecionados. Use o comando Copiar.';
  }
});

document.getElementById('exportar').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([serializar()], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'emojis-parametros-etapa6.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  resultado.textContent = 'Arquivo de parâmetros gerado.';
});
