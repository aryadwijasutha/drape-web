export const sections=["Dressing room","Fit & sizes","Photos","Wardrobe","Outfits & plans","Account"] as const
export type HelpSection=typeof sections[number]
export const topics=[
  {"slug":"compare","group":"Dressing room","title":"Compare outfits in 3D","tags":"rotate outfits compare avatar looks turn compare side by side bandingkan pakaian putar"},
  {"slug":"swap","group":"Dressing room","title":"Swap one piece","tags":"replace shoes ganti sepatu satu baju item swap change only shirt on you one piece pin"},
  {"slug":"paste","group":"Fit & sizes","title":"Paste measurements from a size chart","tags":"ukuran tempel salin lingkar dada LD PB bahu chart paste garment inch inches cm"},
  {"slug":"duplicate","group":"Photos","title":"Compare similar photos","tags":"possible duplicate compare photos duplicates skip upload duplikat foto sama kembar"},
  {"slug":"redo","group":"Photos","title":"Undo and redo a cutout","tags":"redo undo cutout restore brush brushstroke salah potong ulangi penghapus kuas"},
  {"slug":"insights","group":"Wardrobe","title":"How Drape counts wears","tags":"cost per wear days worn favorites most versatile wardrobe insights biaya pakai statistik sering dipakai"},
  {"slug":"sync","group":"Account","title":"Review changes from another device","tags":"refresh sync two devices newer edit draft conflict price device sinkron simpan perangkat"},
  {"slug": "access", "group": "Account", "title": "Getting access", "tags": "sign in login password code account akun masuk reset email register"},
  {"slug": "tools", "group": "Account", "title": "Finding tools and replaying tutorials", "tags": "tool finder menu navigation shortcut keyboard ctrl k cmd k search find cari pintasan navigasi tutorial replay walkthrough section guide guides first visit show automatic turn off disable panduan ulang ulangi matikan tampilkan"},
  {"slug": "settings", "group": "Account", "title": "Changing your settings", "tags": "account profile gender male female settings section switch sync install pengaturan profil jenis kelamin perempuan pria wanita ganti"},
  {"slug": "laundry", "group": "Wardrobe", "title": "Laundry and repeat wears", "tags": "wash basket repeat disable enable laundry cucian baju kotor cuci wear again"},
  {"slug": "cutout", "group": "Photos", "title": "Adding a photo", "tags": "remove person people human worn shirt transparent white dark edges erase model gap sleeve hair collar neck remove skin outline person background cut out upload image link import foto orang latar belakang hapus dipakai webp"},
  {"slug": "try-first", "group": "Photos", "title": "Preview before saving", "tags": "unsaved preview try photo fit before upload sebelum simpan coba dulu"},
  {"slug": "identify", "group": "Photos", "title": "Checking the item type", "tags": "automatic auto label recognition wrong type detected category kategori salah jenis deteksi otomatis auto categorize by picture pilih gambar suggested types"},
  {"slug": "teach", "group": "Photos", "title": "Teaching Drape a type", "tags": "training recognition personal example labels latih ajari contoh kategori pakaian"},
  {"slug": "examples", "group": "Photos", "title": "Choosing useful examples", "tags": "repeat examples improve recognition review duplicates compare contoh bentuk mirip"},
  {"slug": "test", "group": "Photos", "title": "Testing a new photo", "tags": "test photos check new example recognition accuracy uji akurasi tes foto"},
  {"slug": "sizes", "group": "Fit & sizes", "title": "Previewing a size", "tags": "size sizing compare sizes garment measurements width circumference centimeter sleeve waist compare cm lingkar dada pinggang too small big S M L XL XXL differences measure cm shirt ukuran baju kekecilan besar kecil"},
  {"slug": "shoes", "group": "Fit & sizes", "title": "Comparing shoes", "tags": "sneaker shoe foot length width insole sepatu kaki sol ukuran panjang lebar"},
  {"slug": "accessories", "group": "Fit & sizes", "title": "Comparing accessories", "tags": "belt watch bag hat glasses cap accessories accessory tas jam topi kacamata aksesoris"},
  {"slug": "batch", "group": "Photos", "title": "Reviewing a batch", "tags": "bulk batch upload multiple add many items clothes sekaligus banyak foto massal confirm type check suggested type konfirmasi"},
  {"slug": "types", "group": "Wardrobe", "title": "Exploring every item type", "tags": "all sample type category jenis pakaian contoh sampel"},
  {"slug": "grid", "group": "Dressing room", "title": "Browsing clothes", "tags": "grid clothing picker columns larger pictures clothing cards clothes photo list tampilan kolom"},
  {"slug": "taste", "group": "Outfits & plans", "title": "Teaching Drape your taste", "tags": "match shuffle suggestion recommend complete outfit pins random taste saran rekomendasi gaya selera"},
  {"slug": "remove", "group": "Wardrobe", "title": "Removing clothes", "tags": "delete clothes bulk select all clear hapus baju semua sekaligus"},
  {"slug": "restore", "group": "Wardrobe", "title": "Restoring clothes", "tags": "trash undo restore deleted item recover clothes sampah kembali kembalikan pulihkan terhapus"},
  {"slug": "samples", "group": "Wardrobe", "title": "Hiding sample clothes", "tags": "show hide remove sample items demo sembunyikan hapus contoh sampel"},
  {"slug": "missing", "group": "Wardrobe", "title": "Finding a missing piece", "tags": "disappeared missing hidden clothes find filter collection lost hilang baju cari"},
  {"slug": "back", "group": "Photos", "title": "Adding a back photo", "tags": "back panel back image photo upload print detail gambar belakang foto punggung"},
  {"slug": "folds", "group": "Fit & sizes", "title": "What changes the folds?", "tags": "stretch tucked tuck material sleeve cuff compression roll fabric kain lipatan gulung lengan"},
  {"slug": "estimates", "group": "Fit & sizes", "title": "Reading the preview", "tags": "estimated back approximation accuracy fit print hidden back preview asli akurat perkiraan"},
  {"slug": "face", "group": "Dressing room", "title": "Changing face shape, hair and beards", "tags": "avatar edit hair face shape beard eyes iris jaw grooming rambut kumis wajah jenggot mata"},
  {"slug": "mobile", "group": "Dressing room", "title": "Making room on a phone", "tags": "mobile small screen bigger avatar more clothes crowded phone layout layar hp kecil sempit atur tampilan"},
  {"slug": "camera", "group": "Dressing room", "title": "Adjusting the preview", "tags": "zoom turn rotate rotation view 2d 3d front back camera pose putar depan belakang kamera"},
  {"slug": "speed", "group": "Dressing room", "title": "Testing 3D speed", "tags": "fps browser lag performance slow test graphics frame lambat"},
  {"slug": "walk", "group": "Dressing room", "title": "Checking a look in motion", "tags": "walk walking pose play motion paused movement animation animasi gerak jalan"},
  {"slug": "quality", "group": "Dressing room", "title": "Choosing 3D quality", "tags": "render settings quality battery slow smooth graphics quality webgl kualitas grafis baterai"},
  {"slug": "calendar", "group": "Outfits & plans", "title": "Calendar and repeats", "tags": "calendar delete remove bulk plan repeat undo today jadwal kalender ulang hapus"},
  {"slug": "feedback", "group": "Account", "title": "Still stuck?", "tags": "support feedback report problem bug broken error help suggestions bantuan lapor masalah"},
  {"slug": "flat", "group": "Fit & sizes", "title": "Reading a flat size chart", "tags": "lebar dada celana pinggang baju flat lay around half width armpit double pit to pit garment chart circumference LD"},
  {"slug": "reference", "group": "Fit & sizes", "title": "Comparing with a piece you own", "tags": "my favorite favourite comfortable owned just right copy size chest width measurements compare wardrobe reference baju favorit ukuran pas bandingkan"},
  {"slug": "accessory-layers", "group": "Dressing room", "title": "Layering hats, gloves and socks", "tags": "accessories layering socks gloves hat headwear eyewear cap beanie mittens cuff peci kaus kaki kaos kaki kupluk sarung tangan topi kombinasi"},
  {"slug": "outline-check", "group": "Photos", "title": "Checking my examples", "tags": "check my examples audit selected shapes similar confused wrong category outline review per type cek contoh bentuk mirip salah kategori uji koleksi"},
  {"slug": "trip", "group": "Outfits & plans", "title": "Packing several outfits per day", "tags": "travel pack packing more outfits day history reuse journey vacation koper perjalanan liburan baju riwayat"}
] as const satisfies readonly {slug:string;group:HelpSection;title:string;tags:string}[]
export type Topic=typeof topics[number]

