// Sustituye a los servicios Go: responde las mismas rutas REST con datos en localStorage.
import axios, { AxiosError, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { setAuthTokens, getAccessToken } from '@/lib/authCookies';
import { useAuthStore } from '@/store/useAuthStore';
import { mapProfileToUser } from '@/lib/mappers/auth';

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const KEY = 'allin1-db-v1';
const TOKEN = 'sesion-local';
const ago = (h: number) => new Date(Date.now() - h * 36e5).toISOString();

const cats = [
  [1, 'Mantenimiento', 'mantenimiento', '🔧'],
  [2, 'Transporte y fletes', 'transporte', '🚚'],
  [3, 'Logística y delivery', 'logistica', '📦'],
  [4, 'Artículos y tecnología', 'articulos', '💻'],
].map(([idCategoria, nombre, slug, iconoUrl]) => ({ idCategoria, nombre, slug, iconoUrl }));

function seed() {
  const person = (userId: number, firstName: string, lastName: string, habilidades: string) => ({
    userId, firstName, lastName, habilidades, email: `usuario${userId}@example.com`, rol: 'PROVEEDOR',
    ciudad: 'Temuco', region: 'Araucanía', telefono: '', bioExperiencia: `Ofrezco ${habilidades.toLowerCase()}.`,
  });
  const pub = (id: number, seller: number, cat: number, titulo: string, descripcion: string, precio: number, tipo = 'OFERTA') => ({
    idPublicacion: id, idUsuarioVendedor: seller, categoriaId: cat, titulo, descripcion, precioBase: precio,
    tipoServicio: tipo, ciudad: 'Temuco', region: 'Araucanía', fechaCreacion: ago(id * 7), imagenesUrls: [],
  });
  const order = (idOrden: number, buyer: number, seller: number, idPublicacion: number, precio: string) => ({
    idOrden, idUsuarioComprador: buyer, idUsuarioVendedor: seller, idPublicacion, precio,
    estado: 'PENDIENTE', createdAt: ago(20), updatedAt: ago(20),
  });
  return {
    users: [
      person(1, 'Camila', 'Rojas', 'Clases y soporte'),
      person(2, 'Diego', 'Fuentes', 'Gasfitería y electricidad'),
      person(3, 'Valentina', 'Soto', 'Fletes y reparto'),
    ],
    pubs: [
      pub(1, 2, 1, 'Reparación de gasfitería a domicilio', 'Filtraciones, llaves y cañerías.', 18000),
      pub(2, 3, 2, 'Flete para mudanza estudiantil', 'Camioneta con ayudante dentro de Temuco.', 25000),
      pub(3, 3, 3, 'Reparto de encargos en bicicleta', 'Entregas en el centro y campus.', 3000),
      pub(4, 2, 4, 'Notebook usado para estudiar', '8 GB de RAM y SSD de 256 GB.', 190000),
      pub(5, 2, 1, 'Busco ayuda para pintar una pieza', 'Pieza pequeña, pintura incluida.', 30000, 'DEMANDA'),
      pub(6, 1, 4, 'Soporte técnico de PC', 'Formateo, limpieza y diagnóstico.', 15000),
    ],
    orders: [order(1, 1, 3, 2, '25000'), order(2, 2, 1, 6, '15000')],
    extras: {} as Record<string, Row>,
    rooms: [{ idSala: 1, compradorId: 1, vendedorId: 2, publicacionId: 1, createdAt: ago(30), updatedAt: ago(5) }] as Row[],
    messages: [{ idMensaje: 1, salaId: 1, remitenteId: 2, destinatarioId: 1, contenido: '¡Hola! ¿Qué día te acomoda?', leido: false, createdAt: ago(5) }] as Row[],
  };
}

let memory: ReturnType<typeof seed> | null = null;
function load(): ReturnType<typeof seed> {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return (memory ??= seed());
}
function save(db: Row) {
  memory = db as ReturnType<typeof seed>;
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    throw new Error('No queda espacio en el navegador. Usa una imagen más liviana.');
  }
}
const nextId = (rows: Row[], field: string) => Math.max(0, ...rows.map((r) => r[field])) + 1;

