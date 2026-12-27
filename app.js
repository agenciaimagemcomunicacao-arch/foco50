{
const $ = id => document.getElementById(id);

// Idioma: o do link (?lang=en), o último escolhido ou o do navegador
const CONFIG = {
  pt: { html: 'pt-BR', formato: 'pt-BR', moeda: 'BRL', extra: 25, planos: [39, 69, 109] },
  en: { html: 'en', formato: 'en-US', moeda: 'USD', extra: 10, planos: [9, 17, 29] },
  es: { html: 'es', formato: 'es-US', moeda: 'USD', extra: 10, planos: [9, 17, 29] }
};
const guardado = () => { try { return localStorage.getItem('idioma'); } catch { return null; } };
const guardar = v => { try { localStorage.setItem('idioma', v); } catch { /* sem armazenamento, vale só nesta visita */ } };
const navegador = () => { const n = (navigator.language || 'pt').slice(0, 2); return CONFIG[n] ? n : 'en'; };
let idioma = [new URLSearchParams(location.search).get('lang'), guardado()].find(v => CONFIG[v]) || navegador();
const t = pt => idioma === 'pt' ? pt : (TRADUCOES[pt] || [])[idioma === 'en' ? 0 : 1] || pt;

// Guarda o texto original de cada trecho da página para poder trocar de idioma
const TEXTOS = [], andar = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (andar.nextNode()) {
  const no = andar.currentNode, pt = no.nodeValue.trim();
  if (pt && !no.parentElement.closest('script, #idioma')) TEXTOS.push([v => { no.nodeValue = v; }, pt, no.nodeValue]);
}
document.querySelectorAll('[alt], [aria-label], meta[name=description]').forEach(el => ['alt', 'aria-label', 'content'].forEach(k => {
  const pt = el.getAttribute(k);
  if (pt) TEXTOS.push([v => el.setAttribute(k, v), pt, pt]);
}));
// Em inglês a marca é Focus50, com logo próprio; nos outros idiomas, Foco50
const LOGOS = [...document.querySelectorAll('img[src^="marca/logo-"]')].map(img => [img, img.getAttribute('src')]);
const traduzirPagina = () => {
  TEXTOS.forEach(([por, pt, original]) => por(original.replace(pt, () => t(pt))));
  document.title = t('Foco50');
  LOGOS.forEach(([img, src]) => { img.src = idioma === 'en' ? src.replace('logo-', 'logo-en-') : src; });
};

const dinheiro = v => v.toLocaleString(CONFIG[idioma].formato, { style: 'currency', currency: CONFIG[idioma].moeda, maximumFractionDigits: v % 1 ? 2 : 0, minimumFractionDigits: v % 1 ? 2 : 0 });
const conta = (n, um, varios) => n + ' ' + t(n === 1 ? um : varios);

// Recomeça a animação mesmo que a anterior ainda esteja no meio
const animar = (el, tira, poe) => { el.classList.remove(...tira); void el.offsetWidth; el.classList.add(...poe); };

// Galeria de demonstração na abertura
const NO_PACOTE = 3;
const FOTOS = [['36', 'Casal caminhando na areia', 1], ['02', 'Noivos abraçados', 0], ['43', 'Noiva de costas para o mar', 1], ['03', 'Noivos comemorando', 1], ['37', 'Noivos nas pedras', 0], ['00', 'Casal olhando o mar', 0]];
$('demo-fotos').innerHTML = FOTOS.map(f => `<button type="button" class="foto" aria-pressed="${!!f[2]}" aria-label="${f[1]}"><img src="img/${f[0]}.jpg" alt=""><i></i><span class="mira"></span><span class="ganho" aria-hidden="true"></span></button>`).join('');
const contar = () => {
  const n = document.querySelectorAll('#demo-fotos [aria-pressed=true]').length, extras = Math.max(0, n - NO_PACOTE);
  document.querySelectorAll('#demo-fotos button').forEach((b, i) => b.setAttribute('aria-label', t(FOTOS[i][1])));
  $('demo-qtd').textContent = conta(n, 'escolhida', 'escolhidas');
  $('demo-det').textContent = extras ? `${NO_PACOTE} ${t('no pacote')}, ${conta(extras, 'extra', 'extras')}` : `${NO_PACOTE} ${t('fotos no pacote')}`;
  $('demo-valor').textContent = dinheiro(extras * CONFIG[idioma].extra);
};
$('demo-fotos').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const escolheu = b.getAttribute('aria-pressed') !== 'true';
  b.setAttribute('aria-pressed', escolheu);
  contar();
  const extra = escolheu && document.querySelectorAll('#demo-fotos [aria-pressed=true]').length > NO_PACOTE;
  b.querySelector('.ganho').textContent = `+ ${dinheiro(CONFIG[idioma].extra)}`;
  animar(b, ['fecha', 'abre', 'extra'], escolheu ? ['fecha', ...(extra ? ['extra'] : [])] : ['abre']);
  if (extra) animar($('demo-valor'), ['subiu'], ['subiu']);
  comSom(() => escolheu ? clique(som.currentTime + .1, .5) : clique(som.currentTime, .3, 3000));
});

