// Índices do mapeamento "standard" da Gamepad API.
export const mapaGamepad = new Map([
  [4, 'categoria-anterior'], [5, 'categoria-seguinte'],
  [6, 'parte-anterior'], [7, 'parte-seguinte'],
  [2, 'espelho-h'], [1, 'espelho-v'], [3, 'avancar'], [0, 'recuar'],
  [8, 'sorteio'], [9, 'reset']
]);

const direcoes = ['subir', 'descer', 'esquerda', 'direita'];

function verDirecao(controle, direcaoAnterior) {
  const direcional = direcoes.find((_, i) => controle.buttons[12 + i]?.pressed);
  if (direcional) return direcional;

  const [x = 0, y = 0] = controle.axes;
  const limiar = direcaoAnterior ? 0.27 : 0.36;
  if (Math.max(Math.abs(x), Math.abs(y)) < limiar) return null;
  if (Math.abs(x) > Math.abs(y)) return x < 0 ? 'esquerda' : 'direita';
  return y < 0 ? 'subir' : 'descer';
}

export function criarLeitorGamepad(emitir) {
  let id = null;
  let pressionados = new Set();
  let direcao = null;
  let proximaRepeticao = 0;
  let pronto = false;

  function ler(controle, agora) {
    if (!controle?.connected || controle.mapping !== 'standard') {
      id = null;
      direcao = null;
      return;
    }

    const identidade = controle.index + ':' + controle.id;
    if (id !== identidade) {
      id = identidade;
      pressionados = new Set();
      pronto = false;
      direcao = null;
      proximaRepeticao = 0;
    }

    const ativos = new Set();
    for (const i of mapaGamepad.keys()) {
      const botao = controle.buttons[i];
      if (i === 6 || i === 7) {
        if (botao && (botao.pressed || botao.value >= (pressionados.has(i) ? 0.45 : 0.65))) ativos.add(i);
      } else if (botao?.pressed) ativos.add(i);
    }

    const proxima = verDirecao(controle, direcao);
    if (!pronto) {
      pronto = !ativos.size && !proxima;
      return;
    }

    const borda = [...ativos].find(i => !pressionados.has(i));
    pressionados = ativos;
    const mudouDirecao = proxima !== direcao;
    direcao = proxima;
    if (borda !== undefined) {
      if (direcao) proximaRepeticao = agora + 310;
      emitir(mapaGamepad.get(borda));
    } else if (direcao && (mudouDirecao || agora >= proximaRepeticao)) {
      emitir(direcao);
      proximaRepeticao = agora + (mudouDirecao ? 310 : 105);
    }
  }

  return ler;
}

export function iniciarGamepad(emitir, atualizarConexao = () => {}) {
  if (typeof navigator.getGamepads !== 'function') {
    atualizarConexao('indisponivel');
    return;
  }

  const ler = criarLeitorGamepad(emitir);
  let quadro = 0;
  let indice = null;
  let ultimoStatus;

  function publicarStatus(status) {
    if (ultimoStatus === status) return;
    ultimoStatus = status;
    atualizarConexao(status);
  }

  function amostrar(tempo) {
    quadro = 0;
    if (document.hidden || !document.hasFocus()) {
      ler(null, tempo);
      return;
    }

    let controles;
    try {
      controles = Array.from(navigator.getGamepads()).filter(g => g?.connected);
    } catch {
      publicarStatus('indisponivel');
      return;
    }

    const compativeis = controles.filter(g => g.mapping === 'standard');
    const atual = compativeis.find(g => g.index === indice) || compativeis[0];
    indice = atual?.index ?? null;
    ler(atual, tempo);
    publicarStatus(atual ? 'conectado' : controles.length ? 'sem-mapeamento' : 'aguardando');
    if (atual) quadro = requestAnimationFrame(amostrar);
  }

  function agendar() {
    if (!quadro) quadro = requestAnimationFrame(amostrar);
  }

  addEventListener('gamepadconnected', agendar);
  addEventListener('gamepaddisconnected', agendar);
  addEventListener('focus', agendar);
  addEventListener('blur', () => ler(null, 0));
  document.addEventListener('visibilitychange', agendar);
  agendar();
}
