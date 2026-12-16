'use client'

import { useMemo, useState } from 'react'
import { Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, Bell, Building2, ChevronDown, CircleHelp, Clock3, Cross, FlaskConical, HeartPulse, LayoutDashboard, MapPin, Menu, MessageCircleHeart, PackageCheck, Search, ShieldCheck, Siren, Syringe, Users, X } from 'lucide-react'

type Section = 'Resumen' | 'Orientador' | 'Red ambulatoria' | 'Insumos y vacunas' | 'Radar epidemiológico' | 'Gestión'
const menu: { label: Section; icon: typeof LayoutDashboard }[] = [
  { label: 'Resumen', icon: LayoutDashboard }, { label: 'Orientador', icon: MessageCircleHeart },
  { label: 'Red ambulatoria', icon: Building2 }, { label: 'Insumos y vacunas', icon: PackageCheck },
  { label: 'Radar epidemiológico', icon: Activity }, { label: 'Gestión', icon: Users },
]
const facilities = [
  { name: 'Ambulatorio Santa Ana', parish: 'Santa Ana', type: 'Ambulatorio tipo II', hours: 'Abierto · Guardia activa', tags: ['Medicina general', 'Pediatría'], color: 'green' },
  { name: 'Ambulatorio San Antonio', parish: 'San Antonio', type: 'Ambulatorio tipo II', hours: 'Abierto · Guardia activa', tags: ['Medicina general'], color: 'green' },
  { name: 'Hospital Universitario Dr. Alfredo Van Grieken', parish: 'San Antonio', type: 'Hospital', hours: 'Emergencias · 24 horas', tags: ['Emergencia', 'Pediatría', 'Cirugía'], color: 'red' },
  { name: 'Ambulatorio La Vela', parish: 'Municipio Colina', type: 'Ambulatorio tipo I', hours: 'Horario por confirmar', tags: ['Atención primaria'], color: 'blue' },
]
const supplies = [
  { name: 'Vacuna antitetánica', group: 'Vacunación', status: 'Disponible', count: 'Existencia reportada', tone: 'available', icon: Syringe },
  { name: 'Suero de rehidratación oral', group: 'Insumos esenciales', status: 'Disponibilidad limitada', count: 'Verificar en centro', tone: 'limited', icon: FlaskConical },
  { name: 'Insumos para nebulización', group: 'Atención primaria', status: 'Consultar', count: 'Dato no confirmado', tone: 'consult', icon: Activity },
]

