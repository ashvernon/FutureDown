# Skyfall learning lab

Open Skyfall.html and select **Training → Open learning lab**. The lab pauses live evolution. **Restart training** replaces the current configuration's checkpoint.

## What persists

The browser keeps up to three configurations in local storage. Changing the visible adult does not change the training panel. Opening a saved configuration evaluates its next generation, using the same six seeded fitness cases and the saved offspring. Future mutations and visible flights remain random. The best visible flight is session-only. Covered-lens runs skip checkpoint writes. File URL storage depends on the browser. Keep the same browser profile and file location, or serve index.html from a stable HTTP origin.

The tree shows controller IDs, birth generations and fitness. Unchanged elites keep their IDs. A mutation's gain is relative to its strongest parent on the same six cases. The displayed gene has the largest absolute change divided by that gene's allowed range. A star means at least one visible rescue. The selector includes current agents and up to 60 recent historical improvements. Older links are marked archived.

## Blind examination

Each exam starts an isolated worker with a copy of the champion weights and scene settings. It has no selection or checkpoint callback. Training profiles are in 1–999,999. Exam profiles are sampled independently from 1,000,000,000–3,999,999,999. The worker samples new worlds every run. No exam cases are reused as a training panel.

| Variable | Sampling |
|---|---|
| Wind and gust | Uniform −5 to 18 m/s and 0 to 6 m/s |
| Across and along release | Uniform 0.2 to 2.3 m/s and −1.2 to 1.2 m/s |
| Tumble | Uniform −1 to 1 rad/s |
| Light and radar interference | Uniform 0.15 to 1 and 0 to 0.5 |
| Motor loss | 10% chance, uniform 2 to 5 s |
| Radar outage | Independent 20% chance, uniform 1 to 4 s |

The denominator includes every flight, including stops and missed launches. A completed run shows a 95% Wilson interval for the simulated pass fraction under this distribution. It does not cover model error or establish real-world safety. Save the CSV before closing the lab. It contains sampled conditions and failure evidence, without the full hidden simulation state.

## Predicted crossing

In **3D flight replay**, the purple marker projects a closing radar track to the height of the moving cradle plane assuming constant velocity. The forecast uses only data available by that frame. It disappears outside a two-second horizon, during aborts, after capture or when the current radar channels disagree by more than 3 m.

The estimate compares distinct radar samples over 0.3 seconds, projecting each to the same future time. High confidence requires at least three samples, RMS distance from the latest projection under 0.45 m, age under 0.1 s and horizon under 0.75 s. Low confidence indicates fewer than three observations, age over 0.15 s, RMS above 1.25 m or horizon over 1.5 s. Other forecasts are medium confidence. Shared bias, acceleration and future steering can move the actual crossing. These are heuristic labels for replay, separate from pilot steering.

## Checks

- Run `node learning-test.cjs 2000` for the checkpoint comparison, lineage and blind simulation checks.
- Run `node verify.cjs` for flight regressions.
- After model changes, run `node bench8.cjs` before `node build.cjs`. The build checks the report fingerprint.
- The optional Firefox smoke test (`python learning-browser.py`) uses Selenium 4.6 or later. Selenium Manager locates geckodriver.
