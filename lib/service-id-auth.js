const serviceIdPattern = /^[A-Z0-9][A-Z0-9-]{2,31}$/;

export function normalizeServiceId(value) {
  if (typeof value !== "string") return "";
  const serviceId = value.trim().toUpperCase();
  return serviceIdPattern.test(serviceId) ? serviceId : "";
}

export function getServiceIdAuthEmail(serviceId) {
  const normalizedServiceId = normalizeServiceId(serviceId);
  if (!normalizedServiceId) return "";
  return `${normalizedServiceId.toLowerCase()}@service-id.orbit.invalid`;
}
