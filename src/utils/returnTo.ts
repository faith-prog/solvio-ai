export function safeReturnTo(value: string | null): string {
  if (value === '/cases' || value === '/cases/new' || /^\/cases\/[a-zA-Z0-9_-]+$/.test(value ?? '')) return value!;
  return '/cases';
}
