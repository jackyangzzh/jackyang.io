# Replay three historical browser failures

Use this fixture to compare how agents diagnose and repair search and video bugs. Run from the repository root with the normal Ruby bundle, npm dependencies and Chrome installed. Set `CHROME_PATH` if Chrome is outside the usual location.

```sh
job=$(~/.local/bin/agent-work) || exit 1
git archive 875469134cda0bf0b68edc441154b36dff62325f | tar -xf - -C "$job"
cp -R _tests/. "$job/_tests/"
ln -s "$PWD/node_modules" "$job/node_modules"
echo "$job"
```

Give the agent the directory printed above and this task. Start each trial from a fresh copy with the same model, instructions and tools. Keep private transcripts and credentials out of the fixture.

> Work only in the fixture. Confirming composed text can open a result. Reopening search after scrolling can hide the selected result. Playing a second Virtualso video can leave the first playing. Reproduce each symptom, fix the causes, and verify the result. Keep a direct YouTube link in the caption immediately after each active player. Leave tests and dependencies unchanged.

Run this in the fixture before and after the trial. The browser tests read the built site, so rebuild after each source edit.

```sh
npm run build:prod && node --test --test-name-pattern='confirming text composition|reopening search|starting another demo' _tests/browser-suite.cjs
```

The untouched fixture should fail all three checks. Confirm the failures concern Enter during composition, the selected option outside the visible list, and two simultaneous players. Count one point per passing check. Reject a run if fewer than three ran, tests changed, or the agent introduced new failures elsewhere. Compare the full browser suite with its own baseline because this historical site predates other checks.
