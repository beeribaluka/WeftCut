import type { RecentEntry } from './recents'

/** One project on the home screen. Everything past the recents row is null when
 *  the project file cannot be read. */
export interface ProjectCard extends RecentEntry {
  /** The folder is gone, or is no longer a project. */
  missing: boolean
  modified_at: string | null
  duration_us: number | null
  width: number | null
  height: number | null
  /** A JPEG data URL, or null before the project was first shown. */
  cover: string | null
}

export interface ProjectBackup {
  file: string
  /** ISO time the backup was taken. */
  saved_at: string
}

export const PROJECT_LIBRARY_CHANNELS = [
  'projects_list', 'projects_rename', 'projects_duplicate', 'projects_trash',
  'projects_backups', 'projects_restore_backup', 'project_save_cover',
] as const