// O disparo da câmera, feito aqui mesmo: o obturador fecha e abre, nos tempos da animação em style.css.
// O navegador só libera som depois de um toque
let som, dedo = false, espera = false, mudo = false;
// só os botões de som da página guardam a escolha; as chaves antigas guardavam também toques na abertura e não valem mais
try { mudo = localStorage.getItem('foco50-sons') === 'nao'; ['foco50-mudo', 'foco50-sem-som'].forEach(k => localStorage.removeItem(k)); } catch { /* sem armazenamento, começa com som */ }
const FECHA = .1, ABRE = .36;
// Clique leve e seco: dois toques agudos quase juntos, sem graves. O volume precisa vencer o alto-falante do celular
const clique = (quando, volume, tom = 4200) => {
  [[0, 1], [.011, .55]].forEach(([atraso, parte]) => {
    const n = Math.round(som.sampleRate * .024), ruido = som.createBufferSource();
    const grave = som.createBiquadFilter(), brilho = som.createBiquadFilter(), ganho = som.createGain();
    ruido.buffer = som.createBuffer(1, n, som.sampleRate);
    ruido.buffer.getChannelData(0).forEach((_, k, onda) => { onda[k] = (Math.random() * 2 - 1) * (1 - k / n) ** 5; });
    grave.type = 'highpass'; grave.frequency.value = 1500;
    brilho.type = 'bandpass'; brilho.frequency.value = tom; brilho.Q.value = .9;
    ganho.gain.value = volume * parte * 1.9;
    ruido.connect(grave).connect(brilho).connect(ganho).connect(som.destination);
    ruido.start(quando + atraso);
  });
};
const disparar = () => {
  const foco = $('foco');
  espera = false;
  animar(foco, ['travou'], ['travou']);
  if (!mudo && som && som.state === 'running') { clique(som.currentTime + FECHA, .55); clique(som.currentTime + ABRE, .28, 5200); }
  if (navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(12);
};
let relogio = { em: 0 };
const ligarSom = () => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  // No iPhone o áudio pode dizer que está ligado e ter parado: se o relógio dele não andou desde o último toque, começa outro
  const agora = performance.now();
  if (som && som.state === 'running' && agora - relogio.em > 400) {
    if (som === relogio.som && som.currentTime === relogio.tempo) { som.close().catch(() => {}); som = null; }
  }
  som = som || new Audio();
  if (som !== relogio.som || agora - relogio.em > 400) relogio = { som, tempo: som.state === 'running' ? som.currentTime : -1, em: agora };
  if (som.state !== 'running') som.resume().then(() => { if (espera) disparar(); }, () => {});
};
// Som de um toque: se o navegador ainda está liberando o áudio, sai assim que ele libera
const comSom = fn => {
  if (mudo) return;
  ligarSom();
  if (som && som.state === 'running') fn(); else if (som) som.resume().then(fn, () => {});
};
// Os sons começam ligados; quem desliga, em qualquer um dos dois botões, fica com a escolha guardada no aparelho
const SONS = [...document.querySelectorAll('.sons:not(#vinheta-som)')];
const mostrarSons = () => {
  SONS.forEach(b => {
    const texto = t(mudo ? 'Sons desligados' : 'Sons ligados'), rotulo = b.querySelector('span');
    b.classList.toggle('mudo', mudo);
    if (rotulo) rotulo.textContent = texto; else { b.setAttribute('aria-label', texto); b.title = texto; }
  });
};
const mudarSons = guardar => {
  mudo = !mudo; mostrarSons();
  try { if (guardar || !mudo) localStorage.setItem('foco50-sons', mudo ? 'nao' : 'sim'); } catch { /* vale só nesta visita */ }
};
SONS.forEach(b => b.addEventListener('click', () => { mudarSons(true); comSom(() => clique(som.currentTime, .5)); }));
['pointerup', 'touchend', 'click', 'keydown'].forEach(tipo => document.addEventListener(tipo, ligarSom, { passive: true }));
document.addEventListener('pointerdown', e => { dedo = e.pointerType !== 'mouse'; }, { passive: true });
// Se o som não vier logo depois de soltar o dedo, o disparo sai só com o movimento
['pointerup', 'pointercancel'].forEach(tipo => document.addEventListener(tipo, () => {
  dedo = false;
  setTimeout(() => { if (espera) disparar(); }, 250);
}, { passive: true }));

