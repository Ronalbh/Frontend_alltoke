/* Datos simulados que replican los seeds de db_altoke.sql.
   Cuando existan las APIs reales, este archivo se puede borrar. */
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();

export const MOCK_DB = {
  roles: [
    { id: 1, codigo: 'ADMIN', nombre: 'Administrador', activo: true },
    { id: 2, codigo: 'SUPERVISOR', nombre: 'Supervisor de Tienda', activo: true },
    { id: 3, codigo: 'CAJERO', nombre: 'Cajero POS', activo: true },
    { id: 4, codigo: 'ALMACENERO', nombre: 'Encargado de Almacén', activo: true },
  ],
  usuarios: [
    { id: 1, rol_id: 1, username: 'admin.altoke', email: 'admin@altoke.pe', nombre_completo: 'Ronaldo Paredes Quispe', dni: '71234567', telefono: '987654321', activo: true, ultimo_acceso_at: ago(1) },
    { id: 2, rol_id: 2, username: 'sup.lucia', email: 'lucia.torres@altoke.pe', nombre_completo: 'Lucía Torres Vargas', dni: '72345678', telefono: '987111222', activo: true, ultimo_acceso_at: ago(3) },
    { id: 3, rol_id: 3, username: 'cajero1', email: 'mateo.silva@altoke.pe', nombre_completo: 'Mateo Silva Huamán', dni: '73456789', telefono: '986333444', activo: true, ultimo_acceso_at: ago(4) },
    { id: 4, rol_id: 4, username: 'almacen1', email: 'diego.rojas@altoke.pe', nombre_completo: 'Diego Rojas Mendoza', dni: '74567890', telefono: '985555666', activo: true, ultimo_acceso_at: ago(6) },
  ],
  categorias: [
    { id: 1, nombre: 'Bebidas Frías', descripcion: 'Gaseosas, aguas, rehidratantes y jugos refrigerados.', activo: true },
    { id: 2, nombre: 'Snacks y Confitería', descripcion: 'Papas fritas, galletas, chocolates y piqueos.', activo: true },
    { id: 3, nombre: 'Lácteos y Panadería', descripcion: 'Leches, yogures, panes de molde y embolsados.', activo: true },
    { id: 4, nombre: 'Abarrotes', descripcion: 'Productos básicos de despensa y consumo diario.', activo: true },
    { id: 5, nombre: 'Cuidado Personal y Limpieza', descripcion: 'Detergentes, papel higiénico y artículos de aseo.', activo: true },
    { id: 6, nombre: 'Bebidas Alcohólicas', descripcion: 'Cervezas y bebidas listas para tomar (venta +18).', activo: true },
  ],
  productos: [
    { id: 1, categoria_id: 1, codigo_barras: '7750182001011', sku: 'BEB-001', nombre: 'Inca Kola Original 500 ml', marca: 'Inca Kola', unidad_medida: 'BOTELLA', precio_compra: 2.36, precio_venta: 3.5, stock_actual: 42, stock_minimo: 15, afecto_igv: true, activo: true },
    { id: 2, categoria_id: 1, codigo_barras: '7750182001028', sku: 'BEB-002', nombre: 'Agua San Luis Sin Gas 625 ml', marca: 'San Luis', unidad_medida: 'BOTELLA', precio_compra: 1.18, precio_venta: 2.0, stock_actual: 42, stock_minimo: 20, afecto_igv: true, activo: true },
    { id: 3, categoria_id: 1, codigo_barras: '7750182001035', sku: 'BEB-003', nombre: 'Powerade Mora Azul 500 ml', marca: 'Powerade', unidad_medida: 'BOTELLA', precio_compra: 2.95, precio_venta: 4.5, stock_actual: 8, stock_minimo: 12, afecto_igv: true, activo: true },
    { id: 4, categoria_id: 2, codigo_barras: '7750243002014', sku: 'SNK-001', nombre: 'Papas Lays Clásicas 160 g', marca: 'Lays', unidad_medida: 'BOLSA', precio_compra: 4.72, precio_venta: 6.5, stock_actual: 29, stock_minimo: 10, afecto_igv: true, activo: true },
    { id: 5, categoria_id: 2, codigo_barras: '7750243002021', sku: 'SNK-002', nombre: 'Doritos Queso Atrevido 150 g', marca: 'Doritos', unidad_medida: 'BOLSA', precio_compra: 5.31, precio_venta: 7.0, stock_actual: 19, stock_minimo: 10, afecto_igv: true, activo: true },
    { id: 6, categoria_id: 2, codigo_barras: '7750670003019', sku: 'SNK-003', nombre: 'Galleta Casino Menta x6', marca: 'Victoria', unidad_medida: 'PAQUETE', precio_compra: 1.18, precio_venta: 2.0, stock_actual: 5, stock_minimo: 15, afecto_igv: true, activo: true },
    { id: 7, categoria_id: 3, codigo_barras: '7750885004012', sku: 'LAC-001', nombre: 'Leche Evaporada Gloria 400 g', marca: 'Gloria', unidad_medida: 'LATA', precio_compra: 3.6, precio_venta: 4.8, stock_actual: 30, stock_minimo: 12, afecto_igv: true, activo: true },
    { id: 8, categoria_id: 3, codigo_barras: '7750106004025', sku: 'LAC-002', nombre: 'Pan de Molde Bimbo 480 g', marca: 'Bimbo', unidad_medida: 'PAQUETE', precio_compra: 6.2, precio_venta: 8.5, stock_actual: 4, stock_minimo: 8, afecto_igv: true, activo: true },
    { id: 9, categoria_id: 4, codigo_barras: '7751271005018', sku: 'ABA-001', nombre: 'Arroz Extra Costeño 750 g', marca: 'Costeño', unidad_medida: 'BOLSA', precio_compra: 3.8, precio_venta: 5.0, stock_actual: 25, stock_minimo: 10, afecto_igv: true, activo: true },
    { id: 10, categoria_id: 5, codigo_barras: '7750102006014', sku: 'LIM-001', nombre: 'Detergente Bolívar Floral 450 g', marca: 'Bolívar', unidad_medida: 'BOLSA', precio_compra: 5.9, precio_venta: 8.0, stock_actual: 14, stock_minimo: 6, afecto_igv: true, activo: true },
    { id: 11, categoria_id: 5, codigo_barras: '7750102006021', sku: 'LIM-002', nombre: 'Papel Higiénico Suave x4', marca: 'Suave', unidad_medida: 'PAQUETE', precio_compra: 4.5, precio_venta: 6.5, stock_actual: 3, stock_minimo: 10, afecto_igv: true, activo: true },
    { id: 12, categoria_id: 6, codigo_barras: '7750241007016', sku: 'LIC-001', nombre: 'Cerveza Pilsen Callao Lata 355 ml', marca: 'Pilsen Callao', unidad_medida: 'LATA', precio_compra: 3.54, precio_venta: 5.5, stock_actual: 36, stock_minimo: 12, afecto_igv: true, activo: true },
  ],
  proveedores: [
    { id: 1, ruc: '20101024645', razon_social: 'Corporación Lindley S.A.', nombre_comercial: 'Arca Continental Lindley', contacto_nombre: 'Andrea Castillo', telefono: '01-3194000', email: 'pedidos@lindley.pe', direccion: 'Av. Javier Prado Este 6210, La Molina', activo: true },
    { id: 2, ruc: '20504218832', razon_social: 'PepsiCo Alimentos Perú S.R.L.', nombre_comercial: 'Frito Lay Perú', contacto_nombre: 'Jorge Benítez', telefono: '01-4118000', email: 'ventas.peru@pepsico.com', direccion: 'Av. El Derby 250, Surco', activo: true },
    { id: 3, ruc: '20100055237', razon_social: 'Alicorp S.A.A.', nombre_comercial: 'Alicorp Distribución', contacto_nombre: 'Valeria Gómez', telefono: '01-3150800', email: 'atencion.bodegas@alicorp.com.pe', direccion: 'Av. Argentina 4793, Callao', activo: true },
  ],
  compras: [
    { id: 1, proveedor_id: 1, usuario_id: 4, tipo_comprobante: 'FACTURA', serie: 'F001', numero_comprobante: '00012450', fecha_compra: ago(48), subtotal: 204, igv: 36.72, total: 240.72, estado: 'RECIBIDA', observaciones: 'Reposición semanal de bebidas frías.',
      detalle: [{ producto_id: 1, cantidad: 48, costo_unitario: 2 }, { producto_id: 2, cantidad: 48, costo_unitario: 1 }, { producto_id: 3, cantidad: 24, costo_unitario: 2.5 }] },
    { id: 2, proveedor_id: 2, usuario_id: 4, tipo_comprobante: 'FACTURA', serie: 'F002', numero_comprobante: '00008912', fecha_compra: ago(27), subtotal: 210, igv: 37.8, total: 247.8, estado: 'RECIBIDA', observaciones: 'Reposición de snacks.',
      detalle: [{ producto_id: 4, cantidad: 30, costo_unitario: 4 }, { producto_id: 5, cantidad: 20, costo_unitario: 4.5 }] },
    { id: 3, proveedor_id: 3, usuario_id: 2, tipo_comprobante: 'FACTURA', serie: 'F005', numero_comprobante: '00045120', fecha_compra: ago(2), subtotal: 115, igv: 20.7, total: 135.7, estado: 'PENDIENTE', observaciones: 'Pendiente de entrega.',
      detalle: [{ producto_id: 6, cantidad: 40, costo_unitario: 1 }, { producto_id: 10, cantidad: 15, costo_unitario: 5 }] },
  ],
  clientes: [
    { id: 1, tipo_cliente: 'OCASIONAL', tipo_documento: 'SIN_DOC', numero_documento: null, nombre_completo: 'Cliente Ocasional - Público General', telefono: '', email: '', direccion: '', puntos_fidelidad: 0, activo: true },
    { id: 2, tipo_cliente: 'REGISTRADO', tipo_documento: 'DNI', numero_documento: '45891234', nombre_completo: 'María Fernanda Quispe Chávez', telefono: '991223344', email: 'mquispe@gmail.com', direccion: 'Jr. Los Jazmines 340, Lince', puntos_fidelidad: 145, activo: true },
    { id: 3, tipo_cliente: 'REGISTRADO', tipo_documento: 'DNI', numero_documento: '47112233', nombre_completo: 'Carlos Alberto Mendoza Ríos', telefono: '994556677', email: 'cmendoza@outlook.com', direccion: 'Av. Arequipa 1820, Lince', puntos_fidelidad: 60, activo: true },
    { id: 4, tipo_cliente: 'REGISTRADO', tipo_documento: 'RUC', numero_documento: '20601234567', nombre_completo: 'Bodega & Servicios El Sol S.A.C.', telefono: '01-4229090', email: 'facturacion@elsol.pe', direccion: 'Av. Petit Thouars 2410, Lince', puntos_fidelidad: 320, activo: true },
  ],
  cajas: [
    { id: 1, codigo: 'CAJA-01', nombre: 'Caja Principal 01', ubicacion: 'Ingreso principal - Mostrador derecho', activo: true },
    { id: 2, codigo: 'CAJA-02', nombre: 'Caja Express 02', ubicacion: 'Pasillo central - Atención rápida', activo: true },
  ],
  turnos_caja: [
    { id: 1, codigo_turno: 'TURNO-0001-CERRADO', caja_id: 1, usuario_id: 3, fecha_apertura: ago(24), fecha_cierre: ago(16), monto_inicial: 200, total_ventas_efectivo: 13.5, total_ventas_digital: 29, monto_esperado_cierre: 213.5, monto_real_cierre: 213.5, diferencia: 0, estado: 'CERRADO', observaciones: 'Arqueo cuadrado.' },
    { id: 2, codigo_turno: 'TURNO-0002-ABIERTO', caja_id: 1, usuario_id: 3, fecha_apertura: ago(4), fecha_cierre: null, monto_inicial: 250, total_ventas_efectivo: 0, total_ventas_digital: 39.4, monto_esperado_cierre: null, monto_real_cierre: null, diferencia: null, estado: 'ABIERTO', observaciones: 'Turno actual.' },
  ],
  ventas: [
    { id: 1, turno_caja_id: 1, usuario_id: 3, cliente_id: 1, tipo_comprobante: 'BOLETA', serie: 'B001', numero_correlativo: '00000001', fecha_venta: ago(20), metodo_pago: 'EFECTIVO', tasa_igv: 0.18, subtotal: 11.44, igv: 2.06, descuento: 0, total: 13.5, monto_recibido: 20, vuelto: 6.5, estado: 'COMPLETADA',
      detalle: [{ producto_id: 1, cantidad: 2, precio_unitario: 3.5 }, { producto_id: 4, cantidad: 1, precio_unitario: 6.5 }] },
    { id: 2, turno_caja_id: 1, usuario_id: 3, cliente_id: 2, tipo_comprobante: 'BOLETA', serie: 'B001', numero_correlativo: '00000002', fecha_venta: ago(19), metodo_pago: 'YAPE', referencia_pago: 'YAPE-8941203', tasa_igv: 0.18, subtotal: 24.57, igv: 4.43, descuento: 0, total: 29, monto_recibido: 29, vuelto: 0, estado: 'COMPLETADA',
      detalle: [{ producto_id: 12, cantidad: 4, precio_unitario: 5.5 }, { producto_id: 5, cantidad: 1, precio_unitario: 7 }] },
    { id: 3, turno_caja_id: 2, usuario_id: 3, cliente_id: 4, tipo_comprobante: 'FACTURA', serie: 'F001', numero_correlativo: '00000001', fecha_venta: ago(3), metodo_pago: 'TARJETA', referencia_pago: 'POS-VISA-441092', tasa_igv: 0.18, subtotal: 22.37, igv: 4.03, descuento: 0, total: 26.4, monto_recibido: 26.4, vuelto: 0, estado: 'COMPLETADA',
      detalle: [{ producto_id: 2, cantidad: 6, precio_unitario: 2 }, { producto_id: 7, cantidad: 3, precio_unitario: 4.8 }] },
    { id: 4, turno_caja_id: 2, usuario_id: 3, cliente_id: null, tipo_comprobante: 'TICKET', serie: 'T001', numero_correlativo: '00000001', fecha_venta: ago(1), metodo_pago: 'PLIN', referencia_pago: 'PLIN-551029', tasa_igv: 0.18, subtotal: 11.02, igv: 1.98, descuento: 0, total: 13, monto_recibido: 13, vuelto: 0, estado: 'COMPLETADA',
      detalle: [{ producto_id: 3, cantidad: 2, precio_unitario: 4.5 }, { producto_id: 6, cantidad: 2, precio_unitario: 2 }] },
    { id: 5, turno_caja_id: 2, usuario_id: 3, cliente_id: 3, tipo_comprobante: 'BOLETA', serie: 'B001', numero_correlativo: '00000003', fecha_venta: ago(0.5), metodo_pago: 'EFECTIVO', tasa_igv: 0.18, subtotal: 6.78, igv: 1.22, descuento: 0, total: 8, monto_recibido: 0, vuelto: 0, estado: 'ANULADA',
      detalle: [{ producto_id: 10, cantidad: 1, precio_unitario: 8 }] },
  ],
  movimientos_inventario: [
    { id: 1, producto_id: 1, usuario_id: 4, tipo_movimiento: 'ENTRADA_COMPRA', cantidad: 48, stock_anterior: 0, stock_nuevo: 48, motivo: 'Ingreso por compra F001-00012450', fecha_movimiento: ago(48) },
    { id: 2, producto_id: 1, usuario_id: 3, tipo_movimiento: 'SALIDA_VENTA', cantidad: 2, stock_anterior: 48, stock_nuevo: 46, motivo: 'Salida por venta B001-00000001', fecha_movimiento: ago(20) },
    { id: 3, producto_id: 1, usuario_id: 2, tipo_movimiento: 'MERMA', cantidad: 4, stock_anterior: 46, stock_nuevo: 42, motivo: 'Envases dañados en exhibidora refrigerada.', fecha_movimiento: ago(12) },
    { id: 4, producto_id: 3, usuario_id: 4, tipo_movimiento: 'DEVOLUCION_PROVEEDOR', cantidad: 14, stock_anterior: 22, stock_nuevo: 8, motivo: 'Devolución a Lindley por tapas defectuosas.', fecha_movimiento: ago(0.75) },
  ],
};
