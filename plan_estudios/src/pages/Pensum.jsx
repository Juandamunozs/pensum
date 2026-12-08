import { useEffect, useState } from 'react';
import ingenieria from '../db/Pensum_p231_ingenieria.json';
import tecnologia from '../db/Pensum_t215_tecnologia.json';
import fmi from '../db/fmi.json';
import logros from '../db/Logros.json';
import './Pensum.css';
import { MdLock, MdGrade, MdTimelapse, MdSchool, MdPictureAsPdf, MdCheckCircle, MdClose } from 'react-icons/md';

// npm install react-icons

const ETIQUETA = {
  aprobada: 'Aprobada',
  matriculada: 'Matriculada',
  disponible: 'Disponible',
  bloqueada: 'Bloqueada',
  reprobada: 'Reprobada',
};

const normalizar = (e = '') => {
  const v = e.toLowerCase();
  return v === 'desaprobada' ? 'reprobada' : v;
};

// Pendiente se divide en "disponible" (requisitos aprobados) o "bloqueada"
const estadoVisual = (materia, plan) => {
  const e = normalizar(materia.estado);
  if (e !== 'pendiente') return e;
  const aprobadas = new Set(
    plan.flatMap((s) => s.materias).filter((m) => normalizar(m.estado) === 'aprobada').map((m) => m.codigo)
  );
  return (materia.requisitos || []).every((r) => aprobadas.has(r)) ? 'disponible' : 'bloqueada';
};

const resumen = (plan) => {
  const materias = plan.flatMap((s) => s.materias);
  const estados = materias.map((m) => estadoVisual(m, plan));
  const cuenta = (...ks) => estados.filter((e) => ks.includes(e)).length;
  const notas = materias.filter((m) => m.nota != null);
  return {
    total: materias.length,
    aprobadas: cuenta('aprobada'),
    matriculadas: cuenta('matriculada'),
    porCursar: cuenta('disponible', 'bloqueada'),
    reprobadas: cuenta('reprobada'),
    pct: (cuenta('aprobada') / materias.length) * 100,
    promedio: notas.length ? notas.reduce((a, m) => a + m.nota, 0) / notas.length : 0,
  };
};

function tiempoRestante(objetivo, ahora) {
  const ms = objetivo - ahora;
  if (ms <= 0) {
    return `Terminado el ${objetivo.toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' })}`;
  }
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const a = Math.floor(d / 365);
  const me = Math.floor((d % 365) / 30.44);
  const di = Math.floor((d % 365) % 30.44);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  return `Faltan ${a ? `${a} año${a > 1 ? 's' : ''}, ` : ''}${me ? `${me} mes${me > 1 ? 'es' : ''}, ` : ''}${di} d, ${h} h, ${m} min, ${s % 60} s`;
}

const CARRERAS = [
  {
    id: 'ing',
    tab: 'Ingeniería',
    titulo: 'Ingeniería de Sistemas',
    plan: ingenieria,
    fin: new Date('2028-05-30'),
    icfes: logros.icfes.ingenieria,
    grado: logros.grado.ingenieria,
  },
  {
    id: 'tec',
    tab: 'Tecnología',
    titulo: 'Tecnología en Sistemas de Información',
    plan: tecnologia,
    fin: new Date('2024-11-30'),
    icfes: logros.icfes.tecnologia,
    grado: logros.grado.tecnologia,
  },
  { id: 'fmi', tab: 'FMI', titulo: 'Formación Integral Mixta USC', plan: fmi },
];

// Número que sube hasta su valor al cargar
function Cifra({ valor, decimales = 0 }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setV(valor);
      return undefined;
    }
    let raf;
    let t0;
    const paso = (t) => {
      t0 = t0 ?? t;
      const p = Math.min((t - t0) / 1000, 1);
      setV(valor * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(paso);
    };
    raf = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(raf);
  }, [valor]);
  return <>{v.toFixed(decimales)}</>;
}

function Anillo({ pct }) {
  const r = 54;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 128 128" className="anillo" role="img" aria-label={`${Math.round(pct)}% aprobado`}>
      <circle cx="64" cy="64" r={r} className="anillo-fondo" />
      <circle
        cx="64" cy="64" r={r}
        className="anillo-valor"
        strokeDasharray={c}
        style={{ '--c': c, '--off': c * (1 - pct / 100) }}
        transform="rotate(-90 64 64)"
      />
      <text x="64" y="72" textAnchor="middle" className="anillo-txt">{Math.round(pct)}%</text>
    </svg>
  );
}

