export function mindcaseKey(): string {
  return process.env.MINDCASE_API_KEY?.trim() ?? "";
}

export function mindcaseLive(): boolean {
  return mindcaseKey() !== "";
}