// Reduce la foto para que quepa en localStorage.
async function shrink(file: File): Promise<string> {
  const img = await createImageBitmap(file);
  const k = Math.min(1, 900 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = img.width * k;
  c.height = img.height * k;
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.75);
}

async function route(method: string, path: string, q: Row, body: Row): Promise<unknown> {
  const db = load();
  const me = 1;
  const now = new Date().toISOString();
  const [, , area, a, b, c] = path.split('/'); // /v1/area/a/b
  const user = (id: number) => db.users.find((u) => u.userId === id);
  const withCat = (p: Row) => ({ ...p, categoria: cats.find((x) => x.idCategoria === p.categoriaId) });

  if (area === 'auth') {
    if (a === 'login') return { token: TOKEN };
    if (a === 'register') {
      Object.assign(user(me)!, { firstName: body.firstName ?? body.first_name ?? 'Usuario', lastName: body.lastName ?? body.last_name ?? '', email: body.email });
      save(db);
      return { token: TOKEN, user_id: me };
    }
    if (method === 'put') { Object.assign(user(me)!, body); save(db); return user(me); }
    return user(b ? Number(b) : me);
  }
  if (area === 'categories') return { categories: cats };
  if (area === 'publications') {
    if (method === 'post') {
      const p = {
        idPublicacion: nextId(db.pubs, 'idPublicacion'), idUsuarioVendedor: me, categoriaId: Number(body.categoria_id),
        titulo: body.titulo, descripcion: body.descripcion, precioBase: Number(body.precio_base), tipoServicio: body.tipo_servicio,
        ciudad: body.ciudad, region: body.region, fechaCreacion: now, imagenesUrls: body.imagenes_urls ?? [],
      };
      db.pubs.unshift(p);
      save(db);
      return { publication: withCat(p) };
    }
    if (a) return { publication: withCat(db.pubs.find((p) => p.idPublicacion === Number(a)) ?? fail(404, 'Publicación no encontrada')) };
    // No se aplica excludeUserId: así cada visitante ve en Explorar lo que publica.
    const list = db.pubs.filter((p) =>
      (!q.categoriaId || p.categoriaId === Number(q.categoriaId)) &&
      (!q.userId || p.idUsuarioVendedor === Number(q.userId)) &&
      (!q.tipoServicio || p.tipoServicio === q.tipoServicio) &&
      (q.minPrice === undefined || p.precioBase >= Number(q.minPrice)) &&
      (q.maxPrice === undefined || p.precioBase <= Number(q.maxPrice)));
    return { publications: list.slice(0, Number(q.limit) || 100).map(withCat), meta: { totalRecords: list.length, totalPages: 1, currentPage: 1 } };
  }
  if (area === 'media') {
    const url = await shrink(body.file);
    return { id: Date.now(), tipo: body.tipo, url, publicId: `local-${Date.now()}` };
  }
  if (area === 'orders') {
    const mine = (field: string) => {
      const orders = db.orders.filter((o: Row) => o[field] === me && (!q.estado || o.estado === q.estado));
      return { orders, meta: { totalRecords: String(orders.length), currentPage: 1, totalPages: 1, limit: 100 } };
    };
    if (a === 'mis-compras') return mine('idUsuarioComprador');
    if (a === 'mis-ventas') return mine('idUsuarioVendedor');
    if (a === 'extras') return { extras: db.extras };
    if (a === 'pending-summary') return {
      pendingSalesCount: db.orders.filter((o) => o.idUsuarioVendedor === me && o.estado === 'PENDIENTE').length,
      deliveredAwaitingBuyerCount: db.orders.filter((o) => o.idUsuarioComprador === me && o.estado !== 'COMPLETADA' && db.extras[o.idOrden]?.vendedorConfirmoEntrega).length,
    };
    if (!a) {
      const order = { idOrden: nextId(db.orders, 'idOrden'), idUsuarioComprador: me, idUsuarioVendedor: body.idUsuarioVendedor, idPublicacion: body.idPublicacion, precio: body.precio, estado: 'PENDIENTE', createdAt: now, updatedAt: now };
      db.orders.unshift(order);
      save(db);
      return { order };
    }
    const order = db.orders.find((o) => o.idOrden === Number(a)) ?? fail(404, 'Orden no encontrada');
    if (!b) { order.estado = body.nuevoEstado; order.updatedAt = now; save(db); return { order }; }
    const extra = (db.extras[a] ??= { idOrden: Number(a), notas: '', fechaAcordada: '', vendedorConfirmoEntrega: false });
    if (b === 'extras') Object.assign(extra, body);
    if (b === 'deliver') Object.assign(extra, { vendedorConfirmoEntrega: true, fechaEntregaVendedor: now });
    if (b === 'review') extra.review = { idReview: Date.now(), idOrden: order.idOrden, idPublicacion: order.idPublicacion, idUsuarioAutor: me, idUsuarioEvaluado: order.idUsuarioVendedor, createdAt: now, ...body };
    save(db);
    return { extra, review: extra.review };
  }
  if (area === 'reviews') {
    const reviews = Object.values(db.extras).map((e) => e.review).filter((r) => r?.idUsuarioEvaluado === Number(b));
    return { userId: Number(b), totalReviews: reviews.length, averageScore: reviews.reduce((s, r) => s + r.rating, 0) / (reviews.length || 1), reviews };
  }
  if (area === 'chat') {
    if (a === 'messages') {
      const mensaje = { idMensaje: nextId(db.messages, 'idMensaje'), salaId: body.salaId, remitenteId: me, destinatarioId: body.destinatarioId, contenido: body.contenido, leido: false, createdAt: now };
      db.messages.push(mensaje);
      Object.assign(db.rooms.find((r) => r.idSala === body.salaId)!, { updatedAt: now });
      save(db);
      return { mensaje };
    }
    if (!b) {
      if (method === 'post') {
        let sala = db.rooms.find((r) => r.publicacionId === body.publicacionId && r.vendedorId === body.vendedorId);
        if (!sala) {
          sala = { idSala: nextId(db.rooms, 'idSala'), compradorId: me, vendedorId: body.vendedorId, publicacionId: body.publicacionId, createdAt: now, updatedAt: now };
          db.rooms.unshift(sala);
          save(db);
        }
        return { sala };
      }
      return { salas: db.rooms.map((r) => {
        const msgs = db.messages.filter((m) => m.salaId === r.idSala);
        return { ...r, ultimoMensaje: msgs.at(-1), mensajesNoLeidos: msgs.filter((m) => m.destinatarioId === me && !m.leido).length };
      }) };
    }
    const msgs = db.messages.filter((m) => m.salaId === Number(b));
    if (c === 'read') { msgs.forEach((m) => { if (m.destinatarioId === me) m.leido = true; }); save(db); return { success: true }; }
    // Ruta: /v1/chat/rooms/:id/messages
    const from = Number(q.offset) || 0;
    return { mensajes: msgs.slice(from, from + (Number(q.limit) || 50)), total: msgs.length };
  }
  return fail(404, `Ruta no disponible: ${path}`);
}

