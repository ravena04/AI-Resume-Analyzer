export default function toErrorMessage(error) {
  const data = error?.response?.data;
  const candidate =
    data?.error ??
    data?.message ??
    (typeof data === "string" ? data : null) ??
    error?.message ??
    "Request failed";

  if (typeof candidate === "string") return candidate;
  if (candidate && typeof candidate === "object") {
    if (typeof candidate.message === "string") return candidate.message;
    try {
      return JSON.stringify(candidate);
    } catch {
      return "Request failed";
    }
  }
  return String(candidate);
}

