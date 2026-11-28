import config from './config.js';

const MAX_PASO = 60; // máximo de segundos por envío (igual que en las reglas)
const marcador = document.getElementById('contador');
const aviso = document.getElementById('aviso');

// Mismo formato que el original: años:días:horas:minutos:segundos
function formatear(total) {
  return [
    Math.floor(total / 31536000),
    Math.floor(total / 86400) % 365,
    Math.floor(total / 3600) % 24,
    Math.floor(total / 60) % 60,
    total % 60,
  ].join(':');
}

function mostrarAviso(texto) {
  if (!aviso) return; // en el menú solo se muestra el contador
  aviso.textContent = texto;
  aviso.hidden = !texto;
}

// Llama a sumar(n) con los segundos enteros transcurridos. Se mide el tiempo real
// porque los navegadores frenan los temporizadores de las pestañas en segundo plano.
function cadaSegundo(sumar, activo = () => true) {
  let ultimo = performance.now();
  setInterval(() => {
    const ahora = performance.now();
    if (!activo()) { ultimo = ahora; return; }
    const segundos = Math.floor((ahora - ultimo) / 1000);
    if (segundos < 1) return;
    ultimo += segundos * 1000;
    sumar(Math.min(segundos, MAX_PASO));
  }, 250);
}

async function compartido() {
  const base = 'https://www.gstatic.com/firebasejs/10.12.2';
  const { initializeApp } = await import(`${base}/firebase-app.js`);
  const { getDatabase, ref, onValue, set, increment } =
    await import(`${base}/firebase-database.js`);

  const db = getDatabase(initializeApp(config));
  const total = ref(db, 'seconds');
  let conectado = false;

  onValue(ref(db, '.info/connected'), (s) => { conectado = s.val() === true; });
  onValue(
    total,
    (s) => { marcador.textContent = formatear(s.val() ?? 0); },
    () => mostrarAviso('No se puede leer el contador.'),
  );

  // increment() suma en el servidor: las visitas simultáneas no se pisan.
  cadaSegundo(
    (n) => set(total, increment(n))
      .then(() => mostrarAviso(''))
      .catch(() => mostrarAviso('No se puede actualizar el contador.')),
    () => conectado,
  );
}

function prueba() {
  let total = 0;
  marcador.textContent = formatear(total);
  mostrarAviso('Modo de prueba: esta cuenta no se guarda ni se comparte.');
  cadaSegundo((n) => { total += n; marcador.textContent = formatear(total); });
}

if (config) {
  compartido().catch(() => mostrarAviso('No se puede conectar con el contador.'));
} else {
  prueba();
}