// Foco manual: girar o anel acende a cor, deixa a foto nítida e fecha o quadro no casal
let travado = false;
const focar = () => {
  const falta = 1 - $('anel').value / 100, pronto = falta < .04;
  $('foco').style.setProperty('--falta', pronto ? 0 : falta);
  $('foco').classList.toggle('pronto', pronto);
  const texto = t(pronto ? 'Em foco. É esta.' : 'Gire o anel até a foto entrar em foco');
  if ($('foco-texto').textContent !== texto) $('foco-texto').textContent = texto;
  // Um disparo por foco: só arma de novo quando a foto sai bem do foco, para não repetir se a mão tremer
  if (pronto && !travado) {
    travado = true;
    // No primeiro toque da visita o som ainda está preso: o disparo espera o dedo soltar para sair com som
    if (dedo && !mudo && (!som || som.state !== 'running')) espera = true; else disparar();
  } else if (falta > .15) { travado = espera = false; $('foco').classList.remove('travou'); }
};
$('anel').addEventListener('input', focar);

// Vinheta de abertura: abre sozinha e tenta sair com som. Onde o navegador só libera som depois de um toque,
// como no iPhone, ela começa muda e o primeiro toque em qualquer parte liga o som, sem voltar ao início
const vinheta = $('vinheta'), cena = $('vinheta-video'), raiz = document.documentElement;
let volta, recusa = '';
// O iPhone nunca deixa começar com som: lá a cena já começa muda, sem a tentativa recusada
const iphone = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// Cada idioma tem os seus vídeos; o português não leva sufixo
const versao = () => idioma === 'pt' ? '' : `-${idioma}`;
const saindo = () => !raiz.classList.contains('abrindo') || vinheta.classList.contains('saindo');
const fechar = () => {
  if (saindo()) return;
  vinheta.classList.add('saindo'); cena.pause();
  setTimeout(() => { raiz.classList.remove('abrindo'); vinheta.classList.remove('saindo'); if (volta) volta.focus(); }, 450);
};
const somDaVinheta = ligado => {
  cena.muted = !ligado;
  // enquanto só falta o toque, o ícone pulsa em vez de aparecer cortado, porque ninguém desligou o som
  $('vinheta-som').classList.toggle('mudo', !ligado && mudo);
  $('vinheta-som').classList.toggle('espera', !ligado && !mudo);
  $('vinheta-som').setAttribute('aria-label', t(ligado ? 'Desligar o som' : 'Ligar o som'));
};
// Só no clique, o toque completo: é o gesto em que o iPhone libera som. Se ele recusar, o próximo toque tenta de novo
const ouvir = () => {
  if (saindo() || !cena.muted || mudo) return;
  somDaVinheta(true);
  cena.play().catch(erro => {
    recusa = erro.name; if (!saindo()) { somDaVinheta(false); cena.play().catch(fechar); } });
};
// Se nem muda ela puder tocar, como no modo de pouca bateria, o site abre direto
const tocarVinheta = () => {
  if (saindo()) return;
  somDaVinheta(!mudo && !(iphone && !volta));
  cena.play().catch(() => { if (!saindo()) { somDaVinheta(false); cena.play().catch(fechar); } });
};
const abrir = () => {
  raiz.classList.add('abrindo');
  const arquivo = `video/abertura${matchMedia('(orientation: portrait)').matches ? '-vertical' : ''}`;
  cena.poster = `${arquivo}.jpg`; cena.src = `${arquivo}${versao()}.mp4`;
  $('vinheta-pular').focus({ preventScroll: true });
  if (!volta && matchMedia('(prefers-reduced-motion: reduce)').matches) fechar();
  else if (document.hidden) document.addEventListener('visibilitychange', tocarVinheta, { once: true });
  else tocarVinheta();
};
cena.addEventListener('ended', fechar);
cena.addEventListener('error', fechar);
$('vinheta-pular').addEventListener('click', fechar);
vinheta.addEventListener('click', e => {
  if (e.target === $('vinheta-pular')) return;
  if (e.target.closest('#vinheta-som')) { const ligar = cena.muted; if (mudo === ligar) mudarSons(); if (ligar) ouvir(); else somDaVinheta(false); }
  else { ouvir(); $('vinheta-pular').focus({ preventScroll: true }); }
});
$('rever').addEventListener('click', () => { volta = $('rever'); abrir(); });
vinheta.addEventListener('keydown', e => {
  if (e.key === 'Escape') fechar();
  // o foco fica dentro da abertura enquanto ela toca
  if (e.key === 'Tab') { e.preventDefault(); const outro = document.activeElement === $('vinheta-pular') ? $('vinheta-som') : $('vinheta-pular'); outro.focus(); }
});
abrir();

