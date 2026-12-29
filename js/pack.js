// Đọc gói lưới 3D: { tên: { j: mô tả, b: dữ liệu nhị phân base64 } }
export async function pack(url) {
  const r = await fetch(url); if (!r.ok) throw new Error('Không tải được ' + url); const o = await r.json();
  for (const k in o) { const s = atob(o[k].b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); o[k].b = u.buffer; } return o;
}
