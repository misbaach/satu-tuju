-- Theme "Safir": navy linen with embossed flowers, blue hydrangeas and white roses on cream
-- paper, a navy envelope sealed with a gold wax monogram (decor "safir"). The example
-- couple is Dani & Rinita; their photos ship with the app in public/images/Dani & Rinita
-- (image paths "site/…", see src/domain/invitation/asset-url.ts). Basic fits it: 6
-- gallery photos and a countdown. Section order follows the design: envelope, cover,
-- verse, greeting, couple, save the date + akad & resepsi, story, gallery, gift, RSVP,
-- wishes, closing.

insert into public.library_items (kind, code, name, layout_template, sort_order)
select 'theme', 'safir', 'Safir', $layout$
{
  "root": {
    "props": {
      "palette": { "primary": "#2b56a5", "secondary": "#c9a14f", "background": "#f6ece0", "text": "#1d2c55", "button": "#1d3a78", "buttonText": "#f6ece0" },
      "fonts": { "heading": "serif", "accent": "script", "body": "sans" },
      "decor": "safir",
      "navigation": false,
      "opening": "gate",
      "openingScreen": { "title": "D&R", "greeting": "kepada YTH", "buttonText": "Buka Undangan", "showGuestName": true }
    }
  },
  "content": [
    { "type": "cover", "props": { "id": "cover-1", "eyebrow": "THE WEDDING OF", "title": "Dani & Rinita",
      "dateText": "Minggu, 13 Desember 2026", "bottomText": "save the date", "guestGreeting": "Kepada Yth.",
      "backgroundImage": { "path": "site/images/Dani & Rinita/1.jpg", "width": 735, "height": 1103, "alt": "Dani dan Rinita berdiri bergandengan di depan pintu" } } },
    { "type": "text", "props": { "id": "quote-1", "variant": "quote",
      "body": "\"Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang. Sesungguhnya pada yang demikian itu benar-benar terdapat tanda-tanda (kebesaran Allah) bagi kaum yang berpikir.\"\n\nQ.S. Ar-Rum Ayat 21" } },
    { "type": "text", "props": { "id": "greeting-1", "title": "Assalamu'alaikum Wr. Wb.",
      "body": "Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i serta kerabat sekalian untuk menghadiri acara pernikahan kami." } },
    { "type": "couple", "props": { "id": "couple-1", "photos": "hide", "partners": [
      { "name": "Dani", "fullName": "Dani Ramadhan", "parents": "Putra pertama dari Bapak Ahmad Fauzi & Ibu Siti Aminah" },
      { "name": "Rinita", "fullName": "Rinita Maharani", "parents": "Putri kedua dari Bapak Hendra Wijaya & Ibu Dewi Lestari" }
    ] } },
    { "type": "countdown", "props": { "id": "countdown-1", "title": "Save the Date", "target": "2026-12-13T08:00:00+07:00" } },
    { "type": "event", "props": { "id": "event-akad", "title": "Akad Nikah", "date": "2026-12-13",
      "startTime": "08:00", "endTime": "10:00", "venue": "Gedung Serbaguna Melati",
      "address": "Jl. Melati No. 12, Sidoarjo", "mapsUrl": "https://maps.google.com/?q=Sidoarjo" } },
    { "type": "event", "props": { "id": "event-resepsi", "title": "Resepsi", "date": "2026-12-13",
      "startTime": "11:00", "endTime": "14:00", "venue": "Gedung Serbaguna Melati",
      "address": "Jl. Melati No. 12, Sidoarjo", "mapsUrl": "https://maps.google.com/?q=Sidoarjo",
      "dresscodeNote": "Nuansa biru dan putih", "dresscodeColors": [ { "color": "#1d3a78" }, { "color": "#9db8e6" }, { "color": "#f6ece0" } ] } },
    { "type": "story", "props": { "id": "story-1", "title": "Cerita Kami", "chapters": [
      { "title": "Pertama Bertemu", "body": "Obrolan singkat di sebuah kedai kopi ternyata berlanjut sampai larut. Sejak sore itu, kami selalu punya alasan untuk bertemu lagi.",
        "photo": { "path": "site/images/Dani & Rinita/10.jpg", "width": 736, "height": 1104, "alt": "Dani dan Rinita mengobrol di kedai kopi" } },
      { "title": "Saling Mengenal", "body": "Dari belanja kebutuhan bulanan sampai rencana masa depan, hal-hal sederhana terasa lebih seru saat dikerjakan berdua.",
        "photo": { "path": "site/images/Dani & Rinita/5.jpg", "width": 736, "height": 1104, "alt": "Dani dan Rinita tertawa sambil memilih jeruk" } },
      { "title": "Menuju Halal", "body": "Dengan restu kedua orang tua, kami memutuskan untuk melangkah bersama dalam ikatan pernikahan.",
        "photo": { "path": "site/images/Dani & Rinita/8.jpg", "width": 736, "height": 1104, "alt": "Dani dan Rinita bersandar di jendela" } }
    ] } },
    { "type": "gallery", "props": { "id": "gallery-1", "title": "Galeri Foto", "photos": [
      { "photo": { "path": "site/images/Dani & Rinita/3.jpg", "width": 736, "height": 1104, "alt": "Dani dan Rinita berjalan di lorong supermarket" } },
      { "photo": { "path": "site/images/Dani & Rinita/6.jpg", "width": 736, "height": 1104, "alt": "Dani dan Rinita mengintip dari balik rak" } },
      { "photo": { "path": "site/images/Dani & Rinita/2.jpg", "width": 736, "height": 1104, "alt": "Dani dan Rinita berkacamata hitam di depan rolling door" } },
      { "photo": { "path": "site/images/Dani & Rinita/9.jpg", "width": 736, "height": 1104, "alt": "Dani dan Rinita di jendela" } },
      { "photo": { "path": "site/images/Dani & Rinita/4.jpg", "width": 735, "height": 1103, "alt": "Dani dan Rinita belanja bersama" } },
      { "photo": { "path": "site/images/Dani & Rinita/7.jpg", "width": 736, "height": 1104, "alt": "Dani dan Rinita berpose terbalik" } }
    ] } },
    { "type": "gift", "props": { "id": "gift-1", "title": "Amplop Digital",
      "intro": "Doa restu Bapak/Ibu/Saudara/i sudah lebih dari cukup bagi kami. Namun bila ingin memberikan tanda kasih, dapat melalui:",
      "accounts": [ { "bank": "BCA", "number": "1234 5678 90", "holder": "Rinita Maharani" } ],
      "recipient": "Rinita Maharani", "address": "Jl. Melati No. 12, Sidoarjo" } },
    { "type": "rsvp", "props": { "id": "rsvp-1", "title": "Konfirmasi Kehadiran", "intro": "Mohon konfirmasi kehadiran Bapak/Ibu/Saudara/i." } },
    { "type": "wishes", "props": { "id": "wishes-1", "title": "Ucapan & Doa", "intro": "Kirimkan doa dan ucapan terbaik untuk kami." } },
    { "type": "text", "props": { "id": "closing-1", "title": "Terima Kasih",
      "body": "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.\n\nWassalamu'alaikum Wr. Wb.\n\nDani & Rinita" } }
  ]
}
$layout$::jsonb, 0
where not exists (
  select 1 from public.library_items where kind = 'theme' and code = 'safir'
);