// Vídeos: vertical no celular, horizontal nas telas maiores
const larga = matchMedia('(min-width: 700px)');
const FILMES = [...document.querySelectorAll('.tela')].map(tela => {
  const nome = tela.dataset.video, filme = tela.querySelector('video'), tocar = tela.querySelector('.tocar');
  // Uma faixa só, com o texto do idioma da página: com três, o iPhone escolhia a do idioma do aparelho
  const faixa = filme.addTextTrack('subtitles', 'CC');
  const formato = () => {
    if (tocar.hidden) return;
    const arquivo = `video/${nome}${larga.matches ? '' : '-vertical'}${versao()}`;
    filme.poster = `${arquivo}.jpg`; filme.src = `${arquivo}.mp4`;
  };
  const legendar = () => {
    const modo = faixa.mode;
    faixa.mode = 'hidden'; // desligada, a faixa não deixa trocar os textos
    [...faixa.cues].forEach(c => faixa.removeCue(c));
    LEGENDAS[nome].forEach(c => faixa.addCue(new VTTCue(c[0], c[1], c[2 + ['pt', 'en', 'es'].indexOf(idioma)])));
    faixa.mode = modo;
  };
  const parar = () => { filme.pause(); tocar.hidden = false; filme.controls = false; formato(); };
  tocar.addEventListener('click', () => {
    tocar.hidden = true; filme.controls = true; filme.focus();
    filme.play().catch(() => { tela.nextElementSibling.textContent = t('O vídeo não carregou. Recarregue a página e tente de novo.'); });
  });
  // um vídeo de cada vez, para as narrações não se misturarem
  filme.addEventListener('play', () => FILMES.forEach(f => { if (f.filme !== filme) f.filme.pause(); }));
  filme.addEventListener('ended', parar);
  larga.addEventListener('change', formato);
  return { filme, legendar, parar };
});

// Calculadora
const calcular = () => {
  const v = ['proj', 'ext', 'preco'].map(k => {
    const c = $('c-' + k);
    c.style.setProperty('--p', (c.value - c.min) / (c.max - c.min) * 100 + '%');
    return +c.value;
  });
  $('o-proj').textContent = v[0]; $('o-ext').textContent = v[1]; $('o-preco').textContent = dinheiro(v[2]);
  const mes = v[0] * v[1] * v[2];
  $('c-total').textContent = dinheiro(mes);
  $('c-ano').textContent = `${t('Em um ano,')} ${dinheiro(mes * 12)}.`;
};
$('calc').addEventListener('input', calcular);
$('calc').addEventListener('submit', e => e.preventDefault());

