import API from "../api/axios";

export default async function downloadFile(url, filename) {
  const res = await API.get(url, { responseType: "blob" });
  const blob = res.data;
  const objectUrl = window.URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename || "download";
  document.body.appendChild(a);
  a.click();
  a.remove();

  window.URL.revokeObjectURL(objectUrl);
}

