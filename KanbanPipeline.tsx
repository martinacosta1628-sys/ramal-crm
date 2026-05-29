// ─────────────────────────────────────────────────────────────
// KanbanPipeline.tsx — Pipeline interactivo Kanban
// Ramal Viajes CRM
// ─────────────────────────────────────────────────────────────
//
// FEATURES:
//  - 5 columnas: Nuevo · Cotizando · Negociando · Confirmado · No concretado
//  - Drag & drop entre columnas (HTML5 nativo, sin librerías extra)
//  - Panel lateral de detalle por cliente (click en tarjeta)
//  - Selector de etapa desde el panel lateral
//  - Botón "Mover →" en cada tarjeta para avanzar al siguiente estado
//  - Filtro por origen (WhatsApp, Instagram, Referido, Boca a boca)
//  - Buscador por nombre o destino
//  - Fila resumen superior con conteo por columna
//  - Persistencia en Zustand (usa el store existente via consultas)
//
// INTEGRACIÓN CON EL STORE:
//  Los datos vienen de useCRMStore().consultas
//  El estado de cada consulta (EstadoConsulta) mapea 1:1 a las columnas
//  Al mover una tarjeta se llama store.updateConsulta(id, { estado: nuevoEstado })
//
// USO:
//  <KanbanPipeline />   — standalone en /pipeline
//  <KanbanPipeline embedded />  — dentro del Dashboard como panel
//
// ─────────────────────────────────────────────────────────────

import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  MapPin, Phone, Mail, Megaphone, Eye, ArrowRight,
  FilePlus, Plus, Inbox, X, LayoutKanban, BarChart2
} from 'lucide-react'
import { useCRMStore } from '@/data/store'
import { cn, initials, formatMonto } from '@/lib/utils'
import type { EstadoConsulta, Consulta } from '@/data/schema'

// ── Configuración de columnas ────────────────────────────────
const STAGES: {
  id: EstadoConsulta
  label: string
  color: string       // border-left color
  bgHead: string      // header bg
  textHead: string    // header text
  bgDrop: string      // drop zone tint
}[] = [
  { id: 'nuevo',      label: 'Nuevo contacto',  color: '#0C3B6E', bgHead: '#E6F1FB', textHead: '#0C3B6E', bgDrop: '#dceefb' },
  { id: 'cotizando',  label: 'Cotizando',        color: '#185FA5', bgHead: '#EAF3DE', textHead: '#185FA5', bgDrop: '#daf0ce' },
  { id: 'negociando', label: 'Negociando',       color: '#EF9F27', bgHead: '#FAEEDA', textHead: '#854F0B', bgDrop: '#fae3b8' },
  { id: 'confirmado', label: 'Confirmado',       color: '#3B6D11', bgHead: '#EAF3DE', textHead: '#3B6D11', bgDrop: '#d4ecbe' },
  { id: 'perdido',    label: 'No concretado',    color: '#A32D2D', bgHead: '#FCEBEB', textHead: '#A32D2D', bgDrop: '#f9d4d4' },
]

const AVATAR_COLORS = [
  { bg: '#E6F1FB', text: '#0C447C' },
  { bg: '#EAF3DE', text: '#27500A' },
  { bg: '#FAEEDA', text: '#633806' },
  { bg: '#FCEBEB', text: '#791F1F' },
  { bg: '#F1EFE8', text: '#444441' },
]

const ORIGENES = ['WhatsApp', 'Instagram', 'Facebook', 'Referido', 'BocaABoca', 'Web', 'Otro']

// ── Componente principal ─────────────────────────────────────
interface Props { embedded?: boolean }