// A linha inteira é o controle: o mouse muda só de passar, o dedo muda ao deslizar ou tocar.
// O iPhone só arrasta o controle nativo pela bolinha, por isso o valor vem da posição na linha.
let mostrando = 0; // demonstração em andamento
const arrastavel = (regua, campo, BOLINHA, mudou) => {
  let x = 0, y = 0, apertou = false, desliza = false;
  const levar = e => {
    cancelAnimationFrame(mostrando);
    const r = campo.getBoundingClientRect(), parte = Math.min(1, Math.max(0, (e.clientX - r.left - BOLINHA / 2) / (r.width - BOLINHA)));
    campo.value = +campo.min + parte * (campo.max - campo.min); // o navegador arredonda para o passo
    regua.classList.add('mexendo'); mudou();
  };
  const soltar = () => { apertou = desliza = false; regua.classList.remove('mexendo'); };
  const marcar = e => { x = e.clientX; y = e.clientY; };
  regua.addEventListener('pointerenter', marcar);
  regua.addEventListener('pointerdown', e => {
    if (e.button) return;
    marcar(e); apertou = true;
    if (e.pointerType === 'mouse') { regua.setPointerCapture(e.pointerId); desliza = true; levar(e); }
  });
  regua.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' && !apertou) return;
    // Quem só atravessa a linha na vertical, para rolar ou chegar à de baixo, não muda nada
    if (!desliza) {
      const dx = Math.abs(e.clientX - x), dy = Math.abs(e.clientY - y);
      if (Math.max(dx, dy) < 6) return;
      if (dx <= dy) { marcar(e); return; }
      desliza = true;
    }
    levar(e);
  });
  regua.addEventListener('pointerup', e => {
    if (apertou) levar(e);
    if (e.pointerType === 'mouse') { apertou = false; if (!regua.matches(':hover')) soltar(); } else soltar();
  });
  regua.addEventListener('pointercancel', soltar);
  regua.addEventListener('pointerleave', () => { if (!apertou) soltar(); });
};
document.querySelectorAll('.regua').forEach(regua => arrastavel(regua, regua.querySelector('input'), 30, () => calcular()));
arrastavel($('anel'), $('anel'), 56, focar);

// Na primeira vez que a calculadora aparece, as linhas correm sozinhas até o exemplo e mostram que se mexem
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const olho = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    olho.disconnect();
    const campos = [...document.querySelectorAll('.regua input')], fim = campos.map(c => +c.value), inicio = performance.now();
    const passo = agora => {
      const p = Math.min(1, Math.max(0, (agora - inicio) / 1400)), suave = 1 - (1 - p) ** 3;
      campos.forEach((c, i) => { c.value = +c.min + suave * (fim[i] - c.min); });
      calcular();
      if (p < 1) mostrando = requestAnimationFrame(passo);
    };
    mostrando = requestAnimationFrame(passo);
  }, { threshold: .6 });
  olho.observe($('calc'));
}

