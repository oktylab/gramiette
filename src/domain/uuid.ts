// The database refuses text that is no id with an error of its own, so it is asked for before.
export const isUuid = (id: string): boolean => /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)