export default function Page() {
  const [section, setSection] = useState<Section>('Resumen')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [query, setQuery] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [symptoms, setSymptoms] = useState('')
  const [emergency, setEmergency] = useState(false)
  const [parish, setParish] = useState('Todas las parroquias')
  const matchingFacilities = useMemo(() => facilities.filter(item => (parish === 'Todas las parroquias' || item.parish === parish) && `${item.name} ${item.parish} ${item.tags.join(' ')}`.toLowerCase().includes(query.toLowerCase())), [query, parish])
  const isRedFlag = (text: string) => /dolor.*pecho|presi[oó]n.*pecho|dificultad.*respirar|no puede respirar|perdi[oó] el conocimiento|convulsi[oó]n|sangrado abundante|cara.*ca[ií]da|debilidad.*un lado|rigidez.*fiebre|deshidrataci[oó]n grave/i.test(text)
  function ask() { if (!symptoms.trim()) return; setEmergency(isRedFlag(symptoms)); setSubmitted(true) }

  return <div className="app-shell">
    <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><HeartPulse size={21}/></div><div><strong>Coro Salud</strong><span>SALUD PÚBLICA · FALCÓN</span></div><button className="mobile-close" aria-label="Cerrar menú" onClick={() => setMobileMenu(false)}><X size={18}/></button></div>
      <div className="side-caption">PLATAFORMA MUNICIPAL</div>
      <nav aria-label="Navegación principal">{menu.map(({ label, icon: Icon }) => <button key={label} onClick={() => { setSection(label); setMobileMenu(false) }} className={`nav-item ${section === label ? 'nav-active' : ''}`}><Icon size={18}/><span>{label}</span>{label === 'Radar epidemiológico' && <span className="nav-count">2</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="online-card"><span className="live-dot"/> <span>Sistema operativo</span><span className="online-small">EN VIVO</span></div><div className="user-card"><div className="avatar">SP</div><div><strong>Salud Pública</strong><span>Municipio Miranda</span></div><ChevronDown size={15}/></div></div>
    </aside>
    {mobileMenu && <button className="mobile-scrim" aria-label="Cerrar menú" onClick={() => setMobileMenu(false)}/>}
    <main className="main-area">
      <header className="topbar"><button className="mobile-menu" aria-label="Abrir menú" onClick={() => setMobileMenu(true)}><Menu size={20}/></button><div className="breadcrumbs"><span>Municipio Miranda</span><span className="crumb-slash">/</span><strong>{section}</strong></div><div className="top-actions"><div className="location-pill"><MapPin size={14}/> Coro, Falcón <ChevronDown size={13}/></div><button className="icon-button" aria-label="Notificaciones"><Bell size={18}/><i/></button><div className="avatar avatar-top">SP</div></div></header>
      <div className="content-wrap">
        <div className="page-intro"><div><div className="eyebrow"><span className="live-dot"/> CENTRO DE OPERACIONES COMUNITARIO</div><h1>{section === 'Resumen' ? 'Resumen de salud pública' : section}</h1><p>Orientación preventiva y coordinación asistencial para Coro y el eje Coro–La Vela.</p></div><div className="date-chip"><Clock3 size={15}/> <span>Actualizado recientemente</span></div></div>
        <div className="demo-notice"><span className="notice-icon"><ShieldCheck size={16}/></span><span><strong>Vista de demostración.</strong> Disponibilidad, contactos y actividad mostrados aquí son ilustrativos; confirme los datos con las autoridades sanitarias locales.</span><button aria-label="Más información"><CircleHelp size={16}/></button></div>
        <section className="stats-grid" aria-label="Indicadores de salud pública">
          <Stat icon={Building2} label="Centros en la red" value="12" trend="4 parroquias" detail="Municipio Miranda" color="mint"/>
          <Stat icon={PackageCheck} label="Insumos monitoreados" value="08" trend="2 por verificar" detail="Disponibilidad referencial" color="blue"/>
          <Stat icon={Activity} label="Señales comunitarias" value="02" trend="En seguimiento" detail="Últimas 24 horas" color="amber"/>
          <Stat icon={Syringe} label="Puntos de vacunación" value="06" trend="Consultar horarios" detail="Red de atención primaria" color="violet"/>
        </section>
        <div className="dashboard-grid">
          <section className="panel main-panel"><div className="panel-heading"><div><div className="section-kicker">VIGILANCIA COMUNITARIA</div><h2>Radar epidemiológico</h2></div><button className="text-link" onClick={() => setSection('Radar epidemiológico')}>Ver radar <ArrowUpRight size={15}/></button></div>
            <div className="radar-callout"><div className="radar-pulse"><Activity size={19}/></div><div className="radar-copy"><strong>2 señales en observación</strong><span>Reportes ciudadanos anónimos · datos ilustrativos</span></div><span className="live-badge"><i/> EN VIVO</span></div>
            <div className="signal-list"><Signal title="Síntomas respiratorios" parish="San Gabriel" time="Hace 2 h" count="4 reportes" tone="teal"/><Signal title="Síntomas gastrointestinales" parish="Santa Ana" time="Hace 5 h" count="3 reportes" tone="gold"/></div>
            <div className="radar-footnote"><ShieldCheck size={14}/> Señales por debajo del umbral de alerta. No constituyen un diagnóstico epidemiológico.</div>
          </section>
          <section className="panel orient-panel"><div className="panel-heading"><div><div className="section-kicker">ORIENTACIÓN PREVENTIVA</div><h2>¿Cómo podemos orientarte?</h2></div><div className="helper-mark"><MessageCircleHeart size={19}/></div></div><p className="orient-description">Cuéntanos qué te preocupa. Te ofrecemos información preventiva y opciones de atención cercanas.</p>
            {!submitted ? <div className="ask-form"><label htmlFor="symptom-input">Describe tu consulta</label><textarea id="symptom-input" value={symptoms} onChange={e => setSymptoms(e.target.value)} placeholder="Por ejemplo: quiero saber cómo prevenir el dengue…"/><div className="form-foot"><span>No incluyas datos personales</span><button className="primary-button" onClick={ask} disabled={!symptoms.trim()}>Consultar <ArrowUpRight size={15}/></button></div></div> : <div className={`response-card ${emergency ? 'response-emergency' : ''}`} role="status">{emergency ? <><strong><Siren size={16}/> Busca atención de emergencia ahora</strong><p>Ante estos signos críticos, acude de inmediato al Hospital Universitario Dr. Alfredo Van Grieken o contacta los servicios locales de emergencia. No esperes una respuesta en línea.</p></> : <><strong><ShieldCheck size={16}/> Orientación general</strong><p>Para recibir valoración adecuada, consulta con un profesional de salud en un centro asistencial. Mantén hidratación y observa la evolución de tus síntomas.</p></>}<p className="disclaimer">Esta orientación no es un diagnóstico ni sustituye la evaluación de un profesional. No prescribe medicamentos ni dosis.</p><button className="reset-link" onClick={() => { setSubmitted(false); setSymptoms(''); setEmergency(false) }}>Nueva consulta</button></div>}
            <div className="ethical-note"><ShieldCheck size={14}/> Orientación preventiva · Nunca sustituye la atención médica.</div>
          </section>
          <section className="panel facilities-panel"><div className="panel-heading"><div><div className="section-kicker">ATENCIÓN CERCA DE TI</div><h2>Red ambulatoria</h2></div><button className="text-link" onClick={() => setSection('Red ambulatoria')}>Ver centros <ArrowUpRight size={15}/></button></div><div className="facility-list">{facilities.slice(0, 3).map((item, i) => <div className="facility-row" key={item.name}><div className={`facility-icon ${i === 2 ? 'hospital-icon' : ''}`}><Cross size={17}/></div><div className="facility-info"><strong>{item.name}</strong><span>{item.parish} · {item.type}</span></div><span className={`open-status ${i === 2 ? 'status-red' : ''}`}><i/>{i === 2 ? 'Emergencias' : 'Abierto'}</span></div>)}</div><div className="facility-foot"><MapPin size={14}/> Cobertura en 4 parroquias del Municipio Miranda</div></section>
          <section className="panel supplies-panel"><div className="panel-heading"><div><div className="section-kicker">RECURSOS ESENCIALES</div><h2>Insumos destacados</h2></div><button className="text-link" onClick={() => setSection('Insumos y vacunas')}>Catálogo <ArrowUpRight size={15}/></button></div><div className="supply-list">{supplies.map(item => <div className="supply-row" key={item.name}><div className="supply-icon"><item.icon size={16}/></div><div className="supply-info"><strong>{item.name}</strong><span>{item.group}</span></div><div className={`supply-status ${item.tone}`}><i/>{item.status}</div></div>)}</div><div className="supply-foot"><ShieldCheck size={14}/> Confirma existencias antes de trasladarte.</div></section>
        </div>
        {section !== 'Resumen' && <section className="panel detail-panel"><div className="panel-heading"><div><div className="section-kicker">{section === 'Red ambulatoria' ? 'DIRECTORIO MUNICIPAL' : section === 'Insumos y vacunas' ? 'DISPONIBILIDAD REFERENCIAL' : section === 'Gestión' ? 'PANEL OPERATIVO' : 'ALERTAS COMUNITARIAS'}</div><h2>{section}</h2></div><span className="demo-label">DATOS DE EJEMPLO</span></div>
          {section === 'Red ambulatoria' && <><div className="filters"><label className="search-box"><Search size={16}/><input aria-label="Buscar centros" placeholder="Buscar centro o especialidad" value={query} onChange={e => setQuery(e.target.value)}/></label><select aria-label="Filtrar por parroquia" value={parish} onChange={e => setParish(e.target.value)}><option>Todas las parroquias</option><option>Santa Ana</option><option>San Antonio</option><option>San Gabriel</option><option>Guzmán Guillermo</option><option>Municipio Colina</option></select></div><div className="detail-list">{matchingFacilities.map((f, i) => <div className="detail-row" key={f.name}><div className="facility-icon"><Cross size={17}/></div><div className="facility-info"><strong>{f.name}</strong><span>{f.parish} · {f.type} · {f.hours}</span><div className="tag-list">{f.tags.map(tag => <span key={tag}>{tag}</span>)}</div></div><button className="outline-button" onClick={() => alert('Confirma la dirección y el horario directamente con las autoridades sanitarias locales.')}>Detalles</button></div>)}</div></>}
          {section === 'Insumos y vacunas' && <div className="detail-list">{supplies.map(s => <div className="detail-row" key={s.name}><div className="supply-icon"><s.icon size={17}/></div><div className="facility-info"><strong>{s.name}</strong><span>{s.group} · {s.count}</span></div><span className={`supply-status ${s.tone}`}>{s.status}</span><button className="outline-button" onClick={() => alert('Verificación QR disponible al conectar el servicio institucional de trazabilidad.')}>Verificar QR</button></div>)}</div>}
          {section === 'Radar epidemiológico' && <div className="signal-detail">{['Síntomas respiratorios · San Gabriel · 4 reportes', 'Síntomas gastrointestinales · Santa Ana · 3 reportes'].map(item => <Signal key={item} title={item.split(' · ')[0]} parish={item.split(' · ')[1]} time="Ventana ilustrativa · 24 h" count={item.split(' · ')[2]} tone="teal"/>)}<p className="radar-footnote"><ShieldCheck size={14}/> Las alertas se emiten al cumplir ≥5 reportes similares (≥0,82) en ≤500 m y ≤24 h. Datos de ejemplo; sin alerta activa.</p></div>}
          {section === 'Gestión' && <div className="manager-info"><div className="manager-icon"><Users size={22}/></div><div><strong>Acceso para personal autorizado</strong><p>La administración de centros e inventario requiere autenticación institucional y datos operativos verificados. Este prototipo no modifica registros reales.</p><button className="outline-button" onClick={() => alert('La gestión operativa requiere conectar el backend institucional y habilitar acceso autenticado.')}>Solicitar acceso institucional</button></div></div>}
          {section === 'Orientador' && <div className="orient-inline"><p>El orientador sanitario está disponible en el resumen. Describe tu consulta evitando compartir información identificable.</p><button className="primary-button" onClick={() => { setSection('Resumen'); document.getElementById('symptom-input')?.focus() }}>Ir al orientador</button></div>}
        </section>}
        <footer className="page-footer"><span>© 2026 Coro Salud Pública IA</span><span><ShieldCheck size={13}/> Privacidad y uso responsable</span><span>Municipio Miranda · Estado Falcón</span></footer>
      </div>
    </main>
  </div>
}
function Stat({ icon: Icon, label, value, trend, detail, color }: { icon: typeof LayoutDashboard; label: string; value: string; trend: string; detail: string; color: string }) { return <article className="stat-card"><div className={`stat-icon ${color}`}><Icon size={18}/></div><span className="stat-label">{label}</span><div className="stat-bottom"><strong>{value}</strong><div><span className="stat-trend">{trend}</span><span className="stat-detail">{detail}</span></div></div></article> }
function Signal({ title, parish, time, count, tone }: { title: string; parish: string; time: string; count: string; tone: string }) { return <div className="signal-row"><div className={`signal-dot ${tone}`}/><div className="signal-info"><strong>{title}</strong><span><MapPin size={12}/> {parish} <span className="signal-divider">·</span> {time}</span></div><span className="report-count">{count}</span><ArrowDownRight className="signal-arrow" size={16}/></div> }