function fail(status: number, message: string): never {
  throw Object.assign(new Error(message), { status });
}

const adapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
  const path = new URL(config.url ?? '', 'http://local').pathname;
  let body: Row = {};
  if (config.data instanceof FormData) body = Object.fromEntries(config.data);
  else if (typeof config.data === 'string') body = JSON.parse(config.data);
  const response = { status: 200, statusText: 'OK', headers: {}, config };
  try {
    const data = await route(config.method ?? 'get', path, config.params ?? {}, body);
    return { ...response, data: structuredClone(data) };
  } catch (e) {
    const { status = 500, message } = e as Row;
    throw new AxiosError(message, undefined, config, null, { ...response, status, data: { message } });
  }
};

// Debe instalarse antes de crear apiClient.
axios.defaults.adapter = adapter;

// Entra con un perfil de ejemplo en la primera visita.
export function startLocalSession() {
  if (typeof window === 'undefined') return;
  const { token, setAuth } = useAuthStore.getState();
  let first = true;
  try { first = !localStorage.getItem(KEY); } catch {}
  if (first) {
    const db = load();
    save(db);
    setAuthTokens(TOKEN);
    setAuth(mapProfileToUser(db.users[0]), TOKEN);
  } else if (token && !getAccessToken()) setAuthTokens(token);
}
