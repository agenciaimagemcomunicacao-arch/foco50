// Termos de uso e política de privacidade: idioma e índice.
// O português está na página; inglês e espanhol ficam nos <template>. As âncoras são as mesmas nos três.
{
const NOMES = {
  pt: { html: 'pt-BR', marca: 'Foco50', voltar: 'Voltar ao site', indice: 'Nesta página', pular: 'Ir para o conteúdo', idioma: 'Idioma' },
  en: { html: 'en', marca: 'Focus50', voltar: 'Back to the site', indice: 'On this page', pular: 'Skip to content', idioma: 'Language' },
  es: { html: 'es', marca: 'Foco50', voltar: 'Volver al sitio', indice: 'En esta página', pular: 'Ir al contenido', idioma: 'Idioma' }
};
const $ = s => document.querySelector(s), texto = $('#texto'), indice = $('#indice'), portugues = texto.innerHTML;
const guardado = () => { try { return localStorage.getItem('idioma'); } catch { return null; } };
const navegador = () => { const n = (navigator.language || 'pt').slice(0, 2); return NOMES[n] ? n : 'en'; };
const larga = matchMedia('(min-width: 960px)');

const mostrar = idioma => {
  const n = NOMES[idioma];
  texto.innerHTML = idioma === 'pt' ? portugues : $(`#texto-${idioma}`).innerHTML;
  document.documentElement.lang = n.html;
  document.title = `${texto.querySelector('h1').textContent} | ${n.marca}`;
  $('#idioma').value = idioma; $('#idioma').setAttribute('aria-label', n.idioma);
  $('[data-voltar]').textContent = n.voltar; $('.pular').textContent = n.pular;
  const logo = $('.logo img');
  logo.src = `../marca/logo-${idioma === 'en' ? 'en-' : ''}principal.svg`; logo.alt = n.marca;
  document.querySelectorAll('[data-inicio]').forEach(a => { a.href = `../?lang=${idioma}`; });
  texto.querySelectorAll('[data-pagina]').forEach(a => { a.href = `../${a.dataset.pagina}/?lang=${idioma}`; });
  const itens = [...texto.querySelectorAll('section[id]')].map(s => `<li><a href="#${s.id}">${s.querySelector('h2').textContent}</a></li>`).join('');
  indice.innerHTML = `<details${larga.matches ? ' open' : ''}><summary>${n.indice}</summary><ul>${itens}</ul></details>`;
  indice.setAttribute('aria-label', n.indice); indice.hidden = false;
};
const irParaAncora = () => { const alvo = location.hash && document.getElementById(location.hash.slice(1)); if (alvo) alvo.scrollIntoView(); };

larga.addEventListener('change', () => { indice.firstElementChild.open = larga.matches; });
$('#idioma').addEventListener('change', e => {
  const idioma = e.target.value, endereco = new URL(location.href);
  try { localStorage.setItem('idioma', idioma); } catch { /* sem armazenamento, vale só nesta visita */ }
  endereco.searchParams.set('lang', idioma); history.replaceState(null, '', endereco);
  mostrar(idioma);
});
mostrar([new URLSearchParams(location.search).get('lang'), guardado()].find(v => Object.hasOwn(NOMES, v)) || navegador());
irParaAncora();
}
