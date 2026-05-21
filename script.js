/* app.js
  Demo de contenido dinámico (vanilla JS)
  Funcionalidades:
  - cargar datos locales (data.json)
  - cargar datos remotos (jsonplaceholder)
  - buscar, ordenar, paginar
  - marcar favoritos (persisten en localStorage)
  - event delegation y render con template literals
*/

const listEl = document.getElementById('list');
const loadLocalBtn = document.getElementById('loadLocal');
const loadRemoteBtn = document.getElementById('loadRemote');
const searchInput = document.getElementById('search');
const sortSelect = document.getElementById('sort');
const clearFavBtn = document.getElementById('clearFav');
const prevBtn = document.getElementById('prev');
const nextBtn = document.getElementById('next');
const pageInfo = document.getElementById('pageInfo');

// Estado
let items = [];           // datos cargados
let filtered = [];        // datos después de búsqueda/orden
let favorites = new Set(); // ids favoritos
let currentPage = 1;
const PAGE_SIZE = 4;

// Cargar favoritos desde localStorage
function loadFavorites(){
  try{
    const raw = localStorage.getItem('fav_demo');
    if(raw){ JSON.parse(raw).forEach(id => favorites.add(id)); }
  }catch(e){ console.warn('No se pudo leer favoritos:', e); }
}
function saveFavorites(){
  try{ localStorage.setItem('fav_demo', JSON.stringify([...favorites])); }catch(e){ console.warn(e); }
}

// Render templates
function cardTemplate(item){
  const isFav = favorites.has(item.id);
  return `
    <article class="card" data-id="${item.id}">
      <div class="title">${escapeHtml(item.title)}</div>
      <div class="meta">ID: ${item.id}</div>
      <p>${escapeHtml(item.desc || item.body || '')}</p>
      <div class="actions">
        <button class="btn-ghost btn-edit" aria-label="Editar">Editar</button>
        <button class="btn-ghost btn-del" aria-label="Eliminar">Eliminar</button>
        <button class="btn-ghost fav ${isFav? 'active' : ''}" aria-pressed="${isFav}">${isFav? '♥ Favorito' : '♡ Favorito'}</button>
      </div>
    </article>
  `;
}

function renderAll(data){
  if(!data || data.length === 0){
    listEl.innerHTML = '<div class="card">No hay elementos para mostrar.</div>';
    pageInfo.textContent = '';
    return;
  }
  // Paginación simple
  const total = Math.ceil(data.length / PAGE_SIZE);
  currentPage = Math.max(1, Math.min(currentPage, total));
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageItems = data.slice(start, start + PAGE_SIZE);

  listEl.innerHTML = pageItems.map(cardTemplate).join('');
  pageInfo.textContent = `Página ${currentPage} de ${total} — ${data.length} items`;
  prevBtn.disabled = currentPage === 1;
  nextBtn.disabled = currentPage === total;
}

// Utilidades
function escapeHtml(str = ''){
  return String(str)
    .replaceAll('&','&amp;')
    .replaceAll('<','&lt;')
    .replaceAll('>','&gt;')
    .replaceAll('"','&quot;');
}

// Filtros y orden
function applyFilters(){
  const q = searchInput.value.trim().toLowerCase();
  filtered = items.filter(i => i.title.toLowerCase().includes(q) || (i.desc || '').toLowerCase().includes(q) || (i.body || '').toLowerCase().includes(q));
  const ord = sortSelect.value;
  if(ord === 'asc') filtered.sort((a,b) => a.title.localeCompare(b.title));
  else if(ord === 'desc') filtered.sort((a,b)=> b.title.localeCompare(a.title));
  // reset paginación al filtrar/ordenar
  currentPage = 1;
  renderAll(filtered);
}

// Cargar datos locales (data.json)
async function loadLocal(){
  try{
    const res = await fetch('data.json');
    if(!res.ok) throw new Error('No se pudo cargar data.json');
    const data = await res.json();
    items = data.map(d => ({ id: d.id, title: d.title, desc: d.desc }));
    applyFilters();
  }catch(err){
    listEl.innerHTML = `<div class="card">Error: ${err.message}</div>`;
  }
}

// Cargar datos remotos (jsonplaceholder)
async function loadRemote(){
  try{
    listEl.innerHTML = '<div class="card">Cargando datos remotos…</div>';
    const res = await fetch('https://jsonplaceholder.typicode.com/posts?_limit=12');
    if(!res.ok) throw new Error('Error al obtener datos remotos');
    const data = await res.json();
    items = data.map(d => ({ id: d.id, title: d.title, body: d.body }));
    applyFilters();
  }catch(err){
    listEl.innerHTML = `<div class="card">Error: ${err.message}</div>`;
  }
}

// Event listeners
loadLocalBtn.addEventListener('click', loadLocal);
loadRemoteBtn.addEventListener('click', loadRemote);
searchInput.addEventListener('input', ()=> { applyFilters(); });
sortSelect.addEventListener('change', ()=> { applyFilters(); });

prevBtn.addEventListener('click', ()=> { currentPage = Math.max(1, currentPage - 1); renderAll(filtered); });
nextBtn.addEventListener('click', ()=> { currentPage++; renderAll(filtered); });

clearFavBtn.addEventListener('click', ()=> {
  favorites.clear(); saveFavorites(); applyFilters();
  alert('Favoritos borrados (localStorage)');
});

// Event delegation para acciones dentro de cards
listEl.addEventListener('click', (e)=>{
  const card = e.target.closest('.card');
  if(!card) return;
  const id = Number(card.dataset.id);

  if(e.target.classList.contains('btn-del')){
    // eliminar del estado y re-render
    items = items.filter(i => i.id !== id);
    applyFilters();
    return;
  }
  if(e.target.classList.contains('btn-edit')){
    const titleEl = card.querySelector('.title');
    const current = titleEl.textContent;
    const nuevo = prompt('Nuevo título:', current);
    if(nuevo !== null){
      // actualizar en items
      const it = items.find(x => x.id === id);
      if(it){ it.title = nuevo; }
      applyFilters();
    }
    return;
  }
  if(e.target.classList.contains('fav')){
    if(favorites.has(id)) favorites.delete(id);
    else favorites.add(id);
    saveFavorites();
    applyFilters(); // re-render para actualizar estado del botón
    return;
  }
});

// Inicialización
loadFavorites();
pageInfo.textContent = '';
renderAll([]); // vista inicial vacía
