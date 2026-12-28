// The one place that says which HTTP status an error answers with. The screens read the code.
export const ERRORS = {
  bad_export: 400,
  bad_kind: 400,
  energy_required: 400,
  invalid_barcode: 400,
  invalid_date: 400,
  invalid_input: 400,
  invalid_json: 400,
  invalid_meal: 400,
  invalid_nutrient: 400,
  invalid_query: 400,
  invalid_range: 400,
  not_a_backup: 400,
  nothing_to_log: 400,
  targets_required: 400,
  unit_mismatch: 400,
  unknown_meal: 400,
  forbidden: 403,
  not_found: 404,
  method_not_allowed: 405,
  already_checked_in: 409,
  already_taken: 409,
  barcode_exists: 409,
  break_running: 409,
  meal_changed: 409,
  no_schedule: 409,
  not_a_recipe: 409,
  not_ready: 409,
  recipe_deleted: 409,
  recipe_loop: 409,
  superseded: 409,
  too_many: 409,
  gone: 410,
  invalid_amount: 422,
  needs_density: 422,
  no_serving: 422,
  not_refreshable: 422,
  serving_basis: 422,
  unknown_unit: 422,
  provider_rate_limited: 429,
  internal: 500,
  provider_http: 502,
  provider_invalid_response: 502,
  provider_network: 502,
  provider_timeout: 504,
} as const satisfies Record<string, number>

export type ErrorCode = keyof typeof ERRORS

// How asking an outside service can fail.
export const PROVIDER_ERRORS = [
  'provider_rate_limited',
  'provider_http',
  'provider_invalid_response',
  'provider_network',
  'provider_timeout',
] as const satisfies ErrorCode[]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export class AppError extends Error {
  readonly code: ErrorCode
  readonly details: unknown

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  constructor(code: ErrorCode, message: string, details?: unknown) {
    super(message)
    this.code = code
    this.details = details
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  get status(): number {
    return ERRORS[this.code]
  }
}
