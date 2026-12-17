import { useEffect, useMemo, useState } from 'react'
import { m } from 'framer-motion'
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import type { AuthenticatedUser } from '../../auth/types/auth-types'
import { projectsApi } from '../../projects/api/projects-api'
import type {
  ProjectCatalogFiltersOptions,
  ProjectCatalogPage,
  ProjectCatalogSort,
  ProjectSummary,
} from '../../projects/types/project-types'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { NotificationModal } from '../../../shared/ui/notification-modal'
import { PublicLayout } from '../../../shared/ui/public-layout'

interface ExplorePageProps {
  onNavigate: (path: string) => void
  user?: AuthenticatedUser | null
  onLogout?: () => Promise<void>
}

const pageSize = 20

const emptyPage: ProjectCatalogPage = {
  items: [],
  page: 1,
  pageSize,
  total: 0,
  totalPages: 0,
}

type PaginationItem = number | 'ellipsis'

function buildPaginationItems(
  currentPage: number,
  totalPages: number,
): PaginationItem[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, index) => index + 1)
  }

  if (currentPage <= 2) {
    return [1, 2, 3, 'ellipsis', totalPages]
  }

  if (currentPage === 3) {
    return [1, 2, 3, 4, 'ellipsis', totalPages]
  }

  if (currentPage >= totalPages - 1) {
    return [1, 'ellipsis', totalPages - 2, totalPages - 1, totalPages]
  }

  if (currentPage === totalPages - 2) {
    return [
      1,
      'ellipsis',
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ]
  }

  return [
    1,
    'ellipsis',
    currentPage - 1,
    currentPage,
    currentPage + 1,
    'ellipsis',
    totalPages,
  ]
}

function personName(person: ProjectSummary['owner']): string {
  return `${person.firstName} ${person.lastName}`.trim()
}

const countFormatter = new Intl.NumberFormat('es-EC', {
  notation: 'compact',
  maximumFractionDigits: 1,
})

function formatCount(value: number): string {
  return countFormatter.format(value)
}

function publicationYear(project: ProjectSummary): string {
  const date = new Date(project.publishedAt ?? project.createdAt)
  return Number.isNaN(date.getTime()) ? '' : String(date.getUTCFullYear())
}

