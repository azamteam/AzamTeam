export const PROJECT_STATUSES = ["planned", "selling", "sold_out", "completed"] as const;
export type ProjectStatus = (typeof PROJECT_STATUSES)[number];

export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  planned: "Segera hadir", selling: "Sedang dipasarkan", sold_out: "Habis terjual", completed: "Selesai",
};
