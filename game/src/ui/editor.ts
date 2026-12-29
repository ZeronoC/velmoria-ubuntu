import { EQUIP_SLOTS, HOUSES, KARAKTER, TOKOH, type Equip, type EquipSlot, type HouseId, type Look } from '../../shared/data.ts';
import { ikon, type NamaIkon } from '../icons.ts';
import { mini } from '../mini.ts';
import { emit } from '../store.ts';
import { clicks, esc, nomor } from './kit.ts';

const K = KARAKTER.kustomisasi, IKON: Record<EquipSlot, NamaIkon> = { pakaian: 'baju', jubah: 'jubah', sepatu: 'sepatu', topi: 'topi', tongkat: 'tongkat' };
export const SLOT: Record<EquipSlot, string> = { pakaian: 'Zirah dan pakaian', jubah: 'Jubah', sepatu: 'Sepatu', topi: 'Topi dan mahkota', tongkat: 'Tongkat' };
/** Gambar barang dari lembar konsep; yang memang tidak bergambar ("Tanpa Topi") memakai ikon. */
export const barang = (id: string, s: EquipSlot) => mini(id) || ikon(id.startsWith('tanpa') ? 'tutup' : IKON[s]);
export const PRESETS = TOKOH.slice(0, 8).map(k => ({ id: k.id, nama: k.nama, asrama: k.asrama as HouseId, look: k.look }));
export const potret = (id: string) => mini('p_' + id.split('_')[1]);
export const randomLook = (): Look => { const r = <T>(a: T[]) => a[Math.floor(Math.random() * a.length)]; return { gayaRambut: r(K.gayaRambut).id, warnaRambut: r(K.warnaRambut).hex, bentukMuka: r(K.bentukMuka).id, gayaMata: r(K.gayaMata).id, warnaMata: r(K.warnaMata).hex, warnaKulit: r(K.warnaKulit).hex, aksesorisMuka: Math.random() < 0.6 ? 'none' : r(K.aksesorisMuka).id }; };
/** Petak bergambar bernomor, seperti kotak di lembar kustomisasi. */
export const petak = (k: string, a: { v: string; img: string; nama: string; ket?: string; aktif: boolean }[]) => `<div class="petak">${a.map((x, i) => `<button class="sel ${x.aktif ? 'aktif' : ''}" data-k="${k}" data-v="${x.v}">${nomor(i + 1)}<span class="kaca">${x.img}</span><span>${esc(x.nama)}${x.ket ? `<small>${x.ket}</small>` : ''}</span></button>`).join('')}</div>`;
interface Opt { look: Look; equip?: Equip; owned?: string[]; preset?: boolean; onLook(l: Look): void; onEquip?(s: EquipSlot, id: string): void }
/** Editor penampilan, dipakai di pembuatan karakter & cermin. Kamera mendekat ke kepala saat rambut atau wajah dipilih. */
export function editor(root: HTMLElement, o: Opt) {
  const tabs = [...(o.preset ? [['karakter', 'Karakter']] : []), ['rambut', 'Rambut'], ['wajah', 'Wajah'], ...(o.equip ? [['gaya', 'Perlengkapan']] : [])]; let tab = tabs[0][0];
  const list = (k: keyof Look, a: { id: string; nama: string }[], awalan: string) => petak('set', a.map(x => ({ v: `${k}|${x.id}`, img: mini(awalan + x.id), nama: x.nama, aktif: o.look[k] === x.id })));
  const col = (k: keyof Look, a: { hex: string; nama: string }[]) => `<div class="warna">${a.map(x => `<button data-k="set" data-v="${k}|${x.hex}" class="${o.look[k] === x.hex ? 'aktif' : ''}" aria-label="${esc(x.nama)}" title="${esc(x.nama)}"><i style="background:${x.hex}"></i></button>`).join('')}</div>`, judul = (t: string) => `<span class="strip">${t}</span>`;
  const draw = () => {
    root.innerHTML = `<div class="tab">${tabs.map(([k, n]) => `<button data-k="tab" data-v="${k}" class="${k === tab ? 'aktif' : ''}">${n}</button>`).join('')}</div><div class="ed-isi">${
      tab === 'karakter' ? petak('preset', PRESETS.map(p => ({ v: p.id, img: potret(p.id), nama: p.nama, ket: HOUSES[p.asrama].nama, aktif: JSON.stringify(p.look) === JSON.stringify(o.look) })))
        : tab === 'rambut' ? `${judul('Gaya rambut')}${list('gayaRambut', K.gayaRambut, 'r_')}${judul('Warna rambut')}${col('warnaRambut', K.warnaRambut)}`
          : tab === 'wajah' ? `${judul('Mata')}${list('gayaMata', K.gayaMata, 'e_')}${col('warnaMata', K.warnaMata)}${judul('Warna kulit')}${col('warnaKulit', K.warnaKulit)}${judul('Bentuk muka')}${list('bentukMuka', K.bentukMuka, 'm_')}${judul('Aksesori')}${list('aksesorisMuka', K.aksesorisMuka, 'a_')}`
            : EQUIP_SLOTS.map(s => `${judul(SLOT[s])}<div class="petak">${gearButtons(s, o.equip!, o.owned!)}</div>`).join('')}</div>`;
    emit('sorotkepala', tab === 'rambut' || tab === 'wajah');
  };
  if (!root.dataset.siap) { root.dataset.siap = '1'; clicks(root, { tab: v => { tab = v; draw(); }, set: v => { const [k, x] = v.split('|'); o.look = { ...o.look, [k]: x }; o.onLook(o.look); draw(); }, preset: v => { o.look = { ...PRESETS.find(p => p.id === v)!.look }; o.onLook(o.look); draw(); }, pakai: v => { const [s, id] = v.split('|') as [EquipSlot, string]; o.equip = { ...o.equip!, [s]: id }; o.onEquip?.(s, id); draw(); } }); }
  draw(); return { set(l: Look) { o.look = l; draw(); } };
}
export function gearButtons(s: EquipSlot, e: Equip, owned: string[]) {
  return (K[s] as { id: string; nama: string; def?: number; magic?: number }[]).filter(x => owned.includes(x.id)).map(x => `<button class="sel ${e[s] === x.id ? 'aktif' : ''}" data-k="pakai" data-v="${s}|${x.id}"><span class="kaca">${barang(x.id, s)}</span><span>${esc(x.nama)}${x.def ? `<small>${x.def} pertahanan</small>` : x.magic ? `<small>${x.magic} sihir</small>` : ''}</span></button>`).join('');
}
