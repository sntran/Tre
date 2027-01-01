# How Tre keeps an adventure

An adventure is only on the device of the child. No copy goes to a server. This page says how we keep it, and why (issue 240).

## What a browser does

| Browser | What it deletes | Source |
|---|---|---|
| Safari on iPad, iPhone, and Mac | All that a page keeps, when a person uses Safari for seven days and does not touch the page. This includes the database, the small notes, and the copy for the play with no network. | [WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/) |
| A page on the home screen of an iPad or an iPhone | It counts its own days. WebKit does not expect that it loses its data. | [WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/) |
| Chrome and Edge | Data of a page that is not important to the browser, when the disk is full. | [web.dev](https://web.dev/articles/storage-for-the-web) |

**A trap.** On an iPad and an iPhone, each page on the home screen has [its own storage](https://web.dev/learn/pwa/installation). I found no official page that says that Safari copies an adventure to it. So an adventure from Safari is probably not there at the start. For this reason our card says: first the file, then the home screen, then open the file.

## What Tre does

1. **It asks the browser to keep the storage** (`navigator.storage.persist`), after the first finished work. Chrome decides with no question to the person ([web.dev](https://web.dev/articles/persistent-storage)). Safari says yes, for example, to a page on the home screen ([WebKit](https://webkit.org/blog/14403/updates-to-storage-policy/)).
2. **A card for the parents**, one time, after the first day of the game (`src/ui/homecard.js`). Chrome and Edge on Android and on a computer can show their own button to install. The same steps stay on the page for the parents.
3. **A file to keep**: `Tre-Lan-2027-01-31.json` (`src/core/keep.js`, `src/ui/keep.js`). One touch saves it, and one touch opens it. The code of letters still works. The page at the end of each story offers the file one time.
4. **A kind word when a save is gone.** The device keeps the names of its children outside the database. When the database is empty and the names are there, the first page says so, and it offers to open the file. Safari deletes these names together with the save. So this word helps when only the database is lost. On an iPad, the home screen and the file are the real help.
5. **Play with no network.** The service worker keeps the whole game after one visit, with all the land and the recorded voice lines.

## The steps in the card

- iPhone and iPad: the help of Apple, [for iPhone](https://support.apple.com/vi-vn/guide/iphone/iphea86e5236/ios) and [for iPad](https://support.apple.com/vi-vn/guide/ipad/ipadc602b75b/ipados).
- Android and computer: the help of Google, [for Android](https://support.google.com/chrome/answer/9658361?hl=vi&co=GENIE.Platform%3DAndroid) and [for a computer](https://support.google.com/chrome/answer/9658361?hl=vi&co=GENIE.Platform%3DDesktop).

## What I could not test

I have no real iPad, iPhone, or Android tablet. I did not test the sheet "Chia sẻ" with a file, the seven days of Safari, the storage of the home screen, or the button to install. I tested the file, the card, and the lost save in Chromium at the size of a phone.