const clean=(phrase:string)=>phrase.toLowerCase().normalize("NFKD")
  .replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim()
const omit=new Set("how can could why do does i my the in to is are it on for of a an with please where cara saya di dan untuk".split(" "))
const indexed=topics.map(topic=>{
  const title=clean(topic.title),tags=clean(topic.tags)
  return {topic,title,names:title.split(" "),tags:tags.split(" "),group:clean(topic.group).split(" ")}
})
type Detail=Partial<Record<Topic["slug"],string>>
export function helpSearch(term:string,section?:HelpSection,full?:Detail){
  const q=clean(term.slice(0,120)),parts=q.split(" ").filter(w=>w&&!omit.has(w))
  const words=parts.length?parts:q?q.split(" "):[]
  const found:{topic:Topic;score:number}[]=[]
  for(const {topic,title,names,tags,group} of indexed){
    if(section&&topic.group!==section)continue
    let score=0,valid=true
    const body=full&&q?clean(full[topic.slug]||"").split(" "):[]
    for(const word of words){
      const prefix=(s:string)=>s.startsWith(word)
      if(names.includes(word))score+=10
      else if(tags.includes(word))score+=7
      else if(names.some(prefix))score+=5
      else if(tags.some(prefix))score+=4
      else if(group.some(prefix))score+=2
      else if(body.some(prefix))score++
      else{valid=false;break}
    }
    if(valid)found.push({topic,score:score+(q&&title===q?100:q&&title.includes(q)?12:0)})
  }
  return found.sort((a,b)=>b.score-a.score).map(hit=>hit.topic)
}
export function menuHelp(term:string){
  return clean(term).length<3?[]:helpSearch(term).slice(0,2)
}