const fechaCorta = (f) =>
  f ? new Date(`${f}T00:00:00`).toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' }) : '—';

function Logros({ icfes, grado }) {
  return (
    <section className="logros">
      <article className="logro">
        <h4>{icfes.prueba} (ICFES)</h4>
        <span className={`sello ${icfes.presentado ? 'si' : 'no'}`}>
          {icfes.presentado ? 'Presentado: Sí' : 'Presentado: No'}
        </span>
        <dl>
          <div><dt>Nivel</dt><dd>{icfes.nivel ?? '—'}</dd></div>
          <div><dt>Fecha</dt><dd>{fechaCorta(icfes.fecha)}</dd></div>
        </dl>
        {icfes.observacion && <p className="nota-logro">{icfes.observacion}</p>}
      </article>

      <article className="logro">
        <h4>Opción de grado</h4>
        <span className={`sello ${grado.modalidad === 'Por definir' ? 'no' : 'si'}`}>{grado.modalidad}</span>
        <dl>
          <div><dt>Título</dt><dd>{grado.titulo || '—'}</dd></div>
          <div><dt>Estado</dt><dd>{grado.estado}</dd></div>
          <div><dt>Director</dt><dd>{grado.director || '—'}</dd></div>
          <div><dt>Inicio</dt><dd>{fechaCorta(grado.fecha_inicio)}</dd></div>
          <div><dt>Fin</dt><dd>{fechaCorta(grado.fecha_fin)}</dd></div>
        </dl>
        {grado.enlace && <a href={grado.enlace} target="_blank" rel="noreferrer">Ver documento</a>}
      </article>
    </section>
  );
}

