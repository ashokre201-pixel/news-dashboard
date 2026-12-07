#!/usr/bin/env bash
# Saves history/deals.json to the deals-data branch, which holds only that file.
# The main branch is never touched, so these saves cannot clash with code changes.
set -euo pipefail

export GIT_AUTHOR_NAME="github-actions[bot]"
export GIT_AUTHOR_EMAIL="41898282+github-actions[bot]@users.noreply.github.com"
export GIT_COMMITTER_NAME="$GIT_AUTHOR_NAME"
export GIT_COMMITTER_EMAIL="$GIT_AUTHOR_EMAIL"

blob=$(git hash-object -w history/deals.json)
tree=$(printf '100644 blob %s\tdeals.json\n' "$blob" | git mktree)
parent=$(git rev-parse -q --verify refs/remotes/origin/deals-data || true)

if [ -n "$parent" ] && [ "$(git rev-parse "$parent^{tree}")" = "$tree" ]; then
  echo "No change to the deal list"
  exit 0
fi

commit=$(git commit-tree "$tree" ${parent:+-p "$parent"} -m "Update saved deals")
# Not forced: if the branch moved in the meantime, this fails and nothing is lost.
git push origin "$commit:refs/heads/deals-data"
