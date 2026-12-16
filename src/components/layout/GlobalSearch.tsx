import { useEffect, useId, useMemo, useRef, useState } from "react"
import { useLocation, useNavigate, useSearchParams } from "react-router-dom"
import { Cpu, FolderKanban, Loader2, Search, User as UserIcon } from "lucide-react"
import api from "@/api/axios"
import { StatusBadge } from "@/components/common/StatusBadge"
import { cn } from "@/lib/utils"

type ProjectHit = {
  id: string
  name: string
  status?: string | null
  academic_period?: string | null
  level?: number | null
  career?: { name: string } | null
}
type SkillHit = { id: string; name: string; projects: number }
type UserHit = { id: string; name: string; email: string; role?: { name: string } | null }
type Results = { q: string; projects: ProjectHit[]; skills: SkillHit[]; users?: UserHit[] }

type Item = {
  key: string
  group: "Proyectos" | "Tecnologías" | "Usuarios"
  title: string
  detail: string
  to: string
  status?: string | null
}

const MIN_CHARS = 2
const ROLE_LABEL: Record<string, string> = { ADMIN: "Administrador", TEACHER: "Docente", USER: "Estudiante" }

/**
 * FE-04: buscador global de la barra superior. Mientras se escribe muestra
 * proyectos, tecnologías y (solo ADMIN) usuarios; Enter sin elegir un
 * resultado abre el panel de proyectos filtrado.
 */
export function GlobalSearch() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [query, setQuery] = useState(params.get("q") || "")
  const [results, setResults] = useState<Results | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const boxRef = useRef<HTMLFormElement>(null)
  const listId = useId()

  const term = query.trim()

  // En el panel de proyectos el campo refleja el filtro ?q= aplicado
  const location = useLocation()
  const urlQ = location.pathname === "/projects" ? params.get("q") : null
  useEffect(() => { if (urlQ !== null) setQuery(urlQ) }, [urlQ])

  // Atajo Ctrl/Cmd + K para enfocar la búsqueda
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  // Cierra la lista al hacer clic fuera
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", onDown)
    return () => document.removeEventListener("mousedown", onDown)
  }, [])

  // Búsqueda con retardo; se descarta la respuesta si el texto ya cambió
  useEffect(() => {
    if (term.length < MIN_CHARS) {
      setResults(null)
      setLoading(false)
      return
    }
    setLoading(true)
    setFailed(false)
    const ctrl = new AbortController()
    const t = setTimeout(() => {
      api
        .get<Results>("/api/search", { params: { q: term }, signal: ctrl.signal })
        .then((res) => { setResults(res.data); setActive(-1) })
        .catch((err) => { if (err?.code !== "ERR_CANCELED") { setResults(null); setFailed(true) } })
        .finally(() => { if (!ctrl.signal.aborted) setLoading(false) })
    }, 300)
    return () => { clearTimeout(t); ctrl.abort() }
  }, [term])

  const items: Item[] = useMemo(() => {
    if (!results) return []
    const out: Item[] = []
    for (const p of results.projects) {
      const bits = [p.career?.name, p.level ? `Nivel ${p.level}` : null, p.academic_period].filter(Boolean)
      out.push({ key: `p-${p.id}`, group: "Proyectos", title: p.name, detail: bits.join(" · "), to: `/projects/${p.id}`, status: p.status })
    }
    for (const s of results.skills) {
      out.push({
        key: `s-${s.id}`, group: "Tecnologías", title: s.name,
        detail: `${s.projects} proyecto${s.projects === 1 ? "" : "s"}`,
        to: `/projects?q=${encodeURIComponent(s.name)}`,
      })
    }
    for (const u of results.users ?? []) {
      out.push({
        key: `u-${u.id}`, group: "Usuarios", title: u.name,
        detail: [u.email, u.role?.name ? ROLE_LABEL[u.role.name] ?? u.role.name : null].filter(Boolean).join(" · "),
        to: `/admin/usuarios?q=${encodeURIComponent(u.email)}`,
      })
    }
    return out
  }, [results])

  const go = (to: string) => {
    setOpen(false)
    setActive(-1)
    inputRef.current?.blur()
    navigate(to)
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (open && active >= 0 && items[active]) return go(items[active].to)
    go(term ? `/projects?q=${encodeURIComponent(term)}` : "/projects")
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") { setOpen(false); setActive(-1); return }
    if (!items.length) return
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setActive((i) => (i + 1) % items.length) }
    if (e.key === "ArrowUp") { e.preventDefault(); setOpen(true); setActive((i) => (i <= 0 ? items.length - 1 : i - 1)) }
  }

  const showPanel = open && term.length >= MIN_CHARS
  const optionId = (i: number) => `${listId}-opt-${i}`

  return (
    <form ref={boxRef} onSubmit={submit} className="relative min-w-0 flex-1 max-w-xl" role="search">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
      <input
        ref={inputRef}
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="Buscar proyectos, tecnologías…"
        aria-label="Buscar en el repositorio"
        role="combobox"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showPanel && active >= 0 ? optionId(active) : undefined}
        className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-14 text-sm outline-none transition focus:border-brand-600 focus:bg-white focus:ring-2 focus:ring-brand-600/20"
      />
      <kbd className="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-500 lg:block">
        Ctrl K
      </kbd>

      {showPanel && (
        <div className="absolute left-0 top-full z-30 mt-1.5 w-full min-w-[18rem] overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
          <ul id={listId} role="listbox" aria-label="Resultados de búsqueda" className="max-h-[min(70vh,28rem)] overflow-y-auto py-1">
            {loading && !results && (
              <li className="flex items-center gap-2 px-3 py-3 text-sm text-slate-500">
                <Loader2 className="size-4 animate-spin" /> Buscando…
              </li>
            )}
            {failed && !loading && (
              <li className="px-3 py-3 text-sm text-red-600">No se pudo buscar. Intenta de nuevo.</li>
            )}
            {results && !items.length && !loading && (
              <li className="px-3 py-3 text-sm text-slate-500">Sin resultados para «{term}».</li>
            )}
            {items.map((it, i) => {
              const Icon = it.group === "Proyectos" ? FolderKanban : it.group === "Tecnologías" ? Cpu : UserIcon
              const header = i === 0 || items[i - 1].group !== it.group
              return (
                <li key={it.key} role="presentation">
                  {header && (
                    <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500" aria-hidden>
                      {it.group}
                    </p>
                  )}
                  <div
                    id={optionId(i)}
                    role="option"
                    aria-selected={i === active}
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(it.to)}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 px-3 py-2 text-sm",
                      i === active ? "bg-slate-100" : "hover:bg-slate-50"
                    )}
                  >
                    <Icon className="size-4 shrink-0 text-slate-500" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-slate-900">{it.title}</span>
                      {it.detail && <span className="block truncate text-xs text-slate-500">{it.detail}</span>}
                    </span>
                    {it.status && <StatusBadge status={it.status} className="hidden sm:inline-flex" />}
                  </div>
                </li>
              )
            })}
          </ul>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => go(`/projects?q=${encodeURIComponent(term)}`)}
            className="flex w-full items-center gap-2 border-t border-slate-200 px-3 py-2.5 text-left text-sm text-brand-700 hover:bg-slate-50"
          >
            <Search className="size-4 shrink-0" />
            <span className="truncate">Ver todos los proyectos con «{term}»</span>
            {loading && results && <Loader2 className="ml-auto size-4 shrink-0 animate-spin text-slate-500" />}
          </button>
        </div>
      )}
    </form>
  )
}
