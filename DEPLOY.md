# Putting the dashboard online (GitHub + OpenRouter)

GitHub collects the news every hour and hosts the page. OpenRouter provides the
AI. GitHub is free for a public repository; you pay only OpenRouter.

**Public:** with a free account, both the code and the page are visible to anyone.
Your API key stays private as long as you add it only as a secret (step 4).
Never paste it into a file.

## 1. Accounts

- GitHub: https://github.com/signup
- GitHub Desktop (the easiest way to upload): https://desktop.github.com
- OpenRouter: https://openrouter.ai

## 2. Get an OpenRouter key

1. In OpenRouter, add a small amount of credit (for example $5).
2. Create an API key and **set a credit limit on it** (for example $3 a month),
   so a fault cannot spend more than that.
3. Copy the key. Keep it private.

## 3. Upload the code

1. In GitHub Desktop: File, Add Local Repository, choose this folder, and accept
   the offer to create a repository.
2. Commit (the button at the bottom left), then **Publish repository**.
   Untick **Keep this code private**.

The first run on GitHub may fail because Pages is not switched on yet. That is
expected; continue.

## 4. Settings on github.com (in your repository)

1. **Settings → Pages → Source:** choose **GitHub Actions**.
2. **Settings → Secrets and variables → Actions → New repository secret:**
   name `OPENROUTER_API_KEY`, value = your key.
3. Optional, same screen, **Variables** tab: name `OPENROUTER_MODEL` to use a
   different model. The default is `anthropic/claude-haiku-5.5`.

## 5. First run

**Actions → Update news → Run workflow.** When it turns green, your address is
shown on that run and under Settings → Pages. It looks like
`https://YOURNAME.github.io/REPOSITORY/`.

Open it on your phone and use Share → Add to Home Screen (iPhone) or
menu → Add to Home screen (Android).

## How refreshing works

- **Hourly:** runs at 17 minutes past each hour. GitHub can be late.
- **Refresh button:** loads the latest news GitHub has collected.
- **Update now on GitHub:** opens the page where you tap **Run workflow** to
  collect fresh news. You need to be signed in. Allow a minute or two.

## AI behaviour and cost

- Each story is sent once, at most 80 per run, so the first few runs work through
  the backlog.
- Rough estimate: under $1 a month with the default model. Check OpenRouter's
  Activity page after a few days.
- AI text is marked "AI:" on the page. It can be wrong; open the story before
  relying on a figure.

## If something goes wrong

- **"AI summaries unavailable"** on the page: open the latest run's log. Usual
  causes are a wrong key, no credit, the key's limit, or a wrong model name.
- **Updates stop after about two months:** GitHub pauses schedules in public
  repositories with no activity for 60 days. Open Actions and re-enable it.
- **A run fails:** the previous page stays online. Open the run to see why.

## Later changes

Edit the files, then commit and **Push** in GitHub Desktop.
