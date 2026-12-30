-- Theme "Safir": the example becomes the design's own invitation ("Contoh Undangan Fix"),
-- word for word: Angga & Anggi, their parents, the akad and resepsi at Auditorium SMA
-- Muhammadiyah 2 Sidoarjo on 1 November 2027, the gallery's two photos once each (the design
-- repeats them, which reads as doubled), the wishes card and the
-- closing as in the design's videos. The design has no story and no gift section, so the
-- example drops them (the team adds them back per invitation from the editor). The whole
-- content list is replaced; the theme's look (palette, fonts, decor) stays. Invitations
-- already made from the template keep their copies.

update public.library_items
set layout_template = jsonb_set(
  jsonb_set(
    layout_template,
    '{root,props,openingScreen,title}',
    '"A&A"'
  ),
  '{content}',
  $json$[
    {
      "type": "cover",
      "props": {
        "id": "cover-1",
        "eyebrow": "THE WEDDING OF",
        "title": "Angga & Anggi",
        "dateText": "Senin, 9 Desember 2026",
        "bottomText": "save the date",
        "guestGreeting": "Kepada Yth.",
        "backgroundImage": { "path": "site/images/safir/pasangan.webp", "width": 1440, "height": 1065, "alt": "Angga dan Anggi berpakaian adat tersenyum ke kamera" },
        "backgroundImageMobile": { "path": "site/images/safir/tangan.webp", "width": 900, "height": 1598, "alt": "Tangan Angga dan Anggi menggenggam buku nikah" }
      }
    },
    {
      "type": "text",
      "props": {
        "id": "quote-1",
        "variant": "quote",
        "body": "\"Dan di antara tanda-tanda (kebesaran)-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu cenderung dan merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa kasih dan sayang. Sesungguhnya pada yang demikian itu benar-benar terdapat tanda-tanda (kebesaran Allah) bagi kaum yang berpikir.\"\n\nQ.S. Ar-Rum Ayat 21"
      }
    },
    {
      "type": "text",
      "props": {
        "id": "greeting-1",
        "title": "Assalamualaikum Wr. Wb",
        "body": "Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i serta kerabat sekalian untuk menghadiri acara pernikahan kami."
      }
    },
    {
      "type": "couple",
      "props": {
        "id": "couple-1",
        "photos": "show",
        "partners": [
          {
            "name": "Angga",
            "fullName": "Angga Gibran",
            "parents": "Putra Pertama dari Bapak M. Dawam & Ibu Dewi Sudaryani",
            "photo": { "path": "site/images/safir/pria.webp", "width": 766, "height": 1095, "alt": "Angga Gibran" }
          },
          {
            "name": "Anggi",
            "fullName": "Anggi Putri Syakila",
            "parents": "Putri Kedua dari Bapak Anas Rifai & Ibu Khofifah",
            "photo": { "path": "site/images/safir/wanita.webp", "width": 766, "height": 1094, "alt": "Anggi Putri Syakila" }
          }
        ]
      }
    },
    {
      "type": "countdown",
      "props": {
        "id": "countdown-1",
        "title": "Save the Date",
        "target": "2027-11-01T14:00:00+07:00"
      }
    },
    {
      "type": "event",
      "props": {
        "id": "event-akad",
        "title": "Akad Nikah",
        "date": "2027-11-01",
        "startTime": "14:00",
        "venue": "Auditorium SMA Muhammadiyah 2 Sidoarjo"
      }
    },
    {
      "type": "event",
      "props": {
        "id": "event-resepsi",
        "title": "Resepsi",
        "date": "2027-11-01",
        "startTime": "17:00",
        "endTime": "19:00",
        "venue": "Auditorium SMA Muhammadiyah 2 Sidoarjo"
      }
    },
    {
      "type": "gallery",
      "props": {
        "id": "gallery-1",
        "title": "Galeri Foto",
        "photos": [
          { "photo": { "path": "site/images/safir/tangan.webp", "width": 900, "height": 1598, "alt": "Tangan Angga dan Anggi menggenggam buku nikah" } },
          { "photo": { "path": "site/images/safir/bungkuk.webp", "width": 900, "height": 1511, "alt": "Angga dan Anggi tersenyum berdampingan" } }
        ]
      }
    },
    {
      "type": "rsvp",
      "props": {
        "id": "rsvp-1",
        "title": "Konfirmasi Kehadiran",
        "intro": "Mohon konfirmasi kehadiran Bapak/Ibu/Saudara/i."
      }
    },
    {
      "type": "wishes",
      "props": {
        "id": "wishes-1",
        "title": "Ucapan ke Pengantin",
        "intro": "Berikan Ucapan dan Doa Restu"
      }
    },
    {
      "type": "text",
      "props": {
        "id": "closing-1",
        "title": "Terima Kasih",
        "body": "Merupakan suatu kehormatan dan kebahagiaan bagi kami, apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu. Atas kehadiran dan doa restunya, kami mengucapkan terima kasih.\n\nWaalaikumsalam Wr. Wb\n\nAngga & Anggi"
      }
    }
  ]$json$::jsonb
)
where kind = 'theme' and code = 'safir';
