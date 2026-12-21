import type {
  DirectorAcademicDegree,
  DirectorProfile,
  DirectorProfileDraft,
  DirectorWorkExperience,
} from '../types/director-profile'
import type { DirectorProfileFormValues } from '../schemas/director-profile-schema'

export function parseLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean)
}

export function toLines(values: string[]): string {
  return values.join('\n')
}

export function toProfileDraft(
  values: DirectorProfileFormValues,
  specializations: string[],
  academicDegrees: DirectorAcademicDegree[],
  workExperience: DirectorWorkExperience[],
): DirectorProfileDraft {
  return {
    summary: values.summary.trim(),
    specializations: specializations.map((item) => item.trim()).filter(Boolean),
    academicDegrees: academicDegrees
      .filter((item) => item.title.trim() && item.institution.trim())
      .map((item) => ({
        title: item.title.trim(),
        institution: item.institution.trim(),
        year: /^\d{4}-\d{2}-\d{2}$/.test(item.year.trim())
          ? item.year.trim().slice(0, 4)
          : item.year.trim(),
      })),
    workExperience: workExperience
      .filter((item) => item.position.trim() && item.institution.trim())
      .map((item) => ({
        position: item.position.trim(),
        institution: item.institution.trim(),
        period: item.period.trim(),
        description: item.description.trim(),
      })),
    externalLinks: parseLines(values.externalLinksText),
  }
}

export function toFormValues(profile: DirectorProfile): DirectorProfileFormValues {
  return {
    summary: profile.summary,
    externalLinksText: toLines(profile.externalLinks),
  }
}

export function hasPartialAcademicDegree(
  entries: DirectorAcademicDegree[],
): boolean {
  return entries.some((item) => {
    const hasValue =
      item.title.trim() || item.institution.trim() || item.year.trim()
    return Boolean(
      hasValue && (!item.title.trim() || !item.institution.trim()),
    )
  })
}

export function isValidAcademicYear(
  value: string,
  currentYear = new Date().getFullYear(),
): boolean {
  const normalized = value.trim()
  if (!normalized) return true

  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(normalized)
  const yearMatch = /^(\d{4})$/.exec(normalized)
  const parsedYear = Number(dateMatch?.[1] ?? yearMatch?.[1])
  if (!dateMatch && !yearMatch) return false
  if (parsedYear < 1900 || parsedYear > currentYear) return false

  if (!dateMatch) return true
  const date = new Date(`${normalized}T00:00:00.000Z`)
  return date.toISOString().slice(0, 10) === normalized
}

export function hasInvalidAcademicYear(
  entries: DirectorAcademicDegree[],
  currentYear = new Date().getFullYear(),
): boolean {
  return entries.some(
    ({ year }) => !isValidAcademicYear(year, currentYear),
  )
}

export function hasPartialWorkExperience(
  entries: DirectorWorkExperience[],
): boolean {
  return entries.some((item) => {
    const hasValue =
      item.position.trim() ||
      item.institution.trim() ||
      item.period.trim() ||
      item.description.trim()
    return Boolean(
      hasValue && (!item.position.trim() || !item.institution.trim()),
    )
  })
}

export function firstIncompleteStep(profile: DirectorProfile | null): number {
  if (!profile || profile.summary.trim().length < 10) return 0
  if (
    !profile.specializations.some((item) => item.trim()) ||
    !profile.academicDegrees.some(
      (item) => item.title.trim() && item.institution.trim(),
    ) ||
    hasInvalidAcademicYear(profile.academicDegrees)
  ) {
    return 1
  }
  if (
    !profile.workExperience.some(
      (item) => item.position.trim() && item.institution.trim(),
    )
  ) {
    return 2
  }
  return 3
}
