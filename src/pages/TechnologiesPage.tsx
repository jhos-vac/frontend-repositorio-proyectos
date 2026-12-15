import { useCallback, useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { ChevronDown, ChevronRight, Cpu, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react"
import api from "@/api/axios"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { EmptyState } from "@/components/common/EmptyState"
import { apiError } from "@/lib/types"
import { useAuthStore } from "@/store/authStore"

type Tech = {
  id: string
  name: string
  description?: string | null
  createdById?: string | null
  _count?: { projectSkills: number }
}
type TechProject = { id: string; name: string; status: string; career?: { name: string } | null }

/** RF-31 (FE-09): catálogo de tecnologías con los proyectos que usan cada una. */
export default function TechnologiesPage() {
  const user = useAuthStore((s) => s.user)
  const isAdmin = user?.role?.name === "ADMIN"
  const canEdit = (t: Tech) => isAdmin || (!!user?.id && t.createdById === user.id)

  const [techs, setTechs] = useState<Tech[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [search, setSearch] = useState("")
  const [onlyMine, setOnlyMine] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const [projects, setProjects] = useState<Record<string, TechProject[] | "loading" | "error">>({})
  const [dialog, setDialog] = useState<"create" | "edit" | null>(null)
  const [editing, setEditing] = useState<Tech | null>(null)
  const [form, setForm] = useState({ name: "", description: "" })
  const [formErr, setFormErr] = useState("")
  const [deleting, setDeleting] = useState<Tech | null>(null)

  const flash = (ok: boolean, text: string) => { setMsg({ ok, text }); setTimeout(() => setMsg(null), 4500) }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await api.get("/api/skills?limit=1000")
      const list: Tech[] = Array.isArray(res.data) ? res.data : (res.data.data || [])
      setTechs(list.sort((a, b) => a.name.localeCompare(b.name, "es", { sensitivity: "base" })))
    } catch (e) { flash(false, apiError(e, "No se pudo cargar las tecnologías.")) } finally { setLoading(false) }
  }, [])
  useEffect(() => { load() }, [load])

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase()
    return techs.filter((t) =>
      (!term || t.name.toLowerCase().includes(term) || (t.description || "").toLowerCase().includes(term)) &&
      (!onlyMine || t.createdById === user?.id))
  }, [techs, search, onlyMine, user?.id])

  const toggle = async (t: Tech) => {
    if (open === t.id) return setOpen(null)
    setOpen(t.id)
    if (Array.isArray(projects[t.id])) return
    setProjects((p) => ({ ...p, [t.id]: "loading" }))
    try {
      const res = await api.get(`/api/projects/skill/${t.id}`)
      setProjects((p) => ({ ...p, [t.id]: res.data as TechProject[] }))
    } catch { setProjects((p) => ({ ...p, [t.id]: "error" })) }
  }

  const openCreate = () => { setEditing(null); setForm({ name: "", description: "" }); setFormErr(""); setDialog("create") }
  const openEdit = (t: Tech) => { setEditing(t); setForm({ name: t.name, description: t.description || "" }); setFormErr(""); setDialog("edit") }

  const save = async () => {
    setFormErr("")
    const body = { name: form.name.trim(), description: form.description.trim() }
    if (!body.name) return setFormErr("El nombre es obligatorio.")
    if (!body.description) return setFormErr("La descripción es obligatoria.")
    setBusy(true)
    try {
      if (editing) await api.patch(`/api/skills/${editing.id}`, body)
      else await api.post("/api/skills", body)
      flash(true, editing ? "Cambios guardados." : "Tecnología creada.")
      setDialog(null); await load()
    } catch (e) { setFormErr(apiError(e)) } finally { setBusy(false) }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setBusy(true)
    try {
      await api.delete(`/api/skills/${deleting.id}`)
      flash(true, `«${deleting.name}» eliminada.`)
      if (open === deleting.id) setOpen(null)
      setDeleting(null); await load()
    } catch (e) { flash(false, apiError(e)); setDeleting(null) } finally { setBusy(false) }
  }

  const count = (t: Tech) => t._count?.projectSkills ?? 0
  const inUse = deleting ? count(deleting) : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Tecnologías</h1>
          <p className="mt-1 text-sm text-slate-500">Tecnologías y palabras clave que se asignan a los proyectos. Despliega una para ver qué proyectos la usan.</p>
        </div>
        <Button onClick={openCreate} className="gap-1.5"><Plus className="size-4" /> Nueva tecnología</Button>
      </div>

      {msg && <div role="status" className={`rounded-lg border px-4 py-3 text-sm ${msg.ok ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-700"}`}>{msg.text}</div>}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar tecnología…" aria-label="Buscar tecnología" className="pl-9" />
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} className="size-4 accent-brand-600" />
          Solo las que creé
        </label>
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500"><Loader2 className="mr-2 size-5 animate-spin" /> Cargando…</div>
      ) : rows.length === 0 ? (
        <EmptyState icon={Cpu} title={techs.length ? "Sin resultados" : "Aún no hay tecnologías"} description={techs.length ? "Prueba con otro término de búsqueda." : "Crea la primera para poder asignarla a los proyectos."} />
      ) : (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {rows.map((t) => {
            const list = projects[t.id]
            const expanded = open === t.id
            return (
              <li key={t.id}>
                <div className="flex items-center gap-2 px-3 py-3 sm:px-4">
                  <button
                    type="button"
                    onClick={() => toggle(t)}
                    aria-expanded={expanded}
                    className="flex min-w-0 flex-1 items-start gap-2 rounded-md text-left hover:text-brand-700"
                  >
                    {expanded ? <ChevronDown className="mt-0.5 size-4 shrink-0 text-slate-400" /> : <ChevronRight className="mt-0.5 size-4 shrink-0 text-slate-400" />}
                    <span className="min-w-0">
                      <span className="block break-words font-medium text-slate-900">{t.name}</span>
                      {t.description && <span className="block break-words text-xs text-slate-500">{t.description}</span>}
                    </span>
                  </button>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600" title="Proyectos que la usan">
                    {count(t)} {count(t) === 1 ? "proyecto" : "proyectos"}
                  </span>
                  {canEdit(t) && (
                    <div className="flex shrink-0">
                      <Button variant="ghost" size="icon" aria-label={`Editar ${t.name}`} onClick={() => openEdit(t)}><Pencil className="size-4" /></Button>
                      <Button variant="ghost" size="icon" aria-label={`Eliminar ${t.name}`} className="text-red-600 hover:bg-red-50" onClick={() => setDeleting(t)}><Trash2 className="size-4" /></Button>
                    </div>
                  )}
                </div>
                {expanded && (
                  <div className="border-t border-slate-100 bg-slate-50 px-4 py-3 pl-10 text-sm">
                    {list === "loading" || list === undefined ? (
                      <span className="flex items-center gap-2 text-slate-500"><Loader2 className="size-4 animate-spin" /> Cargando proyectos…</span>
                    ) : list === "error" ? (
                      <span className="text-red-700">No se pudo cargar los proyectos.</span>
                    ) : list.length === 0 ? (
                      <span className="text-slate-500">Ningún proyecto usa esta tecnología.</span>
                    ) : (
                      <ul className="space-y-1.5">
                        {list.map((p) => (
                          <li key={p.id} className="flex flex-wrap items-baseline gap-x-2">
                            <Link to={`/projects/${p.id}`} className="break-words font-medium text-brand-700 hover:underline">{p.name}</Link>
                            <span className="text-xs text-slate-500">{[p.career?.name, p.status === "completado" ? "Completado" : "En progreso"].filter(Boolean).join(" · ")}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <Dialog open={!!dialog} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar tecnología" : "Nueva tecnología"}</DialogTitle>
            <DialogDescription>Aparecerá en la lista de tecnologías al registrar o editar un proyecto.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="t-name">Nombre</Label>
              <Input id="t-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-desc">Descripción</Label>
              <Input id="t-desc" value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} />
            </div>
          </div>
          {formErr && <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{formErr}</p>}
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setDialog(null)}>Cancelar</Button>
            <Button onClick={save} disabled={busy}>{busy ? "Guardando…" : "Guardar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Eliminar tecnología</DialogTitle>
            <DialogDescription>
              {inUse > 0
                ? `«${deleting?.name ?? ""}» está en ${inUse} ${inUse === 1 ? "proyecto" : "proyectos"}; se quitará de ${inUse === 1 ? "él" : "ellos"}. Los proyectos no se borran. No se puede deshacer.`
                : `Se eliminará «${deleting?.name ?? ""}». No se puede deshacer.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setDeleting(null)}>Cancelar</Button>
            <Button variant="destructive" disabled={busy} onClick={confirmDelete}>Eliminar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
