/* SEMED na Palma da Mão — aplicação (v2: mapa de comando)
   DGTI - Geotecnologia · SEMED Manaus
   Dados: data/escolas.js, data/bairros.js, data/localidades.js (gerados por 03_SCRIPTS/01_corrigir_bairros_e_exportar.py) */
'use strict';
(function () {

  /* ================= CONFIGURAÇÃO ================= */
  // Endereço público do app. Usado nos links e QR codes do PDF quando o app é aberto direto do disco.
  // Publicado na web, o app usa o próprio endereço automaticamente. Ex.: 'https://semed.geotecnologia.net/'
  const URL_PUBLICA = 'https://charles-igeotecnologia.github.io/semed-na-palma-da-mao/';
  const DATA_DADOS = '22/11/2026';
  const CENTRO = [-3.07, -60.02];

  const TIPOS = [
    { k: 'Escola Municipal', slug: 'escola', plural: 'Escolas Municipais' },
    { k: 'CMEI', slug: 'cmei', plural: 'CMEI' },
    { k: 'Creche', slug: 'creche', plural: 'Creches' },
    { k: 'CIME', slug: 'cime', plural: 'CIME' },
    { k: 'Escola Indígena Municipal', slug: 'indigena', plural: 'Escolas Indígenas' },
    { k: 'Unidade Conveniada', slug: 'conveniada', plural: 'Unidades Conveniadas' },
    { k: 'Centro Municipal Especializado', slug: 'especializado', plural: 'Centros Especializados' }
  ];
  const ETAPAS = [
    { k: 'Educação Infantil', curto: 'Educação Infantil' },
    { k: 'Anos Iniciais', curto: 'Anos Iniciais' },
    { k: 'Anos Finais', curto: 'Anos Finais' },
    { k: 'EJA', curto: 'EJA' }
  ];
  const ZONAS = {
    'ZONA NORTE': '#f87171', 'ZONA SUL': '#f472b6', 'ZONA LESTE': '#4ade80', 'ZONA OESTE': '#facc15',
    'ZONA CENTRO-SUL': '#38bdf8', 'ZONA CENTRO-OESTE': '#c084fc', 'ZONA RURAL': '#a7f3d0'
  };
  // Divisões Distritais Zonais (DDZ) — vínculo administrativo das unidades (tabela 02_TABELAS)
  const DDZS = {
    'DDZ NORTE': '#ef4444', 'DDZ SUL': '#ec4899', 'DDZ LESTE I': '#22c55e', 'DDZ LESTE II': '#0d9488',
    'DDZ OESTE': '#eab308', 'DDZ CENTRO-SUL': '#3b82f6', 'DDZ RURAL': '#a16207'
  };
  const GLOSSARIO = [
    ['CMEI', 'Centro Municipal de Educação Infantil.'],
    ['Creche', 'Unidade que atende crianças de 0 a 3 anos.'],
    ['CIME', 'Centro Integrado Municipal de Educação.'],
    ['Educação Infantil', 'Creche e pré-escola.'],
    ['Anos Iniciais', 'Ensino fundamental do 1º ao 5º ano.'],
    ['Anos Finais', 'Ensino fundamental do 6º ao 9º ano.'],
    ['EJA', 'Educação de Jovens e Adultos.'],
    ['DDZ', 'Divisão Distrital Zonal: unidade administrativa da SEMED a que a escola pertence. Uma escola em bairro urbano pode pertencer à DDZ Rural.']
  ];

  /* ================= UTILITÁRIOS ================= */
  const $ = (s) => document.querySelector(s);
  const ic = (id, cls) => `<svg class="i ${cls || ''}"><use href="#i-${id}"/></svg>`;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().trim();
  const tipoDe = (k) => TIPOS.find((t) => t.k === k) || TIPOS[0];
  const sim = (tipo, extra) => `<span class="sim t-${tipoDe(tipo).slug} ${extra || ''}" aria-hidden="true"></span>`;
  const isMobile = () => window.matchMedia('(max-width: 767px)').matches;
  const fmtD = (m) => (m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`);
  const curta = (s) => String(s || '').replace(/ \([^)]*\)/g, '');
  const etapasDe = (p) => (p.ETAPAS ? String(p.ETAPAS).split(' · ').map((x) => x.trim()).filter(Boolean) : []);
  const temEtapa = (p, k) => String(p.ETAPAS || '').includes(k);
  const digitos = (s) => String(s || '').replace(/\D/g, '');
  const telIntl = (s) => { const d = digitos(s); return d.length >= 10 ? (d.startsWith('55') ? d : '55' + d) : ''; };
  const MINUS = new Set(['DE', 'DA', 'DO', 'DAS', 'DOS', 'E']);
  const nomeDDZ = (s) => (s ? 'DDZ ' + String(s).replace(/^DDZ\s*/i, '').toLowerCase().split(' ').map((w) => (/^[ivx]+$/.test(w) ? w.toUpperCase() : w.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('-'))).join(' ') : '—');
  const titulo = (s) => String(s || '').toLowerCase().split(' ').map((w, i) => {
    if (/^[ivx]+$/.test(w)) return w.toUpperCase();
    if (i > 0 && MINUS.has(w.toUpperCase())) return w;
    return w.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join('-');
  }).join(' ');
  const enquadra = () => (isMobile() ? { padding: [30, 30], duration: 0.8 } : { paddingTopLeft: [80, 90], paddingBottomRight: [420, 240], duration: 0.8 });
  function distM(a, b) {
    const R = 6371000, r = Math.PI / 180;
    const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toast._t); toast._t = setTimeout(() => { t.hidden = true; }, 3600);
  }
  const armazem = {
    get(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { window.localStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } }
  };
  function linkApp(params) {
    const base = location.protocol.startsWith('http') ? location.origin + location.pathname : URL_PUBLICA;
    if (!base) return null;
    const q = new URLSearchParams(params || {}).toString();
    return base + (q ? '?' + q : '');
  }
  const linkMaps = (lat, lng) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  const linkRota = (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  const linkEscola = (e) => linkApp({ escola: e.id }) || linkMaps(e.lat, e.lng);

  /* ================= ESTADO ================= */
  const S = {
    modo: 'explorar', escola: null, bairro: null, cmp: [null, null], vista: null, aba: 'mapa',
    off: new Set(), etapa: null, ddz: null, chip: 'todas', voce: null, base: 'sat',
    camadas: { esc: true, bai: true, rot: false, loc: false, zon: false },
    medindo: false, tema: armazem.get('semed-tema') || 'claro', recolhido: armazem.get('semed-cartoes') === 'recolhido', painelRecolhido: armazem.get('semed-painel') === 'recolhido'
  };
  document.documentElement.dataset.tema = S.tema;

  let map, grupo, camBairros, camLocal, baseAtual, selMarker = null, voceMarker = null, aneis = null;
  let E = [], BAI = new Map(), LOCS = [];
  const porBairro = new Map();

  /* ================= DADOS ================= */
  window.SEMED_DATA = window.SEMED_DATA || {};
  function carregar(nome) {
    if (window.SEMED_DATA[nome]) return Promise.resolve(window.SEMED_DATA[nome]);
    return new Promise((ok, falha) => {
      const sc = document.createElement('script');
      sc.src = `data/${nome}.js`; sc.async = true;
      sc.onload = () => (window.SEMED_DATA[nome] ? ok(window.SEMED_DATA[nome]) : falha(new Error(`${nome}: arquivo sem dados`)));
      sc.onerror = () => falha(new Error(`não foi possível abrir data/${nome}.js`));
      document.head.appendChild(sc);
    });
  }

  /* ================= MAPA BASE ================= */
  const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
  const ATR = 'Tiles &copy; Esri, Maxar, Earthstar Geographics, HERE, Garmin, &copy; OpenStreetMap';
  function criarBase(id) {
    const t = (svc, o) => L.tileLayer(`${ESRI}${svc}/MapServer/tile/{z}/{y}/{x}`, Object.assign({ maxZoom: 19, attribution: ATR }, o || {}));
    if (id === 'ruas') return t('World_Street_Map');
    if (id === 'escuro') return L.layerGroup([t('Canvas/World_Dark_Gray_Base', { maxNativeZoom: 16 }), t('Canvas/World_Dark_Gray_Reference', { maxNativeZoom: 16, pane: 'shadowPane', attribution: '' })]);
    if (id === 'hib') return L.layerGroup([t('World_Imagery'), t('Reference/World_Transportation', { pane: 'shadowPane', attribution: '' }), t('Reference/World_Boundaries_and_Places', { pane: 'shadowPane', attribution: '' })]);
    return t('World_Imagery');
  }
  function setBase(id) {
    S.base = id;
    if (baseAtual) map.removeLayer(baseAtual);
    baseAtual = criarBase(id).addTo(map);
    restyleBairros();
  }

  /* ================= CAMADAS ================= */
  function iconeTipo(tipo, sel) {
    const s = sel ? 44 : 28;
    return L.divIcon({ className: 'mk' + (sel ? ' mk-sel' : ''), html: sim(tipo, sel ? 'sel' : ''), iconSize: [s, s] });
  }
  function estiloBairro(f) {
    const key = f.properties._key;
    const linha = S.base === 'ruas' ? '#334155' : '#FFFFFF';
    const st = { color: linha, weight: 1.2, opacity: 0.85, fillColor: linha, fillOpacity: 0.03 };
    if (S.camadas.zon) { st.fillColor = ZONAS[f.properties.ZONAS] || '#94a3b8'; st.fillOpacity = 0.35; }
    const emCmp = S.modo === 'comparar';
    if ((emCmp && key === S.cmp[0]) || (!emCmp && key === S.bairro)) Object.assign(st, { color: '#F59E0B', weight: 3.5, opacity: 1, fillColor: '#F59E0B', fillOpacity: 0.10 });
    if (emCmp && key === S.cmp[1]) Object.assign(st, { color: '#93B4FF', weight: 3.5, opacity: 1, fillColor: '#1E3A8A', fillOpacity: 0.16 });
    return st;
  }
  function restyleBairros() { if (camBairros) camBairros.eachLayer((l) => l.setStyle(estiloBairro(l.feature))); }
  function rotulosBairros() {
    const mostrar = S.camadas.rot && S.camadas.bai && map.getZoom() >= 12;
    camBairros.eachLayer((l) => {
      if (mostrar && !l._rot) { l.bindTooltip(titulo(l.feature.properties.NOME_BAIRR), { permanent: true, direction: 'center', className: 'rotulo', interactive: false }); l._rot = true; }
      if (!mostrar && l._rot) { l.unbindTooltip(); l._rot = false; }
    });
  }

  function montarCamadas(dB, dL, dE) {
    const canvas = L.canvas({ padding: 0.3 });
    camBairros = L.geoJSON(dB, {
      renderer: canvas,
      style: (f) => { f.properties._key = norm(f.properties.NOME_BAIRR); return estiloBairro(f); },
      onEachFeature: (f, l) => {
        f.properties._key = norm(f.properties.NOME_BAIRR);
        BAI.set(f.properties._key, { key: f.properties._key, nome: titulo(f.properties.NOME_BAIRR), zona: f.properties.ZONAS, layer: l });
        l.on('click', (ev) => { if (S.medindo) return; L.DomEvent.stopPropagation(ev); cliqueBairro(f.properties._key); });
        l.on('mouseover', () => {
          if (S.medindo || isMobile()) return;
          l.setStyle({ weight: Math.max(2.5, estiloBairro(f).weight) });
          if (!l._rot) l.bindTooltip(titulo(f.properties.NOME_BAIRR), { sticky: true, className: 'tt', direction: 'top', offset: [0, -8] }).openTooltip();
        });
        l.on('mouseout', () => { l.setStyle(estiloBairro(f)); if (!l._rot) l.unbindTooltip(); });
      }
    }).addTo(map);

    camLocal = L.geoJSON(dL, {
      renderer: canvas,
      style: { color: '#7C2D12', weight: 1, fillColor: '#F97316', fillOpacity: 0.35 },
      onEachFeature: (f, l) => {
        const p = f.properties;
        LOCS.push({ nome: p.NOME_LOCAL, tipo: p.TIPO_1, bairro: p.BAIRRO_1, layer: l });
        l.bindTooltip(`${esc(p.NOME_LOCAL)}`, { sticky: true, className: 'tt' });
        l.on('click', (ev) => { if (S.medindo) return; L.DomEvent.stopPropagation(ev); l.bindPopup(`<b>${esc(p.NOME_LOCAL)}</b><br>${esc(titulo(p.TIPO_1 || ''))} · ${esc(titulo(p.BAIRRO_1 || ''))}`).openPopup(ev.latlng); });
      }
    });

    grupo = L.markerClusterGroup({
      showCoverageOnHover: false, maxClusterRadius: 48, disableClusteringAtZoom: 15, chunkedLoading: true, spiderfyOnMaxZoom: true,
      iconCreateFunction: (c) => { const n = c.getChildCount(); const g = n >= 50; return L.divIcon({ html: `<div class="cluster ${g ? 'g' : ''}">${n}</div>`, className: '', iconSize: g ? [52, 52] : [44, 44] }); }
    });
    E = dE.features.map((f) => {
      const p = f.properties; const [lng, lat] = f.geometry.coordinates;
      const e = { id: p.SIGEAM, p, lat, lng, tipo: p.TIPO, bkey: norm(p.BAIRRO), hay: norm([p.NOME, p.SIGEAM, p.BAIRRO, p.LOCALIDADE, p.ETAPAS, p.TIPO, p.ENDERECO, p.DDZ].join(' ')) };
      e.marker = L.marker([lat, lng], { icon: iconeTipo(p.TIPO, false), title: p.NOME, alt: p.NOME, riseOnHover: true });
      e.marker.on('click', () => { if (!S.medindo) selecionarEscola(e); });
      if (!porBairro.has(e.bkey)) porBairro.set(e.bkey, []);
      porBairro.get(e.bkey).push(e);
      return e;
    });
    aplicarFiltros(false);
    map.addLayer(grupo);
    map.fitBounds(camBairros.getBounds(), { padding: [20, 20] });
  }

  /* ================= FILTROS ================= */
  const passa = (e) => !S.off.has(e.tipo) && (!S.etapa || temEtapa(e.p, S.etapa)) && (!S.ddz || e.p.DDZ === S.ddz);
  function aplicarFiltros(rerender) {
    grupo.clearLayers();
    if (S.camadas.esc) grupo.addLayers(E.filter(passa).map((e) => e.marker));
    renderLegenda(); renderChips();
    if (rerender !== false) { renderCartoes(); renderPainel(); }
  }
  const nFiltros = () => S.off.size + (S.etapa ? 1 : 0) + (S.ddz ? 1 : 0);
  function limparFiltros(silencioso) {
    const tinha = nFiltros();
    S.off = new Set(); S.etapa = null; S.ddz = null; S.chip = 'todas';
    aplicarFiltros();
    if (!silencioso) toast(tinha ? 'Filtros removidos: todas as unidades estão visíveis.' : 'Não havia filtros ativos.');
  }
  function limparTudo() {
    S.off = new Set(); S.etapa = null; S.ddz = null; S.chip = 'todas';
    S.escola = null; S.bairro = null; S.vista = null; S.modo = 'explorar'; S.cmp = [null, null];
    marcarSelecionada(); limparAneis();
    if (S.medindo) alternarMedir(); else limparMedida();
    $('#busca').value = ''; fecharSugestoes(); $('#bt-limpar-busca').hidden = true;
    if (isMobile()) { S.aba = 'mapa'; altura('peek'); }
    restyleBairros(); renderModos(); renderAbas(); aplicarFiltros(); atualizarURL();
    map.flyToBounds(camBairros.getBounds(), Object.assign({}, enquadra(), { duration: 0.6 }));
    toast('Filtros, seleção e medição limpos.');
  }
  function soTipo(k) { S.off = new Set(TIPOS.map((t) => t.k).filter((t) => t !== k)); }
  function chipRapido(id) {
    S.chip = id;
    if (id === 'perto') { perto(); return; }
    S.etapa = null; S.off = new Set();
    if (id === 'escolas') soTipo('Escola Municipal');
    if (id === 'cmei') soTipo('CMEI');
    if (id === 'creches') soTipo('Creche');
    if (id === 'eja') S.etapa = 'EJA';
    aplicarFiltros();
  }

  /* ================= SELEÇÕES ================= */
  function marcarSelecionada() {
    if (selMarker) { map.removeLayer(selMarker); selMarker = null; }
    if (S.escola) selMarker = L.marker([S.escola.lat, S.escola.lng], { icon: iconeTipo(S.escola.tipo, true), interactive: false, zIndexOffset: 1000, keyboard: false }).addTo(map);
  }
  function selecionarEscola(e, opt) {
    opt = opt || {};
    if (!passa(e)) { S.off = new Set(); S.etapa = null; S.ddz = null; S.chip = 'todas'; aplicarFiltros(false); }
    S.escola = e; S.vista = null;
    if (BAI.has(e.bkey) && S.modo !== 'comparar') S.bairro = e.bkey;
    marcarSelecionada(); restyleBairros();
    if (S.modo === 'acesso') desenharAcesso();
    else if (opt.zoom !== false) map.flyTo([e.lat, e.lng], Math.max(map.getZoom(), 16), { duration: 0.8 });
    if (isMobile()) { S.aba = 'mapa'; altura('meio'); }
    atualizarURL(); renderAbas(); renderCartoes(); renderPainel();
  }
  function limparEscola() {
    S.escola = null; marcarSelecionada(); limparAneis();
    atualizarURL(); renderCartoes(); renderPainel();
  }
  function cliqueBairro(key) {
    if (S.modo === 'comparar') {
      if (key === S.cmp[0]) return;
      S.cmp[1] = key; restyleBairros(); atualizarURL(); renderPainel(); return;
    }
    selecionarBairro(key);
  }
  function selecionarBairro(key, opt) {
    opt = opt || {};
    S.bairro = key; S.escola = null; S.vista = null; marcarSelecionada(); limparAneis();
    if (S.modo === 'acesso') S.modo = 'explorar';
    restyleBairros(); renderModos();
    const b = BAI.get(key);
    if (b && opt.fit !== false) map.flyToBounds(b.layer.getBounds(), enquadra());
    if (isMobile()) { S.aba = 'mapa'; altura('meio'); }
    atualizarURL(); renderAbas(); renderCartoes(); renderPainel();
  }
  function limparBairro() {
    S.bairro = null; restyleBairros(); atualizarURL(); renderCartoes(); renderPainel();
  }
  function bairroMaisProximo(key) {
    const c = BAI.get(key).layer.getBounds().getCenter(); let melhor = null, dm = Infinity;
    BAI.forEach((b) => { if (b.key === key) return; const d = distM(c, b.layer.getBounds().getCenter()); if (d < dm) { dm = d; melhor = b.key; } });
    return melhor;
  }
  function setModo(m) {
    S.modo = m; S.vista = null; limparAneis();
    if (m === 'comparar') {
      const a = S.cmp[0] || S.bairro || (S.escola && BAI.has(S.escola.bkey) ? S.escola.bkey : null) || maiorBairro();
      S.cmp = [a, S.cmp[1] && S.cmp[1] !== a ? S.cmp[1] : bairroMaisProximo(a)];
      const bb = L.latLngBounds([]); S.cmp.forEach((k) => BAI.get(k) && bb.extend(BAI.get(k).layer.getBounds()));
      if (bb.isValid()) map.flyToBounds(bb, enquadra());
    }
    if (m === 'acesso' && S.escola) desenharAcesso();
    restyleBairros(); renderModos();
    if (isMobile()) altura('meio');
    atualizarURL(); renderPainel();
  }
  function maiorBairro() { let k = null, n = -1; porBairro.forEach((l, key) => { if (BAI.has(key) && l.length > n) { n = l.length; k = key; } }); return k; }

  /* ================= ACESSO A PÉ ================= */
  function limparAneis() { if (aneis) { map.removeLayer(aneis); aneis = null; } }
  function desenharAcesso() {
    limparAneis(); if (!S.escola) return;
    const c = [S.escola.lat, S.escola.lng];
    const o = { color: '#FFFFFF', weight: 2, dashArray: '6 6', fillColor: '#93B4FF', interactive: false };
    const r1 = L.circle(c, Object.assign({ radius: 1000, fillOpacity: 0.10 }, o));
    const r5 = L.circle(c, Object.assign({ radius: 500, fillOpacity: 0.16 }, o));
    aneis = L.layerGroup([r1, r5]).addTo(map);
    r1.bindTooltip('1 km', { permanent: true, direction: 'top', className: 'tt', offset: [0, -4] });
    map.flyToBounds(r1.getBounds(), enquadra());
    setTimeout(() => { try { r1.openTooltip(L.latLng(c[0] + 0.0091, c[1])); } catch (err) { /* ok */ } }, 900);
  }
  function vizinhas(e, raio) {
    return E.filter((x) => x !== e).map((x) => ({ e: x, d: distM(e, x) })).filter((x) => x.d <= raio).sort((a, b) => a.d - b.d);
  }

  /* ================= PERTO DE MIM ================= */
  function perto() {
    if (S.voce) { mostrarPerto(); return; }
    toast('Buscando sua localização…');
    map.locate({ enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
  }
  function mostrarPerto() {
    S.chip = 'perto'; S.vista = 'lista';
    if (isMobile()) { S.aba = 'lista'; altura('cheio'); }
    map.flyTo([S.voce.lat, S.voce.lng], 15, { duration: 0.8 });
    renderAbas(); renderChips(); renderCartoes(); renderPainel();
  }

  /* ================= URL (link direto) ================= */
  function atualizarURL() {
    const q = new URLSearchParams();
    if (S.escola) q.set('escola', S.escola.id);
    else if (S.bairro && S.modo !== 'comparar') q.set('bairro', BAI.get(S.bairro).nome);
    if (S.modo !== 'explorar') q.set('modo', S.modo);
    if (S.modo === 'comparar' && S.cmp[0] && S.cmp[1]) q.set('comparar', `${BAI.get(S.cmp[0]).nome},${BAI.get(S.cmp[1]).nome}`);
    const s = q.toString();
    try { history.replaceState(null, '', location.pathname + (s ? '?' + s : '')); } catch (err) { /* file:// */ }
  }
  function lerURL() {
    const q = new URLSearchParams(location.search);
    const id = q.get('escola'); const bn = q.get('bairro'); const modo = q.get('modo'); const cmp = q.get('comparar');
    if (cmp) { const [a, b] = cmp.split(',').map(norm); if (BAI.has(a)) S.cmp = [a, BAI.has(b) ? b : null]; }
    if (bn && BAI.has(norm(bn))) selecionarBairro(norm(bn));
    if (id) { const e = E.find((x) => String(x.id) === String(id)); if (e) selecionarEscola(e); }
    if (modo === 'comparar' || modo === 'acesso') setModo(modo);
    if (q.has('relatorios') || modo === 'relatorios') abrirRelatorios();
  }

  /* ================= RENDER: legenda, chips, abas, modos ================= */
  function renderLegenda() {
    const tot = {}; E.forEach((e) => { tot[e.tipo] = (tot[e.tipo] || 0) + 1; });
    let h = TIPOS.filter((t) => tot[t.k]).map((t) => `<button type="button" class="chip-tipo" data-acao="tipo" data-tipo="${esc(t.k)}" aria-pressed="${!S.off.has(t.k)}">${sim(t.k)}${esc(t.k)} <span class="n">${tot[t.k]}</span></button>`).join('');
    if (nFiltros()) h += `<button type="button" class="pill-limpar" data-acao="limpar-filtros">${ic('borracha', 'sm')}Limpar filtros (${nFiltros()})</button>`;
    if (S.ddz) h += `<button type="button" class="pill-filtro" data-acao="ddz" data-ddz="${esc(S.ddz)}" aria-label="Remover filtro ${esc(nomeDDZ(S.ddz))}">Só ${esc(nomeDDZ(S.ddz))}<span class="x">${ic('x', 'sm')}</span></button>`;
    if (S.etapa) h += `<button type="button" class="pill-filtro" data-acao="limpar-etapa" aria-label="Remover filtro ${esc(S.etapa)}">Só ${esc(S.etapa)}<span class="x">${ic('x', 'sm')}</span></button>`;
    $('#legenda-filtro').innerHTML = h;
    ajustarLayout();
  }
  function renderChips() {
    const defs = [['todas', 'Todas'], ['escolas', 'Escolas'], ['cmei', 'CMEI'], ['creches', 'Creches'], ['eja', 'EJA']];
    $('#chips-rapidos').innerHTML = (nFiltros() ? `<button type="button" class="limpar-chip" data-acao="limpar-filtros">✕ Limpar filtros</button>` : '') + defs.map(([id, l]) => `<button type="button" data-acao="chip" data-chip="${id}" aria-pressed="${S.chip === id}">${l}</button>`).join('');
  }
  function renderAbas() {
    document.querySelectorAll('#abas button').forEach((b) => { if (b.dataset.aba === S.aba) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    $('#bt-camadas').setAttribute('aria-pressed', String(S.vista === 'camadas'));
  }
  function renderModos() {
    document.querySelectorAll('#modos button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.modo === S.modo)));
  }

  /* ================= RENDER: cartões (computador) ================= */
  function fonteCartoes() {
    let l;
    if (S.voce && S.chip === 'perto') l = E.filter(passa).map((e) => ({ e, d: distM(S.voce, e) })).sort((a, b) => a.d - b.d).slice(0, 30);
    else if (S.bairro && S.modo !== 'comparar') l = (porBairro.get(S.bairro) || []).filter(passa).map((e) => ({ e }));
    else {
      const bb = map.getBounds(); const c = map.getCenter();
      l = E.filter((e) => passa(e) && bb.contains([e.lat, e.lng])).map((e) => ({ e, d: distM(c, e) })).sort((a, b) => a.d - b.d).slice(0, 30);
    }
    if (S.escola) { l = l.filter((x) => x.e !== S.escola); l.unshift({ e: S.escola, d: S.voce ? distM(S.voce, S.escola) : null }); }
    return l;
  }
  /* Regras de layout: mede a barra do topo e limita o painel acima da legenda/cartões,
     mantendo sempre a folga mínima entre os blocos. */
  function ajustarLayout() {
    const raiz = document.documentElement;
    const folga = 12;
    const barra = $('#barra-topo').getBoundingClientRect();
    raiz.style.setProperty('--barra-h', Math.round(barra.height) + 'px');
    if (isMobile()) return;
    // legenda não pode passar por baixo da coluna de controles: se encostar, começa depois dela
    const ctl = $('.controles').getBoundingClientRect(); const leg = $('#legenda-filtro');
    leg.style.left = '16px';
    const legTopo = leg.getBoundingClientRect().top;
    if (leg.offsetHeight && ctl.bottom > legTopo - folga) leg.style.left = Math.round(ctl.right + folga) + 'px';
    const topoPainel = 16 + barra.height + folga;
    const limites = ['#legenda-filtro', '#bt-cartoes', '#cartoes'].map((s) => $(s)).filter((el) => el && el.offsetParent !== null && el.offsetHeight > 0).map((el) => el.getBoundingClientRect().top);
    const piso = limites.length ? Math.min(...limites) : window.innerHeight - 16;
    raiz.style.setProperty('--painel-max', Math.max(160, Math.round(piso - folga - topoPainel)) + 'px');
  }
  function aplicarRecolhido() {
    document.body.classList.toggle('cartoes-recolhidos', S.recolhido);
    const bt = $('#bt-cartoes'); bt.setAttribute('aria-expanded', String(!S.recolhido));
    const n = E.length ? fonteCartoes().length : 0;
    bt.querySelector('span').textContent = S.recolhido ? `Mostrar unidades${n ? ' (' + n + ')' : ''}` : 'Recolher unidades';
    ajustarLayout();
  }
  function alternarCartoes() {
    S.recolhido = !S.recolhido; armazem.set('semed-cartoes', S.recolhido ? 'recolhido' : 'aberto');
    aplicarRecolhido(); if (!S.recolhido) renderCartoes();
  }
  function renderCartoes() {
    if (!E.length) return;
    aplicarRecolhido();
    if (S.recolhido) return;
    const l = fonteCartoes();
    if (!l.length) { $('#cartoes').innerHTML = '<div class="vazio">Nenhuma unidade nesta área com os filtros atuais. Afaste o mapa ou remova filtros.</div>'; return; }
    $('#cartoes').innerHTML = l.map(({ e, d }) => {
      const p = e.p; const t = telIntl(p.TELEFONE || p.CELULAR_ESCOLA);
      return `<article class="card ${S.escola === e ? 'on' : ''}">
        <button type="button" class="topo" data-acao="escola" data-id="${e.id}">${sim(e.tipo)}<span class="t"><b>${esc(p.NOME)}</b><small>${esc(curta(p.ETAPAS) || p.TIPO)}${d != null && S.chip === 'perto' ? ' · ' + fmtD(d) : ''}</small></span></button>
        <span class="acoes"><a class="btn pri" style="flex:1;min-height:36px" href="${linkRota(e.lat, e.lng)}" target="_blank" rel="noopener">${ic('rota', 'sm')}Como chegar</a>
        ${t ? `<a class="btn" style="width:44px;min-height:36px;padding:0" href="tel:+${t}" aria-label="Ligar para ${esc(p.NOME)}">${ic('tel', 'sm')}</a>` : ''}</span>
      </article>`;
    }).join('');
  }

  /* ================= RENDER: painel ================= */
  const num = (n, l) => `<div class="num"><b>${n}</b><span>${esc(l)}</span></div>`;
  const barra = (l, n, max, cor) => `<div class="barra"><span class="l"><span>${esc(l)}</span><b>${n}</b></span><span class="trilho"><span style="width:${max ? Math.round(n / max * 100) : 0}%;${cor ? 'background:' + cor : ''}"></span></span></div>`;
  const btnImprimir = (txt) => `<button type="button" class="btn bloco" data-acao="imprimir">${ic('imprimir')}${txt || 'Imprimir ou salvar PDF'}</button>`;
  const itemEscola = (e, d) => `<li><button type="button" class="item" data-acao="escola" data-id="${e.id}">${sim(e.tipo)}<span class="t"><b>${esc(e.p.NOME)}</b><small>${esc(e.tipo)} · ${esc(curta(e.p.ETAPAS) || 'etapas não informadas')}</small></span>${d != null ? `<span class="d">${fmtD(d)}</span>` : ''}</button></li>`;

  function contagens(lista) {
    const t = {}; TIPOS.forEach((x) => { t[x.k] = 0; }); lista.forEach((e) => { t[e.tipo] = (t[e.tipo] || 0) + 1; });
    const et = {}; ETAPAS.forEach((x) => { et[x.k] = lista.filter((e) => temEtapa(e.p, x.k)).length; });
    return { total: lista.length, t, et };
  }

  function composicaoDDZ(lista) {
    const d = {}; lista.forEach((e) => { if (e.p.DDZ) d[e.p.DDZ] = (d[e.p.DDZ] || 0) + 1; });
    const ks = Object.keys(d).sort((a, b) => d[b] - d[a]);
    if (!ks.length) return '';
    return ks.length === 1 ? nomeDDZ(ks[0]) : ks.map((k) => `${nomeDDZ(k)} (${d[k]})`).join(' · ');
  }
  function vFicha(e) {
    const p = e.p; const tel = telIntl(p.TELEFONE); const cel = telIntl(p.CELULAR_ESCOLA);
    const b = BAI.get(e.bkey);
    const ets = etapasDe(p);
    return `
      <div class="cab"><div>
        <span class="sub" style="display:flex;align-items:center;gap:8px">${sim(e.tipo)}${esc(e.tipo)} · SIGEAM ${esc(e.id)}</span>
        <h2>${esc(p.NOME)}</h2></div>
        <button type="button" class="fechar" data-acao="fechar-escola" aria-label="Fechar ficha">${ic('x')}</button></div>
      <div class="rel-sec" style="gap:8px"><span class="rotulo-sec">O que oferece</span>
        <div class="etiquetas">${ets.length ? ets.map((x) => `<span class="etiqueta">${esc(x)}</span>`).join('') : '<span class="sub">Etapas não informadas</span>'}</div></div>
      <dl class="dados">
        <dt>Endereço</dt><dd>${esc(p.ENDERECO || 'Não informado')}</dd>
        <dt>Bairro</dt><dd>${b ? `<a href="#" data-acao="bairro" data-key="${esc(b.key)}">${esc(b.nome)}</a>` : esc(p.BAIRRO || '—')}</dd>
        ${p.LOCALIDADE ? `<dt>Localidade</dt><dd>${esc(titulo(p.LOCALIDADE))}</dd>` : ''}
        <dt>Zona</dt><dd>${esc(titulo(p.ZONA || ''))}</dd>
        <dt>DDZ</dt><dd>${p.DDZ ? `<a href="#" data-acao="ddz" data-ddz="${esc(p.DDZ)}" title="Mostrar só as unidades desta DDZ">${esc(nomeDDZ(p.DDZ))}</a>` : '—'}</dd>
        <dt>Telefone</dt><dd>${esc(p.TELEFONE || 'Não informado')}</dd>
        <dt>Celular</dt><dd>${esc(p.CELULAR_ESCOLA || 'Não informado')}</dd>
      </dl>
      <div class="acoes-ficha">
        ${tel || cel ? `<a class="btn" href="tel:+${tel || cel}">${ic('tel')}Ligar</a>` : '<button type="button" class="btn" disabled>Sem telefone</button>'}
        ${cel ? `<a class="btn" href="https://wa.me/${cel}" target="_blank" rel="noopener">${ic('whats')}WhatsApp</a>` : '<button type="button" class="btn" disabled>Sem WhatsApp</button>'}
        <a class="btn pri lg full" href="${linkRota(e.lat, e.lng)}" target="_blank" rel="noopener">${ic('rota')}Como chegar</a>
        <button type="button" class="btn" data-acao="modo" data-modo="acesso">${ic('pe')}Acesso a pé</button>
        <button type="button" class="btn" data-acao="compartilhar">${ic('compartilhar')}Compartilhar</button>
        <button type="button" class="btn full" data-acao="imprimir">${ic('imprimir')}Imprimir ou salvar PDF</button>
      </div>`;
  }
  function vRaioXBairro(key) {
    const b = BAI.get(key); const lista = porBairro.get(key) || []; const c = contagens(lista);
    const tiposNZ = TIPOS.filter((t) => c.t[t.k]);
    return `
      <div class="cab"><div><span class="rotulo-sel">Raio-X do bairro</span><h2>${esc(b.nome)}</h2>
        <span class="sub">${esc(titulo(b.zona || ''))} · ${c.total} ${c.total === 1 ? 'unidade' : 'unidades'}</span>
        ${c.total ? `<span class="sub">${esc(composicaoDDZ(lista))}</span>` : ''}</div>
        <button type="button" class="fechar" data-acao="fechar-bairro" aria-label="Fechar bairro">${ic('x')}</button></div>
      ${c.total ? `<div class="grade2">${tiposNZ.map((t) => num(c.t[t.k], c.t[t.k] === 1 ? t.k : t.plural)).join('')}</div>
        <div class="barras"><span class="rotulo-sec">Unidades que oferecem cada etapa</span>${ETAPAS.map((x) => barra(x.curto, c.et[x.k], c.total)).join('')}</div>`
      : '<div class="vazio-box">Nenhuma unidade cadastrada neste bairro.</div>'}
      ${isMobile() && c.total ? `<button type="button" class="btn bloco" data-acao="aba" data-aba="lista">${ic('lista')}Ver as ${c.total} unidades</button>` : ''}
      <button type="button" class="btn bloco" data-acao="modo" data-modo="comparar">${ic('comparar')}Comparar com outro bairro</button>
      ${btnImprimir()}`;
  }
  function vRaioXManaus() {
    const c = contagens(E); const z = {}; E.forEach((e) => { if (e.p.DDZ) z[e.p.DDZ] = (z[e.p.DDZ] || 0) + 1; });
    const ds = Object.keys(DDZS).filter((k) => z[k]).sort((a, b) => z[b] - z[a]);
    const max = ds.length ? z[ds[0]] : 1;
    return `
      <div class="cab"><div><span class="rotulo-sec">Raio-X de Manaus</span><h2>${c.total} unidades educacionais</h2>
        <span class="sub">${ds.length} DDZ · ${BAI.size} bairros · dados de ${DATA_DADOS}</span></div></div>
      <div class="grade2">${TIPOS.filter((t) => c.t[t.k]).slice(0, 4).map((t) => num(c.t[t.k], t.plural)).join('')}</div>
      <div class="barras"><span class="rotulo-sec">Unidades por DDZ · toque para filtrar o mapa</span>
        ${ds.map((k) => `<button type="button" class="barra barra-bt" data-acao="ddz" data-ddz="${esc(k)}" aria-pressed="${S.ddz === k}">${barra(nomeDDZ(k), z[k], max, DDZS[k]).replace(/^<div class="barra">|<\/div>$/g, '')}</button>`).join('')}</div>
      <div class="aviso">${ic('bairro')}Toque num bairro para ver o raio-x dele, ou numa unidade para abrir a ficha.</div>
      ${btnImprimir('Imprimir ou salvar PDF do mapa')}`;
  }
  function vComparar() {
    const [a, b] = S.cmp; const A = BAI.get(a), B = BAI.get(b);
    const opts = (sel) => [...BAI.values()].sort((x, y) => x.nome.localeCompare(y.nome, 'pt-BR')).map((x) => `<option value="${esc(x.key)}" ${x.key === sel ? 'selected' : ''}>${esc(x.nome)}</option>`).join('');
    let corpo = '<div class="vazio-box">Escolha dois bairros.</div>';
    if (A && B) {
      const ca = contagens(porBairro.get(a) || []), cb = contagens(porBairro.get(b) || []);
      const linhas = [['Total de unidades', ca.total, cb.total]]
        .concat(TIPOS.filter((t) => ca.t[t.k] || cb.t[t.k]).map((t) => [t.plural, ca.t[t.k], cb.t[t.k]]))
        .concat(ETAPAS.map((x) => [`Com ${x.curto}`, ca.et[x.k], cb.et[x.k]]));
      const max = Math.max(1, ...linhas.map((l) => Math.max(l[1], l[2])));
      corpo = `<div class="leg-cmp"><span><i style="background:var(--c-bar-a)"></i>${esc(A.nome)}</span><span><i style="background:var(--c-compare-bar)"></i>${esc(B.nome)}</span></div>
        ${linhas.map(([l, x, y]) => `<div class="cmp-linha"><span>${esc(l)}</span>
          <span class="b"><span style="width:${Math.round(x / max * 220)}px;background:var(--c-bar-a)"></span>${x}</span>
          <span class="b"><span style="width:${Math.round(y / max * 220)}px;background:var(--c-compare-bar)"></span>${y}</span></div>`).join('')}
        <p class="sub" style="margin:0">Contagem pelo cadastro SEMED de ${DATA_DADOS}. Toque num bairro do mapa para trocar o segundo.</p>`;
    }
    return `
      <div class="cab"><div><span class="rotulo-sec">Comparar bairros</span><h2>${A && B ? esc(A.nome) + ' × ' + esc(B.nome) : 'Comparar bairros'}</h2></div></div>
      <div class="grade2"><label class="campo-sel">Bairro 1<select data-acao="cmp" data-i="0">${opts(a)}</select></label>
        <label class="campo-sel">Bairro 2<select data-acao="cmp" data-i="1">${opts(b)}</select></label></div>
      ${corpo}
      ${btnImprimir('Imprimir ou salvar PDF da comparação')}`;
  }
  function vAcesso() {
    if (!S.escola) return `
      <div class="cab"><div><span class="rotulo-sec">Acesso a pé</span><h2>Escolha uma unidade</h2></div></div>
      <p class="sub" style="margin:0">Toque numa unidade no mapa ou busque pelo nome para ver o que existe em até 500 m e 1 km dela.</p>
      <button type="button" class="btn bloco" data-acao="perto">${ic('local')}Usar minha localização</button>`;
    const e = S.escola; const v1 = vizinhas(e, 1000); const v5 = v1.filter((x) => x.d <= 500);
    return `
      <div class="cab"><div><span class="rotulo-sec">Acesso a partir da unidade</span><h2 style="font-size:19px">${esc(e.p.NOME)}</h2></div>
        <button type="button" class="fechar" data-acao="fechar-escola" aria-label="Fechar">${ic('x')}</button></div>
      <div class="grade2">${num(v5.length, 'outras unidades até 500 m')}${num(v1.length, 'outras unidades até 1 km')}</div>
      <p class="sub" style="margin:0">Raios em linha reta a partir da unidade. O caminho a pé pode ser maior, conforme as ruas.</p>
      ${v1.length ? `<ul class="lista">${v1.slice(0, 12).map((x) => itemEscola(x.e, x.d)).join('')}</ul>` : '<div class="vazio-box">Nenhuma outra unidade em até 1 km.</div>'}
      ${btnImprimir('Imprimir ou salvar PDF do acesso')}`;
  }
  function vLista() {
    let titulo2, l;
    if (S.voce && S.chip === 'perto') { titulo2 = 'Mais perto de você'; l = E.filter(passa).map((e) => ({ e, d: distM(S.voce, e) })).sort((a, b) => a.d - b.d).slice(0, 40); }
    else if (S.bairro) { titulo2 = `Unidades no ${BAI.get(S.bairro).nome}`; l = (porBairro.get(S.bairro) || []).filter(passa).map((e) => ({ e, d: S.voce ? distM(S.voce, e) : null })); }
    else { titulo2 = 'Unidades nesta área do mapa'; const bb = map.getBounds(), c = map.getCenter(); l = E.filter((e) => passa(e) && bb.contains([e.lat, e.lng])).map((e) => ({ e, d: distM(c, e) })).sort((a, b) => a.d - b.d).slice(0, 60).map((x) => ({ e: x.e, d: null })); }
    return `
      <div class="cab"><div><h2>${esc(titulo2)}</h2><span class="sub">${l.length} ${l.length === 1 ? 'resultado' : 'resultados'}</span></div>
        ${!isMobile() ? `<button type="button" class="fechar" data-acao="fechar-vista" aria-label="Fechar lista">${ic('x')}</button>` : ''}</div>
      ${S.chip === 'perto' && S.voce ? `<div class="aviso">${ic('local')}Ordenado pela distância até você (em linha reta).</div>` : ''}
      ${l.length ? `<ul class="lista">${l.map((x) => itemEscola(x.e, x.d)).join('')}</ul>` : '<div class="vazio-box">Nenhuma unidade com os filtros atuais.</div>'}`;
  }
  function vCamadas() {
    const sw = (k, t, s) => `<div class="linha-sw"><span class="t"><b>${t}</b><small>${s}</small></span><button type="button" class="sw" role="switch" aria-checked="${!!S.camadas[k]}" aria-label="${t}" data-acao="camada" data-k="${k}"></button></div>`;
    const base = (id, l) => `<button type="button" class="base" data-acao="base" data-base="${id}" aria-pressed="${S.base === id}"><i class="${id}"></i>${l}</button>`;
    const tot = {}; E.forEach((e) => { tot[e.tipo] = (tot[e.tipo] || 0) + 1; });
    return `
      <div class="cab"><div><h2>Camadas e legenda</h2></div>
        ${!isMobile() ? `<button type="button" class="fechar" data-acao="fechar-vista" aria-label="Fechar camadas">${ic('x')}</button>` : ''}</div>
      <div class="rel-sec" style="gap:8px"><h3>Mapa base</h3><div class="bases">${base('sat', 'Satélite')}${base('hib', 'Satélite com nomes')}${base('ruas', 'Ruas')}${base('escuro', 'Escuro')}</div></div>
      <div>
        ${sw('esc', 'Unidades educacionais', `${E.length} unidades`)}
        ${sw('bai', 'Bairros de Manaus', `${BAI.size} bairros`)}
        ${sw('rot', 'Nomes dos bairros', 'Aparecem ao aproximar o mapa')}
        ${sw('loc', 'Localidades', `${LOCS.length} comunidades, conjuntos e condomínios`)}
        ${sw('zon', 'Zonas', 'Colorir os bairros por zona')}
      </div>
      ${S.camadas.zon ? `<div class="leg-zonas">${Object.keys(ZONAS).map((z) => `<span><i style="background:${ZONAS[z]}"></i>${esc(titulo(z))}</span>`).join('')}</div>` : ''}
      <div class="rel-sec" style="gap:6px"><h3>Tipos de unidade</h3>
        ${TIPOS.filter((t) => tot[t.k]).map((t) => `<div class="linha-sw" style="min-height:44px"><span style="display:flex;align-items:center;gap:10px">${sim(t.k)}<span>${esc(t.k)} <span class="sub">· ${tot[t.k]}</span></span></span>
          <button type="button" class="sw" role="switch" aria-checked="${!S.off.has(t.k)}" aria-label="Mostrar ${esc(t.k)}" data-acao="tipo" data-tipo="${esc(t.k)}"></button></div>`).join('')}
      </div>
      ${nFiltros() ? `<button type="button" class="btn bloco" data-acao="limpar-filtros">${ic('borracha')}Limpar filtros (${nFiltros()})</button>` : ''}
      <div class="linha-sw"><span class="t"><b>Tema escuro</b><small>Interface com fundo escuro</small></span><button type="button" class="sw" role="switch" aria-checked="${S.tema === 'escuro'}" aria-label="Tema escuro" data-acao="tema"></button></div>
      ${btnImprimir('Imprimir ou salvar PDF do mapa')}`;
  }
  function vSobre() {
    return `
      <div class="cab"><div><h2>Sobre</h2><span class="sub">SEMED na Palma da Mão</span></div>
        ${!isMobile() ? `<button type="button" class="fechar" data-acao="fechar-vista" aria-label="Fechar">${ic('x')}</button>` : ''}</div>
      <div class="rel-sec" style="gap:8px"><h3>Como usar</h3>
        <p class="sub" style="margin:0;line-height:1.5">Busque pelo nome da unidade, do bairro ou digite pedidos como “creches perto de mim”. No computador, use os modos <b>Explorar</b>, <b>Comparar</b> e <b>Acesso a pé</b>. O relatório em PDF traz links e QR code que abrem a unidade no mapa. Em <b>Relatórios</b>, filtre as unidades e baixe a tabela em Excel ou CSV, com latitude, longitude e coordenadas UTM.</p></div>
      <div class="rel-sec" style="gap:8px"><h3>Glossário</h3><dl class="gloss">${GLOSSARIO.map(([t, d]) => `<div><dt>${esc(t)}</dt><dd>${esc(d)}</dd></div>`).join('')}</dl></div>
      <div class="rel-sec" style="gap:6px"><h3>Sobre os dados</h3>
        <p class="sub" style="margin:0;line-height:1.5">${E.length} unidades educacionais, ${BAI.size} bairros e ${LOCS.length} localidades. Fonte: SEMED_NA_PALMA_DA_MAO.gdb, atualizado em ${DATA_DADOS}. Unidades fora do perímetro dos bairros aparecem como Zona Rural. A DDZ de cada unidade vem da tabela oficial de vínculo (Escolas ativas com endereço e DDZ).</p>
        <p class="sub" style="margin:0">DGTI - Geotecnologia · SEMED Manaus</p></div>`;
  }

  function rotuloPainel() {
    if (S.vista === 'camadas') return 'Camadas e legenda';
    if (S.vista === 'sobre') return 'Sobre o aplicativo';
    if (S.vista === 'lista') return 'Lista de unidades';
    if (S.modo === 'comparar') return S.cmp[0] && S.cmp[1] ? `Comparar · ${BAI.get(S.cmp[0]).nome} × ${BAI.get(S.cmp[1]).nome}` : 'Comparar bairros';
    if (S.modo === 'acesso') return S.escola ? `Acesso a pé · ${S.escola.p.NOME}` : 'Acesso a pé';
    if (S.escola) return `Ficha · ${S.escola.p.NOME}`;
    if (S.bairro) return `Raio-X · ${BAI.get(S.bairro).nome}`;
    return 'Explorar · Raio-X de Manaus';
  }
  function aplicarPainelRecolhido() {
    const p = $('#painel'); const rec = S.painelRecolhido && !isMobile();
    p.classList.toggle('recolhido', rec);
    const bt = $('#bt-painel'); bt.setAttribute('aria-expanded', String(!rec));
    bt.querySelector('span').textContent = rec ? 'Mostrar' : 'Recolher';
    bt.setAttribute('aria-label', rec ? 'Mostrar o painel' : 'Recolher o painel');
    $('#painel-rotulo').textContent = rotuloPainel();
  }
  function alternarPainel(forcarAberto) {
    S.painelRecolhido = forcarAberto ? false : !S.painelRecolhido;
    armazem.set('semed-painel', S.painelRecolhido ? 'recolhido' : 'aberto');
    aplicarPainelRecolhido(); ajustarLayout();
  }
  function renderPainel() {
    if (!E.length) return;
    let h;
    if (S.vista === 'camadas') h = vCamadas();
    else if (S.vista === 'sobre') h = vSobre();
    else if (S.vista === 'lista') h = vLista();
    else if (S.modo === 'comparar') h = vComparar();
    else if (S.modo === 'acesso') h = vAcesso();
    else if (S.escola) h = vFicha(S.escola);
    else if (S.bairro) h = vRaioXBairro(S.bairro);
    else h = vRaioXManaus();
    $('#painel-corpo').innerHTML = h;
    aplicarPainelRecolhido();
    $('#painel-corpo').scrollTop = 0;
    medirSheet();
  }

  /* ================= PAINEL NO CELULAR ================= */
  function altura(a) { $('#painel').dataset.altura = a; medirSheet(); }
  function medirSheet() {
    requestAnimationFrame(() => {
      const h = isMobile() ? $('#painel').offsetHeight : 0;
      document.documentElement.style.setProperty('--sheet-h', (h > 0 && $('#painel').dataset.altura !== 'cheio' ? h : 0) + 'px');
    });
  }
  function irAba(aba) {
    if (aba === 'relatorios') { abrirRelatorios(); return; }
    S.aba = aba;
    if (aba === 'mapa') { S.vista = null; altura((S.escola || S.bairro || S.modo !== 'explorar') ? 'meio' : 'peek'); }
    if (aba === 'lista') { S.vista = 'lista'; altura('cheio'); }
    if (aba === 'camadas') { S.vista = 'camadas'; altura('meio'); }
    if (aba === 'sobre') { S.vista = 'sobre'; altura('cheio'); }
    renderAbas(); renderPainel();
  }

  /* ================= BUSCA / COMANDO ================= */
  const INTENCOES = [
    { re: /\bPERTO\b|\bPROXIM/, id: 'perto', label: 'Perto de mim', run: () => perto() },
    { re: /\bEJA\b|JOVENS E ADULTOS/, id: 'eja', label: 'Só unidades com EJA', run: () => { S.etapa = 'EJA'; S.chip = 'eja'; } },
    { re: /\bCRECHE/, id: 'creche', label: 'Só creches', run: () => { soTipo('Creche'); S.chip = 'creches'; } },
    { re: /\bCMEI/, id: 'cmei', label: 'Só CMEI', run: () => { soTipo('CMEI'); S.chip = 'cmei'; } },
    { re: /\bINFANTIL\b/, id: 'ei', label: 'Só com Educação Infantil', run: () => { S.etapa = 'Educação Infantil'; } },
    { re: /ANOS FINAIS|6\S? AO 9/, id: 'af', label: 'Só com Anos Finais', run: () => { S.etapa = 'Anos Finais'; } },
    { re: /ANOS INICIAIS|1\S? AO 5/, id: 'ai', label: 'Só com Anos Iniciais', run: () => { S.etapa = 'Anos Iniciais'; } },
    { re: /\bCOMPAR/, id: 'comparar', label: 'Comparar bairros', run: () => setModo('comparar') },
    { re: /RELATORIO|PLANILHA|EXCEL|\bXLSX?\b|\bCSV\b|EXPORTA|TABELA|COORDENADA/, id: 'relatorios', label: 'Relatórios: exportar tabela em Excel ou CSV', run: () => abrirRelatorios() },
    { re: /\bACESSO\b|\bA PE\b|CAMINHAD/, id: 'acesso', label: 'Acesso a pé', run: () => setModo('acesso') },
    { re: /\bLIMPA|\bTODAS\b|SEM FILTRO|REMOVER FILTRO/, id: 'limpar', label: 'Limpar filtros e seleção', run: () => limparTudo() },
    { re: /\bIMPRIM|\bPDF\b/, id: 'pdf', label: 'Imprimir ou salvar PDF', run: () => abrirRelatorio() }
  ];
  const PADRAO = ['perto', 'comparar', 'eja', 'acesso', 'relatorios', 'limpar'];
  const PARADAS = new Set(['NO', 'NA', 'NOS', 'NAS', 'EM', 'DE', 'DA', 'DO', 'DAS', 'DOS', 'MIM', 'PERTO', 'PROXIMO', 'PROXIMA', 'PROXIMAS', 'PROXIMOS', 'ESCOLAS', 'UNIDADES', 'BAIRRO', 'COM', 'SO', 'SOMENTE', 'A', 'O', 'AS', 'OS', 'QUE', 'TEM', 'CRECHES', 'CRECHE', 'CMEI', 'EJA', 'COMPARAR', 'ACESSO', 'PE', 'IMPRIMIR', 'PDF', 'LIMPAR', 'TODAS', 'FILTRO', 'FILTROS']);
  let sugAtual = [], sugIdx = -1;

  function buscar(qRaw) {
    const q = norm(qRaw);
    const res = [];
    const intents = q ? INTENCOES.filter((i) => i.re.test(q)) : [];
    const tokens = q.split(/\s+/).filter((t) => t.length > 1 && !PARADAS.has(t));
    const bairros = tokens.length ? [...BAI.values()].filter((b) => tokens.every((t) => norm(b.nome).includes(t))).slice(0, 4) : [];
    if (intents.length > 1 || (intents.length && bairros.length === 1)) {
      const lb = intents.map((i) => i.label).concat(bairros.length === 1 ? [`no ${bairros[0].nome}`] : []).join(' · ');
      res.push({ sec: 'Aplicar pedido', ic: 'filtro', t: lb, s: 'Aplica todos os filtros juntos', run: () => {
        S.off = new Set(); S.etapa = null;
        if (bairros.length === 1) selecionarBairro(bairros[0].key);
        intents.filter((i) => i.id !== 'perto').forEach((i) => i.run());
        aplicarFiltros(); if (intents.some((i) => i.id === 'perto')) perto();
      } });
    }
    (intents.length ? intents : (q ? [] : INTENCOES.filter((i) => PADRAO.includes(i.id)))).forEach((i) =>
      res.push({ sec: 'Ações rápidas', ic: i.id === 'perto' ? 'local' : i.id === 'comparar' ? 'comparar' : i.id === 'acesso' ? 'pe' : i.id === 'pdf' ? 'imprimir' : i.id === 'limpar' ? 'borracha' : i.id === 'relatorios' ? 'tabela' : 'filtro', t: i.label, s: '', run: () => { if (['eja', 'creche', 'cmei', 'ei', 'af', 'ai'].includes(i.id)) { S.off = new Set(); S.etapa = null; i.run(); aplicarFiltros(); } else i.run(); } }));
    if (tokens.length) {
      let es = E.filter((e) => tokens.every((t) => e.hay.includes(t)));
      if (S.voce) es.sort((a, b) => distM(S.voce, a) - distM(S.voce, b));
      Object.keys(DDZS).filter((k) => tokens.every((t) => norm(k).split(/\s+/).includes(t) || norm(k).includes(t) && t.length > 2)).forEach((k) => {
        const n = E.filter((e) => e.p.DDZ === k).length;
        res.push({ sec: 'DDZ', ic: 'filtro', t: nomeDDZ(k), s: `${n} unidades · filtrar o mapa`, run: () => { S.ddz = k; S.chip = ''; aplicarFiltros(); } });
      });
      bairros.forEach((b) => res.push({ sec: 'Bairros', ic: 'bairro', t: b.nome, s: `${(porBairro.get(b.key) || []).length} unidades · ${titulo(b.zona || '')}`, run: () => selecionarBairro(b.key) }));
      es.slice(0, 6).forEach((e) => res.push({ sec: 'Unidades', sim: e.tipo, t: e.p.NOME, s: `${e.tipo} · ${e.p.BAIRRO || ''}`, d: S.voce ? fmtD(distM(S.voce, e)) : '', run: () => selecionarEscola(e) }));
      LOCS.filter((l) => tokens.every((t) => norm(l.nome).includes(t))).slice(0, 3).forEach((l) => res.push({ sec: 'Localidades', ic: 'mapa', t: titulo(l.nome), s: `${titulo(l.tipo || '')} · ${titulo(l.bairro || '')}`, run: () => {
        if (!S.camadas.loc) { S.camadas.loc = true; map.addLayer(camLocal); }
        map.flyToBounds(l.layer.getBounds(), Object.assign({ maxZoom: 16 }, enquadra())); setTimeout(() => l.layer.openTooltip(), 900);
      } }));
      if (q && !es.length && !bairros.length && !intents.length) res.push({ sec: 'Nada encontrado', ic: 'info', t: 'Nenhum resultado', s: 'Tente o nome da unidade, o bairro ou o SIGEAM', run: () => {} });
    }
    return res;
  }
  function renderSugestoes() {
    const box = $('#sugestoes'); const inp = $('#busca');
    sugAtual = buscar(inp.value); sugIdx = sugAtual.length ? 0 : -1;
    let h = '', sec = '';
    sugAtual.forEach((r, i) => {
      if (r.sec !== sec) { sec = r.sec; h += `<h3>${esc(sec)}</h3>`; }
      h += `<button type="button" class="sug" role="option" id="sug-${i}" data-acao="sug" data-i="${i}" aria-selected="${i === sugIdx}">
        ${r.sim ? sim(r.sim) : `<span class="ic">${ic(r.ic || 'busca', 'sm')}</span>`}
        <span class="t"><b>${esc(r.t)}</b>${r.s ? `<small>${esc(r.s)}</small>` : ''}</span>${r.d ? `<span class="d">${esc(r.d)}</span>` : ''}</button>`;
    });
    box.innerHTML = h; box.hidden = !h; inp.setAttribute('aria-expanded', String(!!h));
    if (sugIdx >= 0) inp.setAttribute('aria-activedescendant', 'sug-0'); else inp.removeAttribute('aria-activedescendant');
    $('#bt-limpar-busca').hidden = !inp.value;
  }
  function fecharSugestoes() { $('#sugestoes').hidden = true; $('#busca').setAttribute('aria-expanded', 'false'); }
  function executarSug(i) {
    const r = sugAtual[i]; if (!r) return;
    fecharSugestoes(); if (isMobile()) $('#busca').blur();
    r.run();
  }

  /* ================= MEDIÇÃO ================= */
  let medPts = [], medLinha = null, medRotulo = null;
  function alternarMedir() {
    S.medindo = !S.medindo; $('#bt-medir').setAttribute('aria-pressed', String(S.medindo));
    limparMedida();
    if (S.medindo) { map.doubleClickZoom.disable(); map.getContainer().style.cursor = 'crosshair'; toast('Clique no mapa para medir. Duplo clique conclui; Esc cancela.'); }
    else { map.doubleClickZoom.enable(); map.getContainer().style.cursor = ''; }
  }
  function limparMedida() {
    medPts = []; if (medLinha) map.removeLayer(medLinha); if (medRotulo) map.removeLayer(medRotulo); medLinha = medRotulo = null;
  }
  function addPontoMedida(ll) {
    medPts.push(ll);
    if (!medLinha) medLinha = L.polyline(medPts, { color: '#F59E0B', weight: 3, dashArray: '6 6' }).addTo(map); else medLinha.setLatLngs(medPts);
    let tot = 0; for (let i = 1; i < medPts.length; i++) tot += map.distance(medPts[i - 1], medPts[i]);
    if (medRotulo) map.removeLayer(medRotulo);
    medRotulo = L.marker(ll, { icon: L.divIcon({ className: '', html: `<span class="medida">${fmtD(tot)}</span>`, iconSize: null, iconAnchor: [-8, 12] }), interactive: false }).addTo(map);
  }

  /* ================= RELATÓRIO / PDF ================= */
  let relMapa = null;
  function qrSvg(url) {
    try { const qr = window.qrcode(0, 'M'); qr.addData(url); qr.make(); return qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); }
    catch (err) { return ''; }
  }
  const linkNome = (e) => `<a href="${esc(linkEscola(e))}" title="Abrir esta unidade no mapa">${esc(e.p.NOME)}</a>`;
  function tabelaEscolas(lista, comDist) {
    if (!lista.length) return '<p style="margin:0;color:#475569">Nenhuma unidade.</p>';
    return `<table class="rel-tab"><thead><tr><th>Unidade (link clicável)</th><th>Tipo</th><th>DDZ</th><th>Etapas</th><th>Telefone</th>${comDist ? '<th class="n">Distância</th>' : ''}</tr></thead><tbody>
      ${lista.map((x) => { const e = x.e || x; return `<tr><td>${linkNome(e)}</td><td>${esc(e.tipo)}</td><td>${esc(nomeDDZ(e.p.DDZ).replace('DDZ ', ''))}</td><td>${esc(curta(e.p.ETAPAS) || '—')}</td><td>${esc(e.p.TELEFONE || e.p.CELULAR_ESCOLA || '—')}</td>${comDist ? `<td class="n">${fmtD(x.d)}</td>` : ''}</tr>`; }).join('')}
    </tbody></table>`;
  }
  function blocoQR(url, legenda) {
    if (!url) return '';
    return `<div class="rel-qr"><a href="${esc(url)}" aria-label="${esc(legenda)}">${qrSvg(url)}</a><span>${esc(legenda)}</span></div>`;
  }
  function abrirRelatorio() {
    const ctx = S.modo === 'comparar' && S.cmp[0] && S.cmp[1] ? 'comparar' : S.modo === 'acesso' && S.escola ? 'acesso' : S.escola ? 'escola' : S.bairro ? 'bairro' : 'area';
    const agora = new Date();
    const subt = { escola: 'Ficha da unidade educacional', acesso: 'Acesso a partir da unidade', bairro: 'Raio-X do bairro', comparar: 'Comparação de bairros', area: 'Mapa das unidades educacionais' }[ctx];
    let corpo = '';
    if (ctx === 'escola' || ctx === 'acesso') {
      const e = S.escola, p = e.p; const lApp = linkApp({ escola: e.id });
      corpo += `<div class="rel-grid"><div class="rel-sec"><h3>${esc(p.NOME)}</h3>
        <dl class="rel-dados"><dt>Tipo</dt><dd>${esc(e.tipo)}</dd><dt>SIGEAM</dt><dd>${esc(e.id)}</dd>
          <dt>Etapas</dt><dd>${esc(etapasDe(p).join(', ') || 'Não informado')}</dd><dt>Endereço</dt><dd>${esc(p.ENDERECO || 'Não informado')}</dd>
          <dt>Bairro · Zona</dt><dd>${esc(p.BAIRRO || '—')} · ${esc(titulo(p.ZONA || ''))}</dd>
          <dt>DDZ</dt><dd>${esc(nomeDDZ(p.DDZ))}</dd>
          <dt>Telefone</dt><dd>${esc(p.TELEFONE || 'Não informado')}</dd><dt>Celular</dt><dd>${esc(p.CELULAR_ESCOLA || 'Não informado')}</dd>
          <dt>Coordenadas</dt><dd>${e.lat.toFixed(6)}, ${e.lng.toFixed(6)} (WGS 84)</dd></dl>
        <div class="rel-links">${lApp ? `<a href="${esc(lApp)}">Abrir no SEMED na Palma da Mão ↗</a>` : ''}<a href="${esc(linkMaps(e.lat, e.lng))}">Ver no Google Maps ↗</a><a href="${esc(linkRota(e.lat, e.lng))}">Como chegar ↗</a></div></div>
        ${blocoQR(lApp || linkMaps(e.lat, e.lng), 'Aponte a câmera para abrir esta unidade')}</div>`;
      if (ctx === 'acesso') {
        const v1 = vizinhas(e, 1000);
        corpo += `<div class="rel-sec"><h3>Unidades em até 1 km (linha reta) · ${v1.filter((x) => x.d <= 500).length} até 500 m · ${v1.length} até 1 km</h3>${tabelaEscolas(v1, true)}</div>`;
      }
    } else if (ctx === 'bairro') {
      const b = BAI.get(S.bairro); const lista = (porBairro.get(S.bairro) || []).slice().sort((x, y) => x.p.NOME.localeCompare(y.p.NOME, 'pt-BR')); const c = contagens(lista);
      const lApp = linkApp({ bairro: b.nome });
      corpo += `<div class="rel-grid"><div class="rel-sec"><h3>${esc(b.nome)} · ${esc(titulo(b.zona || ''))} · ${c.total} unidades</h3>
        ${c.total ? `<p style="margin:0;font-size:10pt">DDZ: ${esc(composicaoDDZ(lista))}</p>` : ''}
        <table class="rel-tab"><thead><tr><th>Indicador</th><th class="n">Unidades</th></tr></thead><tbody>
        ${TIPOS.filter((t) => c.t[t.k]).map((t) => `<tr><td>${esc(t.plural)}</td><td class="n">${c.t[t.k]}</td></tr>`).join('')}
        ${ETAPAS.map((x) => `<tr><td>Oferecem ${esc(x.curto)}</td><td class="n">${c.et[x.k]}</td></tr>`).join('')}</tbody></table></div>
        ${blocoQR(lApp, 'Aponte a câmera para abrir este bairro no mapa')}</div>
        <div class="rel-sec"><h3>Unidades do bairro</h3>${tabelaEscolas(lista, false)}</div>`;
    } else if (ctx === 'comparar') {
      const [a, b] = S.cmp; const A = BAI.get(a), B = BAI.get(b); const ca = contagens(porBairro.get(a) || []), cb = contagens(porBairro.get(b) || []);
      const linhas = [['Total de unidades', ca.total, cb.total]].concat(TIPOS.filter((t) => ca.t[t.k] || cb.t[t.k]).map((t) => [t.plural, ca.t[t.k], cb.t[t.k]])).concat(ETAPAS.map((x) => [`Oferecem ${x.curto}`, ca.et[x.k], cb.et[x.k]]));
      const lApp = linkApp({ modo: 'comparar', comparar: `${A.nome},${B.nome}` });
      corpo += `<div class="rel-grid"><div class="rel-sec"><h3>${esc(A.nome)} × ${esc(B.nome)}</h3>
        <table class="rel-tab"><thead><tr><th>Indicador</th><th class="n">${esc(A.nome)}</th><th class="n">${esc(B.nome)}</th></tr></thead><tbody>
        ${linhas.map(([l, x, y]) => `<tr><td>${esc(l)}</td><td class="n">${x}</td><td class="n">${y}</td></tr>`).join('')}</tbody></table></div>
        ${blocoQR(lApp, 'Aponte a câmera para abrir esta comparação')}</div>
        <div class="rel-sec"><h3>Unidades de ${esc(A.nome)}</h3>${tabelaEscolas(porBairro.get(a) || [], false)}</div>
        <div class="rel-sec"><h3>Unidades de ${esc(B.nome)}</h3>${tabelaEscolas(porBairro.get(b) || [], false)}</div>`;
    } else {
      const bb = map.getBounds(), c = map.getCenter();
      const lista = E.filter((e) => passa(e) && bb.contains([e.lat, e.lng])).map((e) => ({ e, d: distM(c, e) })).sort((x, y) => x.d - y.d);
      corpo += `<div class="rel-sec"><h3>Unidades na área do mapa · ${lista.length}${lista.length > 40 ? ' (40 mais próximas do centro listadas)' : ''}</h3>${tabelaEscolas(lista.slice(0, 40).map((x) => x.e), false)}</div>`;
    }
    const tiposLeg = TIPOS.filter((t) => E.some((e) => e.tipo === t.k) && !S.off.has(t.k));
    $('#folha').innerHTML = `
      <div class="rel-cab"><div class="e"><img src="img/logo-pmm-escura.png" alt="Prefeitura de Manaus"><div class="t"><b>SEMED na Palma da Mão</b><span>${esc(subt)}</span></div></div>
        <div class="d">Emissão: ${agora.toLocaleDateString('pt-BR')} às ${agora.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}<br>Dados: ${DATA_DADOS}</div></div>
      <div class="rel-mapa" id="rel-mapa"></div>
      <div class="rel-leg">${tiposLeg.map((t) => `<span>${sim(t.k, 'borda')}${esc(t.k)}</span>`).join('')}
        <span><i style="display:inline-block;width:18px;border-top:3px solid #F59E0B"></i>Bairro selecionado</span>
        ${ctx === 'comparar' ? '<span><i style="display:inline-block;width:18px;border-top:3px solid #93B4FF"></i>Bairro comparado</span>' : ''}
        ${ctx === 'acesso' ? '<span><i style="display:inline-block;width:18px;border-top:2px dashed #1E3A8A"></i>Raios de 500 m e 1 km</span>' : ''}</div>
      ${corpo}
      <textarea class="rel-obs" placeholder="Observações (opcional — só aparecem no PDF se forem preenchidas)" aria-label="Observações do relatório"></textarea>
      <div class="rel-rod"><span>Gerado via SEMED na Palma da Mão · DGTI - Geotecnologia · SEMED Manaus</span><span>Nomes, links e QR code são clicáveis no PDF</span></div>`;
    $('#rel-modal').hidden = false;
    escalarFolha();
    setTimeout(() => montarMapaRelatorio(ctx), 60);
  }
  function montarMapaRelatorio(ctx) {
    if (relMapa) { relMapa.remove(); relMapa = null; }
    relMapa = L.map('rel-mapa', { zoomControl: false, attributionControl: true, preferCanvas: true, zoomSnap: 0.25 });
    criarBase(S.base).addTo(relMapa);
    const cv = L.canvas();
    L.geoJSON(window.SEMED_DATA.bairros, { renderer: cv, style: (f) => estiloBairro(f), interactive: false }).addTo(relMapa);
    if (S.camadas.loc) L.geoJSON(window.SEMED_DATA.localidades, { renderer: cv, style: { color: '#7C2D12', weight: 1, fillColor: '#F97316', fillOpacity: 0.35 }, interactive: false }).addTo(relMapa);
    let bb;
    if (ctx === 'escola') { bb = L.latLng(S.escola.lat, S.escola.lng).toBounds(900); }
    else if (ctx === 'acesso') { bb = L.latLng(S.escola.lat, S.escola.lng).toBounds(2300); const o = { color: '#1E3A8A', weight: 2, dashArray: '6 6', fillColor: '#93B4FF', interactive: false }; L.circle([S.escola.lat, S.escola.lng], Object.assign({ radius: 1000, fillOpacity: 0.12 }, o)).addTo(relMapa); L.circle([S.escola.lat, S.escola.lng], Object.assign({ radius: 500, fillOpacity: 0.18 }, o)).addTo(relMapa); }
    else if (ctx === 'bairro') bb = BAI.get(S.bairro).layer.getBounds();
    else if (ctx === 'comparar') { bb = L.latLngBounds([]); S.cmp.forEach((k) => bb.extend(BAI.get(k).layer.getBounds())); }
    else bb = map.getBounds();
    relMapa.fitBounds(bb, { padding: [16, 16] });
    const vis = relMapa.getBounds().pad(0.05);
    E.filter((e) => passa(e) && vis.contains([e.lat, e.lng])).slice(0, 400).forEach((e) => {
      L.marker([e.lat, e.lng], { icon: iconeTipo(e.tipo, S.escola === e), interactive: false, keyboard: false, zIndexOffset: S.escola === e ? 1000 : 0 }).addTo(relMapa);
    });
  }
  function escalarFolha() {
    const f = $('#folha'); f.style.zoom = '';
    const larg = f.offsetWidth; const disp = window.innerWidth - 24;
    if (larg > disp) f.style.zoom = String(Math.max(0.4, disp / larg));
  }
  function fecharRelatorio() { $('#rel-modal').hidden = true; if (relMapa) { relMapa.remove(); relMapa = null; } }

  /* ================= RELATÓRIOS (tabelas XLSX / CSV) ================= */
  // Projeção Transversa de Mercator sobre o GRS80 (SIRGAS 2000), série de Snyder: erro < 1 mm em Manaus.
  function tmProj(lat, lon, lon0, k0, fe, fn) {
    const a = 6378137, f = 1 / 298.257222101, e2 = f * (2 - f), ep2 = e2 / (1 - e2), r = Math.PI / 180;
    const phi = lat * r, s = Math.sin(phi), c = Math.cos(phi), t = Math.tan(phi);
    const N = a / Math.sqrt(1 - e2 * s * s), T = t * t, C = ep2 * c * c, A = c * (lon - lon0) * r;
    const e4 = e2 * e2, e6 = e4 * e2;
    const M = a * ((1 - e2 / 4 - 3 * e4 / 64 - 5 * e6 / 256) * phi - (3 * e2 / 8 + 3 * e4 / 32 + 45 * e6 / 1024) * Math.sin(2 * phi)
      + (15 * e4 / 256 + 45 * e6 / 1024) * Math.sin(4 * phi) - (35 * e6 / 3072) * Math.sin(6 * phi));
    const x = k0 * N * (A + (1 - T + C) * A ** 3 / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5 / 120);
    const y = k0 * (M + N * t * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * A ** 4 / 24 + (61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6 / 720));
    return [fe + x, fn + y];
  }
  const utm20s = (e) => tmProj(e.lat, e.lng, -63, 0.9996, 500000, 10000000);
  const semef = (e) => tmProj(e.lat, e.lng, -60, 0.999995, 400000, 5000000);
  const arred = (v, d) => Math.round(v * 10 ** d) / 10 ** d;

  // Colunas disponíveis. fmt: 'int' | 'grau' | 'metro' | 'link' | texto
  const RCOLS = [
    { k: 'SIGEAM', l: 'Código SIGEAM', g: 'Identificação', v: (e) => Number(e.p.SIGEAM) || e.p.SIGEAM, fmt: 'int', w: 12, on: true },
    { k: 'NOME', l: 'Unidade', g: 'Identificação', v: (e) => e.p.NOME, w: 44, on: true },
    { k: 'TIPO', l: 'Tipo', g: 'Identificação', v: (e) => e.p.TIPO, w: 26, on: true },
    { k: 'ETAPAS', l: 'Etapas de ensino', g: 'Identificação', v: (e) => curta(e.p.ETAPAS), w: 40, on: true },
    { k: 'DDZ', l: 'DDZ', g: 'Território', v: (e) => e.p.DDZ, w: 16, on: true },
    { k: 'ZONA', l: 'Zona', g: 'Território', v: (e) => e.p.ZONA, w: 18, on: true },
    { k: 'BAIRRO', l: 'Bairro', g: 'Território', v: (e) => e.p.BAIRRO, w: 26, on: true },
    { k: 'LOCALIDADE', l: 'Localidade', g: 'Território', v: (e) => e.p.LOCALIDADE, w: 34, on: false },
    { k: 'ENDERECO', l: 'Endereço', g: 'Contato', v: (e) => e.p.ENDERECO, w: 40, on: true },
    { k: 'TELEFONE', l: 'Telefone', g: 'Contato', v: (e) => e.p.TELEFONE, w: 16, on: true },
    { k: 'CELULAR', l: 'Celular da escola', g: 'Contato', v: (e) => e.p.CELULAR_ESCOLA, w: 18, on: true },
    { k: 'LATITUDE', l: 'Latitude (SIRGAS 2000)', g: 'Coordenadas', v: (e) => arred(e.lat, 6), fmt: 'grau', w: 14, on: true },
    { k: 'LONGITUDE', l: 'Longitude (SIRGAS 2000)', g: 'Coordenadas', v: (e) => arred(e.lng, 6), fmt: 'grau', w: 14, on: true },
    { k: 'UTM20S_E', l: 'E UTM 20S (m)', g: 'Coordenadas', v: (e) => arred(utm20s(e)[0], 3), fmt: 'metro', w: 14, on: true },
    { k: 'UTM20S_N', l: 'N UTM 20S (m)', g: 'Coordenadas', v: (e) => arred(utm20s(e)[1], 3), fmt: 'metro', w: 15, on: true },
    { k: 'SEMEF_E', l: 'E semef_SIR2000 (m)', g: 'Coordenadas', v: (e) => arred(semef(e)[0], 3), fmt: 'metro', w: 16, on: false },
    { k: 'SEMEF_N', l: 'N semef_SIR2000 (m)', g: 'Coordenadas', v: (e) => arred(semef(e)[1], 3), fmt: 'metro', w: 16, on: false },
    { k: 'LINK_APP', l: 'Abrir no aplicativo', g: 'Links', v: (e) => linkEscola(e), fmt: 'link', w: 22, on: false },
    { k: 'LINK_MAPS', l: 'Abrir no Google Maps', g: 'Links', v: (e) => linkMaps(e.lat, e.lng), fmt: 'link', w: 22, on: false }
  ];
  const ORDENS = [
    { k: 'DDZ', l: 'DDZ, bairro e nome', f: (e) => [e.p.DDZ, e.p.BAIRRO, e.p.NOME] },
    { k: 'BAIRRO', l: 'Bairro e nome', f: (e) => [e.p.BAIRRO, e.p.NOME] },
    { k: 'ZONA', l: 'Zona, bairro e nome', f: (e) => [e.p.ZONA, e.p.BAIRRO, e.p.NOME] },
    { k: 'TIPO', l: 'Tipo e nome', f: (e) => [e.p.TIPO, e.p.NOME] },
    { k: 'NOME', l: 'Nome da unidade', f: (e) => [e.p.NOME] },
    { k: 'SIGEAM', l: 'Código SIGEAM', f: (e) => [String(e.p.SIGEAM).padStart(8, '0')] }
  ];
  const FORMATOS = {
    xlsx: { l: 'Excel (.xlsx)', s: 'Abas: Unidades, Resumo e Sobre' },
    csvbr: { l: 'CSV para Excel', s: 'Separador ; e vírgula decimal' },
    csvsig: { l: 'CSV para SIG', s: 'Separador , e ponto decimal (QGIS, ArcGIS)' }
  };
  const R = {
    tipos: new Set(), ddz: new Set(), zonas: new Set(), etapas: new Set(), bairros: new Set(),
    texto: '', bbusca: '', area: false, pend: '', ordem: 'DDZ', fmt: armazem.get('semed-rpt-fmt') || 'xlsx',
    cols: new Set(RCOLS.filter((c) => c.on).map((c) => c.k)), aberto: false, areaBB: null, filtrosAbertos: false
  };
  const contato = (e) => !!(e.p.TELEFONE || e.p.CELULAR_ESCOLA);
  // facetas: cada uma filtra por um campo; a contagem de uma faceta ignora o próprio filtro
  const FACETAS = {
    tipos: (e) => !R.tipos.size || R.tipos.has(e.tipo),
    ddz: (e) => !R.ddz.size || R.ddz.has(e.p.DDZ),
    zonas: (e) => !R.zonas.size || R.zonas.has(e.p.ZONA),
    etapas: (e) => !R.etapas.size || [...R.etapas].some((k) => temEtapa(e.p, k)),
    bairros: (e) => !R.bairros.size || R.bairros.has(e.p.BAIRRO),
    outros: (e) => {
      if (R.texto && !e.hay.includes(norm(R.texto))) return false;
      if (R.area && R.areaBB && !R.areaBB.contains([e.lat, e.lng])) return false;
      if (R.pend === 'sem-tel' && e.p.TELEFONE) return false;
      if (R.pend === 'sem-contato' && contato(e)) return false;
      if (R.pend === 'com-contato' && !contato(e)) return false;
      return true;
    }
  };
  const passaR = (e, exceto) => Object.keys(FACETAS).every((k) => k === exceto || FACETAS[k](e));
  function linhasR(todas) {
    const o = ORDENS.find((x) => x.k === R.ordem) || ORDENS[0];
    const l = todas ? E.slice() : E.filter((e) => passaR(e));
    const col = new Intl.Collator('pt-BR', { sensitivity: 'base', numeric: true });
    return l.sort((a, b) => { const A = o.f(a), B = o.f(b); for (let i = 0; i < A.length; i++) { const r = col.compare(String(A[i] || ''), String(B[i] || '')); if (r) return r; } return 0; });
  }
  const nFiltrosR = () => R.tipos.size + R.ddz.size + R.zonas.size + R.etapas.size + R.bairros.size + (R.texto ? 1 : 0) + (R.area ? 1 : 0) + (R.pend ? 1 : 0);
  function descricaoFiltros() {
    const p = [];
    const lst = (set, f) => [...set].map(f || ((x) => x)).join(', ');
    if (R.tipos.size) p.push('Tipo: ' + lst(R.tipos));
    if (R.ddz.size) p.push('DDZ: ' + lst(R.ddz, nomeDDZ));
    if (R.zonas.size) p.push('Zona: ' + lst(R.zonas, titulo));
    if (R.etapas.size) p.push('Etapa: ' + lst(R.etapas));
    if (R.bairros.size) p.push('Bairro: ' + lst(R.bairros));
    if (R.texto) p.push(`Texto: "${R.texto}"`);
    if (R.area) p.push('Só a área visível no mapa');
    if (R.pend === 'sem-tel') p.push('Sem telefone fixo');
    if (R.pend === 'sem-contato') p.push('Sem telefone e sem celular');
    if (R.pend === 'com-contato') p.push('Com algum contato');
    return p;
  }
  function trazerFiltrosMapa() {
    R.tipos = new Set(S.off.size ? TIPOS.map((t) => t.k).filter((k) => !S.off.has(k)) : []);
    R.etapas = new Set(S.etapa ? [S.etapa] : []);
    R.ddz = new Set(S.ddz ? [S.ddz] : []);
    R.bairros = new Set(S.bairro && porBairro.get(S.bairro) && porBairro.get(S.bairro)[0] ? [porBairro.get(S.bairro)[0].p.BAIRRO] : []);
  }
  function limparFiltrosR() {
    R.tipos.clear(); R.ddz.clear(); R.zonas.clear(); R.etapas.clear(); R.bairros.clear();
    R.texto = ''; R.bbusca = ''; R.area = false; R.pend = '';
  }

  function abrirRelatorios() {
    R.aberto = true; R.areaBB = map.getBounds();
    fecharSugestoes();
    $('#rpt').hidden = false; document.body.classList.add('rpt-aberto');
    renderRelatorios(true);
    const b = $('#rpt .rpt-fechar'); if (b) b.focus();
  }
  function fecharRelatorios() { R.aberto = false; $('#rpt').hidden = true; document.body.classList.remove('rpt-aberto'); }

  function facetaHTML(nome, titulo2, opcoes, rotulo) {
    const sel = R[nome];
    const base = E.filter((e) => passaR(e, nome));
    const cont = (v) => base.filter((e) => (nome === 'etapas' ? temEtapa(e.p, v) : (nome === 'tipos' ? e.tipo : nome === 'ddz' ? e.p.DDZ : nome === 'zonas' ? e.p.ZONA : e.p.BAIRRO) === v)).length;
    const itens = opcoes.map((v) => ({ v, n: cont(v) }));
    return `<fieldset class="rpt-faceta"><legend>${esc(titulo2)}${sel.size ? ` <button type="button" class="rpt-lnk" data-r="limpar-faceta" data-f="${nome}">limpar</button>` : ''}</legend>
      ${itens.map((it) => `<label class="rpt-op${it.n ? '' : ' zero'}"><input type="checkbox" data-r="faceta" data-f="${nome}" value="${esc(it.v)}"${sel.has(it.v) ? ' checked' : ''}>
        <span>${rotulo ? rotulo(it.v) : esc(it.v)}</span><b>${it.n}</b></label>`).join('')}</fieldset>`;
  }
  function renderRelatorios(tudo) {
    if (!R.aberto) return;
    const linhas = linhasR(false);
    const cols = RCOLS.filter((c) => R.cols.has(c.k));
    const uniq = (f) => [...new Set(E.map(f).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    const nf = nFiltrosR();
    if (tudo) {
      $('#rpt').innerHTML = `
      <div class="rpt-caixa" role="dialog" aria-modal="true" aria-labelledby="rpt-tit">
        <header class="rpt-topo">
          <div><h2 id="rpt-tit">${ic('tabela')}Relatórios</h2><span class="sub">Monte a tabela das unidades e baixe em Excel ou CSV, com coordenadas.</span></div>
          <button type="button" class="fechar rpt-fechar" data-r="fechar" aria-label="Fechar relatórios">${ic('x')}</button>
        </header>
        <div class="rpt-corpo">
          <aside class="rpt-filtros" id="rpt-filtros"></aside>
          <section class="rpt-principal">
            <div class="rpt-resumo" id="rpt-resumo"></div>
            <details class="rpt-bloco" id="rpt-bloco-cols"><summary id="rpt-cols-sum">Colunas da tabela</summary><div id="rpt-cols"></div></details>
            <div class="rpt-previa" id="rpt-previa"></div>
          </section>
        </div>
        <footer class="rpt-rodape" id="rpt-rodape"></footer>
      </div>`;
    }
    // filtros
    const fl = $('#rpt-filtros');
    const bairrosTodos = uniq((e) => e.p.BAIRRO);
    const bb = norm(R.bbusca);
    const bairrosVis = bairrosTodos.filter((b) => R.bairros.has(b) || !bb || norm(b).includes(bb));
    const scroll = fl.scrollTop;
    const foco = document.activeElement && document.activeElement.id;
    fl.innerHTML = `
      <div class="rpt-fil-topo"><b>Filtros${nf ? ` (${nf})` : ''}</b>
        ${nf ? `<button type="button" class="rpt-lnk" data-r="limpar">${ic('borracha', 'sm')}Limpar</button>` : ''}
        <button type="button" class="rpt-lnk rpt-so-mob" data-r="mostrar-filtros" aria-expanded="${R.filtrosAbertos}">${R.filtrosAbertos ? 'Esconder' : 'Mostrar'} filtros</button></div>
      ${(nFiltros() || S.bairro) ? `<button type="button" class="btn bloco rpt-mapa" data-r="do-mapa">${ic('filtro')}Usar os filtros do mapa</button>` : ''}
      <label class="rpt-texto"><span class="sr">Buscar por nome, endereço ou código</span>
        ${ic('busca')}<input id="rpt-texto" type="search" placeholder="Nome, endereço ou código" value="${esc(R.texto)}" autocomplete="off"></label>
      ${facetaHTML('tipos', 'Tipo de unidade', TIPOS.map((t) => t.k).filter((k) => E.some((e) => e.tipo === k)))}
      ${facetaHTML('ddz', 'DDZ', uniq((e) => e.p.DDZ), (v) => `<i class="pt" style="background:${DDZS[v] || '#94a3b8'}"></i>${esc(nomeDDZ(v))}`)}
      ${facetaHTML('etapas', 'Etapa de ensino', ETAPAS.map((x) => x.k))}
      ${facetaHTML('zonas', 'Zona', uniq((e) => e.p.ZONA), (v) => esc(titulo(v)))}
      <fieldset class="rpt-faceta"><legend>Bairro${R.bairros.size ? ` <button type="button" class="rpt-lnk" data-r="limpar-faceta" data-f="bairros">limpar (${R.bairros.size})</button>` : ''}</legend>
        <label class="rpt-texto mini"><span class="sr">Procurar bairro</span>${ic('busca')}<input id="rpt-bbusca" type="search" placeholder="Procurar bairro" value="${esc(R.bbusca)}" autocomplete="off"></label>
        <div class="rpt-rolagem">${(() => { const base = E.filter((e) => passaR(e, 'bairros')); return bairrosVis.map((b) => { const n = base.filter((e) => e.p.BAIRRO === b).length; return `<label class="rpt-op${n ? '' : ' zero'}"><input type="checkbox" data-r="faceta" data-f="bairros" value="${esc(b)}"${R.bairros.has(b) ? ' checked' : ''}><span>${esc(b)}</span><b>${n}</b></label>`; }).join('') || '<span class="sub">Nenhum bairro com esse nome.</span>'; })()}</div>
      </fieldset>
      <fieldset class="rpt-faceta"><legend>Contato</legend>
        ${[['', 'Todas'], ['com-contato', 'Com telefone ou celular'], ['sem-tel', 'Sem telefone fixo'], ['sem-contato', 'Sem nenhum contato']].map(([v, l]) => `<label class="rpt-op"><input type="radio" name="rpt-pend" data-r="pend" value="${v}"${R.pend === v ? ' checked' : ''}><span>${l}</span></label>`).join('')}
      </fieldset>
      <label class="rpt-op rpt-area"><input type="checkbox" data-r="area"${R.area ? ' checked' : ''}><span>Só as unidades da área visível no mapa</span></label>`;
    fl.classList.toggle('fechado', !R.filtrosAbertos);
    fl.scrollTop = scroll;
    if (foco === 'rpt-texto' || foco === 'rpt-bbusca') { const el = document.getElementById(foco); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }

    // resumo
    const desc = descricaoFiltros();
    $('#rpt-resumo').innerHTML = `
      <div class="rpt-num"><b>${linhas.length}</b><span>de ${E.length} unidades</span></div>
      <div class="rpt-chips">${desc.length ? desc.map((d) => `<span class="rpt-chip">${esc(d)}</span>`).join('') : '<span class="sub">Sem filtros: todas as unidades entram na tabela.</span>'}</div>
      <label class="rpt-ordem"><span>Ordenar por</span><select data-r="ordem">${ORDENS.map((o) => `<option value="${o.k}"${R.ordem === o.k ? ' selected' : ''}>${o.l}</option>`).join('')}</select></label>`;

    // colunas
    $('#rpt-cols-sum').innerHTML = `Colunas da tabela <span class="sub">· ${cols.length} de ${RCOLS.length} escolhidas${R.cols.has('LATITUDE') || R.cols.has('UTM20S_E') || R.cols.has('SEMEF_E') ? ', com coordenadas' : ', sem coordenadas'}</span>`;
    const grupos = [...new Set(RCOLS.map((c) => c.g))];
    $('#rpt-cols').innerHTML = `<div class="rpt-cols">${grupos.map((g) => `<div class="rpt-col-g"><span class="rotulo-sec">${esc(g)}</span>
      ${RCOLS.filter((c) => c.g === g).map((c) => `<label class="rpt-op"><input type="checkbox" data-r="col" value="${c.k}"${R.cols.has(c.k) ? ' checked' : ''}><span>${esc(c.l)}</span></label>`).join('')}</div>`).join('')}</div>
      <div class="rpt-atalhos"><span class="sub">Atalhos:</span>
        <button type="button" class="rpt-lnk" data-r="cols" data-p="padrao">Padrão</button>
        <button type="button" class="rpt-lnk" data-r="cols" data-p="todas">Todas</button>
        <button type="button" class="rpt-lnk" data-r="cols" data-p="contato">Lista de contatos</button>
        <button type="button" class="rpt-lnk" data-r="cols" data-p="coord">Coordenadas para SIG</button></div>`;

    // prévia
    const MAX = 80;
    const cel = (c, e) => { const v = c.v(e); if (v == null || v === '') return '<td class="vazio">—</td>'; if (c.fmt === 'link') return `<td><a href="${esc(v)}" target="_blank" rel="noopener">abrir</a></td>`; if (c.fmt === 'grau') return `<td class="rn">${String(v.toFixed(6)).replace('.', ',')}</td>`; if (c.fmt === 'metro') return `<td class="rn">${v.toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 })}</td>`; return `<td${c.fmt === 'int' ? ' class="rn"' : ''}>${esc(v)}</td>`; };
    $('#rpt-previa').innerHTML = !cols.length ? '<div class="vazio-box">Escolha ao menos uma coluna.</div>' : !linhas.length ? '<div class="vazio-box">Nenhuma unidade com esses filtros.</div>' : `
      <div class="rpt-tab-wrap"><table class="rpt-tab"><thead><tr>${cols.map((c) => `<th scope="col">${esc(c.l)}</th>`).join('')}</tr></thead>
      <tbody>${linhas.slice(0, MAX).map((e) => `<tr>${cols.map((c) => cel(c, e)).join('')}</tr>`).join('')}</tbody></table></div>
      ${linhas.length > MAX ? `<p class="sub rpt-nota">Prévia com as primeiras ${MAX} linhas. O arquivo sai com as ${linhas.length}.</p>` : ''}`;

    // rodapé
    $('#rpt-rodape').innerHTML = `
      <div class="rpt-fmt" role="radiogroup" aria-label="Formato do arquivo">${Object.keys(FORMATOS).map((k) => `<label class="rpt-fmt-op"><input type="radio" name="rpt-fmt" data-r="fmt" value="${k}"${R.fmt === k ? ' checked' : ''}><span><b>${FORMATOS[k].l}</b><small>${FORMATOS[k].s}</small></span></label>`).join('')}</div>
      <div class="rpt-bts">
        <button type="button" class="btn" data-r="tudo" title="Todas as ${E.length} unidades e todas as colunas, sem filtros">${ic('baixar')}Exportar tudo (${E.length})</button>
        <button type="button" class="btn pri" data-r="exportar"${!linhas.length || !cols.length ? ' disabled' : ''}>${ic('baixar')}Exportar ${linhas.length} ${linhas.length === 1 ? 'unidade' : 'unidades'}</button>
      </div>`;
  }

  // ---------- geração dos arquivos ----------
  const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function nomeArquivo(todas, ext) {
    let s = 'semed_unidades';
    if (!todas) {
      const um = (set) => (set.size === 1 ? [...set][0] : '');
      const p = [um(R.ddz), um(R.tipos), um(R.bairros), um(R.zonas), um(R.etapas)].filter(Boolean).map((x) => norm(x).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
      if (p.length) s += '_' + p.join('_');
      else if (nFiltrosR()) s += '_filtrado';
    } else s += '_completo';
    return `${s}_${hojeISO()}.${ext}`;
  }
  function baixar(blob, nome) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nome; a.rel = 'noopener';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }
  function exportar(todas) {
    const linhas = linhasR(todas);
    const cols = todas ? RCOLS.slice() : RCOLS.filter((c) => R.cols.has(c.k));
    if (!linhas.length || !cols.length) return;
    try {
      if (R.fmt === 'xlsx') baixar(gerarXLSX(linhas, cols, todas), nomeArquivo(todas, 'xlsx'));
      else baixar(gerarCSV(linhas, cols, R.fmt === 'csvsig'), nomeArquivo(todas, 'csv'));
      toast(`${linhas.length} unidades exportadas em ${FORMATOS[R.fmt].l}.`);
    } catch (err) { toast('Não foi possível gerar o arquivo: ' + err.message); }
  }

  function gerarCSV(linhas, cols, sig) {
    const sep = sig ? ',' : ';';
    const q = (v) => { const s = String(v == null ? '' : v); return (/["\n\r]/.test(s) || s.includes(sep)) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const val = (c, e) => { const v = c.v(e); if (v == null) return ''; if (typeof v === 'number' && !sig) return String(v).replace('.', ','); return v; };
    const out = [cols.map((c) => q(sig ? c.k : c.l)).join(sep)];
    linhas.forEach((e) => out.push(cols.map((c) => q(val(c, e))).join(sep)));
    return new Blob(['\ufeff' + out.join('\r\n') + '\r\n'], { type: 'text/csv;charset=utf-8' });
  }

  // XLSX mínimo (Office Open XML) montado no navegador, sem bibliotecas externas.
  const xmlEsc = (s) => String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const colLetra = (i) => { let s = ''; i += 1; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  function folhaXML(cab, dados, larguras, opc) {
    // cab: [texto]; dados: [[{v, t:'s'|'n'|'link', st}]]; opc: {congelar, filtro}
    const nC = cab.length, nL = dados.length + 1;
    const cel = (ref, c) => {
      if (c == null || c.v == null || c.v === '') return '';
      if (c.t === 'n') return `<c r="${ref}"${c.st ? ` s="${c.st}"` : ''}><v>${c.v}</v></c>`;
      if (c.t === 'link') return `<c r="${ref}" s="6" t="str"><f>HYPERLINK("${xmlEsc(String(c.v).replace(/"/g, '""'))}","Abrir")</f><v>Abrir</v></c>`;
      return `<c r="${ref}" t="inlineStr"${c.st ? ` s="${c.st}"` : ''}><is><t xml:space="preserve">${xmlEsc(c.v)}</t></is></c>`;
    };
    let rows = `<row r="1">${cab.map((h, i) => cel(colLetra(i) + 1, { v: h, st: 1 })).join('')}</row>`;
    dados.forEach((l, j) => { rows += `<row r="${j + 2}">${l.map((c, i) => cel(colLetra(i) + (j + 2), c)).join('')}</row>`; });
    const dim = `A1:${colLetra(nC - 1)}${nL}`;
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
<dimension ref="${dim}"/>
<sheetViews><sheetView workbookViewId="0"${opc && opc.semGrade ? ' showGridLines="0"' : ''}>${opc && opc.congelar ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : ''}</sheetView></sheetViews>
<sheetFormatPr defaultRowHeight="15"/>
<cols>${larguras.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>
<sheetData>${rows}</sheetData>
${opc && opc.filtro ? `<autoFilter ref="${dim}"/>` : ''}
<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/>
<pageSetup orientation="landscape" paperSize="9" fitToWidth="1" fitToHeight="0"/>
</worksheet>`;
  }
  function gerarXLSX(linhas, cols, todas) {
    const ST = { int: 4, grau: 2, metro: 3 };
    // Aba 1: Unidades
    const dados = linhas.map((e) => cols.map((c) => { const v = c.v(e); if (v == null || v === '') return null; if (c.fmt === 'link') return { v, t: 'link' }; if (typeof v === 'number') return { v, t: 'n', st: ST[c.fmt] }; return { v, t: 's' }; }));
    const aba1 = folhaXML(cols.map((c) => c.l), dados, cols.map((c) => c.w), { congelar: true, filtro: true });
    // Aba 2: Resumo DDZ x tipo
    const ddzs = [...new Set(linhas.map((e) => e.p.DDZ || 'Sem DDZ'))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    const tipos = TIPOS.map((t) => t.k).filter((k) => linhas.some((e) => e.tipo === k));
    const cont = (d, t) => linhas.filter((e) => (e.p.DDZ || 'Sem DDZ') === d && (!t || e.tipo === t)).length;
    const res = ddzs.map((d) => [{ v: nomeDDZ(d), t: 's' }, ...tipos.map((t) => ({ v: cont(d, t), t: 'n', st: 4 })), { v: cont(d), t: 'n', st: 5 }]);
    res.push([{ v: 'Total', t: 's', st: 5 }, ...tipos.map((t) => ({ v: linhas.filter((e) => e.tipo === t).length, t: 'n', st: 5 })), { v: linhas.length, t: 'n', st: 5 }]);
    const aba2 = folhaXML(['DDZ', ...tipos, 'Total'], res, [20, ...tipos.map(() => 16), 10], { congelar: true });
    // Aba 3: Sobre
    const filtros = todas ? ['Nenhum (exportação completa)'] : (descricaoFiltros().length ? descricaoFiltros() : ['Nenhum']);
    const sobre = [
      ['Título', 'SEMED na Palma da Mão — unidades educacionais'],
      ['Gerado em', new Date().toLocaleString('pt-BR')],
      ['Unidades na tabela', String(linhas.length) + ' de ' + E.length],
      ['Filtros', filtros.join(' · ')],
      ['Ordenação', (ORDENS.find((o) => o.k === R.ordem) || ORDENS[0]).l],
      ['Dados atualizados em', DATA_DADOS],
      ['Fonte', 'SEMED_NA_PALMA_DA_MAO.gdb (cadastro SEMED, bairros pelo vetor oficial, DDZ pela tabela de vínculo)'],
      ['Datum', 'SIRGAS 2000'],
      ['Latitude / Longitude', 'Graus decimais, SIRGAS 2000 (EPSG:4674)'],
      ['UTM 20S', 'SIRGAS 2000 / UTM zona 20S (EPSG:31980): MC -63°, k0 0,9996, FE 500 000 m, FN 10 000 000 m'],
      ['semef_SIR2000', 'SIRGAS 2000 / Transversa de Mercator: MC -60°, k0 0,999995, FE 400 000 m, FN 5 000 000 m (padrão SEMEF)'],
      ['Aplicativo', linkApp({}) || URL_PUBLICA],
      ['Elaboração', 'DGTI - Geotecnologia · SEMED Manaus']
    ].map(([a, b]) => [{ v: a, t: 's', st: 5 }, { v: b, t: 's' }]);
    const aba3 = folhaXML(['Item', 'Informação'], sobre, [24, 110], { semGrade: true });

    const abas = ['Unidades', 'Resumo por DDZ', 'Sobre'];
    const files = {
      '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${abas.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`,
      '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
      'docProps/core.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>SEMED na Palma da Mão — unidades educacionais</dc:title><dc:creator>DGTI - Geotecnologia · SEMED Manaus</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().replace(/\.\d+Z$/, 'Z')}</dcterms:created></cp:coreProperties>`,
      'xl/workbook.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>${abas.map((n, i) => `<sheet name="${xmlEsc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">'Unidades'!$A$1:$${colLetra(cols.length - 1)}$${linhas.length + 1}</definedName></definedNames></workbook>`,
      'xl/_rels/workbook.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${abas.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${abas.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
      'xl/styles.xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<numFmts count="2"><numFmt numFmtId="164" formatCode="0.000000"/><numFmt numFmtId="165" formatCode="#,##0.000"/></numFmts>
<fonts count="4"><font><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font><font><b/><sz val="11"/><name val="Calibri"/><family val="2"/></font><font><u/><sz val="11"/><color rgb="FF1E3A8A"/><name val="Calibri"/><family val="2"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF1E3A8A"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="7">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="1" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`
    };
    [aba1, aba2, aba3].forEach((x, i) => { files[`xl/worksheets/sheet${i + 1}.xml`] = x; });
    return new Blob([zipStore(files)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  // ZIP sem compressão (método "store") com CRC-32 — suficiente para a planilha.
  const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(b) { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = CRC_T[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zipStore(files) {
    const enc = new TextEncoder(), partes = [], central = []; let off = 0;
    const d = new Date(), dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    Object.keys(files).forEach((nome) => {
      const nb = enc.encode(nome), db = enc.encode(files[nome]), crc = crc32(db);
      const h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, tm, true); h.setUint16(12, dt, true); h.setUint32(14, crc, true); h.setUint32(18, db.length, true); h.setUint32(22, db.length, true);
      h.setUint16(26, nb.length, true); h.setUint16(28, 0, true);
      partes.push(new Uint8Array(h.buffer), nb, db);
      const c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, tm, true); c.setUint16(14, dt, true); c.setUint32(16, crc, true); c.setUint32(20, db.length, true); c.setUint32(24, db.length, true);
      c.setUint16(28, nb.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), nb);
      off += 30 + nb.length + db.length;
    });
    const tamC = central.reduce((s, x) => s + x.length, 0);
    const fim = new DataView(new ArrayBuffer(22));
    fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, Object.keys(files).length, true); fim.setUint16(10, Object.keys(files).length, true);
    fim.setUint32(12, tamC, true); fim.setUint32(16, off, true);
    return new Blob([...partes, ...central, new Uint8Array(fim.buffer)]);
  }

  // eventos do painel de relatórios
  function ligarRelatorios() {
    const box = $('#rpt');
    let tTexto;
    box.addEventListener('click', (ev) => {
      if (ev.target === box) { fecharRelatorios(); return; }
      const el = ev.target.closest('button[data-r]'); if (!el) return;
      const r = el.dataset.r;
      if (r === 'fechar') fecharRelatorios();
      else if (r === 'limpar') { limparFiltrosR(); renderRelatorios(); }
      else if (r === 'mostrar-filtros') { R.filtrosAbertos = !R.filtrosAbertos; renderRelatorios(); }
      else if (r === 'limpar-faceta') { ev.preventDefault(); R[el.dataset.f].clear(); renderRelatorios(); }
      else if (r === 'do-mapa') { limparFiltrosR(); trazerFiltrosMapa(); renderRelatorios(); toast('Filtros do mapa aplicados à tabela.'); }
      else if (r === 'cols') {
        const p = el.dataset.p;
        const sets = { padrao: RCOLS.filter((c) => c.on).map((c) => c.k), todas: RCOLS.map((c) => c.k), contato: ['SIGEAM', 'NOME', 'TIPO', 'DDZ', 'BAIRRO', 'ENDERECO', 'TELEFONE', 'CELULAR'], coord: ['SIGEAM', 'NOME', 'TIPO', 'DDZ', 'BAIRRO', 'LATITUDE', 'LONGITUDE', 'UTM20S_E', 'UTM20S_N', 'SEMEF_E', 'SEMEF_N'] };
        R.cols = new Set(sets[p]); if (p === 'coord') R.fmt = 'csvsig';
        renderRelatorios();
      } else if (r === 'exportar') exportar(false);
      else if (r === 'tudo') exportar(true);
    });
    box.addEventListener('change', (ev) => {
      const el = ev.target; const r = el.dataset && el.dataset.r; if (!r) return;
      if (r === 'faceta') { const s = R[el.dataset.f]; if (el.checked) s.add(el.value); else s.delete(el.value); }
      else if (r === 'pend') R.pend = el.value;
      else if (r === 'area') { R.area = el.checked; R.areaBB = map.getBounds(); }
      else if (r === 'col') { if (el.checked) R.cols.add(el.value); else R.cols.delete(el.value); }
      else if (r === 'ordem') R.ordem = el.value;
      else if (r === 'fmt') { R.fmt = el.value; armazem.set('semed-rpt-fmt', R.fmt); }
      renderRelatorios();
    });
    box.addEventListener('input', (ev) => {
      const el = ev.target;
      if (el.id === 'rpt-texto') { clearTimeout(tTexto); tTexto = setTimeout(() => { R.texto = el.value.trim(); renderRelatorios(); }, 180); }
      if (el.id === 'rpt-bbusca') { R.bbusca = el.value; renderRelatorios(); }
    });
  }

  /* ================= COMPARTILHAR ================= */
  function compartilhar() {
    const e = S.escola; if (!e) return;
    const url = linkEscola(e);
    if (navigator.share) { navigator.share({ title: e.p.NOME, text: `${e.p.NOME} — SEMED na Palma da Mão`, url }).catch(() => {}); return; }
    if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast('Link copiado.'), () => toast(url));
    else toast(url);
  }

  /* ================= AÇÕES (delegação) ================= */
  function acao(a, d, el, ev) {
    switch (a) {
      case 'escola': { const e = E.find((x) => String(x.id) === String(d.id)); if (e) selecionarEscola(e); break; }
      case 'bairro': ev.preventDefault(); selecionarBairro(d.key); break;
      case 'fechar-escola': limparEscola(); if (isMobile()) altura(S.bairro ? 'meio' : 'peek'); break;
      case 'fechar-bairro': limparBairro(); if (isMobile()) altura('peek'); break;
      case 'fechar-vista': S.vista = null; if (S.chip === 'perto') S.chip = 'todas'; renderAbas(); renderChips(); renderCartoes(); renderPainel(); break;
      case 'modo': setModo(d.modo); break;
      case 'imprimir': abrirRelatorio(); break;
      case 'compartilhar': compartilhar(); break;
      case 'perto': perto(); break;
      case 'aba': irAba(d.aba); break;
      case 'chip': chipRapido(d.chip); break;
      case 'tipo': if (S.off.has(d.tipo)) S.off.delete(d.tipo); else S.off.add(d.tipo); S.chip = S.off.size ? '' : 'todas'; aplicarFiltros(); break;
      case 'ddz': if (ev) ev.preventDefault(); S.ddz = S.ddz === d.ddz ? null : d.ddz; S.chip = S.ddz ? '' : 'todas'; aplicarFiltros(); if (S.ddz) toast(`Mostrando só ${nomeDDZ(S.ddz)}: ${E.filter(passa).length} unidades.`); break;
      case 'limpar-filtros': limparFiltros(); break;
      case 'limpar-tudo': limparTudo(); break;
      case 'limpar-etapa': S.etapa = null; S.chip = 'todas'; aplicarFiltros(); break;
      case 'base': setBase(d.base); renderPainel(); break;
      case 'tema': S.tema = S.tema === 'escuro' ? 'claro' : 'escuro'; document.documentElement.dataset.tema = S.tema; armazem.set('semed-tema', S.tema); renderPainel(); break;
      case 'camada': {
        const k = d.k; S.camadas[k] = !S.camadas[k];
        if (k === 'esc') aplicarFiltros(false);
        if (k === 'bai') { if (S.camadas.bai) map.addLayer(camBairros); else map.removeLayer(camBairros); rotulosBairros(); }
        if (k === 'loc') { if (S.camadas.loc) map.addLayer(camLocal); else map.removeLayer(camLocal); }
        if (k === 'zon') restyleBairros();
        if (k === 'rot') rotulosBairros();
        renderPainel(); break;
      }
      case 'sug': executarSug(Number(d.i)); break;
      default: break;
    }
  }

  /* ================= INICIALIZAÇÃO ================= */
  async function iniciar() {
    map = L.map('map', { zoomControl: false, preferCanvas: true, minZoom: 9 }).setView(CENTRO, 12);
    L.control.scale({ imperial: false, position: 'bottomright' }).addTo(map);
    setBase('sat');
    renderChips();

    let dB, dL, dE;
    try { [dB, dL, dE] = await Promise.all(['bairros', 'localidades', 'escolas'].map(carregar)); }
    catch (err) { console.error(err); toast('Falha ao carregar as camadas: ' + err.message); return; }
    montarCamadas(dB, dL, dE);
    renderLegenda(); renderCartoes(); renderPainel(); renderAbas();
    lerURL();

    map.on('moveend', () => { if (!S.bairro && S.chip !== 'perto') { renderCartoes(); if (S.vista === 'lista') renderPainel(); } });
    map.on('zoomend', rotulosBairros);
    map.on('click', (ev) => { if (S.medindo) addPontoMedida(ev.latlng); });
    map.on('dblclick', () => { if (S.medindo && medPts.length > 1) { S.medindo = false; $('#bt-medir').setAttribute('aria-pressed', 'false'); map.getContainer().style.cursor = ''; setTimeout(() => map.doubleClickZoom.enable(), 50); toast('Medição concluída. Toque na régua para medir de novo.'); } });
    map.on('locationfound', (ev) => {
      S.voce = ev.latlng;
      if (voceMarker) map.removeLayer(voceMarker);
      voceMarker = L.marker(ev.latlng, { icon: L.divIcon({ className: 'mk-voce', html: '<span></span>', iconSize: [20, 20] }), interactive: false, zIndexOffset: 900, keyboard: false }).addTo(map);
      mostrarPerto();
    });
    map.on('locationerror', () => { S.chip = 'todas'; renderChips(); toast('Não foi possível obter sua localização. Verifique a permissão de GPS do navegador.'); });
  }

  // eventos de interface
  document.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-acao]');
    if (el && el.tagName !== 'SELECT') acao(el.dataset.acao, el.dataset, el, ev);
    if (!ev.target.closest('#comando')) fecharSugestoes();
  });
  document.addEventListener('change', (ev) => {
    const el = ev.target.closest('select[data-acao="cmp"]'); if (!el) return;
    S.cmp[Number(el.dataset.i)] = el.value; restyleBairros(); atualizarURL(); renderPainel();
  });
  document.querySelectorAll('#modos button').forEach((b) => b.addEventListener('click', () => { if (S.painelRecolhido) alternarPainel(true); setModo(b.dataset.modo); }));
  $('#bt-painel').addEventListener('click', () => alternarPainel());
  document.querySelectorAll('#abas button').forEach((b) => b.addEventListener('click', () => irAba(b.dataset.aba)));
  $('#bt-zoom-mais').addEventListener('click', () => map.zoomIn());
  $('#bt-zoom-menos').addEventListener('click', () => map.zoomOut());
  $('#bt-local').addEventListener('click', perto);
  $('#fab-perto').addEventListener('click', perto);
  $('#bt-medir').addEventListener('click', alternarMedir);
  $('#bt-imprimir').addEventListener('click', abrirRelatorio);
  $('#bt-cartoes').addEventListener('click', alternarCartoes);
  $('#bt-limpar-tudo').addEventListener('click', limparTudo);
  $('#bt-relatorios').addEventListener('click', abrirRelatorios);
  ligarRelatorios();
  aplicarRecolhido();
  $('#bt-camadas').addEventListener('click', () => { S.vista = S.vista === 'camadas' && !S.painelRecolhido ? null : 'camadas'; if (S.painelRecolhido) alternarPainel(true); renderAbas(); renderPainel(); });
  $('#bt-sobre').addEventListener('click', () => { S.vista = S.vista === 'sobre' && !S.painelRecolhido ? null : 'sobre'; if (S.painelRecolhido) alternarPainel(true); renderPainel(); });
  $('#alca').addEventListener('click', () => { const a = $('#painel').dataset.altura; altura(a === 'peek' ? 'meio' : 'peek'); });
  $('#bt-rel-imprimir').addEventListener('click', () => window.print());
  $('#bt-rel-fechar').addEventListener('click', fecharRelatorio);
  $('#bt-limpar-busca').addEventListener('click', () => { $('#busca').value = ''; renderSugestoes(); $('#busca').focus(); });
  const inp = $('#busca');
  inp.addEventListener('focus', renderSugestoes);
  inp.addEventListener('input', renderSugestoes);
  inp.addEventListener('keydown', (ev) => {
    const n = sugAtual.length;
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      if (!n) return; ev.preventDefault();
      sugIdx = (sugIdx + (ev.key === 'ArrowDown' ? 1 : -1) + n) % n;
      document.querySelectorAll('.sug').forEach((b, i) => b.setAttribute('aria-selected', String(i === sugIdx)));
      const el = document.getElementById('sug-' + sugIdx); if (el) { el.scrollIntoView({ block: 'nearest' }); inp.setAttribute('aria-activedescendant', el.id); }
    } else if (ev.key === 'Enter') { ev.preventDefault(); if (sugIdx >= 0) executarSug(sugIdx); }
    else if (ev.key === 'Escape') { fecharSugestoes(); inp.blur(); }
  });
  document.addEventListener('keydown', (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') { ev.preventDefault(); inp.focus(); inp.select(); }
    if (ev.key === 'Escape') { if (!$('#rpt').hidden) fecharRelatorios(); else if (!$('#rel-modal').hidden) fecharRelatorio(); else if (S.medindo) alternarMedir(); }
  });
  window.addEventListener('resize', () => { ajustarLayout(); medirSheet(); if (!$('#rel-modal').hidden) escalarFolha(); });
  if (window.ResizeObserver) { const ro = new ResizeObserver(() => ajustarLayout()); ro.observe($('#barra-topo')); ro.observe($('#legenda-filtro')); }
  window.addEventListener('afterprint', () => { /* mantém a prévia aberta */ });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
  iniciar();
})();
