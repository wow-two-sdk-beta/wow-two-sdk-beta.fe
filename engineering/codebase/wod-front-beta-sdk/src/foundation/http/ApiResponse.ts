/** Defines the success envelope every WoD API wraps its payload in: `{ data: T }`. */
export interface ApiResponse<T> {
  data: T;
}