export function ExplorePage({
  onNavigate,
  user,
  onLogout,
}: ExplorePageProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [submittedTerm, setSubmittedTerm] = useState('')
  const [universityId, setUniversityId] = useState('')
  const [facultyId, setFacultyId] = useState('')
  const [careerId, setCareerId] = useState('')
  const [sort, setSort] = useState<ProjectCatalogSort>('recent')
  const [page, setPage] = useState(1)
  const [catalogState, setCatalogState] = useState<{
    key: string
    data: ProjectCatalogPage
    error: string
  }>({ key: '', data: emptyPage, error: '' })
  const [filterOptions, setFilterOptions] =
    useState<ProjectCatalogFiltersOptions | null>(null)
  const [isLoadingFilters, setIsLoadingFilters] = useState(true)
  const [reloadToken, setReloadToken] = useState(0)
  const [actionError, setActionError] = useState('')

  const requestKey = JSON.stringify([
    submittedTerm.trim(),
    universityId,
    facultyId,
    careerId,
    page,
    pageSize,
    sort,
    reloadToken,
  ])
  const activeCatalogState =
    catalogState.key === requestKey ? catalogState : null
  const catalog = activeCatalogState?.data ?? emptyPage
  const isLoading = activeCatalogState === null
  const errorMessage = activeCatalogState?.error ?? ''
  const faculties = useMemo(
    () =>
      (filterOptions?.faculties ?? []).filter(
        (faculty) => !universityId || faculty.universityId === universityId,
      ),
    [filterOptions, universityId],
  )
  const careers = useMemo(
    () =>
      (filterOptions?.careers ?? []).filter(
        (career) => !facultyId || career.facultyId === facultyId,
      ),
    [facultyId, filterOptions],
  )
  const paginationItems = useMemo(
    () => buildPaginationItems(catalog.page, catalog.totalPages),
    [catalog.page, catalog.totalPages],
  )

  useEffect(() => {
    const controller = new AbortController()
    void projectsApi
      .getPublicFilters(controller.signal)
      .then(setFilterOptions)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setActionError(
            getApiErrorMessage(
              error,
              'No se pudieron cargar las opciones de filtros.',
            ),
          )
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoadingFilters(false)
      })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    void projectsApi
      .listPublic(
        {
          q: submittedTerm.trim(),
          universityId: universityId || undefined,
          facultyId: facultyId || undefined,
          careerId: careerId || undefined,
          page,
          pageSize,
          sort,
        },
        controller.signal,
      )
      .then((result) => {
        if (!controller.signal.aborted) {
          setCatalogState({ key: requestKey, data: result, error: '' })
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setCatalogState({
            key: requestKey,
            data: emptyPage,
            error: getApiErrorMessage(
              error,
              'No se pudo cargar el catálogo. Inténtalo nuevamente.',
            ),
          })
        }
      })

    return () => controller.abort()
  }, [careerId, facultyId, page, reloadToken, requestKey, sort, submittedTerm, universityId])

  const resetPage = () => setPage(1)

  const goToPage = (nextPage: number) => {
    setPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const updateUniversity = (value: string) => {
    setUniversityId(value)
    setFacultyId('')
    setCareerId('')
    resetPage()
  }

  const updateFaculty = (value: string) => {
    setFacultyId(value)
    setCareerId('')
    resetPage()
  }

  const clearFilters = () => {
    setSearchTerm('')
    setSubmittedTerm('')
    setUniversityId('')
    setFacultyId('')
    setCareerId('')
    setSort('recent')
    setPage(1)
  }

  const hasActiveFilters = Boolean(
    submittedTerm.trim() ||
      universityId ||
      facultyId ||
      careerId ||
      sort !== 'recent',
  )

  return (
    <PublicLayout
      currentPath="/explorar"
      onNavigate={onNavigate}
      user={user}
      onLogout={onLogout}
    >
      <section className="explore-hero page-container">
        <m.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          
          <h1>Explorar proyectos</h1>
          <p>
            Encuentra iniciativas académicas, conoce a sus autores y descubre
            nuevas líneas de colaboración entre universidades.
          </p>
        </m.div>

        <form
          className="explore-search"
          role="search"
          onSubmit={(event) => {
            event.preventDefault()
            setSubmittedTerm(searchTerm)
            resetPage()
          }}
        >
          <label className="visually-hidden" htmlFor="explore-search">
            Buscar proyectos
          </label>
          <input
            id="explore-search"
            type="search"
            placeholder="Busca por título o descripción"
            value={searchTerm}
            onChange={(event) => {
              const nextValue = event.target.value
              setSearchTerm(nextValue)
              if (nextValue === '' && submittedTerm !== '') {
                setSubmittedTerm('')
                resetPage()
              }
            }}
          />
          <button
            className="explore-search-button"
            type="submit"
            aria-label="Buscar proyectos"
          >
            <Search size={20} aria-hidden="true" />
          </button>
        </form>
      </section>

      <section className="explore-workspace page-container">
        <div className="explore-results">
          <div className="explore-results-heading">
            
            <span className="count-pill">
              {isLoading ? 'Cargando…' : `${catalog.total} Resultados`}
            </span>
          </div>

          {errorMessage ? (
            <div className="explore-empty-state" role="alert">
              <h2>No se pudo cargar el catálogo</h2>
              <p>{errorMessage}</p>
              <button
                className="button button-primary"
                type="button"
                onClick={() => setReloadToken((current) => current + 1)}
              >
                Reintentar
              </button>
            </div>
          ) : isLoading ? (
            <div className="project-card-list" aria-label="Cargando proyectos">
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  className="project-card project-card-skeleton"
                  key={`skeleton-${index}`}
                  aria-hidden="true"
                />
              ))}
            </div>
          ) : catalog.items.length === 0 ? (
            <div className="explore-empty-state">
              <span className="explore-empty-icon">
                <Search size={25} aria-hidden="true" />
              </span>
              <h2>
                {submittedTerm || universityId || facultyId || careerId
                  ? 'No encontramos proyectos con esos filtros'
                  : 'Aún no hay proyectos publicados'}
              </h2>
              <p>
                {submittedTerm || universityId || facultyId || careerId
                  ? 'Prueba con otros términos o limpia los filtros para volver a empezar.'
                  : 'Cuando se publiquen proyectos académicos, aparecerán aquí.'}
              </p>
              <button
                className="button button-secondary"
                type="button"
                onClick={clearFilters}
              >
                Limpiar filtros
              </button>
            </div>
          ) : (
            <>
              <div className="project-table-shell">
                <table
                  className="project-table"
                  aria-label="Proyectos publicados"
                >
                  <thead>
                    <tr>
                      <th scope="col">Título</th>
                      <th scope="col">Autor</th>
                      <th scope="col">Director</th>
                      <th scope="col">Año</th>
                      <th scope="col">Institución</th>
                      <th scope="col" className="project-table-number">
                        Vistas
                      </th>
                      <th scope="col" className="project-table-number">
                        Likes
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {catalog.items.map((project) => (
                      <tr key={project.id}>
                        <td className="project-table-title-cell">
                          <button
                            className="project-card-title"
                            type="button"
                            onClick={() =>
                              onNavigate(`/proyectos/${project.id}`)
                            }
                          >
                            {project.title}
                          </button>
                        </td>
                        <td
                          className="project-table-person"
                          title={personName(project.owner)}
                        >
                          {personName(project.owner)}
                        </td>
                        <td
                          className="project-table-person"
                          title={
                            project.director
                              ? personName(project.director)
                              : undefined
                          }
                        >
                          {project.director
                            ? personName(project.director)
                            : '—'}
                        </td>
                        <td className="project-table-year">
                          {publicationYear(project)}
                        </td>
                        <td className="project-table-institution">
                          <span
                            className="project-card-university-acronym"
                            title={project.universityName}
                          >
                            {project.universityAcronym ||
                              project.universityName}
                          </span>
                        </td>
                        <td className="project-table-number">
                          <span
                            className="project-card-stat"
                            title={`${project.viewCount} vistas`}
                          >
                            <Eye size={15} aria-hidden="true" />
                            <span className="visually-hidden">Vistas:</span>
                            {formatCount(project.viewCount)}
                          </span>
                        </td>
                        <td className="project-table-number">
                          <span
                            className="project-card-stat"
                            title={`${project.likeCount} likes`}
                          >
                            <Heart size={15} aria-hidden="true" />
                            <span className="visually-hidden">Likes:</span>
                            {formatCount(project.likeCount)}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {catalog.totalPages > 1 && (
                <nav className="project-pagination" aria-label="Paginación">
                  <button
                    className="project-pagination-button"
                    type="button"
                    aria-label="Página anterior"
                    disabled={catalog.page <= 1}
                    onClick={() => goToPage(catalog.page - 1)}
                  >
                    <ChevronLeft size={17} aria-hidden="true" />
                  </button>
                  {paginationItems.map((item, index) =>
                    item === 'ellipsis' ? (
                      <span
                        className="project-pagination-ellipsis"
                        key={`ellipsis-${index}`}
                        aria-hidden="true"
                      >
                        ...
                      </span>
                    ) : (
                      <button
                        className={`project-pagination-button${item === catalog.page ? ' is-active' : ''}`}
                        type="button"
                        key={item}
                        aria-current={item === catalog.page ? 'page' : undefined}
                        onClick={() => goToPage(item)}
                      >
                        {item}
                      </button>
                    ),
                  )}
                  <button
                    className="project-pagination-button"
                    type="button"
                    aria-label="Página siguiente"
                    disabled={catalog.page >= catalog.totalPages}
                    onClick={() => goToPage(catalog.page + 1)}
                  >
                    <ChevronRight size={17} aria-hidden="true" />
                  </button>
                </nav>
              )}
            </>
          )}
        </div>

        <aside
          className="explore-filters-sidebar"
          aria-label="Filtros de búsqueda"
        >
          <div className="explore-filters-header">
            <span className="explore-filters-label">
              <SlidersHorizontal size={16} aria-hidden="true" />
              Filtros
            </span>
            
          </div>

          <div className="explore-filters-fields">
            <label className="field" htmlFor="filter-university">
              <span className="field-label">Universidad</span>
              <select
                id="filter-university"
                value={universityId}
                disabled={isLoadingFilters}
                onChange={(event) => updateUniversity(event.target.value)}
              >
                <option value="">Todas las universidades</option>
                {(filterOptions?.universities ?? []).map((university) => (
                  <option key={university.id} value={university.id}>
                    {university.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field" htmlFor="filter-faculty">
              <span className="field-label">Facultad</span>
              <select
                id="filter-faculty"
                value={facultyId}
                disabled={isLoadingFilters || faculties.length === 0}
                onChange={(event) => updateFaculty(event.target.value)}
              >
                <option value="">Todas las facultades</option>
                {faculties.map((faculty) => (
                  <option key={faculty.id} value={faculty.id}>
                    {faculty.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field" htmlFor="filter-career">
              <span className="field-label">Carrera</span>
              <select
                id="filter-career"
                value={careerId}
                disabled={isLoadingFilters || careers.length === 0}
                onChange={(event) => {
                  setCareerId(event.target.value)
                  resetPage()
                }}
              >
                <option value="">Todas las carreras</option>
                {careers.map((career) => (
                  <option key={career.id} value={career.id}>
                    {career.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="field" htmlFor="filter-sort">
              <span className="field-label">Ordenar por</span>
              <select
                id="filter-sort"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value as ProjectCatalogSort)
                  resetPage()
                }}
              >
                <option value="recent">Más recientes</option>
                <option value="oldest">Más antiguos</option>
                <option value="title">Título</option>
              </select>
            </label>
          </div>

          <button
            className="button button-secondary button-block explore-clear"
            type="button"
            disabled={!hasActiveFilters}
            onClick={clearFilters}
          >
            Limpiar filtros
          </button>
        </aside>
      </section>

      {actionError && (
        <NotificationModal
          errorMessage={actionError}
          onClose={() => setActionError('')}
        />
      )}
    </PublicLayout>
  )
}