// Entrega personalizada: a prévia e a capa do vídeo começam nas cores da Foco50 e só mudam quando a pessoa escolhe; o fundo da seção não muda
const CORES = [['#1696E8', 'Azul Foco50'], ['#7A2E3A', 'Vinho'], ['#1F4D3F', 'Verde-mata'], ['#24406E', 'Azul-marinho'], ['#A66E17', 'Mostarda'], ['#2B2B2B', 'Preto']];
const LETRAS = [['Clássica', '"Letra Bodoni",Georgia,serif', 500], ['Delicada', '"Letra Italiana",Georgia,serif', 400], ['Marcante', '"Letra Anton",Impact,sans-serif', 400]];
const ABERTURAS = [['Envelope', 'Toque no lacre para abrir'], ['Revelar no escuro', 'Toque no papel para revelar']];
const entrega = { cor: 0, letra: 0, abertura: 0, nome: null, aberta: false };
$('e-cores').innerHTML = $('e-cores-filme').innerHTML = CORES.map(([cor], i) => `<button type="button" data-cor="${i}" style="background:${cor}"></button>`).join('');
$('e-letras').innerHTML = LETRAS.map(([, fonte, peso], i) => `<button type="button" data-letra="${i}" style="font-family:${fonte.replace(/"/g, "'")};font-weight:${peso}"></button>`).join('');
$('e-aberturas').innerHTML = ABERTURAS.map((a, i) => `<button type="button" data-abertura="${i}"></button>`).join('');
const vestirEntrega = () => {
  const { cor, letra, abertura, aberta } = entrega, nome = (entrega.nome || '').trim() || t('Estúdio Varanda');
  const secao = $('entrega').style, dica = t(ABERTURAS[abertura][1]);
  secao.setProperty('--estudio', CORES[cor][0]);
  secao.setProperty('--letra', LETRAS[letra][1]);
  secao.setProperty('--peso', LETRAS[letra][2]);
  if (entrega.nome === null) $('e-nome').value = nome;
  // a inicial do lacre ignora a palavra "estúdio"
  const inicial = [...(nome.replace(/^(est[úu]dio|studio|foto)\s+/i, '') || nome)][0].toUpperCase();
  document.querySelectorAll('.e-inicial').forEach(l => { l.textContent = inicial; });
  $('e-capa-nome').textContent = nome;
  [['cor', cor, CORES.map(c => c[1])], ['letra', letra, LETRAS.map(l => l[0])], ['abertura', abertura, ABERTURAS.map(a => a[0])]].forEach(([tipo, atual, nomes]) =>
    document.querySelectorAll(`[data-${tipo}]`).forEach(b => {
      const i = +b.dataset[tipo];
      b.setAttribute('aria-pressed', i === atual);
      if (tipo === 'cor') b.setAttribute('aria-label', t(nomes[i])); else b.textContent = t(nomes[i]);
    }));
  $('palco').classList.toggle('escuro', abertura === 1);
  $('palco').classList.toggle('aberta', aberta);
  $('e-abrir').disabled = aberta;
  $('e-abrir').setAttribute('aria-label', dica);
  $('e-dica').textContent = aberta ? `${t('Com carinho,')} ${nome}` : dica;
  $('e-voltar').hidden = !aberta;
};
$('e-nome').addEventListener('input', e => { entrega.nome = e.target.value; vestirEntrega(); });
$('entrega').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const [tipo, valor] = Object.entries(b.dataset)[0] || [];
  if (tipo) entrega[tipo] = +valor;
  if (tipo === 'abertura' || b.id === 'e-voltar') entrega.aberta = false;
  if (b.id === 'e-abrir') entrega.aberta = true;
  vestirEntrega();
  if (b.id === 'e-abrir') $('e-voltar').focus({ preventScroll: true });
  if (b.id === 'e-voltar') $('e-abrir').focus({ preventScroll: true });
});

// Lista de escolhidas
$('lista').innerHTML = [['23', 1], ['49', 0], ['17', 1], ['50', 1], ['40', 0], ['44', 1]].map((f, i) => `<figure><div class="foto ${f[1] ? 'sim' : 'nao'}"><img src="img/${f[0]}.jpg" alt="" loading="lazy"><i></i></div>IMG_0${401 + i * 11}</figure>`).join('');

// Planos (valores de exemplo)
// Os mesmos do painel (sistema/servidor/regras.js no repositório photoselect): nome, espaço, trabalhos que cabem, pedidos de álbum e mensagem de um ano
const PLANOS = [['Essencial', 30, 23, false], ['Profissional', 120, 92, true], ['Estúdio', 400, 307, true]];
let anual = false;
// O botão de cada plano abre o pagamento dele no painel
const ENDERECOS = ['essencial', 'profissional', 'estudio'];
const mostrarPlanos = () => {
  $('mensal').setAttribute('aria-pressed', !anual); $('anual').setAttribute('aria-pressed', anual);
  $('planos-lista').innerHTML = PLANOS.map(([nome, gb, guarda, completo], i) => {
    const mes = CONFIG[idioma].planos[i], ano = mes * 10; // o anual cobra 10 meses e vale 12
    const poupa = dinheiro(mes * 12 - ano), nota = anual ? t('Sai por {0} ao mês').replace('{0}', dinheiro(ano / 12)) : t('Sem fidelidade');
    const economia = anual ? `<p class="economia">${t('Você economiza {0} no ano').replace('{0}', poupa)}</p>` : `<button type="button" class="economia">${t('No anual, economize {0}').replace('{0}', poupa)}</button>`;
    const linhas = [t('Guarda cerca de {0} trabalhos').replace('{0}', guarda), t('Trabalhos sem limite'), t('Entrega com a sua marca'), t('Plugin para o Lightroom Classic no Windows'), ...(completo ? [t('Pedido de álbum e quadro'), t('Mensagem de um ano')] : [])];
    return `<div class="plano"><h3>${t(nome)}</h3><p class="preco">${dinheiro(anual ? ano : mes)} <small>${t(anual ? 'por ano' : 'por mês')}</small></p><p class="nota">${nota}</p>${economia}<p><strong>${gb} GB</strong> ${t('de espaço')}<br>${linhas.join('<br>')}</p><a href="painel/?lang=${idioma}#/plano/${ENDERECOS[i]}/${anual ? 'ano' : 'mes'}">${t('Escolher')} ${t(nome)}</a></div>`;
  }).join('');
};
$('mensal').addEventListener('click', () => { anual = false; mostrarPlanos(); });
$('anual').addEventListener('click', () => { anual = true; mostrarPlanos(); });
// A economia no cartão mensal também troca para o anual; o foco vai para a troca, porque os cartões são refeitos
$('planos-lista').addEventListener('click', e => { if (e.target.closest('button.economia')) { anual = true; mostrarPlanos(); $('anual').focus({ preventScroll: true }); } });

