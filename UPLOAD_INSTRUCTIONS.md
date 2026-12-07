# Upload to GitHub

In Command Prompt, inside the project folder:

```bat
git add .
git commit -m "Fix type errors, add GitHub Pages demo"
git remote set-url origin https://github.com/Jatinkanara21/Agrismart_final.git
git pull origin main --allow-unrelated-histories
git push -u origin main
```

Then in the repository: **Settings → Pages → Source: GitHub Actions**.
After the "Deploy demo to GitHub Pages" run finishes (Actions tab, ~2 min) the site is at
https://jatinkanara21.github.io/Agrismart_final/

Resolve any merge conflict before pushing. Do not commit `.env` files or credentials.
