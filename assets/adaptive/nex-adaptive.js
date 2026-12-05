/* Nex Adaptive v1 — layout only. Reuses original controls and Cesium input. */
(() => {
  'use strict';
  const root = document.documentElement;
  const byId = id => document.getElementById(id);
  const viewport = document.querySelector('.viewport');
  const sidebar = byId('sidebar');
  const menu = byId('menuToggle');
  const toolbar = document.querySelector('.view-top-right');
  const brand = sidebar?.querySelector('.brand');
  const views = document.querySelector('.orientation-widget');
  const quality = document.querySelector('.view-bottom-right');
  const info = document.querySelector('.model-caption');
  const panels = ['measurePanel','profilePanel','topoPanel','levelsPanel'].map(byId).filter(Boolean);
  if (!viewport || !sidebar || !menu || !toolbar || !brand || !views || !quality || !info || !panels.length) return;
  const enabled = new URLSearchParams(location.search).get('nexAdaptive') !== '0';
  if (!enabled) return;
  const compact = matchMedia('(max-width: 900px), (max-height: 540px) and (max-width: 1200px) and (any-pointer: coarse)');
  const active = () => root.dataset.nexAdaptive === 'compact';
  const visiblePanels = () => panels.filter(p => !p.hidden);
  const button = (label, cls, parent) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = label;
    if (cls) el.className = cls;
    parent.append(el);
    return el;
  };
  const backdrop = button('', 'nex-mobile-only nex-mobile-backdrop', document.body);
  backdrop.hidden = true;
  backdrop.tabIndex = -1;
  backdrop.setAttribute('aria-label','Cerrar explorador de proyectos');
  const close = button('Cerrar ×', 'nex-mobile-only nex-mobile-close', brand);
  const dock = document.createElement('nav');
  dock.className = 'nex-mobile-only nex-mobile-dock';
  dock.setAttribute('aria-label','Controles de visualización móvil');
  viewport.append(dock);
  const definitions = [['views','Vistas',views],['quality','Calidad',quality],['info','Info',info]];
  const overlayButtons = new Map();
  for (const [name,label,element] of definitions) {
    if (!element.id) element.id = 'nexAdaptive-' + name;
    const b = button(label,'',dock);
    b.setAttribute('aria-controls',element.id);
    b.setAttribute('aria-expanded','false');
    b.addEventListener('click',() => {
      if (!active()) return;
      setOverlay(root.dataset.nexOverlay === name ? '' : name);
    });
    overlayButtons.set(name,b);
  }
  const panelButton = button('Panel','',dock);
  panelButton.setAttribute('aria-controls',panels.map(p=>p.id).join(' '));
  function syncPanels() {
    const shown = visiblePanels();
    if (!shown.length) delete root.dataset.nexPanelCollapsed;
    panelButton.disabled = !shown.length;
    const expanded = shown.length > 0 && root.dataset.nexPanelCollapsed !== 'true';
    panelButton.setAttribute('aria-expanded',String(expanded));
    panelButton.textContent = expanded ? 'Ocultar panel' : 'Ver panel';
  }
  function setOverlay(name) {
    if (name) root.dataset.nexOverlay = name;
    else delete root.dataset.nexOverlay;
    for (const [key,b] of overlayButtons) b.setAttribute('aria-expanded',String(key === name));
  }
  panelButton.addEventListener('click',() => {
    if (!active() || !visiblePanels().length) return;
    setOverlay('');
    if (root.dataset.nexPanelCollapsed === 'true') delete root.dataset.nexPanelCollapsed;
    else root.dataset.nexPanelCollapsed = 'true';
    syncPanels();
  });
  // Only presentation state; module hidden attributes remain under original control.
  const panelObserver = new MutationObserver(records => {
    if (active() && records.some(r => !r.target.hidden)) {
      delete root.dataset.nexPanelCollapsed;
      setOverlay('');
    }
    syncPanels();
  });
  for (const panel of panels) panelObserver.observe(panel,{attributes:true,attributeFilter:['hidden']});
  toolbar.addEventListener('click',event => {
    if (!active()) return;
    const b = event.target.closest('button');
    if (!b || b.disabled) return;
    setOverlay('');
    delete root.dataset.nexPanelCollapsed;
    syncPanels();
  });
  function syncSidebar() {
    if (!active()) {
      backdrop.hidden = true;
      menu.removeAttribute('aria-expanded');
      return;
    }
    const open = sidebar.classList.contains('open');
    backdrop.hidden = !open;
    menu.setAttribute('aria-expanded',String(open));
  }
  function closeSidebar() {
    if (!active()) return;
    sidebar.classList.remove('open');
    syncSidebar();
    menu.focus({preventScroll:true});
  }
  backdrop.addEventListener('click',closeSidebar);
  close.addEventListener('click',closeSidebar);
  const sidebarObserver = new MutationObserver(syncSidebar);
  sidebarObserver.observe(sidebar,{attributes:true,attributeFilter:['class']});
  // Opening and selecting models continue to use the original app.js listeners.
  menu.setAttribute('aria-controls','sidebar');
  function applyLayout() {
    if (compact.matches) {
      root.dataset.nexAdaptive = 'compact';
      syncPanels();
      syncSidebar();
    } else {
      delete root.dataset.nexAdaptive;
      delete root.dataset.nexPanelCollapsed;
      setOverlay('');
      syncSidebar();
    }
  }
  if (compact.addEventListener) compact.addEventListener('change',applyLayout);
  else compact.addListener(applyLayout);
  applyLayout();
})();
