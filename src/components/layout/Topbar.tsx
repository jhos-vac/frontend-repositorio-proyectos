import { useEffect, useState } from "react"
import { useNavigate, useLocation } from "react-router-dom"
import { CalendarDays, Menu, Plus } from "lucide-react"
import api from "@/api/axios"
import { Button } from "@/components/ui/button"
import { useAuthStore } from "@/store/authStore"
import { usePeriodStore } from "@/store/periodStore"
import { ThemeToggle } from "@/components/common/ThemeToggle"
import { GlobalSearch } from "@/components/layout/GlobalSearch"
import { NotificationBell } from "@/components/layout/NotificationBell"

type Period = { id: string; name: string }

export function Topbar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const navigate = useNavigate()
  const location = useLocation()
  const user = useAuthStore((s) => s.user)
  const { period, setPeriod } = usePeriodStore()
  const [periods, setPeriods] = useState<Period[]>([])

  const roleName = user?.role?.name
  const canCreate = !!roleName // estudiantes también registran proyectos (quedan pendientes de revisión)

  useEffect(() => {
    api.get("/api/period").then((res) => setPeriods(res.data || [])).catch(() => setPeriods([]))
  }, [])

  return (
    <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur md:px-8">
      <button
        onClick={onOpenMenu}
        className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        aria-label="Abrir menú"
      >
        <Menu className="size-5" />
      </button>

      <GlobalSearch />

      <div className="ml-auto flex shrink-0 items-center gap-2">
        {<label className="relative hidden sm:block">
          <CalendarDays className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-slate-500" />
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value)}
            aria-label="Período académico"
            className="h-10 max-w-44 truncate appearance-none xl:max-w-none rounded-lg border border-slate-200 bg-white pl-8 pr-8 text-sm text-slate-700 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
          >
            <option value="">Todos los períodos</option>
            {periods.map((p) => (
              <option key={p.id} value={p.name}>{p.name}</option>
            ))}
          </select>
        </label>}

        <NotificationBell />
        <ThemeToggle />

        {canCreate && (
          <Button
            onClick={() => navigate("/projects?nuevo=1", { state: { at: location.key } })}
            className="h-10 gap-1.5"
            aria-label="Registrar proyecto"
          >
            <Plus className="size-4" />
            <span className="hidden lg:inline">Registrar proyecto</span>
          </Button>
        )}
      </div>
    </header>
  )
}
