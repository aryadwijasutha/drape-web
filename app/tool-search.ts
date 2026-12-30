// Keep labels, destinations and search vocabulary together. Search-only
// actions stay out of the default menu on small screens.
export const shortcuts=[
  ["Saved looks","Plan","bookmarks saved outfits setelan tersimpan"],
  ["Calendar","Plan","log history worn clothes planner day week kalender riwayat jadwal rencana"],
  ["Pack a trip","Plan","packing travel holiday suitcase trips liburan koper perjalanan"],
  ["Shopping","My clothes","buy list wish budget gaps shop belanja beli"],
  ["Favorite clothes","My clothes","favorites favourites favorite pieces starred heart favorit baju kesukaan"],
  ["Laundry","My clothes","wash clean basket dirty cuci cucian kotor"],
  ["Type examples","My clothes","photos recognition training train learn cutout upload type category categories jenis pakaian latih contoh deteksi"],
  ["Manage wardrobe","My clothes","delete all clothes remove samples show hide bulk cleanup hapus semua sembunyikan contoh pakaian sampel"],
  ["Edit avatar","Avatar","profile body shape build proportions skin face wajah badan tubuh bentuk kulit"],
  ["Hair and facial hair","Avatar","beard moustache haircut color grooming mustache rambut jenggot kumis"],
  ["Measurements","Avatar","size weight height fit body cm kg waist chest foot feet shoe width length ukuran tinggi berat badan kaki sepatu"],
  ["Settings","Account","account profile preferences gender collection avatar clothes clothing to show both men women male female menswear womenswear switch change ganti pengaturan pria wanita pakaian graphics options sign out install laundry cuci pengaturan akun profil"],
  ["Help & feedback","Account","guide support contact tutorial bantuan panduan masalah"],
  ["Drape home","Account","start page landing page sample demo tutorial try beranda"],
  ["Overview","Go to","dashboard stats insights most worn home statistik ringkasan"],
  ["Wardrobe","Go to","closet clothing items photos lemari koleksi baju"],
  ["Mix & Match","Go to","mix and match recommendations suggestions style padu padan rekomendasi"],
  ["Dressing Room","Go to","outfit avatar try on sizes fitting ruang ganti coba baju pakaian"],
  ["Add item","Quick actions","add clothes clothing upload photo single new piece tambah baju foto pakaian baru unggah"],
  ["Bulk add photos","Quick actions","bulk upload multiple batch import photos many clothes tambah banyak foto sekaligus massal"],
  ["Paste image link","Quick actions","photo url webp import online add link paste photo gambar tautan foto tempel"],
  ["Worn photo","Quick actions","on person model cutout human remove background upload foto orang dipakai latar"],
  ["Test photos","Quick actions","test photo comparison recognition check examples classifier uji tes foto jenis"],
  ["Trash","Quick actions","recover restore undo deleted recycle bin sampah pulihkan kembalikan terhapus"],
  ["Today","Quick actions","what wear outfit weather climate hari ini cuaca"],
  ["Rediscover","Quick actions","forgotten unused unworn little worn jarang dipakai"],
  ["Learn my taste","Quick actions","rank style preferences likes dislike train taste selera gaya"],
  ["Style profile","Quick actions","styles occasion preferences gaya profil style"]
] as const
export type Shortcut=typeof shortcuts[number][0]
const clean=(s:string)=>s.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim()
export function findTools(term:string,laundry:boolean){
  const query=clean(term),words=query.split(" ")
  const hits=shortcuts.filter(([name,group,hints])=>{
    if(name==="Laundry"&&!laundry)return false
    if(!query)return group!=="Go to"&&group!=="Quick actions"&&group!=="Avatar"
    const terms=clean(name+" "+(group==="Go to"||group==="Quick actions"?"":group)+" "+hints).split(" ")
    return words.every(w=>terms.some(t=>t.startsWith(w)))
  })
  if(!query)return hits
  const score=(label:Shortcut)=>{
    const cleanLabel=clean(label)
    if(cleanLabel===query)return 0
    if(cleanLabel.startsWith(query))return 1
    if(cleanLabel.includes(query))return 2
    return 3
  }
  return hits.sort((a,b)=>score(a[0])-score(b[0]))
}
