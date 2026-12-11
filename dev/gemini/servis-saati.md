# Servis saati · yeni resimler (8 yenileme + 8 arayüz parçası)

Bu resimler gelene kadar oyun çalışıyor: yenilemeler şimdilik ışık, kilim deseni ve hareket efektleriyle gösteriliyor.
Resimler gelince her yenileme, lokanta sahnesinde gerçek çizimle açılacak (dev/tools/lok.py'deki gibi önce/sonra farkından maske çıkarılır).

---

## A) Lokanta yenilemeleri (8 resim, hepsi AYNI sohbette, sırayla)

**Nasıl:** Yeni bir Gemini sohbeti aç. İlk mesaja `dev/sahneler/lokanta/bos.jpg` dosyasını ekle ve 1. promptu yaz.
Sonraki her promptu aynı sohbette, bir önceki çıkan resmin ardından yaz. Her adım bir öncekinin üstüne bir şey ekler.
Bir resim kayarsa (masalar yer değiştirirse, açı değişirse) o adımı tekrar iste; kamera açısının hiç oynamaması en önemli şey.
Çıkan resimleri `reno1.png … reno8.png` diye kaydet ve bana gönder.

**Her promptun sonuna ekle:**
`Keep the EXACT same room, camera angle, perspective, walls, shelves, counter, tables, chairs and window in exactly the same place and size. Change nothing else. Same semi-realistic storybook digital painting style, warm light, no outlines. 4:3 landscape. No people, no text, no letters, no watermark.`

1. **Işık zinciri**
`Edit the attached room: hang a long string of small warm glowing vintage light bulbs along the top of the back wall and across the ceiling corners, softly lighting the room.`

2. **Masa fenerleri**
`Now add a small old brass oil lantern with a warm flame on top of each table.`

3. **Semaveri parlat**
`Now make the copper samovar on the counter polished and shining like new, with a little steam rising from its top and a small tulip tea glass on a saucer next to it.`

4. **Pencereleri aç**
`Now open the windows on the right wall: the window panels are swung open, golden afternoon sunlight pours in as soft light beams across the floor, a few dust motes glow in the light.`

5. **Kilim ser**
`Now lay a large handwoven Turkish kilim rug with red, mustard and deep blue diamond patterns on the floor in the middle of the room, lying flat in correct perspective under the tables.`

6. **Tezgâhı büyüt**
`Now make the wooden counter on the left look renewed and longer: freshly varnished honey-colored wood, a white marble top, and a row of copper serving trays and stacked white plates with blue rims on it.`

7. **Masalara çiçek**
`Now put a small glass vase with fresh red and yellow flowers on every table, next to the lanterns.`

8. **Tabelayı yaldızla**
`Now hang a small dark wooden sign board with a gilded gold border on the left wall near the door. The face of the sign is completely BLANK (no letters at all), because the game will write the name on it.`

---

## B) Servis saati arayüz parçaları (8 resim, her biri AYRI sohbette)

**Nasıl:** Her resmi ayrı iste ve yanına `dev/gemini/referans-arayuz.png` dosyasını ekle. Hepsi 1:1 kare, beyaz zemin, nesne ortada.

**Her promptun sonuna ekle:**
`Mobile game UI asset, same painted style as the attached reference: semi-realistic digital painting, warm soft light from the upper left, rich warm colors, NO outlines, NOT flat vector, NOT photo. Object centered on a pure white background, fills about 85% of the square. No text, no letters, no numbers, no watermark.`

1. **Ocak gözü** (yemeğin ısındığı yer)
`An old cast iron stove burner seen straight from above, round dark iron grate with a soft orange glow of embers under it, a thin copper rim around it, empty in the middle.`

2. **Servis tabağı**
`An empty round white porcelain plate with a thin cobalt blue rim pattern, seen straight from above, clean, soft shadow.`

3. **Servis zili**
`A classic brass counter service bell on a small round dark wooden base, polished and shiny, seen slightly from the front.`

4. **Lira sikkesi**
`A single old golden-brass Turkish coin with a simple tulip relief in the middle and a beaded edge, seen straight from the front, slightly worn and warm, NO letters or numbers on it.`

5. **Kasa defteri**
`A thick old ledger notebook with a dark green cloth cover, worn leather corners and spine, a faded paper label on the cover that is completely blank, closed, seen slightly from above.`

6. **Pirinç anahtar**
`A small old brass key with an ornate round bow, slightly tarnished, lying diagonally, seen from above.`

7. **Küçük çekmece**
`A small old wooden cash drawer pulled half open, dark walnut wood with a tiny brass keyhole plate, inside it a single faded paper banknote, seen from the front and slightly above.`

8. **Masa üstü kum saati** (süre göstergesi)
`A small antique hourglass with a turned dark wooden frame and warm golden sand, half of the sand at the bottom, standing upright, seen from the front.`

---

## Başka araç önerisi (seçim Semih'in)

Gemini bu iş için yeterli; özellikle A bölümünde "aynı odayı düzenle" isteğinde iyi. Daha tutarlı sonuç istersen:

- **ChatGPT görüntü düzenleme (ücretli planla):** resim yükleyip yalnızca bir bölgeyi boyayarak "sadece buraya kilim ekle" denebiliyor. Kamera kayması en az olan seçenek; A bölümü için en uygunu.
- **Midjourney (ücretli):** `--sref` ile stil referansı verince tüm seride aynı fırça dokusunu koruyor. Arayüz parçaları (B) için güzel, ama aynı odayı adım adım düzenlemekte zayıf.
- **Recraft (ücretsiz deneme var):** oyun arayüzü ve simge setinde tutarlı, arka planı şeffaf çıkarabiliyor; B bölümünde arka plan silme adımını atlatır.
- **Leonardo.ai (günlük ücretsiz kredi):** "Image guidance" ile bos.jpg'yi yapı referansı verip aynı açıyı korumak mümkün.

Benim önerim: A için Gemini ya da ChatGPT, B için Gemini ya da Recraft.
