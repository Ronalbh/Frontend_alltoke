import { useEffect, useState } from 'react';
import { API, DB, IGV, round2 } from '../api/api';
import { useAuth } from '../auth';
import { Modal, PageHead, useToast } from '../components/ui';
import { useRefresh } from '../hooks';
import { money } from '../utils';

const METODOS = ['EFECTIVO', 'TARJETA', 'YAPE', 'PLIN', 'TRANSFERENCIA'];

export default function POS() {
  const { user } = useAuth();
  const toast = useToast();
  const [, refresh] = useRefresh();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(0);
  const [cart, setCart] = useState([]); // [{p, cantidad}]
  const [clienteId, setClienteId] = useState('');
  const [tipo, setTipo] = useState('BOLETA');
  const [metodo, setMetodo] = useState('EFECTIVO');
  const [ref, setRef] = useState('');
  const [recibido, setRecibido] = useState('');
  const [opening, setOpening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [turnoActivo, setTurnoActivo] = useState(() => API.turnoAbierto(user.id));

  useEffect(() => {
    let active = true;
    Promise.all([
      API.turnoAbiertoActual().catch(() => null),
      API.list('productos').catch(() => {}),
      API.list('categorias').catch(() => {}),
      API.list('clientes').catch(() => {}),
      API.list('cajas').catch(() => {}),
    ]).then(([t]) => {
      if (!active) return;
      setTurnoActivo(t || API.turnoAbierto(user.id));
      refresh();
    });
    return () => { active = false; };
  }, [user.id]);

  const turno = turnoActivo || API.turnoAbierto(user.id);

  if (!turno) {
    return (
      <>
        <PageHead title="Punto de venta" />
        <div className="alert">
          <b>No tienes un turno de caja abierto.</b> Abre uno para empezar a vender.{' '}
          <button className="btn p sm" onClick={() => setOpening(true)}>Abrir turno</button>
        </div>
        {opening && (
          <Modal
            title="Abrir turno de caja"
            onClose={() => setOpening(false)}
            submit="Abrir turno"
            onSubmit={async (fd) => {
              const t = await API.abrirTurno({
                caja_id: Number(fd.get('caja')),
                monto_inicial: Number(fd.get('monto')),
              });
              setTurnoActivo(t);
              toast('Turno abierto');
              refresh();
            }}
          >
            <div className="form">
              <div>
                <label>Caja</label>
                <select name="caja" required>
                  {DB.cajas.filter((c) => c.activo).map((c) => (
                    <option key={c.id} value={c.id}>{c.codigo} · {c.nombre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label>Fondo inicial (S/)</label>
                <input name="monto" type="number" step="0.01" min="0" defaultValue="200" required />
              </div>
            </div>
          </Modal>
        )}
      </>
    );
  }

  const productos = DB.productos.filter(
    (p) =>
      p.activo &&
      (!cat || p.categoria_id === cat) &&
      (!q ||
        p.nombre.toLowerCase().includes(q.toLowerCase()) ||
        p.codigo_barras.includes(q) ||
        p.sku?.toLowerCase().includes(q.toLowerCase()))
  );

  const add = (p) => {
    const line = cart.find((l) => l.p.id === p.id);
    if ((line?.cantidad || 0) + 1 > p.stock_actual) return toast(`Stock máximo: ${p.stock_actual}`, 'err');
    setCart(line ? cart.map((l) => (l === line ? { ...l, cantidad: l.cantidad + 1 } : l)) : [...cart, { p, cantidad: 1 }]);
  };

  const change = (id, d) =>
    setCart(
      cart
        .map((l) => (l.p.id === id ? { ...l, cantidad: l.cantidad + d } : l))
        .filter((l) => l.cantidad > 0 && l.cantidad <= l.p.stock_actual)
    );

  const scan = async (e) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const code = q.trim();
    if (!code) return;
    try {
      const p = await API.productoPorCodigo(code);
      if (p) {
        add(p);
        setQ('');
      }
    } catch {
      const local = DB.productos.find((x) => x.activo && x.codigo_barras === code);
      if (local) {
        add(local);
        setQ('');
      } else {
        toast('Código no encontrado', 'err');
      }
    }
  };

  const total = round2(cart.reduce((s, l) => s + l.cantidad * Number(l.p.precio_venta), 0));
  const subtotal = round2(total / (1 + IGV));
  const recib = metodo === 'EFECTIVO' ? Number(recibido || 0) : total;
  const vuelto = Math.max(0, round2(recib - total));

  const cobrar = async () => {
    const cli = DB.clientes.find((c) => c.id === Number(clienteId));
    if (tipo === 'FACTURA' && (!cli || !cli.numero_documento)) {
      return toast('La factura requiere un cliente con RUC', 'err');
    }
    setBusy(true);
    try {
      const v = await API.crearVenta({
        cliente_id: clienteId ? Number(clienteId) : null,
        tipo_comprobante: tipo,
        metodo_pago: metodo,
        referencia_pago: ref || null,
        monto_recibido: recib,
        items: cart.map((l) => ({ producto_id: l.p.id, cantidad: l.cantidad })),
      });
      toast(`Venta ${v.serie}-${v.numero_correlativo} registrada · vuelto ${money(v.vuelto)}`);
      setCart([]);
      setRecibido('');
      setRef('');
      setClienteId('');
      refresh();
    } catch (e) {
      toast(e.message, 'err');
    }
    setBusy(false);
  };

  return (
    <>
      <PageHead
        title="Punto de venta"
        sub={`${DB.cajas.find((c) => c.id === turno.caja_id)?.codigo || `Caja #${turno.caja_id}`} · ${turno.codigo_turno}`}
      />
      <div className="pos">
        <div>
          <input
            placeholder="🔍 Buscar producto o escanear código de barras + Enter"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={scan}
            autoFocus
          />
          <div className="cats">
            <button className={`chip ${!cat ? 'on' : ''}`} onClick={() => setCat(0)}>Todas</button>
            {DB.categorias.filter((c) => c.activo).map((c) => (
              <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)}>
                {c.nombre}
              </button>
            ))}
          </div>
          <div className="prods">
            {productos.map((p) => (
              <button key={p.id} className="prod" disabled={p.stock_actual <= 0} onClick={() => add(p)}>
                <b>{p.nombre}</b>
                <div className="st">{p.marca} · stock {p.stock_actual}</div>
                <div className="pr">{money(p.precio_venta)}</div>
              </button>
            ))}
          </div>
        </div>

        <div className="card cart">
          <h3>🧾 Venta actual</h3>
          {!cart.length && <div className="empty">Agrega productos</div>}
          {cart.map((l) => (
            <div className="line" key={l.p.id}>
              <div>
                {l.p.nombre}
                <div className="muted">{money(l.p.precio_venta)} c/u</div>
              </div>
              <div className="qty">
                <button onClick={() => change(l.p.id, -1)}>−</button>
                <b>{l.cantidad}</b>
                <button onClick={() => add(l.p)}>+</button>
              </div>
              <b>{money(l.cantidad * Number(l.p.precio_venta))}</b>
            </div>
          ))}
          <div style={{ margin: '12px 0' }}>
            <div className="tot"><span>Subtotal</span><span>{money(subtotal)}</span></div>
            <div className="tot"><span>IGV (18%)</span><span>{money(total - subtotal)}</span></div>
            <div className="tot big"><span>Total</span><span>{money(total)}</span></div>
          </div>
          <div className="form">
            <div>
              <label>Comprobante</label>
              <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
                {['TICKET', 'BOLETA', 'FACTURA'].map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label>Método de pago</label>
              <select value={metodo} onChange={(e) => setMetodo(e.target.value)}>
                {METODOS.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="full">
              <label>Cliente</label>
              <select value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
                <option value="">Venta anónima</option>
                {DB.clientes.filter((c) => c.activo).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre_completo}{c.numero_documento ? ` (${c.numero_documento})` : ''}
                  </option>
                ))}
              </select>
            </div>
            {metodo === 'EFECTIVO' ? (
              <div className="full">
                <label>Monto recibido</label>
                <input type="number" step="0.01" value={recibido} onChange={(e) => setRecibido(e.target.value)} />
                <div className="tot"><span>Vuelto</span><b>{money(vuelto)}</b></div>
              </div>
            ) : (
              <div className="full">
                <label>Referencia de pago</label>
                <input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="N° de operación" />
              </div>
            )}
          </div>
          <button
            className="btn p"
            style={{ width: '100%', marginTop: 12, padding: 12 }}
            disabled={!cart.length || busy || recib < total}
            onClick={cobrar}
          >
            {busy ? 'Procesando…' : `Cobrar ${money(total)}`}
          </button>
          {!!cart.length && (
            <button className="btn" style={{ width: '100%', marginTop: 6 }} onClick={() => setCart([])}>
              Vaciar
            </button>
          )}
        </div>
      </div>
    </>
  );
}
