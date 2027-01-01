# The voice

This page tells how Tre speaks on each device, how to add a voice to a device, and how to record a human voice (issue 239).

## Who says a line

1. A recorded file in `audio/vi/` always wins, also when the line waits in the queue.
2. Then the voice of the device says the line, but only a voice of the language of the game. An English voice never reads a Vietnamese line.
3. With no such voice, the child reads. A bubble stays until a touch, at the longest 20 seconds, and the pictures of the answers are larger.

The code is `src/core/mouth.js`. Nothing waits for ever:

- A voice that does not begin in 2.5 seconds, or that ends at once, is silent. After two such lines the game reads, and it tries the voice again when the list of voices changes.
- A voice that sends no end is cut after the time that the line can take.
- A browser can hold the voice back before the first touch. This is not a fault of the voice.

## The question to the parents

When the first child starts on a device, a page asks: "Chào con! Con có nghe bà nói không?" Only a person can hear if the voice is good. The button "Nghe thử giọng đọc" in the settings asks again. When a device has no voice in the list, the first page says so after about two seconds.

## Help for each device

The steps in the game come from these pages of the makers. I read them on 1 January 2027.

| Device | Page |
| --- | --- |
| Android | <https://support.google.com/accessibility/android/answer/6006983?hl=vi> |
| iPad, iPhone | <https://support.apple.com/vi-vn/guide/ipad/ipad9a247097/ipados>, and the list of languages: <https://www.apple.com/ios/feature-availability/> |
| Mac | <https://support.apple.com/vi-vn/guide/mac-help/mchlp2290/mac> |
| Windows | <https://support.microsoft.com/vi-vn/education/download-languages-and-voices-for-immersive-reader-read-mode-and-read-aloud>, and the Vietnamese voice "An": <https://support.microsoft.com/en-us/accessibility/windows/narrator/appendix-a-supported-languages-and-voices> |
| Chromebook | <https://support.google.com/chromebook/answer/11221616?hl=vi> |

The pages of Google do not say that Vietnamese is in the list. The page for the iPad does not say how to get a voice. I tested with copies of the devices in a browser, and not on a real device. So somebody must try the steps on each real device one time.

## Record a human voice

1. Open `docs/reference/record.html` on the site of the game with a phone, or as a file on a computer.
2. Each line shows who speaks and the moment. Press "Ghi", say the line, press "Dừng", then "Nghe", then "Tiếp".
3. The sounds stay in this browser. You can close the page and go on later.
4. Press "Lưu". You get `audio-vi.zip`. Put all its files into `audio/vi/`. The file `index.json` is in it, and the game reads it.

The page writes `.m4a` when the browser can, because each device plays it. Another browser writes `.webm`, and then the page says that an old iPad may not play it.

When you record in two browsers, put the lines of the two `index.json` files together by hand.

## The 150 lines

`node tools/record-lines.mjs` writes the list from `i18n/vi.json`. This is how I chose:

1. First the words that a child of K hears on the first day, and the numbers from "một" to "hai mươi".
2. Then praise, and "Thử lại nhé".
3. Then the great moments: Gióng speaks, grows, and flies away; the dream, the first cake, and the yard of the king.
4. Then the evening and the morning of Tết with bà, the pages of the ends, and the first lines of the elder and the teacher.

I counted the lines in a whole play of both stories by a child of K. The lines that come most often are in the list. No line has the name of a child, a name that a child gives, or a number that changes, because a recording cannot change.