export default function Pensum() {
  const [activa, setActiva] = useState('ing');
  const [ahora, setAhora] = useState(new Date());
  const [seleccion, setSeleccion] = useState(null);
  const [filtro, setFiltro] = useState(null);

  useEffect(() => {
    const t = setInterval(() => setAhora(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && setSeleccion(null);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);

  const cambiarCarrera = (id) => {
    setActiva(id);
    setSeleccion(null);
    setFiltro(null);
  };

  const carrera = CARRERAS.find((c) => c.id === activa);
  const r = resumen(carrera.plan);

  const todas = carrera.plan.flatMap((s) => s.materias);
  const porCodigo = Object.fromEntries(todas.map((m) => [m.codigo, m]));
  const estados = Object.fromEntries(todas.map((m) => [m.codigo, estadoVisual(m, carrera.plan)]));
  const conteo = (k) => Object.values(estados).filter((e) => e === k).length;

  const sel = seleccion ? porCodigo[seleccion] : null;
  const previas = sel ? (sel.requisitos || []).map((c) => porCodigo[c]).filter(Boolean) : [];
  const siguientes = sel ? todas.filter((m) => (m.requisitos || []).includes(sel.codigo)) : [];

  const relacion = (codigo) => {
    if (!sel) return '';
    if (codigo === sel.codigo) return 'sel';
    if (previas.some((m) => m.codigo === codigo)) return 'rel-previa';
    if (siguientes.some((m) => m.codigo === codigo)) return 'rel-siguiente';
    return 'apagada';
  };

  return (
    <main className="portafolio">
      <header className="presentacion">
        <div>
          <p className="universidad">{logros.perfil.universidad}</p>
          <h1>{logros.perfil.nombre}</h1>
          <p className="frase">{logros.perfil.frase}</p>
        </div>
        <button className="btn-pdf" onClick={() => window.print()} title="Descargar como PDF">
          <MdPictureAsPdf /> Descargar PDF
        </button>
      </header>

      <nav className="tabs" role="tablist" aria-label="Planes de estudio">
        {CARRERAS.map((c) => (
          <button
            key={c.id}
            role="tab"
            aria-selected={c.id === activa}
            className={c.id === activa ? 'tab activa' : 'tab'}
            onClick={() => cambiarCarrera(c.id)}
          >
            {c.tab}
          </button>
        ))}
      </nav>

      <section className="hero" key={carrera.id}>
        <Anillo pct={r.pct} />
        <div className="hero-texto">
          <h2>{carrera.titulo}</h2>
          <p className="hero-sub">{r.aprobadas} de {r.total} materias aprobadas</p>
          {carrera.fin && (
            <p className="reloj"><MdTimelapse /> {tiempoRestante(carrera.fin, ahora)}</p>
          )}
        </div>
        <ul className="cifras">
          <li><strong><Cifra valor={r.aprobadas} /></strong><span>Aprobadas</span></li>
          <li><strong><Cifra valor={r.matriculadas} /></strong><span>Matriculadas</span></li>
          <li><strong><Cifra valor={r.porCursar} /></strong><span>Por cursar</span></li>
          <li><strong><Cifra valor={r.reprobadas} /></strong><span>Reprobadas</span></li>
          <li className="promedio">
            <strong><MdGrade /> <Cifra valor={r.promedio} decimales={1} /></strong><span>Promedio sobre 50</span>
          </li>
        </ul>
      </section>

      <div className="barra-ayuda">
        <ul className="leyenda" aria-label="Filtrar por estado">
          {Object.entries(ETIQUETA).map(([k, v]) => (
            <li key={k}>
              <button
                data-estado={k}
                className={filtro === k ? 'filtro on' : 'filtro'}
                aria-pressed={filtro === k}
                onClick={() => setFiltro(filtro === k ? null : k)}
              >
                {v} <b>{conteo(k)}</b>
              </button>
            </li>
          ))}
        </ul>
        <p className="pista">Toca una materia para ver qué necesita y qué desbloquea.</p>
      </div>

      <section className="mapa" key={`${carrera.id}-mapa`}>
        {carrera.plan.map((sem, i) => {
          const aprob = sem.materias.filter((m) => estados[m.codigo] === 'aprobada').length;
          return (
            <article key={sem.semestre} className="semestre" style={{ '--i': i }}>
              <header className="sem-cab">
                <h3>{sem.semestre}</h3>
                <span className="sem-frac">{aprob}/{sem.materias.length}</span>
              </header>
              <div className="sem-barra"><i style={{ width: `${(aprob / sem.materias.length) * 100}%` }} /></div>
              <ul>
                {sem.materias.map((m) => {
                  const e = estados[m.codigo];
                  const filtrada = filtro && filtro !== e ? 'filtrada' : '';
                  return (
                    <li key={m.codigo} className={`materia ${relacion(m.codigo)} ${filtrada}`} data-estado={e}>
                      <button
                        className="materia-btn"
                        onClick={() => setSeleccion(seleccion === m.codigo ? null : m.codigo)}
                        aria-pressed={seleccion === m.codigo}
                      >
                        <div className="materia-top">
                          <span className="codigo">{m.codigo}</span>
                          {m.nota != null ? (
                            <span className="nota">{m.nota}</span>
                          ) : e === 'bloqueada' ? (
                            <MdLock className="ico" title="Requisitos pendientes" />
                          ) : e === 'aprobada' ? (
                            <MdCheckCircle className="ico" />
                          ) : null}
                        </div>
                        <p className="nombre">{m.nombre}</p>
                        <p className="meta">
                          {ETIQUETA[e]}
                          {m.requisitos?.length ? ` · Req: ${m.requisitos.join(', ')}` : ''}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </article>
          );
        })}
      </section>

      {carrera.icfes && (
        <>
          <h2 className="titulo-seccion"><MdSchool /> Pruebas y grado</h2>
          <Logros icfes={carrera.icfes} grado={carrera.grado} />
        </>
      )}

      {sel && (
        <aside className="detalle" data-estado={estados[sel.codigo]} role="dialog" aria-label={sel.nombre}>
          <button className="detalle-cerrar" onClick={() => setSeleccion(null)} aria-label="Cerrar detalle">
            <MdClose />
          </button>
          <p className="detalle-cod">{sel.codigo} · {ETIQUETA[estados[sel.codigo]]}{sel.nota != null ? ` · Nota ${sel.nota}` : ''}</p>
          <h3>{sel.nombre}</h3>
          <div className="detalle-cols">
            <div>
              <h4>Necesitas</h4>
              {previas.length ? (
                <div className="chips">
                  {previas.map((m) => (
                    <button key={m.codigo} className="chip previa" data-estado={estados[m.codigo]} onClick={() => setSeleccion(m.codigo)}>
                      {m.nombre}
                    </button>
                  ))}
                </div>
              ) : <p className="vacio">Sin requisitos</p>}
            </div>
            <div>
              <h4>Desbloquea</h4>
              {siguientes.length ? (
                <div className="chips">
                  {siguientes.map((m) => (
                    <button key={m.codigo} className="chip siguiente" data-estado={estados[m.codigo]} onClick={() => setSeleccion(m.codigo)}>
                      {m.nombre}
                    </button>
                  ))}
                </div>
              ) : <p className="vacio">No es requisito de otras materias</p>}
            </div>
          </div>
        </aside>
      )}
    </main>
  );
}