// Cadastro: não envia nada. O nome e o e-mail ficam só nesta aba, para a criação da conta no painel já abrir preenchida
$('cadastro').addEventListener('submit', e => {
  e.preventDefault();
  const ok = $('estudio').value.trim() && /.+@.+\..+/.test($('email').value);
  $('aviso').className = ok ? '' : 'erro';
  $('aviso').textContent = ok ? '' : t('Preencha o nome do estúdio e um e-mail válido.');
  if (!ok) return;
  try { sessionStorage.setItem('foco50-cadastro', JSON.stringify({ estudio: $('estudio').value.trim(), email: $('email').value.trim() })); } catch { /* sem armazenamento, a pessoa digita de novo no painel */ }
  location.href = `painel/?lang=${idioma}#/criar`;
});

// Menu do celular: fecha ao escolher um link, ao tocar fora e no Esc
const abrirMenu = sim => { $('menu').classList.toggle('aberto', sim); $('abre-menu').setAttribute('aria-expanded', sim); };
$('abre-menu').addEventListener('click', () => abrirMenu(!$('menu').classList.contains('aberto')));
document.addEventListener('click', e => { if (!e.target.closest('#menu, #abre-menu') || e.target.closest('#menu a')) abrirMenu(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('menu').classList.contains('aberto')) { abrirMenu(false); $('abre-menu').focus(); } });

// Aplica o idioma na página toda
const aplicarIdioma = () => {
  document.documentElement.lang = CONFIG[idioma].html;
  $('idioma').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.lang === idioma));
  document.querySelector('.entrar').href = `painel/?lang=${idioma}`;
  document.querySelectorAll('.testar').forEach(a => { a.href = `painel/?lang=${idioma}#/criar`; });
  document.querySelectorAll('.textos').forEach(a => { a.href = `${a.getAttribute('href').split('?')[0]}?lang=${idioma}`; });
  $('c-preco').value = CONFIG[idioma].extra;
  $('aviso').textContent = '';
  traduzirPagina(); mostrarSons(); focar(); contar(); vestirEntrega(); calcular(); mostrarPlanos(); FILMES.forEach(f => { f.legendar(); f.parar(); });
};
$('idioma').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; idioma = b.dataset.lang; guardar(idioma); aplicarIdioma(); });
aplicarIdioma();

// Conferência do som no aparelho: aparece só com ?som=1 no endereço
if (new URLSearchParams(location.search).get('som') === '1') {
  const quadro = document.createElement('div'), linhas = document.createElement('pre'), teste = document.createElement('button');
  quadro.className = 'ver-som'; teste.textContent = 'Testar clique'; quadro.append(linhas, teste); document.body.append(quadro);
  let ultimo = 'nenhum';
  ['pointerup', 'touchend', 'click'].forEach(tipo => document.addEventListener(tipo, () => { ultimo = tipo; }, true));
  teste.addEventListener('click', e => { e.stopPropagation(); ligarSom(); som.resume().then(() => { clique(som.currentTime + .02, 1); clique(som.currentTime + .4, 1); }); });
  setInterval(() => {
    linhas.textContent = [`sons: ${mudo ? 'desligados pela pessoa' : 'ligados'}`, `audio: ${som ? `${som.state} ${som.currentTime.toFixed(1)}s` : 'sem toque ainda'}`,
      `abertura: ${cena.muted ? 'muda' : 'com som'}, ${cena.paused ? 'parada' : 'tocando'}, volume ${cena.volume}`, `recusa: ${recusa || 'nenhuma'}`, `gesto: ${ultimo}`].join('\n');
  }, 300);
}
}
