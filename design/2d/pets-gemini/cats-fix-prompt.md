# Kediler: şişkin kafa düzeltmesi

Sorun: Marmelat, Karagöz ve Siyam'ın kafaları top gibi yuvarlak. Yanakları şişkin, çene yok, kulaklar küçük, tepede de tüy perçemi var. Köpeklerde bu sorun yok, çünkü kulakları yüzü çerçeveliyor.
Sebebi ilk prompt: "chubby kitten" ve "a small curl of fur on top" ifadeleri.

Bu promptlar aynı sohbete gidecek (17646364117a73b3), çünkü stil referansları orada. Her kedi için iki prompt var: önce kafa ızgarası, sonra gövde.

## 1. Kafalar (her kedi için ayrı, 3 görsel)

Redraw <NAME> in exactly the same art style as the dogs above, but fix the head shape: it currently looks puffy and balloon-like.
Head shape: a soft rounded triangle / heart shape, a little wider than tall. The cheeks curve inward to a small, clearly defined chin. Add two small fur tufts pointing out at the sides of the cheeks, like a real kitten. No fat cheeks, no fluffy outline all around, no hair curl or tuft on top of the head.
Ears: big, tall and pointed, set wide apart at the top corners, with pink inner ears. Together the ears are about 40% of the head height, so they frame the face the way the dogs' ears do.
Face: big eyes set lower than the middle of the head, a small pink nose and a tiny "w" mouth.
<BREED DETAILS>
Head only, front view, 2x2 grid with an identical head size and position in every cell. Top left: calm smile. Top right: eyes closed (blink). Bottom left: overjoyed, open mouth. Bottom right: excited, sparkly eyes.
Flat solid blue #2F6FD6 background, no shadow, no text.

BREED DETAILS:
- Marmelat: ginger tabby, three short forehead stripes, cream muzzle, green eyes.
- Karagöz: solid black cat with a slight purple sheen, sleek short fur (not fluffy), bright lime-green eyes, dark grey-pink nose. Keep the outline smooth so it doesn't look like a fuzzball.
- Siyam: Siamese, cream face with a dark brown mask that fades out from the nose, dark brown ears, sky-blue eyes, short sleek fur.

## 2. Gövdeler (tek görsel)

The same three cats (Marmelat, Karagöz, Siyam) with the new head shape above, full body, sitting, facing front, one row, 16:9, evenly spaced. Slim kitten bodies, not chubby; the head is about 45% of the total height. Tails curl up beside the body and must not touch the next cat. Flat solid blue #2F6FD6 background, no shadow, no text.

## Kontrol
- Do the three cats look like the same family as the dogs?
- Is there no tuft on top of the head, a visible chin, and big ears?
- Is the head the same size and position in all four cells? If not, cut_all.py centres each head on its own bbox anyway.
