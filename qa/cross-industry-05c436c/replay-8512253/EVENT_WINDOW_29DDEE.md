# Event-window chronology qualification — 29ddee0

This is a read-only Git DAG audit of the exact final main commit, performed from a fresh public clone. It is not an organizer eligibility decision.

- Round 2 frozen baseline: `a7a5635b97667241a7d7b61729dac663275d42bd` (ancestor of final main).
- Exact final main: `29ddee00758786928c3ff14f7d403a3013616d05`.
- Candidate tested before merge: `85122530b566a58c6e1988705d4318a96f7b7f99`.
- Both source trees: `b15b4e4e84b8fb62dcfd2083c848a341e2a68b9f` (exact equality).
- Official event window: Dec 26 at 23:59 IST through Dec 29 at 23:59 IST.
- All 128 unique commits after the frozen baseline (37 merge commits) have both author and committer timestamps within the window; ranges for both run Dec 27 00:04:40–20:16:33 IST. Zero author or committer timestamps outside it.
- Previous verified `b51f160b410b080ca0122ce117e16c5d0b52c707` is an ancestor of final main: 105 earlier DAG commits plus 23 additional commits.
- Earlier isolated branch `88e9ebb0d0df22e67418632464afd5ee762b35d2` exists and is **not** an ancestor of final main. Its 16 commits after the frozen Round 2 baseline have zero intersection with the final main DAG.

The complete author/committer dates and parent list for all 128 commits are in [event-window-29ddee.json](event-window-29ddee.json).

## Reproduce from public clone

```sh
git clone --no-checkout https://github.com/punith2625158-afk/briefready.git
cd briefready
base=a7a5635b97667241a7d7b61729dac663275d42bd
final=29ddee00758786928c3ff14f7d403a3013616d05
early=88e9ebb0d0df22e67418632464afd5ee762b35d2
git merge-base --is-ancestor "$base" "$final"  # exit 0
git rev-list --count "$base..$final"           # 128
git log --format='%H|%aI|%cI|%P' "$base..$final"
git merge-base --is-ancestor "$early" "$final" # exit 1
comm -12 <(git rev-list "$base..$early" | sort) <(git rev-list "$base..$final" | sort) # empty
git rev-parse "$final^{tree}" 85122530b566a58c6e1988705d4318a96f7b7f99^{tree} # identical
```

Git timestamps and graph ancestry provide reproducible repository evidence. They do not alone prove when every line was first conceived or establish how the organizers will evaluate compliance. Do not count pre-window work as Round 3 delivery.