export default function KanbanPipeline({ embedded = false }: Props) {
  const navigate = useNavigate()
  const { consultas, updateConsulta, cotizaciones } = useCRMStore()
  const [search, setSearch] = useState('')
  const [filterOrigen, setFilterOrigen] = useState<string>('todos')
  const [selectedId, setSelectedId] = useState<string | null>(null)

  // Drag state (refs para no re-render)
  const dragId    = useRef<string | null>(null)
  const dragOver  = useRef<EstadoConsulta | null>(null)
  const [dropTarget, setDropTarget] = useState<EstadoConsulta | null>(null)

  // ── Filtrado ───────────────────────────────────────────────
  const visible = consultas.filter(c => {
    const matchOrigen = filterOrigen === 'todos' || c.origen === filterOrigen
    const q = search.toLowerCase()
    const matchSearch = !q ||
      (c.clienteId ? false : (c.nombreProspecto ?? '').toLowerCase().includes(q)) ||
      c.destino.toLowerCase().includes(q)
    return matchOrigen && matchSearch
  })

  const byStage = (stage: EstadoConsulta) => visible.filter(c => c.estado === stage)

  // ── Drag & Drop ───────────────────────────────────────────
  const handleDragStart = (id: string) => { dragId.current = id }
  const handleDragEnd   = () => { dragId.current = null; setDropTarget(null) }

  const handleDragOver = (e: React.DragEvent, stage: EstadoConsulta) => {
    e.preventDefault()
    dragOver.current = stage
    setDropTarget(stage)
  }
  const handleDragLeave = () => { setDropTarget(null) }
  const handleDrop = (e: React.DragEvent, stage: EstadoConsulta) => {
    e.preventDefault()
    if (dragId.current) {
      updateConsulta(dragId.current, { estado: stage })
    }
    dragId.current = null
    dragOver.current = null
    setDropTarget(null)
  }

  // ── Avanzar al siguiente stage ────────────────────────────
  const moveNext = (c: Consulta, e: React.MouseEvent) => {
    e.stopPropagation()
    const idx = STAGES.findIndex(s => s.id === c.estado)
    const next = STAGES[Math.min(idx + 1, STAGES.length - 1)]
    updateConsulta(c.id, { estado: next.id })
  }

  // ── Panel de detalle ──────────────────────────────────────
  const selected = selectedId ? consultas.find(c => c.id === selectedId) : null
  const clienteCots = selected
    ? cotizaciones.filter(ct => ct.consultaId === selected.id)
    : []

  const displayName = (c: Consulta) =>
    c.nombreProspecto ?? c.clienteId ?? 'Sin nombre'

  const avColor = (c: Consulta) =>
    AVATAR_COLORS[c.id.charCodeAt(c.id.length - 1) % AVATAR_COLORS.length]

  // ── Render ────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full">

      {/* Topbar */}
      {!embedded && (
        <div className="flex items-center justify-between pb-4">
          <div>
            <h1 className="flex items-center gap-2 text-base font-medium text-ramal-dark">
              <LayoutKanban size={16} className="text-ramal-blue" />
              Pipeline de clientes
            </h1>
            <p className="text-xs text-ramal-gray mt-0.5">
              Arrastrá las tarjetas para cambiar el estado · Clic para ver detalle
            </p>
          </div>
          <div className="flex gap-2">
            <button
              className="btn"
              onClick={() => navigate('/consultas/nueva')}
            >
              <Plus size={13} /> Nuevo cliente
            </button>
            <button
              className="btn btn-primary"
              onClick={() => navigate('/reportes/pipeline')}
            >
              <BarChart2 size={13} /> Reporte ↗
            </button>
          </div>
        </div>
      )}

      {/* Fila resumen */}
      <div className="grid grid-cols-5 gap-2 mb-3">
        {STAGES.map(st => {
          const cnt = byStage(st.id).length
          return (
            <div
              key={st.id}
              className="bg-ramal-lgray rounded-md px-3 py-2"
              style={{ borderLeft: `3px solid ${st.color}` }}
            >
              <div className="text-lg font-medium" style={{ color: st.color }}>{cnt}</div>
              <div className="text-2xs text-ramal-gray mt-0.5 leading-tight">{st.label}</div>
            </div>
          )
        })}
      </div>

      {/* Filtros */}
      <div className="flex items-center gap-2 mb-3 flex-wrap">
        {/* Buscador */}
        <div className="relative flex-1 max-w-[200px]">
          <svg className="absolute left-2 top-1/2 -translate-y-1/2 text-ramal-gray w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
          <input
            type="text"
            placeholder="Buscar…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-7 pr-2 py-1 text-xs border border-ramal-line rounded-md bg-white text-ramal-dark focus:outline-none focus:border-ramal-blue"
          />
        </div>
        {/* Filtros origen */}
        {['todos', 'WhatsApp', 'Instagram', 'Referido', 'BocaABoca'].map(f => (
          <button
            key={f}
            onClick={() => setFilterOrigen(f)}
            className={cn(
              'px-3 py-1 text-xs border rounded-full transition-colors',
              filterOrigen === f
                ? 'bg-ramal-navy text-white border-ramal-navy'
                : 'border-ramal-line text-ramal-gray hover:bg-ramal-lgray'
            )}
          >
            {f === 'todos' ? 'Todos' : f === 'BocaABoca' ? 'Boca a boca' : f}
          </button>
        ))}
      </div>

      {/* Board */}
      <div className="flex gap-2 overflow-x-auto pb-2 flex-1">
        {STAGES.map(st => {
          const cards = byStage(st.id)
          const isOver = dropTarget === st.id
          return (
            <div
              key={st.id}
              className="flex flex-col min-w-[170px] flex-1"
              onDragOver={e => handleDragOver(e, st.id)}
              onDragLeave={handleDragLeave}
              onDrop={e => handleDrop(e, st.id)}
            >
              {/* Columna header */}
              <div
                className="flex items-center justify-between px-2.5 py-2 rounded-md mb-1.5"
                style={{ background: st.bgHead }}
              >
                <span className="text-xs font-medium" style={{ color: st.textHead }}>
                  {st.label}
                </span>
                <span
                  className="text-2xs font-medium px-1.5 py-0.5 rounded-full"
                  style={{ background: st.color + '22', color: st.color }}
                >
                  {cards.length}
                </span>
              </div>

              {/* Drop zone */}
              <div
                className={cn(
                  'flex flex-col gap-1.5 flex-1 rounded-md p-1 transition-all min-h-[120px]',
                  isOver ? 'border-2 border-dashed border-ramal-blue' : ''
                )}
                style={isOver ? { background: st.bgDrop } : {}}
              >
                {cards.length === 0 && !isOver && (
                  <div className="flex flex-col items-center justify-center py-6 text-ramal-gray text-2xs opacity-60">
                    <Inbox size={18} className="mb-1.5 opacity-40" />
                    Sin clientes
                  </div>
                )}

                {cards.map(c => {
                  const av = avColor(c)
                  const name = displayName(c)
                  const isSelected = selectedId === c.id
                  return (
                    <div
                      key={c.id}
                      draggable
                      onDragStart={() => handleDragStart(c.id)}
                      onDragEnd={handleDragEnd}
                      onClick={() => setSelectedId(isSelected ? null : c.id)}
                      className={cn(
                        'bg-white border rounded-md px-2.5 py-2 cursor-grab hover:border-ramal-blue/40 transition-colors',
                        isSelected
                          ? 'border-ramal-blue ring-1 ring-ramal-lblue'
                          : 'border-ramal-line'
                      )}
                    >
                      {/* Nombre */}
                      <div className="flex items-center gap-1.5 mb-1.5">
                        <div
                          className="w-6 h-6 rounded-full flex items-center justify-center text-2xs font-medium flex-shrink-0"
                          style={{ background: av.bg, color: av.text }}
                        >
                          {initials(name)}
                        </div>
                        <span className="text-xs font-medium text-ramal-dark truncate">{name}</span>
                      </div>

                      {/* Destino */}
                      <div className="flex items-center gap-1 text-2xs text-ramal-gray mb-1.5 truncate">
                        <MapPin size={10} className="flex-shrink-0" />
                        {c.destino}
                      </div>

                      {/* Meta */}
                      <div className="flex items-center justify-between">
                        <span className="text-2xs text-ramal-gray bg-ramal-lgray border border-ramal-line px-1.5 py-0.5 rounded-full">
                          {c.origen === 'BocaABoca' ? 'Boca a boca' : c.origen}
                        </span>
                        {/* Avanzar stage */}
                        {st.id !== 'confirmado' && st.id !== 'perdido' && (
                          <button
                            title="Avanzar etapa"
                            onClick={e => moveNext(c, e)}
                            className="p-0.5 rounded hover:bg-ramal-lblue text-ramal-gray hover:text-ramal-blue transition-colors"
                          >
                            <ArrowRight size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Agregar */}
              <button
                className="mt-1.5 w-full text-2xs text-ramal-gray border border-dashed border-ramal-line rounded-md py-1.5 hover:border-ramal-blue hover:text-ramal-blue transition-colors"
                onClick={() => navigate(`/consultas/nueva?estado=${st.id}`)}
              >
                <Plus size={11} className="inline mr-0.5" />
                Agregar
              </button>
            </div>
          )
        })}
      </div>

      {/* Panel lateral de detalle */}
      {selected && (
        <div className="fixed top-0 right-0 bottom-0 w-72 bg-white border-l border-ramal-line shadow-sm z-50 overflow-y-auto flex flex-col">
          {/* Header */}
          <div className="sticky top-0 flex items-center justify-between px-4 py-3 border-b border-ramal-line bg-ramal-lgray/60">
            <span className="text-sm font-medium">Detalle del cliente</span>
            <button
              onClick={() => setSelectedId(null)}
              className="w-6 h-6 rounded-full border border-ramal-line flex items-center justify-center hover:bg-ramal-lgray"
            >
              <X size={13} />
            </button>
          </div>

          <div className="p-4 flex flex-col gap-3 flex-1">
            {/* Avatar */}
            {(() => {
              const av = avColor(selected)
              const name = displayName(selected)
              const stage = STAGES.find(s => s.id === selected.estado)!
              return (
                <>
                  <div className="flex flex-col items-center gap-1 pb-3 border-b border-ramal-line">
                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center text-base font-medium"
                      style={{ background: av.bg, color: av.text }}
                    >
                      {initials(name)}
                    </div>
                    <div className="text-sm font-medium text-ramal-dark mt-1">{name}</div>
                    <div className="text-xs text-ramal-gray">{selected.destino}</div>
                    <span
                      className="text-2xs font-medium px-2.5 py-0.5 rounded-full mt-1"
                      style={{ background: stage.bgHead, color: stage.textHead }}
                    >
                      {stage.label}
                    </span>
                  </div>

                  {/* Datos */}
                  <div>
                    <div className="text-2xs font-medium text-ramal-gray uppercase tracking-wide mb-2">Contacto</div>
                    <div className="flex flex-col gap-1.5 text-xs">
                      {selected.telefonoProspecto && (
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1 text-ramal-gray"><Phone size={11} />Teléfono</span>
                          <span className="font-medium">{selected.telefonoProspecto}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1 text-ramal-gray"><Megaphone size={11} />Origen</span>
                        <span className="font-medium">{selected.origen === 'BocaABoca' ? 'Boca a boca' : selected.origen}</span>
                      </div>
                    </div>
                  </div>

                  {/* Notas */}
                  {selected.notas && (
                    <div>
                      <div className="text-2xs font-medium text-ramal-gray uppercase tracking-wide mb-1.5">Notas</div>
                      <p className="text-xs text-ramal-gray leading-relaxed bg-ramal-lgray rounded-md p-2">
                        {selected.notas}
                      </p>
                    </div>
                  )}

                  {/* Cotizaciones vinculadas */}
                  {clienteCots.length > 0 && (
                    <div>
                      <div className="text-2xs font-medium text-ramal-gray uppercase tracking-wide mb-2">
                        Cotizaciones ({clienteCots.length})
                      </div>
                      {clienteCots.map(ct => (
                        <div key={ct.id} className="flex items-center justify-between text-xs py-1.5 border-b border-ramal-line last:border-0">
                          <span className="text-ramal-gray">{ct.destino}</span>
                          <span className="font-medium text-ramal-blue">{formatMonto(ct.monto)}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Cambiar etapa */}
                  <div>
                    <div className="text-2xs font-medium text-ramal-gray uppercase tracking-wide mb-1.5">Cambiar etapa</div>
                    <select
                      value={selected.estado}
                      onChange={e => updateConsulta(selected.id, { estado: e.target.value as EstadoConsulta })}
                      className="w-full text-xs px-2.5 py-1.5 border border-ramal-line rounded-md bg-white text-ramal-dark focus:outline-none focus:border-ramal-blue"
                    >
                      {STAGES.map(s => (
                        <option key={s.id} value={s.id}>{s.label}</option>
                      ))}
                    </select>
                  </div>

                  {/* Acciones */}
                  <div className="flex gap-2 mt-auto pt-3 border-t border-ramal-line">
                    <button
                      className="btn btn-primary flex-1 justify-center text-xs"
                      onClick={() => navigate(`/clientes/${selected.clienteId ?? 'nuevo'}`)}
                    >
                      <Eye size={12} /> Ver ficha
                    </button>
                    <button
                      className="btn flex-1 justify-center text-xs"
                      onClick={() => navigate(`/cotizaciones/nueva?consultaId=${selected.id}`)}
                    >
                      <FilePlus size={12} /> Cotizar
                    </button>
                  </div>
                </>
              )
            })()}
          </div>
        </div>
      )}
    </div>
  )
}
