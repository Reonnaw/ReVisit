/**
 * Mengarahkan mata Koma ke kursor. Ditulis ke variabel CSS langsung, supaya gerakan
 * kursor tidak merender ulang komponen. `putar` adalah rotasi gambarnya dalam derajat.
 */
export function arahkanMata(element: HTMLElement, event: PointerEvent, putar = 0) {
  const box = element.getBoundingClientRect();
  const dx = event.clientX - (box.left + box.width / 2);
  const dy = event.clientY - (box.top + box.height / 3);
  const jarak = Math.max(Math.hypot(dx, dy), 60);
  const sudut = Math.atan2(dy, dx) - (putar * Math.PI) / 180;
  const kuat = Math.hypot(dx, dy) / jarak;
  element.style.setProperty("--mata-x", `${Math.cos(sudut) * kuat * 4}px`);
  element.style.setProperty("--mata-y", `${Math.sin(sudut) * kuat * 3}px`);
}
