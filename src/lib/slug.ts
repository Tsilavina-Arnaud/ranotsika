export function slugify(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function waterPointSlug(point: { id: string; name: string; slug?: string | null }) {
  return point.slug || slugify(point.name);
}
