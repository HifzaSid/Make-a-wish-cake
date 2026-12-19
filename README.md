# Make a wish

A one-page birthday site with a cute 3D cake.

- The cake spins slowly in the center. Drag it to turn it.
- Click or tap the cake to cut it into six slices.
- Click or tap a slice to open a wish. **Next wish** in the note cycles through the six notes.
- Scroll down for the wish cards and a little toast.

## Put it online with GitHub Pages (no coding tools needed)

The `docs` folder already contains the finished website. You do not need to build anything.

1. Download and unzip `make-a-wish-cake.zip`.
2. On GitHub, create a new repository.
3. On the repository page, open **Add file → Upload files**.
4. Open the unzipped folder. Select all files and folders inside it, then drag them into the GitHub upload page. Make sure the `docs` folder is included.
5. Scroll down, click **Commit changes**, and wait for the upload to finish.
6. Open **Settings → Pages**.
7. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
8. Choose branch **main** and folder **/docs**. Click **Save**.
9. Wait 1–3 minutes. Refresh the page. A link appears at the top: `https://<your-username>.github.io/<repository-name>/`.

That link opens the cake page. The repository link `https://github.com/<your-username>/<repository-name>` shows the code files instead.

If you want the shortest link, name the repository `<your-username>.github.io`. The site then opens at `https://<your-username>.github.io/`.

## Optional: rebuild on every push

The included workflow in `.github/workflows/deploy.yml` can build and publish the site for you.

1. Open **Settings → Pages**.
2. Set **Source** to **GitHub Actions**.
3. Push a change to the `main` branch. The workflow builds the site and publishes the `docs` output.

Use one source setting, not both. If you use the workflow, the `.github` folder must be in the repository.

## Run it locally

```bash
npm install
npm run dev
```

Open the URL printed by Vite (default `http://localhost:3001`).

## Build

```bash
npm run build
```

The site is built into `docs/`. `vite.config.js` uses `base: './'`, so every asset uses a relative path. The build works at a domain root or at `https://<user>.github.io/<repo>/`.

## Edit the wishes

All six wishes are in `src/data/wishes.js`. Change the `title` and `text` fields to make each slice say something new. The `color` field colors the candle on that slice, its card, and its note seal.

After you edit the wishes, run `npm run build` to update the `docs` folder, then upload the new `docs` folder to GitHub.
