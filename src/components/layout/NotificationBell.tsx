import { useCallback, useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { Bell, CheckCheck, CircleDot, GitBranch, Loader2, Trash2, UserCheck, FolderPlus } from "lucide-react"
import api from "@/api/axios"
import { timeAgo } from "@/lib/format"
import { cn } from "@/lib/utils"

type Notification = {
  id: string
  type: "assignment" | "project_created" | "project_branched" | "project_status" | "project_deleted" | string
  title: string
  body?: string | null
  projectId?: string | null
  readAt?: string | null
  createdAt: string
}

const POLL_MS = 60_000

const ICONS: Record<string, typeof Bell> = {
  assignment: UserCheck,
  project_created: FolderPlus,
  project_branched: GitBranch,
  project_status: CircleDot,
  project_deleted: Trash2,
}

/**
 * FE-05: campana de la barra superior. Muestra las notificaciones del usuario
 * con el contador de no leídas; se actualiza cada minuto y al volver a la pestaña.
 * Abrir una la marca como leída y lleva al proyecto (si sigue existiendo).
 */
export function NotificationBell() {
  const navigate = useNavigate()
  const [items, setItems] = useState<Notification[]>([])
  const [unread, setUnread] = useState(0)
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const boxRef = useRef<HTMLDivElement>(null)

  const load = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true)
    try {
      const res = await api.get<{ data: Notification[]; unread: number }>("/api/notifications", { params: { limit: 20 } })
      setItems(res.data.data)
      setUnread(res.data.unread)
      setFailed(false)
    } catch {
      setFailed(true)
    } finally {
      if (showSpinner) setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(() => { if (document.visibilityState === "visible") load() }, POLL_MS)
    const onVisible = () => { if (document.visibilityState === "visible") load() }
    document.addEventListener("visibilitychange", onVisible)
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onVisible) }
  }, [load])

  // Cierra al hacer clic fuera o con Escape
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false) }
    document.addEventListener("mousedown", onDown)
    document.addEventListener("keydown", onKey)
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey) }
  }, [open])

  const toggle = () => {
    const next = !open
    setOpen(next)
    if (next) load(true)
  }

  const openItem = async (n: Notification) => {
    if (!n.readAt) {
      const now = new Date().toISOString()
      setItems((list) => list.map((x) => (x.id === n.id ? { ...x, readAt: now } : x)))
      setUnread((u) => Math.max(0, u - 1))
      api.patch(`/api/notifications/${n.id}/read`).catch(() => load())
    }
    if (n.projectId) {
      setOpen(false)
      navigate(`/projects/${n.projectId}`)
    }
  }

  const readAll = async () => {
    const now = new Date().toISOString()
    setItems((list) => list.map((x) => (x.readAt ? x : { ...x, readAt: now })))
    setUnread(0)
    try { await api.patch("/api/notifications/read-all") } catch { load() }
  }

  const badge = unread > 99 ? "99+" : String(unread)

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={unread ? `Notificaciones: ${unread} sin leer` : "Notificaciones"}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative flex size-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
      >
        <Bell className="size-5" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white">
            {badge}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notificaciones"
          className="absolute right-0 top-full z-30 mt-1.5 w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-2.5">
            <p className="text-sm font-semibold text-slate-900">Notificaciones</p>
            <button
              type="button"
              onClick={readAll}
              disabled={!unread}
              className="flex items-center gap-1 rounded px-1.5 py-1 text-xs font-medium text-brand-700 hover:bg-slate-50 disabled:cursor-default disabled:text-slate-400 disabled:hover:bg-transparent"
            >
              <CheckCheck className="size-3.5" /> Marcar todas como leídas
            </button>
          </div>

          <ul className="max-h-[min(70vh,26rem)] divide-y divide-slate-100 overflow-y-auto">
            {loading && !items.length && (
              <li className="flex items-center gap-2 px-3 py-4 text-sm text-slate-500">
                <Loader2 className="size-4 animate-spin" /> Cargando…
              </li>
            )}
            {failed && !items.length && !loading && (
              <li className="px-3 py-4 text-sm text-red-600">No se pudieron cargar las notificaciones.</li>
            )}
            {!loading && !failed && !items.length && (
              <li className="px-3 py-6 text-center text-sm text-slate-500">No tienes notificaciones.</li>
            )}
            {items.map((n) => {
              const Icon = ICONS[n.type] ?? Bell
              const clickable = !!n.projectId || !n.readAt
              return (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => openItem(n)}
                    disabled={!clickable}
                    className={cn(
                      "flex w-full gap-3 px-3 py-3 text-left text-sm",
                      clickable ? "hover:bg-slate-50" : "cursor-default",
                      !n.readAt && "bg-brand-50"
                    )}
                  >
                    <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600">
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1 leading-snug">
                      <span className={cn("block text-slate-900", !n.readAt && "font-semibold")}>{n.title}</span>
                      {n.body && <span className="mt-0.5 block text-xs text-slate-600">{n.body}</span>}
                      <span className="mt-1 block text-xs text-slate-500">{timeAgo(n.createdAt)}</span>
                    </span>
                    {!n.readAt && <span className="mt-2 size-2 shrink-0 rounded-full bg-brand-600" aria-label="Sin leer" />}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
