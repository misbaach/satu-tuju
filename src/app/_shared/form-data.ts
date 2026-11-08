/** Reads a text field; missing fields and file inputs become "" so validation reports them as empty. */
export function readFormText(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/** Checkboxes send "on" only when ticked. */
export function readFormChecked(formData: FormData, name: string): boolean {
  return formData.get(name) === "on";
}
