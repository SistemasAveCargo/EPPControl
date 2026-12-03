import { useEffect, useState, useMemo } from "react";
import { fetchAllData, postAction } from "./services/api";
import {
  ShieldCheck,
  Package,
  ArrowUpRight,
  ArrowDownLeft,
  History,
  Users,
  AlertTriangle,
  Search,
  RefreshCw,
  CheckCircle2,
  Pencil,
  Trash2,
  Plus,
  Minus,
  X,
  UserCheck,
  UserX,
  ShoppingBag,
  Menu
} from "lucide-react";

export default function App() {
  const [data, setData] = useState({ empleados: [], inventario: [], entregas: [], ingresos: [] });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [tab, setTab] = useState("inventario"); // inventario | entrega | ingreso | historial | empleados
  const [menuMovilAbierto, setMenuMovilAbierto] = useState(false);
  const [toast, setToast] = useState("");

  // Filtros Inventario
  const [filtroCat, setFiltroCat] = useState("Todas");
  const [filtroTalle, setFiltroTalle] = useState("Todos");
  const [filtroEstado, setFiltroEstado] = useState("Todos");
  const [busqueda, setBusqueda] = useState("");

  // Filtros Historial
  const [subTabHistorial, setSubTabHistorial] = useState("entregas");
  const [filtroHistorial, setFiltroHistorial] = useState("");

  // Filtros Empleados
  const [busquedaEmp, setBusquedaEmp] = useState("");
  const [verInactivos, setVerInactivos] = useState(false);

  // Formulario Entrega Múltiple + Filtro Trabajador + Filtro Ítems
  const [empId, setEmpId] = useState("");
  const [entEmpBusq, setEntEmpBusq] = useState("");
  const [carritoEntrega, setCarritoEntrega] = useState([]); // [{ id_item, cantidad }]
  const [entCatFiltro, setEntCatFiltro] = useState("Todas");
  const [entBusqFiltro, setEntBusqFiltro] = useState("");
  const [motivo, setMotivo] = useState("Reposición por desgaste");
  const [obs, setObs] = useState("");

  // Formulario Ingreso + Filtros rápidos de ítem
  const [ingItemId, setIngItemId] = useState("");
  const [ingCatFiltro, setIngCatFiltro] = useState("Todas");
  const [ingBusqFiltro, setIngBusqFiltro] = useState("");
  const [ingCantidad, setIngCantidad] = useState(10);
  const [remito, setRemito] = useState("");

  // Modales CRUD
  const [modalEmpleado, setModalEmpleado] = useState(null);
  const [modalEntrega, setModalEntrega] = useState(null);
  const [modalItem, setModalItem] = useState(null);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const res = await fetchAllData();
      setData(res);
    } catch (err) {
      mostrarMensaje("Error de conexión: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const mostrarMensaje = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  const cambiarTab = (nuevoTab) => {
    setTab(nuevoTab);
    setMenuMovilAbierto(false);
  };

  // KPIs y listas dinámicas
  const alertasCount = useMemo(
    () => data.inventario.filter((i) => i.estado_stock !== "OK").length,
    [data.inventario]
  );

  const navItems = useMemo(
    () => [
      { id: "inventario", label: "Stock y Alertas", icon: Package, badge: alertasCount },
      {
        id: "entrega",
        label: "Registrar Entrega",
        icon: ArrowUpRight,
        badge: carritoEntrega.reduce((acc, c) => acc + c.cantidad, 0)
      },
      { id: "ingreso", label: "Ingresar Stock", icon: ArrowDownLeft },
      { id: "historial", label: "Historial", icon: History },
      { id: "empleados", label: "Trabajadores", icon: Users }
    ],
    [alertasCount, carritoEntrega]
  );

  const categorias = useMemo(
    () => ["Todas", ...new Set(data.inventario.map((i) => i.categoria))],
    [data.inventario]
  );

  const tallesDisponibles = useMemo(
    () => ["Todos", ...new Set(data.inventario.map((i) => String(i.talle)))],
    [data.inventario]
  );

  // Inventario filtrado (Tabla principal)
  const inventarioFiltrado = useMemo(() => {
    return data.inventario.filter((item) => {
      const matchCat = filtroCat === "Todas" || item.categoria === filtroCat;
      const matchTalle = filtroTalle === "Todos" || String(item.talle) === filtroTalle;
      const matchEstado =
        filtroEstado === "Todos"
          ? true
          : filtroEstado === "ALERTAS"
          ? item.estado_stock !== "OK"
          : item.estado_stock === filtroEstado;

      const q = busqueda.toLowerCase();
      const matchText =
        item.id_item.toLowerCase().includes(q) ||
        item.descripcion.toLowerCase().includes(q) ||
        String(item.talle).toLowerCase().includes(q);

      return matchCat && matchTalle && matchEstado && matchText;
    });
  }, [data.inventario, filtroCat, filtroTalle, filtroEstado, busqueda]);

  // Ítems filtrados para INGRESO DE STOCK
  const itemsParaIngreso = useMemo(() => {
    return data.inventario.filter((item) => {
      const matchCat = ingCatFiltro === "Todas" || item.categoria === ingCatFiltro;
      const q = ingBusqFiltro.toLowerCase();
      const matchText =
        item.id_item.toLowerCase().includes(q) ||
        item.descripcion.toLowerCase().includes(q) ||
        String(item.talle).toLowerCase().includes(q);
      return matchCat && matchText;
    });
  }, [data.inventario, ingCatFiltro, ingBusqFiltro]);

  // Ítems filtrados para REGISTRAR ENTREGA
  const itemsParaEntrega = useMemo(() => {
    return data.inventario.filter((item) => {
      const matchCat = entCatFiltro === "Todas" || item.categoria === entCatFiltro;
      const q = entBusqFiltro.toLowerCase();
      const matchText =
        item.id_item.toLowerCase().includes(q) ||
        item.descripcion.toLowerCase().includes(q) ||
        String(item.talle).toLowerCase().includes(q);
      return matchCat && matchText;
    });
  }, [data.inventario, entCatFiltro, entBusqFiltro]);

  // Trabajadores activos filtrados en Registrar Entrega
  const empleadosParaEntrega = useMemo(() => {
    const q = entEmpBusq.toLowerCase();
    return data.empleados
      .filter((e) => e.estado === "Activo")
      .filter(
        (e) =>
          e.nombre_apellido.toLowerCase().includes(q) ||
          String(e.id_empleado).toLowerCase().includes(q) ||
          e.sector.toLowerCase().includes(q)
      );
  }, [data.empleados, entEmpBusq]);

  // Empleados filtrados (Pestaña Trabajadores)
  const empleadosFiltrados = useMemo(() => {
    return data.empleados.filter((emp) => {
      const matchEstado = verInactivos ? true : emp.estado === "Activo";
      const q = busquedaEmp.toLowerCase();
      const matchText =
        String(emp.id_empleado).toLowerCase().includes(q) ||
        emp.nombre_apellido.toLowerCase().includes(q) ||
        emp.sector.toLowerCase().includes(q);
      return matchEstado && matchText;
    });
  }, [data.empleados, verInactivos, busquedaEmp]);

  // Historial filtrado
  const entregasFiltradas = useMemo(() => {
    const q = filtroHistorial.toLowerCase();
    return data.entregas.filter((ent) => {
      const emp = data.empleados.find((e) => e.id_empleado === ent.id_empleado);
      const itm = data.inventario.find((i) => i.id_item === ent.id_item);
      const nombreEmp = emp ? emp.nombre_apellido.toLowerCase() : ent.id_empleado.toLowerCase();
      const descItm = itm ? `${itm.descripcion} ${itm.talle}`.toLowerCase() : ent.id_item.toLowerCase();
      return nombreEmp.includes(q) || descItm.includes(q) || ent.motivo.toLowerCase().includes(q);
    });
  }, [data.entregas, data.empleados, data.inventario, filtroHistorial]);

  const empleadoSeleccionado = data.empleados.find((e) => e.id_empleado === empId);
  const ingItemSeleccionado = data.inventario.find((i) => i.id_item === ingItemId);

  // ==================== LÓGICA CARRITO DE ENTREGA ====================

  const agregarAlCarrito = (item) => {
    const stockDisp = Number(item.stock_actual);
    if (stockDisp <= 0) return;

    setCarritoEntrega((prev) => {
      const existente = prev.find((c) => c.id_item === item.id_item);
      if (existente) {
        if (existente.cantidad >= stockDisp) {
          mostrarMensaje(`Stock máximo alcanzado (${stockDisp}) para ${item.id_item}`);
          return prev;
        }
        return prev.map((c) =>
          c.id_item === item.id_item ? { ...c, cantidad: c.cantidad + 1 } : c
        );
      }
      return [...prev, { id_item: item.id_item, cantidad: 1 }];
    });
  };

  const cambiarCantidadCarrito = (id_item, delta) => {
    const invItem = data.inventario.find((i) => i.id_item === id_item);
    const maxStock = invItem ? Number(invItem.stock_actual) : 99;

    setCarritoEntrega((prev) =>
      prev
        .map((c) => {
          if (c.id_item !== id_item) return c;
          const nueva = c.cantidad + delta;
          if (nueva > maxStock) {
            mostrarMensaje(`Stock máximo disponible: ${maxStock}`);
            return c;
          }
          return { ...c, cantidad: nueva };
        })
        .filter((c) => c.cantidad > 0)
    );
  };

  const quitarDelCarrito = (id_item) => {
    setCarritoEntrega((prev) => prev.filter((c) => c.id_item !== id_item));
  };

  // ==================== HANDLERS CRUD ====================

  const handleGuardarItem = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const action = modalItem.modo === "crear" ? "crearItem" : "editarItem";
      await postAction(action, modalItem.data);
      mostrarMensaje(
        modalItem.modo === "crear" ? "Ítem agregado al catálogo." : "Ítem actualizado."
      );
      setModalItem(null);
      await cargarDatos();
    } catch (err) {
      mostrarMensaje(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEliminarItem = async (item) => {
    if (!window.confirm(`¿Eliminar definitivamente ${item.id_item} (${item.descripcion} Talle ${item.talle})?`)) return;
    setSubmitting(true);
    try {
      await postAction("eliminarItem", { id_item: item.id_item });
      mostrarMensaje("Ítem eliminado del inventario.");
      await cargarDatos();
    } catch (err) {
      mostrarMensaje(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEntregaMultiple = async (e) => {
    e.preventDefault();
    if (!empId) {
      mostrarMensaje("Selecciona un trabajador.");
      return;
    }
    if (carritoEntrega.length === 0) {
      mostrarMensaje("Agrega al menos una prenda a la lista de entrega.");
      return;
    }

    setSubmitting(true);
    try {
      await postAction("registrarEntregaMultiple", {
        id_empleado: empId,
        items: carritoEntrega,
        motivo,
        observaciones: obs
      });
      mostrarMensaje(`Se registraron ${carritoEntrega.length} ítem(s) entregados.`);
      setCarritoEntrega([]);
      setEntBusqFiltro("");
      setObs("");
      await cargarDatos();
      setTab("historial");
    } catch (err) {
      mostrarMensaje(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuardarEdicionEntrega = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await postAction("editarEntrega", modalEntrega);
      mostrarMensaje("Entrega actualizada y stock recalculado.");
      setModalEntrega(null);
      await cargarDatos();
    } catch (err) {
      mostrarMensaje(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEliminarEntrega = async (id_entrega) => {
    if (!window.confirm("¿Eliminar esta entrega? Las unidades volverán automáticamente al stock.")) return;
    setSubmitting(true);
    try {
      await postAction("eliminarEntrega", { id_entrega });
      mostrarMensaje("Entrega eliminada y stock restaurado.");
      await cargarDatos();
    } catch (err) {
      mostrarMensaje(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleIngreso = async (e) => {
    e.preventDefault();
    if (!ingItemId) {
      mostrarMensaje("Selecciona una prenda y talle de la lista.");
      return;
    }
    if (ingCantidad <= 0) return;

    setSubmitting(true);
    try {
      await postAction("registrarIngreso", {
        id_item: ingItemId,
        cantidad: ingCantidad,
        proveedor_remito: remito
      });
      mostrarMensaje("Stock actualizado correctamente.");
      setIngItemId("");
      setIngBusqFiltro("");
      setIngCantidad(10);
      setRemito("");
      await cargarDatos();
      setTab("inventario");
    } catch (err) {
      mostrarMensaje(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleEliminarIngreso = async (id_ingreso) => {
    if (!window.confirm("¿Eliminar este ingreso? Se descontará del stock actual.")) return;
    setSubmitting(true);
    try {
      await postAction("eliminarIngreso", { id_ingreso });
      mostrarMensaje("Ingreso eliminado.");
      await cargarDatos();
    } catch (err) {
      mostrarMensaje(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGuardarEmpleado = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const action = modalEmpleado.modo === "crear" ? "crearEmpleado" : "editarEmpleado";
      await postAction(action, modalEmpleado.data);
      mostrarMensaje(
        modalEmpleado.modo === "crear" ? "Trabajador dado de alta." : "Datos del trabajador actualizados."
      );
      setModalEmpleado(null);
      await cargarDatos();
    } catch (err) {
      mostrarMensaje(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleEstadoEmpleado = async (emp) => {
    const nuevoEstado = emp.estado === "Activo" ? "Inactivo" : "Activo";
    if (!window.confirm(`¿Cambiar estado de ${emp.nombre_apellido} a ${nuevoEstado}?`)) return;
    setSubmitting(true);
    try {
      await postAction("bajaEmpleado", { id_empleado: emp.id_empleado, estado: nuevoEstado });
      mostrarMensaje(`Trabajador marcado como ${nuevoEstado}.`);
      await cargarDatos();
    } catch (err) {
      mostrarMensaje(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#18181B] flex flex-col">
      {/* Navbar Corporativo */}
      <header className="bg-[#18181B] text-[#F8FAFC] border-b border-[#18181B] sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#064E3B] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#F8FAFC]" />
            </div>
            <div>
              <h1 className="font-bold text-base sm:text-lg tracking-tight leading-none">
                EPPControl
              </h1>
              <span className="text-[10px] sm:text-[11px] text-[#F8FAFC]/70 font-medium block mt-0.5">
                Gestión de Indumentaria y Stock
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={cargarDatos}
              disabled={loading}
              title="Sincronizar datos"
              className="flex items-center gap-2 text-xs font-semibold px-2.5 sm:px-3 py-2 rounded-md border border-[#F8FAFC]/20 hover:bg-[#F8FAFC]/10 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Sincronizar</span>
            </button>

            {/* Botón Hamburguesa (SOLO MÓVIL: md:hidden) */}
            <button
              type="button"
              onClick={() => setMenuMovilAbierto(!menuMovilAbierto)}
              aria-label="Abrir menú de navegación"
              className="md:hidden relative p-2 rounded-md border border-[#F8FAFC]/20 hover:bg-[#F8FAFC]/10 transition cursor-pointer"
            >
              {menuMovilAbierto ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              {!menuMovilAbierto && alertasCount > 0 && (
                <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-600 ring-2 ring-[#18181B]" />
              )}
            </button>
          </div>
        </div>

        {/* Menú Desplegable Móvil (SOLO MÓVIL: md:hidden) */}
        {menuMovilAbierto && (
          <nav className="md:hidden bg-[#18181B] border-t border-[#F8FAFC]/15 px-4 py-3 space-y-1.5 shadow-xl">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => cambiarTab(item.id)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-md text-xs font-semibold transition cursor-pointer ${
                    active
                      ? "bg-[#064E3B] text-[#F8FAFC]"
                      : "text-[#F8FAFC]/85 hover:bg-[#F8FAFC]/10"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold rounded ${
                        active
                          ? "bg-[#F8FAFC] text-[#18181B]"
                          : item.id === "inventario"
                          ? "bg-red-700 text-[#F8FAFC]"
                          : "bg-[#064E3B] text-[#F8FAFC]"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 bg-[#18181B] text-[#F8FAFC] px-4 py-3 rounded-lg shadow-lg border-l-4 border-[#064E3B] flex items-center gap-2 text-xs font-semibold">
          <CheckCircle2 className="w-4 h-4 text-[#064E3B] shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Navegación por pestañas (SOLO ESCRITORIO / TABLET: hidden md:block) */}
      <div className="hidden md:block bg-[#F8FAFC] border-b border-[#18181B]/15 sticky top-16 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex gap-1 py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => cambiarTab(item.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
                  active
                    ? "bg-[#064E3B] text-[#F8FAFC]"
                    : "text-[#18181B] hover:bg-[#18181B]/5"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
                {item.badge > 0 && (
                  <span
                    className={`ml-1 px-1.5 py-0.5 text-[10px] font-bold rounded ${
                      active
                        ? "bg-[#F8FAFC] text-[#18181B]"
                        : item.id === "inventario"
                        ? "bg-red-700 text-[#F8FAFC]"
                        : "bg-[#064E3B] text-[#F8FAFC]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Contenido Principal */}
      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-6 flex-1">
        {loading ? (
          <div className="py-20 text-center text-xs font-semibold text-[#18181B]/70">
            Sincronizando base de datos de EPPControl...
          </div>
        ) : (
          <>
            {/* ==================== VISTA 1: INVENTARIO ==================== */}
            {tab === "inventario" && (
              <div className="space-y-4 sm:space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  <div className="p-4 rounded-lg border border-[#18181B]/15 bg-[#F8FAFC]">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#18181B]/60">
                      Total Variantes (Prenda/Talle)
                    </p>
                    <p className="text-2xl font-bold mt-1">{data.inventario.length}</p>
                  </div>
                  <div className="p-4 rounded-lg border border-[#18181B]/15 bg-[#F8FAFC]">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#18181B]/60">
                      Unidades en Depósito
                    </p>
                    <p className="text-2xl font-bold mt-1 text-[#064E3B]">
                      {data.inventario.reduce((acc, i) => acc + Number(i.stock_actual || 0), 0)}
                    </p>
                  </div>
                  <div
                    onClick={() =>
                      setFiltroEstado(filtroEstado === "ALERTAS" ? "Todos" : "ALERTAS")
                    }
                    className={`p-4 rounded-lg border cursor-pointer transition ${
                      filtroEstado === "ALERTAS"
                        ? "bg-red-700 text-[#F8FAFC] border-red-700"
                        : "bg-[#F8FAFC] border-[#18181B]/15 hover:border-red-700"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-semibold uppercase tracking-wider opacity-80">
                        Alertas de Stock Crítico
                      </p>
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <p className="text-2xl font-bold mt-1">{alertasCount}</p>
                    <p className="text-[11px] mt-1 opacity-80">
                      {filtroEstado === "ALERTAS"
                        ? "Mostrando solo críticos (clic para ver todo)"
                        : "Clic para filtrar críticos"}
                    </p>
                  </div>
                </div>

                {/* Filtros por Categoría */}
                <div className="flex gap-1.5 flex-wrap">
                  {categorias.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setFiltroCat(cat)}
                      className={`px-3 py-1.5 rounded text-xs font-semibold border transition cursor-pointer ${
                        filtroCat === cat
                          ? "bg-[#18181B] text-[#F8FAFC] border-[#18181B]"
                          : "bg-[#F8FAFC] text-[#18181B] border-[#18181B]/20 hover:border-[#18181B]"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Barra de Filtros Secundaria */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  <div className="relative sm:col-span-2 lg:col-span-2">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#18181B]/50" />
                    <input
                      type="text"
                      placeholder="Buscar por código, prenda o talle..."
                      value={busqueda}
                      onChange={(e) => setBusqueda(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs font-medium rounded border border-[#18181B]/25 bg-[#F8FAFC] focus:outline-none focus:border-[#064E3B]"
                    />
                  </div>

                  <select
                    value={filtroTalle}
                    onChange={(e) => setFiltroTalle(e.target.value)}
                    className="px-3 py-2 text-xs font-semibold rounded border border-[#18181B]/25 bg-[#F8FAFC]"
                  >
                    <option value="Todos">Talle: Todos</option>
                    {tallesDisponibles
                      .filter((t) => t !== "Todos")
                      .map((t) => (
                        <option key={t} value={t}>
                          Talle: {t}
                        </option>
                      ))}
                  </select>

                  <select
                    value={filtroEstado}
                    onChange={(e) => setFiltroEstado(e.target.value)}
                    className="px-3 py-2 text-xs font-semibold rounded border border-[#18181B]/25 bg-[#F8FAFC]"
                  >
                    <option value="Todos">Estado: Todos</option>
                    <option value="ALERTAS">Solo Críticos (Reponer / Sin Stock)</option>
                    <option value="SIN STOCK">Sin Stock (0)</option>
                    <option value="REPONER">Reponer (Bajo Mínimo)</option>
                    <option value="OK">Stock OK</option>
                  </select>

                  <button
                    onClick={() =>
                      setModalItem({
                        modo: "crear",
                        data: {
                          id_item: "",
                          categoria: "Remera",
                          descripcion: "",
                          talle: "L",
                          stock_inicial: 0,
                          stock_minimo: 3
                        }
                      })
                    }
                    className="sm:col-span-2 lg:col-span-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-[#064E3B] text-[#F8FAFC] text-xs font-semibold hover:opacity-95 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Nuevo Ítem
                  </button>
                </div>

                {/* Tabla Inventario */}
                <div className="overflow-x-auto rounded-lg border border-[#18181B]/20">
                  <table className="w-full text-left border-collapse min-w-[640px]">
                    <thead>
                      <tr className="bg-[#18181B] text-[#F8FAFC] text-[11px] uppercase tracking-wider">
                        <th className="py-3 px-4 font-semibold">Código</th>
                        <th className="py-3 px-4 font-semibold">Prenda</th>
                        <th className="py-3 px-4 font-semibold">Talle</th>
                        <th className="py-3 px-4 font-semibold text-right">Stock Actual</th>
                        <th className="py-3 px-4 font-semibold text-right">Mínimo</th>
                        <th className="py-3 px-4 font-semibold text-center">Estado</th>
                        <th className="py-3 px-4 font-semibold text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#18181B]/10 text-xs font-medium">
                      {inventarioFiltrado.length === 0 ? (
                        <tr>
                          <td colSpan="7" className="py-8 text-center opacity-60">
                            No hay prendas que coincidan con los filtros seleccionados.
                          </td>
                        </tr>
                      ) : (
                        inventarioFiltrado.map((item) => {
                          const esCritico = item.estado_stock !== "OK";
                          return (
                            <tr
                              key={item.id_item}
                              className={
                                esCritico
                                  ? "bg-red-100 text-red-950 hover:bg-red-200/70 transition"
                                  : "hover:bg-[#18181B]/[0.03] transition"
                              }
                            >
                              <td className="py-2.5 px-4 font-bold whitespace-nowrap">{item.id_item}</td>
                              <td className="py-2.5 px-4">{item.descripcion}</td>
                              <td className="py-2.5 px-4">
                                <span
                                  className={`px-2 py-0.5 rounded border font-bold ${
                                    esCritico ? "border-red-800/40 bg-red-50" : "border-[#18181B]/25"
                                  }`}
                                >
                                  {item.talle}
                                </span>
                              </td>
                              <td className="py-2.5 px-4 text-right font-bold text-sm">
                                {item.stock_actual}
                              </td>
                              <td className="py-2.5 px-4 text-right opacity-80">
                                {item.stock_minimo}
                              </td>
                              <td className="py-2.5 px-4 text-center whitespace-nowrap">
                                {esCritico ? (
                                  <span className="inline-block px-2.5 py-0.5 rounded bg-red-700 text-[#F8FAFC] text-[10px] font-bold tracking-wide">
                                    {item.estado_stock}
                                  </span>
                                ) : (
                                  <span className="inline-block px-2.5 py-0.5 rounded bg-[#064E3B] text-[#F8FAFC] text-[10px] font-bold tracking-wide">
                                    OK
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-4 text-center whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    onClick={() =>
                                      setModalItem({ modo: "editar", data: { ...item } })
                                    }
                                    title="Editar prenda o stock mínimo"
                                    className="p-1.5 rounded hover:bg-black/10 cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleEliminarItem(item)}
                                    title="Eliminar ítem del catálogo"
                                    className="p-1.5 rounded hover:bg-black/10 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ==================== VISTA 2: REGISTRAR ENTREGA MÚLTIPLE ==================== */}
            {tab === "entrega" && (
              <form onSubmit={handleEntregaMultiple} className="space-y-4 text-xs">
                <div className="border-b border-[#18181B]/15 pb-3">
                  <h2 className="text-base font-bold">Nueva Entrega a Trabajador</h2>
                  <p className="text-[11px] opacity-70">
                    Toca una o varias prendas para agregarlas al paquete de entrega y selecciona el trabajador.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
                  {/* Columna Izquierda: Catálogo filtrable */}
                  <div className="lg:col-span-7 space-y-3 p-3.5 sm:p-4 rounded-lg border border-[#18181B]/20 bg-[#F8FAFC]">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <label className="font-bold text-xs uppercase tracking-wider">
                        1. Agregar Prendas al Paquete
                      </label>
                      <span className="text-[11px] opacity-65">
                        Clic para sumar (+1) · Mostrando {itemsParaEntrega.length}
                      </span>
                    </div>

                    {/* Botones de categoría */}
                    <div className="flex gap-1.5 flex-wrap">
                      {categorias.map((cat) => (
                        <button
                          type="button"
                          key={cat}
                          onClick={() => setEntCatFiltro(cat)}
                          className={`px-2.5 sm:px-3 py-1.5 rounded text-xs font-semibold border cursor-pointer transition ${
                            entCatFiltro === cat
                              ? "bg-[#18181B] text-[#F8FAFC] border-[#18181B]"
                              : "bg-[#F8FAFC] text-[#18181B] border-[#18181B]/20 hover:border-[#18181B]"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    {/* Buscador por texto/talle */}
                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#18181B]/50" />
                      <input
                        type="text"
                        placeholder="Filtrar por talle (ej. 42, XL) o código (ej. REM)..."
                        value={entBusqFiltro}
                        onChange={(e) => setEntBusqFiltro(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs rounded border border-[#18181B]/25 bg-[#F8FAFC] focus:outline-none focus:border-[#064E3B]"
                      />
                    </div>

                    {/* Lista seleccionable múltiple */}
                    <div className="max-h-80 sm:max-h-[480px] overflow-y-auto rounded border border-[#18181B]/20 bg-[#F8FAFC] divide-y divide-[#18181B]/10">
                      {itemsParaEntrega.length === 0 ? (
                        <p className="p-6 text-center opacity-60">Sin coincidencias.</p>
                      ) : (
                        itemsParaEntrega.map((item) => {
                          const enCarrito = carritoEntrega.find((c) => c.id_item === item.id_item);
                          const sinStock = Number(item.stock_actual) <= 0;
                          return (
                            <div
                              key={item.id_item}
                              onClick={() => !sinStock && agregarAlCarrito(item)}
                              className={`px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 transition ${
                                sinStock
                                  ? "opacity-45 cursor-not-allowed bg-red-50"
                                  : enCarrito
                                  ? "bg-[#064E3B]/10 hover:bg-[#064E3B]/15 cursor-pointer"
                                  : "hover:bg-[#18181B]/5 cursor-pointer"
                              }`}
                            >
                              <div className="flex flex-wrap items-center gap-1.5 sm:gap-3 min-w-0">
                                <span className="font-bold sm:w-20 shrink-0">{item.id_item}</span>
                                <span className="truncate">{item.descripcion}</span>
                                <span className="px-2 py-0.5 rounded text-[11px] font-bold border border-[#18181B]/25 shrink-0">
                                  Talle {item.talle}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {enCarrito && (
                                  <span className="px-2 py-0.5 rounded bg-[#064E3B] text-[#F8FAFC] text-[10px] font-bold">
                                    +{enCarrito.cantidad}
                                  </span>
                                )}
                                <span
                                  className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                                    sinStock ? "bg-red-700 text-white" : "bg-[#18181B]/10"
                                  }`}
                                >
                                  Disp: {item.stock_actual}
                                </span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Columna Derecha: Filtro de Trabajador + Carrito de Prendas + Confirmar */}
                  <div className="lg:col-span-5 space-y-4 p-4 sm:p-5 rounded-lg border border-[#18181B]/20 bg-[#F8FAFC]">
                    <label className="block font-bold text-xs uppercase tracking-wider">
                      2. Trabajador y Detalle del Paquete
                    </label>

                    {/* Buscador y Selector de Trabajador */}
                    <div className="space-y-1.5">
                      <label className="block font-semibold">Buscar y Seleccionar Trabajador</label>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[#18181B]/50" />
                        <input
                          type="text"
                          placeholder="Filtrar por nombre, legajo o sector..."
                          value={entEmpBusq}
                          onChange={(e) => setEntEmpBusq(e.target.value)}
                          className="w-full pl-8 pr-3 py-2 text-xs rounded border border-[#18181B]/25 bg-[#F8FAFC] focus:outline-none focus:border-[#064E3B]"
                        />
                      </div>

                      <div className="max-h-36 overflow-y-auto rounded border border-[#18181B]/20 divide-y divide-[#18181B]/10">
                        {empleadosParaEntrega.length === 0 ? (
                          <p className="p-2.5 text-center opacity-60">No se encontraron trabajadores.</p>
                        ) : (
                          empleadosParaEntrega.map((emp) => {
                            const seleccionado = empId === emp.id_empleado;
                            return (
                              <div
                                key={emp.id_empleado}
                                onClick={() => setEmpId(emp.id_empleado)}
                                className={`px-3 py-2 flex items-center justify-between gap-2 cursor-pointer transition ${
                                  seleccionado
                                    ? "bg-[#064E3B] text-[#F8FAFC] font-bold"
                                    : "hover:bg-[#18181B]/5"
                                }`}
                              >
                                <span className="truncate">{emp.nombre_apellido}</span>
                                <span
                                  className={`text-[10px] px-2 py-0.5 rounded shrink-0 ${
                                    seleccionado ? "bg-[#F8FAFC]/20" : "bg-[#18181B]/10"
                                  }`}
                                >
                                  {emp.sector}
                                </span>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* Ficha de talles del trabajador elegido */}
                    {empleadoSeleccionado && (
                      <div className="p-2.5 rounded bg-[#18181B]/5 border border-[#18181B]/15 flex flex-wrap justify-between gap-2 text-[11px]">
                        <span>
                          <strong>Superior:</strong> {empleadoSeleccionado.talle_superior || "-"}
                        </span>
                        <span>
                          <strong>Pantalón:</strong> {empleadoSeleccionado.talle_inferior || "-"}
                        </span>
                        <span>
                          <strong>Calzado:</strong> {empleadoSeleccionado.talle_calzado || "-"}
                        </span>
                      </div>
                    )}

                    {/* Carrito de prendas seleccionadas */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold flex items-center gap-1.5">
                          <ShoppingBag className="w-3.5 h-3.5 text-[#064E3B]" />
                          Prendas a entregar ({carritoEntrega.length})
                        </span>
                        {carritoEntrega.length > 0 && (
                          <button
                            type="button"
                            onClick={() => setCarritoEntrega([])}
                            className="text-[11px] underline opacity-70 hover:opacity-100 cursor-pointer"
                          >
                            Vaciar lista
                          </button>
                        )}
                      </div>

                      {carritoEntrega.length === 0 ? (
                        <div className="p-4 rounded border border-dashed border-[#18181B]/30 text-center opacity-60">
                          Toca las prendas de la lista para armar la entrega
                        </div>
                      ) : (
                        <div className="rounded border border-[#18181B]/20 divide-y divide-[#18181B]/10 max-h-48 overflow-y-auto">
                          {carritoEntrega.map((c) => {
                            const itm = data.inventario.find((i) => i.id_item === c.id_item);
                            return (
                              <div
                                key={c.id_item}
                                className="px-3 py-2 flex items-center justify-between gap-2 bg-[#064E3B]/[0.04]"
                              >
                                <div className="min-w-0">
                                  <p className="font-bold truncate">
                                    {itm ? `${itm.descripcion} (${itm.talle})` : c.id_item}
                                  </p>
                                  <p className="text-[10px] opacity-65">{c.id_item}</p>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => cambiarCantidadCarrito(c.id_item, -1)}
                                    className="p-1.5 rounded border border-[#18181B]/25 hover:bg-[#18181B]/10 cursor-pointer"
                                  >
                                    <Minus className="w-3 h-3" />
                                  </button>
                                  <span className="w-6 text-center font-bold">{c.cantidad}</span>
                                  <button
                                    type="button"
                                    onClick={() => cambiarCantidadCarrito(c.id_item, 1)}
                                    className="p-1.5 rounded border border-[#18181B]/25 hover:bg-[#18181B]/10 cursor-pointer"
                                  >
                                    <Plus className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => quitarDelCarrito(c.id_item)}
                                    className="p-1.5 ml-1 rounded hover:bg-red-100 text-red-700 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">Motivo</label>
                      <select
                        value={motivo}
                        onChange={(e) => setMotivo(e.target.value)}
                        className="w-full p-2.5 rounded border border-[#18181B]/25 bg-[#F8FAFC] font-medium"
                      >
                        <option>Ingreso de personal</option>
                        <option>Reposición por desgaste</option>
                        <option>Cambio de temporada</option>
                        <option>Rotura / Extravío</option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">Observaciones (opcional)</label>
                      <input
                        type="text"
                        value={obs}
                        onChange={(e) => setObs(e.target.value)}
                        placeholder="Ej. Entrega con firma en remito físico..."
                        className="w-full p-2.5 rounded border border-[#18181B]/25 bg-[#F8FAFC]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || !empId || carritoEntrega.length === 0}
                      className="w-full py-3 rounded bg-[#064E3B] text-[#F8FAFC] font-bold text-xs uppercase tracking-wider hover:opacity-95 transition disabled:opacity-40 cursor-pointer"
                    >
                      {submitting
                        ? "Registrando entrega..."
                        : `Confirmar Entrega (${carritoEntrega.reduce(
                            (acc, c) => acc + c.cantidad,
                            0
                          )} prendas)`}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* ==================== VISTA 3: INGRESO STOCK ==================== */}
            {tab === "ingreso" && (
              <form onSubmit={handleIngreso} className="space-y-4 text-xs">
                <div className="border-b border-[#18181B]/15 pb-3">
                  <h2 className="text-base font-bold">Registrar Ingreso de Mercadería</h2>
                  <p className="text-[11px] opacity-70">
                    Filtra y elige la prenda; luego carga la cantidad y el remito para sumar al stock.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
                  {/* Columna Izquierda */}
                  <div className="lg:col-span-7 space-y-3 p-3.5 sm:p-4 rounded-lg border border-[#18181B]/20 bg-[#F8FAFC]">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <label className="font-bold text-xs uppercase tracking-wider">
                        1. Seleccionar Prenda y Talle
                      </label>
                      <span className="text-[11px] opacity-65">
                        Mostrando {itemsParaIngreso.length} variantes
                      </span>
                    </div>

                    <div className="flex gap-1.5 flex-wrap">
                      {categorias.map((cat) => (
                        <button
                          type="button"
                          key={cat}
                          onClick={() => setIngCatFiltro(cat)}
                          className={`px-2.5 sm:px-3 py-1.5 rounded text-xs font-semibold border cursor-pointer transition ${
                            ingCatFiltro === cat
                              ? "bg-[#18181B] text-[#F8FAFC] border-[#18181B]"
                              : "bg-[#F8FAFC] text-[#18181B] border-[#18181B]/20 hover:border-[#18181B]"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    <div className="relative">
                      <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#18181B]/50" />
                      <input
                        type="text"
                        placeholder="Filtrar por talle (ej. 42, XXL) o código (ej. PAN)..."
                        value={ingBusqFiltro}
                        onChange={(e) => setIngBusqFiltro(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs rounded border border-[#18181B]/25 bg-[#F8FAFC] focus:outline-none focus:border-[#064E3B]"
                      />
                    </div>

                    <div className="max-h-80 sm:max-h-[420px] overflow-y-auto rounded border border-[#18181B]/20 bg-[#F8FAFC] divide-y divide-[#18181B]/10">
                      {itemsParaIngreso.length === 0 ? (
                        <p className="p-6 text-center opacity-60">Sin coincidencias.</p>
                      ) : (
                        itemsParaIngreso.map((item) => {
                          const seleccionado = ingItemId === item.id_item;
                          const esCritico = item.estado_stock !== "OK";
                          return (
                            <div
                              key={item.id_item}
                              onClick={() => setIngItemId(item.id_item)}
                              className={`px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition ${
                                seleccionado
                                  ? "bg-[#064E3B] text-[#F8FAFC]"
                                  : esCritico
                                  ? "bg-red-100 text-red-950 hover:bg-red-200/70"
                                  : "hover:bg-[#18181B]/5"
                              }`}
                            >
                              <div className="flex flex-wrap items-center gap-1.5 sm:gap-3 min-w-0">
                                <span className="font-bold sm:w-20 shrink-0">{item.id_item}</span>
                                <span className="truncate">{item.descripcion}</span>
                                <span
                                  className={`px-2 py-0.5 rounded text-[11px] font-bold border shrink-0 ${
                                    seleccionado
                                      ? "border-[#F8FAFC]/40"
                                      : esCritico
                                      ? "border-red-800/40 bg-red-50"
                                      : "border-[#18181B]/25"
                                  }`}
                                >
                                  Talle {item.talle}
                                </span>
                              </div>
                              <span
                                className={`text-[11px] font-bold px-2 py-0.5 rounded shrink-0 ${
                                  seleccionado
                                    ? "bg-[#F8FAFC] text-[#064E3B]"
                                    : esCritico
                                    ? "bg-red-700 text-white"
                                    : "bg-[#18181B]/10"
                                }`}
                              >
                                Actual: {item.stock_actual}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Columna Derecha */}
                  <div className="lg:col-span-5 space-y-4 p-4 sm:p-5 rounded-lg border border-[#18181B]/20 bg-[#F8FAFC]">
                    <label className="block font-bold text-xs uppercase tracking-wider">
                      2. Detalle del Ingreso
                    </label>

                    {ingItemSeleccionado ? (
                      <div className="p-3 rounded bg-[#064E3B]/10 border border-[#064E3B]/30 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10px] uppercase font-bold text-[#064E3B]">
                            Ítem a reponer
                          </p>
                          <p className="font-bold text-xs mt-0.5 truncate">
                            [{ingItemSeleccionado.id_item}] {ingItemSeleccionado.descripcion} — Talle{" "}
                            {ingItemSeleccionado.talle}
                          </p>
                        </div>
                        <span className="text-xs font-bold px-2 py-1 rounded bg-[#064E3B] text-[#F8FAFC] shrink-0">
                          Actual: {ingItemSeleccionado.stock_actual}
                        </span>
                      </div>
                    ) : (
                      <div className="p-3 rounded border border-dashed border-[#18181B]/30 text-center opacity-60">
                        Selecciona una prenda de la lista para continuar
                      </div>
                    )}

                    <div>
                      <label className="block font-semibold mb-1">Cantidad que ingresa</label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={ingCantidad}
                        onChange={(e) => setIngCantidad(Number(e.target.value))}
                        className="w-full p-2.5 rounded border border-[#18181B]/25 bg-[#F8FAFC] font-bold text-sm"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold mb-1">Proveedor / N° Remito</label>
                      <input
                        type="text"
                        value={remito}
                        onChange={(e) => setRemito(e.target.value)}
                        placeholder="Ej. Indumentaria Sur - Remito 00412"
                        className="w-full p-2.5 rounded border border-[#18181B]/25 bg-[#F8FAFC]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full py-3 rounded bg-[#064E3B] text-[#F8FAFC] font-bold text-xs uppercase tracking-wider hover:opacity-95 transition disabled:opacity-50 cursor-pointer"
                    >
                      {submitting ? "Guardando ingreso..." : "Sumar al Inventario"}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* ==================== VISTA 4: HISTORIAL (CRUD) ==================== */}
            {tab === "historial" && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row justify-between gap-3">
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSubTabHistorial("entregas")}
                      className={`flex-1 sm:flex-none px-3 py-2 sm:py-1.5 rounded text-xs font-semibold border cursor-pointer ${
                        subTabHistorial === "entregas"
                          ? "bg-[#18181B] text-[#F8FAFC] border-[#18181B]"
                          : "border-[#18181B]/20"
                      }`}
                    >
                      Entregas ({data.entregas.length})
                    </button>
                    <button
                      onClick={() => setSubTabHistorial("ingresos")}
                      className={`flex-1 sm:flex-none px-3 py-2 sm:py-1.5 rounded text-xs font-semibold border cursor-pointer ${
                        subTabHistorial === "ingresos"
                          ? "bg-[#18181B] text-[#F8FAFC] border-[#18181B]"
                          : "border-[#18181B]/20"
                      }`}
                    >
                      Ingresos ({data.ingresos.length})
                    </button>
                  </div>

                  {subTabHistorial === "entregas" && (
                    <div className="relative w-full sm:w-72">
                      <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#18181B]/50" />
                      <input
                        type="text"
                        placeholder="Filtrar por trabajador o prenda..."
                        value={filtroHistorial}
                        onChange={(e) => setFiltroHistorial(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 sm:py-1.5 text-xs font-medium rounded border border-[#18181B]/25 bg-[#F8FAFC]"
                      />
                    </div>
                  )}
                </div>

                {subTabHistorial === "entregas" ? (
                  <div className="overflow-x-auto rounded-lg border border-[#18181B]/20">
                    <table className="w-full text-left border-collapse min-w-[640px]">
                      <thead>
                        <tr className="bg-[#18181B] text-[#F8FAFC] text-[11px] uppercase tracking-wider">
                          <th className="py-3 px-4 font-semibold">Fecha</th>
                          <th className="py-3 px-4 font-semibold">Trabajador</th>
                          <th className="py-3 px-4 font-semibold">Prenda / Talle</th>
                          <th className="py-3 px-4 font-semibold text-right">Cant.</th>
                          <th className="py-3 px-4 font-semibold">Motivo</th>
                          <th className="py-3 px-4 font-semibold text-center">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#18181B]/10 text-xs font-medium">
                        {entregasFiltradas.map((ent) => {
                          const emp = data.empleados.find((e) => e.id_empleado === ent.id_empleado);
                          const itm = data.inventario.find((i) => i.id_item === ent.id_item);
                          return (
                            <tr key={ent.id_entrega} className="hover:bg-[#18181B]/[0.03]">
                              <td className="py-2.5 px-4 whitespace-nowrap">
                                {new Date(ent.fecha_entrega).toLocaleDateString("es-AR")}
                              </td>
                              <td className="py-2.5 px-4 font-bold">
                                {emp ? emp.nombre_apellido : ent.id_empleado}
                              </td>
                              <td className="py-2.5 px-4">
                                {itm ? `${itm.descripcion} (${itm.talle})` : ent.id_item}
                              </td>
                              <td className="py-2.5 px-4 text-right font-bold">{ent.cantidad}</td>
                              <td className="py-2.5 px-4 opacity-80">{ent.motivo}</td>
                              <td className="py-2.5 px-4 text-center whitespace-nowrap">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    onClick={() => setModalEntrega({ ...ent })}
                                    title="Editar entrega"
                                    className="p-1.5 rounded hover:bg-[#18181B]/10 cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => handleEliminarEntrega(ent.id_entrega)}
                                    title="Eliminar y devolver stock"
                                    className="p-1.5 rounded hover:bg-[#18181B]/10 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-[#18181B]/20">
                    <table className="w-full text-left border-collapse min-w-[560px]">
                      <thead>
                        <tr className="bg-[#18181B] text-[#F8FAFC] text-[11px] uppercase tracking-wider">
                          <th className="py-3 px-4 font-semibold">Fecha</th>
                          <th className="py-3 px-4 font-semibold">Prenda / Talle</th>
                          <th className="py-3 px-4 font-semibold text-right">Cantidad</th>
                          <th className="py-3 px-4 font-semibold">Proveedor / Remito</th>
                          <th className="py-3 px-4 font-semibold text-center">Eliminar</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#18181B]/10 text-xs font-medium">
                        {data.ingresos.map((ing) => {
                          const itm = data.inventario.find((i) => i.id_item === ing.id_item);
                          return (
                            <tr key={ing.id_ingreso} className="hover:bg-[#18181B]/[0.03]">
                              <td className="py-2.5 px-4 whitespace-nowrap">
                                {new Date(ing.fecha).toLocaleDateString("es-AR")}
                              </td>
                              <td className="py-2.5 px-4 font-bold">
                                {itm ? `${itm.descripcion} (${itm.talle})` : ing.id_item}
                              </td>
                              <td className="py-2.5 px-4 text-right font-bold text-[#064E3B]">
                                +{ing.cantidad}
                              </td>
                              <td className="py-2.5 px-4 opacity-80">{ing.proveedor_remito || "-"}</td>
                              <td className="py-2.5 px-4 text-center whitespace-nowrap">
                                <button
                                  onClick={() => handleEliminarIngreso(ing.id_ingreso)}
                                  className="p-1.5 rounded hover:bg-[#18181B]/10 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* ==================== VISTA 5: TRABAJADORES (CRUD) ==================== */}
            {tab === "empleados" && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row justify-between gap-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="relative w-full sm:w-64">
                      <Search className="w-4 h-4 absolute left-3 top-2.5 text-[#18181B]/50" />
                      <input
                        type="text"
                        placeholder="Buscar nombre, legajo o sector..."
                        value={busquedaEmp}
                        onChange={(e) => setBusquedaEmp(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 sm:py-1.5 text-xs font-medium rounded border border-[#18181B]/25 bg-[#F8FAFC]"
                      />
                    </div>
                    <label className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={verInactivos}
                        onChange={(e) => setVerInactivos(e.target.checked)}
                      />
                      Ver inactivos
                    </label>
                  </div>

                  <button
                    onClick={() =>
                      setModalEmpleado({
                        modo: "crear",
                        data: {
                          id_empleado: "",
                          nombre_apellido: "",
                          sector: "",
                          talle_superior: "L",
                          talle_inferior: "42",
                          talle_calzado: "41"
                        }
                      })
                    }
                    className="flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-[#064E3B] text-[#F8FAFC] text-xs font-semibold hover:opacity-95 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" /> Nuevo Trabajador
                  </button>
                </div>

                <div className="overflow-x-auto rounded-lg border border-[#18181B]/20">
                  <table className="w-full text-left border-collapse min-w-[700px]">
                    <thead>
                      <tr className="bg-[#18181B] text-[#F8FAFC] text-[11px] uppercase tracking-wider">
                        <th className="py-3 px-4 font-semibold">Legajo / ID</th>
                        <th className="py-3 px-4 font-semibold">Nombre y Apellido</th>
                        <th className="py-3 px-4 font-semibold">Sector</th>
                        <th className="py-3 px-4 font-semibold text-center">Superior</th>
                        <th className="py-3 px-4 font-semibold text-center">Pantalón</th>
                        <th className="py-3 px-4 font-semibold text-center">Calzado</th>
                        <th className="py-3 px-4 font-semibold text-center">Estado</th>
                        <th className="py-3 px-4 font-semibold text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#18181B]/10 text-xs font-medium">
                      {empleadosFiltrados.map((emp) => (
                        <tr key={emp.id_empleado} className="hover:bg-[#18181B]/[0.03]">
                          <td className="py-2.5 px-4 font-bold whitespace-nowrap">{emp.id_empleado}</td>
                          <td className="py-2.5 px-4 font-bold">{emp.nombre_apellido}</td>
                          <td className="py-2.5 px-4">{emp.sector}</td>
                          <td className="py-2.5 px-4 text-center">{emp.talle_superior || "-"}</td>
                          <td className="py-2.5 px-4 text-center">{emp.talle_inferior || "-"}</td>
                          <td className="py-2.5 px-4 text-center">{emp.talle_calzado || "-"}</td>
                          <td className="py-2.5 px-4 text-center whitespace-nowrap">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                emp.estado === "Activo"
                                  ? "bg-[#064E3B] text-[#F8FAFC]"
                                  : "bg-[#18181B]/20 text-[#18181B]"
                              }`}
                            >
                              {emp.estado}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-center whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                onClick={() => setModalEmpleado({ modo: "editar", data: { ...emp } })}
                                title="Editar datos y talles"
                                className="p-1.5 rounded hover:bg-[#18181B]/10 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleToggleEstadoEmpleado(emp)}
                                title={emp.estado === "Activo" ? "Dar de baja" : "Reactivar"}
                                className="p-1.5 rounded hover:bg-[#18181B]/10 cursor-pointer"
                              >
                                {emp.estado === "Activo" ? (
                                  <UserX className="w-3.5 h-3.5" />
                                ) : (
                                  <UserCheck className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* ==================== MODAL: CREAR / EDITAR ÍTEM INVENTARIO ==================== */}
      {modalItem && (
        <div className="fixed inset-0 bg-[#18181B]/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#F8FAFC] border border-[#18181B] rounded-lg max-w-md w-full p-5 sm:p-6 my-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-sm">
                {modalItem.modo === "crear"
                  ? "Nuevo Ítem en Catálogo"
                  : `Editar Ítem (${modalItem.data.id_item})`}
              </h3>
              <button onClick={() => setModalItem(null)} className="cursor-pointer p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleGuardarItem} className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">Código Único</label>
                  <input
                    required
                    disabled={modalItem.modo === "editar"}
                    value={modalItem.data.id_item}
                    onChange={(e) =>
                      setModalItem({
                        ...modalItem,
                        data: { ...modalItem.data, id_item: e.target.value }
                      })
                    }
                    placeholder="Ej. CAS-UNI"
                    className="w-full p-2 rounded border border-[#18181B]/25 uppercase disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Categoría</label>
                  <input
                    required
                    value={modalItem.data.categoria}
                    onChange={(e) =>
                      setModalItem({
                        ...modalItem,
                        data: { ...modalItem.data, categoria: e.target.value }
                      })
                    }
                    placeholder="Ej. Remera / Casco"
                    className="w-full p-2 rounded border border-[#18181B]/25"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Descripción</label>
                <input
                  required
                  value={modalItem.data.descripcion}
                  onChange={(e) =>
                    setModalItem({
                      ...modalItem,
                      data: { ...modalItem.data, descripcion: e.target.value }
                    })
                  }
                  placeholder="Ej. Remera Algodón Manga Corta"
                  className="w-full p-2 rounded border border-[#18181B]/25"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Talle</label>
                  <input
                    required
                    value={modalItem.data.talle}
                    onChange={(e) =>
                      setModalItem({
                        ...modalItem,
                        data: { ...modalItem.data, talle: e.target.value }
                      })
                    }
                    className="w-full p-2 rounded border border-[#18181B]/25"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Stock Inicial</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={modalItem.data.stock_inicial}
                    onChange={(e) =>
                      setModalItem({
                        ...modalItem,
                        data: { ...modalItem.data, stock_inicial: Number(e.target.value) }
                      })
                    }
                    className="w-full p-2 rounded border border-[#18181B]/25 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Mínimo Alerta</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={modalItem.data.stock_minimo}
                    onChange={(e) =>
                      setModalItem({
                        ...modalItem,
                        data: { ...modalItem.data, stock_minimo: Number(e.target.value) }
                      })
                    }
                    className="w-full p-2 rounded border border-[#18181B]/25 font-bold"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 mt-2 rounded bg-[#064E3B] text-[#F8FAFC] font-bold uppercase tracking-wider cursor-pointer"
              >
                {submitting ? "Guardando..." : "Guardar Cambios"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: CREAR / EDITAR EMPLEADO ==================== */}
      {modalEmpleado && (
        <div className="fixed inset-0 bg-[#18181B]/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#F8FAFC] border border-[#18181B] rounded-lg max-w-md w-full p-5 sm:p-6 my-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-sm">
                {modalEmpleado.modo === "crear" ? "Nuevo Trabajador" : "Editar Trabajador"}
              </h3>
              <button onClick={() => setModalEmpleado(null)} className="cursor-pointer p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleGuardarEmpleado} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">ID / Legajo / DNI</label>
                <input
                  required
                  disabled={modalEmpleado.modo === "editar"}
                  value={modalEmpleado.data.id_empleado}
                  onChange={(e) =>
                    setModalEmpleado({
                      ...modalEmpleado,
                      data: { ...modalEmpleado.data, id_empleado: e.target.value }
                    })
                  }
                  placeholder="Ej. EMP-002 o DNI"
                  className="w-full p-2 rounded border border-[#18181B]/25 disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Nombre y Apellido</label>
                <input
                  required
                  value={modalEmpleado.data.nombre_apellido}
                  onChange={(e) =>
                    setModalEmpleado({
                      ...modalEmpleado,
                      data: { ...modalEmpleado.data, nombre_apellido: e.target.value }
                    })
                  }
                  className="w-full p-2 rounded border border-[#18181B]/25"
                />
              </div>

              <div>
                <label className="block font-semibold mb-1">Sector</label>
                <input
                  required
                  value={modalEmpleado.data.sector}
                  onChange={(e) =>
                    setModalEmpleado({
                      ...modalEmpleado,
                      data: { ...modalEmpleado.data, sector: e.target.value }
                    })
                  }
                  placeholder="Ej. Mantenimiento, Logística, Obra..."
                  className="w-full p-2 rounded border border-[#18181B]/25"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold mb-1">Talle Superior</label>
                  <select
                    value={modalEmpleado.data.talle_superior}
                    onChange={(e) =>
                      setModalEmpleado({
                        ...modalEmpleado,
                        data: { ...modalEmpleado.data, talle_superior: e.target.value }
                      })
                    }
                    className="w-full p-2 rounded border border-[#18181B]/25 bg-[#F8FAFC]"
                  >
                    {["S", "M", "L", "XL", "XXL", "XXXL", "XXXXL"].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Talle Pantalón</label>
                  <select
                    value={modalEmpleado.data.talle_inferior}
                    onChange={(e) =>
                      setModalEmpleado({
                        ...modalEmpleado,
                        data: { ...modalEmpleado.data, talle_inferior: e.target.value }
                      })
                    }
                    className="w-full p-2 rounded border border-[#18181B]/25 bg-[#F8FAFC]"
                  >
                    {["38", "40", "42", "44", "46", "48", "50", "52", "54", "56", "58", "60"].map(
                      (t) => (
                        <option key={t}>{t}</option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Talle Calzado</label>
                  <select
                    value={modalEmpleado.data.talle_calzado}
                    onChange={(e) =>
                      setModalEmpleado({
                        ...modalEmpleado,
                        data: { ...modalEmpleado.data, talle_calzado: e.target.value }
                      })
                    }
                    className="w-full p-2 rounded border border-[#18181B]/25 bg-[#F8FAFC]"
                  >
                    {["40", "41", "42", "43", "44", "45", "46"].map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 mt-2 rounded bg-[#064E3B] text-[#F8FAFC] font-bold uppercase tracking-wider cursor-pointer"
              >
                {submitting ? "Guardando..." : "Guardar Trabajador"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: EDITAR ENTREGA ==================== */}
      {modalEntrega && (
        <div className="fixed inset-0 bg-[#18181B]/60 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#F8FAFC] border border-[#18181B] rounded-lg max-w-md w-full p-5 sm:p-6 my-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-sm">Editar Entrega ({modalEntrega.id_entrega})</h3>
              <button onClick={() => setModalEntrega(null)} className="cursor-pointer p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleGuardarEdicionEntrega} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Prenda y Talle</label>
                <select
                  value={modalEntrega.id_item}
                  onChange={(e) => setModalEntrega({ ...modalEntrega, id_item: e.target.value })}
                  className="w-full p-2 rounded border border-[#18181B]/25 bg-[#F8FAFC]"
                >
                  {data.inventario.map((i) => (
                    <option key={i.id_item} value={i.id_item}>
                      [{i.id_item}] {i.descripcion} - Talle {i.talle}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold mb-1">Cantidad</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={modalEntrega.cantidad}
                    onChange={(e) =>
                      setModalEntrega({ ...modalEntrega, cantidad: Number(e.target.value) })
                    }
                    className="w-full p-2 rounded border border-[#18181B]/25 font-bold"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">Motivo</label>
                  <select
                    value={modalEntrega.motivo}
                    onChange={(e) => setModalEntrega({ ...modalEntrega, motivo: e.target.value })}
                    className="w-full p-2 rounded border border-[#18181B]/25 bg-[#F8FAFC]"
                  >
                    <option>Ingreso de personal</option>
                    <option>Reposición por desgaste</option>
                    <option>Cambio de temporada</option>
                    <option>Rotura / Extravío</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold mb-1">Observaciones</label>
                <input
                  type="text"
                  value={modalEntrega.observaciones || ""}
                  onChange={(e) =>
                    setModalEntrega({ ...modalEntrega, observaciones: e.target.value })
                  }
                  className="w-full p-2 rounded border border-[#18181B]/25"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 mt-2 rounded bg-[#064E3B] text-[#F8FAFC] font-bold uppercase tracking-wider cursor-pointer"
              >
                {submitting ? "Actualizando..." : "Guardar Cambios"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}