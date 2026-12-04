import { format, parseISO } from 'date-fns'

/** Sunrise/sunset clock time; a dash (read as "none") during polar night or midnight sun. */
export function SunTime({ iso, polar }: { iso: string; polar: boolean }) {
  if (polar) {
    return (
      <>
        <span aria-hidden="true">—</span>
        <span className="sr-only">none</span>
      </>
    )
  }
  return <>{format(parseISO(iso), 'HH:mm')}</>
}
