# Deploy Anti-boredom Games

Step by step. The site is the files themselves. There is no build.

The **Scan** code on the start screen is the address open in the browser. Android and iPhone both use that one code. It only works after the game is served over `http://` or `https://`. A phone cannot open `127.0.0.1` on your computer, and it cannot open a `file://` path.

## 1. Check the files

These files sit together, with `index.html` at the top. Do not wrap them in an extra folder inside the zip.

- `index.html`
- `app.js`
- `qr.js`
- `sw.js`
- `manifest.webmanifest`
- `icon-192.png`
- `icon-512.png`
- `README.md`
- `DEPLOY.md`
- `50 Mini Games.docx`

## 2. Try it on your computer

**VS Code**

1. Choose **File → Open Folder** and open this folder.
2. Install the **Live Server** extension if it is not installed.
3. Right-click `index.html` and choose **Open with Live Server**.
4. Click the white board so the keys reach the game.
5. Wait for **Anti-boredom Games** to zoom to the top.
6. Type a name and choose **New player**. The code on screen stays with that name.

**Python**

1. Open a terminal in this folder.
2. Run `python -m http.server 8765`.
3. Open `http://127.0.0.1:8765/` in the browser.

Stop here if you only need the game on this computer. The next steps publish an address a phone can scan.

## 3. Zip it

1. Select the files in the list above. Do not select a parent folder that would nest them.
2. Zip them so opening the zip shows `index.html` immediately, not `mini-games/index.html`.

## 4. Upload to GitHub

GitHub Pages on a **public** repository is free. It is not a free trial, and it does not ask for a card. Keep the repository public. A private repository can turn Pages into a paid feature.

1. Create a new empty **public** repository on GitHub. Do not add a generated README if you are uploading this one.
2. Open the repository and choose **Add file → Upload files**.
3. Drag in the files from step 3, or drag in the unzipped contents. `index.html` must be at the repository root. Do not upload `phone-preview`.
4. Commit the upload.

If you use git instead of the website:

1. In this folder, run `git init` only if the folder is not already a repository.
2. Commit the files.
3. Add the GitHub repository as `origin` and push to `main`.

## 5. Turn on GitHub Pages

1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Choose branch **main** and folder **/ (root)**.
4. Save.
5. Wait until the Pages panel shows a visit address and a successful deployment. The address looks like `https://your-name.github.io/your-repo/`.
6. Open that address on the computer. You should see the zoom, then the start screen.

## 6. Scan it from a phone

1. On the computer, stay on the published `https://` address. Do not use `127.0.0.1` for this step.
2. On the start screen, find **Scan**.
3. Open the camera on an Android phone or an iPhone and point it at that code.
4. Tap the link the camera offers. Both phones open the same game.

## 7. Keep it on the home screen

**Android, in Chrome**

1. Open the published address in Chrome.
2. Tap the Chrome menu.
3. Tap **Install app** or **Add to Home screen**.

**iPhone or iPad, in Safari**

Apple does not provide a free install file for this game. Safari can still keep the page.

1. Open the published address in Safari. Other browsers on iPhone cannot add this page to the home screen.
2. Tap the Share button.
3. Tap **Add to Home Screen**, then Add.

## 8. Publish a later change

A new upload replaces the site files only. It does not clear anyone's name, code, or high scores. Those stay in each browser.

1. Edit the files locally and try them with Live Server or Python.
2. Leave `codeForName` and the saved-score keys as they are. Changing them would give people a different code or hide the scores already on their device.
3. If `app.js` changed, raise the `?v=` number on the script tag in `index.html`. Put that same number in the file list inside `sw.js`.
4. Raise the cache name at the top of `sw.js` (it is `mini-games-v24` today; use the next number).
5. Upload the changed files to the same public repository. Keep `index.html` at the root.
6. Wait for Pages to finish.
7. Reload the published page. If the old screen is still there, reload once more. The scores on that device are still there.

## What Android and iPhone show

Yes. Both phones show this same page. There is not a separate Android app or a separate iPhone app.

In portrait, the board is on top and the buttons are underneath, about 70% and 30%. In landscape, the board is on the left and the buttons are on the right. The scan code is hidden on the phone so the board stays clear. High scores sit in a pane with its own scrollbar.

The pictures below were taken from that phone layout. They stay in `phone-preview` on this computer. That folder is listed in `.gitignore`, so a push does not upload them.

![Portrait on Android and iPhone](phone-preview/portrait.png)

Portrait. Android Chrome and iPhone Safari both use this layout.

![Landscape on Android and iPhone](phone-preview/landscape.png)

Landscape. The same page, with the buttons beside the board.

![Settings and the high-score pane](phone-preview/settings.png)

Settings. The high scores are in the scrolling pane.
