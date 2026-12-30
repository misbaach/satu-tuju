-- Theme "Safir": the example takes the design's own photos (public/images/safir). The
-- cover's phone photo (hands, kebaya and batik) shows faded behind the sections, its desktop
-- photo (the couple) is the closing photo; the couple's portraits show in their arches; the
-- gallery repeats the design's two photos in its four tiles, as the design does. Only the
-- example's photos change, by block id, so any other edit made to the template since stays.
-- Invitations already made from it keep their copies (the old photos stay in
-- public/images/Dani & Rinita).

update public.library_items
set layout_template = jsonb_set(
  layout_template,
  '{content}',
  (
    select jsonb_agg(
      case block -> 'props' ->> 'id'
        when 'cover-1' then jsonb_set(
          jsonb_set(
            block,
            '{props,backgroundImage}',
            '{ "path": "site/images/safir/pasangan.webp", "width": 1440, "height": 1065, "alt": "Dani dan Rinita berpakaian adat tersenyum ke kamera" }'
          ),
          '{props,backgroundImageMobile}',
          '{ "path": "site/images/safir/tangan.webp", "width": 900, "height": 1598, "alt": "Tangan kedua mempelai menggenggam buku nikah" }'
        )
        when 'couple-1' then jsonb_set(
          jsonb_set(
            jsonb_set(block, '{props,photos}', '"show"'),
            '{props,partners,0,photo}',
            '{ "path": "site/images/safir/pria.webp", "width": 766, "height": 1095, "alt": "Dani Ramadhan" }'
          ),
          '{props,partners,1,photo}',
          '{ "path": "site/images/safir/wanita.webp", "width": 766, "height": 1094, "alt": "Rinita Maharani" }'
        )
        when 'story-1' then jsonb_set(
          jsonb_set(
            jsonb_set(
              block,
              '{props,chapters,0,photo}',
              '{ "path": "site/images/safir/bungkuk.webp", "width": 900, "height": 1511, "alt": "Dani dan Rinita tersenyum berdampingan" }'
            ),
            '{props,chapters,1,photo}',
            '{ "path": "site/images/safir/tangan.webp", "width": 900, "height": 1598, "alt": "Tangan kedua mempelai menggenggam buku nikah" }'
          ),
          '{props,chapters,2,photo}',
          '{ "path": "site/images/safir/pasangan.webp", "width": 1440, "height": 1065, "alt": "Dani dan Rinita berpakaian adat tersenyum ke kamera" }'
        )
        when 'gallery-1' then jsonb_set(
          block,
          '{props,photos}',
          '[
            { "photo": { "path": "site/images/safir/tangan.webp", "width": 900, "height": 1598, "alt": "Tangan kedua mempelai menggenggam buku nikah" } },
            { "photo": { "path": "site/images/safir/bungkuk.webp", "width": 900, "height": 1511, "alt": "Dani dan Rinita tersenyum berdampingan" } },
            { "photo": { "path": "site/images/safir/tangan.webp", "width": 900, "height": 1598, "alt": "Tangan kedua mempelai menggenggam buku nikah" } },
            { "photo": { "path": "site/images/safir/bungkuk.webp", "width": 900, "height": 1511, "alt": "Dani dan Rinita tersenyum berdampingan" } }
          ]'
        )
        else block
      end
      order by position
    )
    from jsonb_array_elements(layout_template -> 'content') with ordinality as blocks (block, position)
  )
)
where kind = 'theme' and code = 'safir';
