# Skyfall V8

**[Launch the live simulator](https://ashvernon.github.io/FutureDown/)**

Skyfall is a browser simulation of an autonomous rescue vehicle. Watch 16 controllers attempt the same midair rescue, replay the approach in 3D, and see how wind, sensor loss or a motor failure changes the outcome.

![Skyfall’s tower view showing flight paths, camera feeds and scenario controls](docs/simulation.png)

## Try a flight

Download and extract the repository, then open **Skyfall.html** in a desktop browser. The simulation runs locally without an install. Keep the other files beside it to use all four workspaces.

1. In **Setup**, choose **AI launch bay** and leave the tower at 300 m.
2. Turn off **Auto advance** to stay on this generation. Scrub the timeline or open **3D replay** to compare approaches.
3. Open **Analysis → Safety review & load data** to inspect a flight. **V8 results** shows the fixed benchmark for comparison.
4. Try **Rooftop pursuit** or change the wind, then compare the new trajectories.

Skyfall is a fictional model. Its scores and load thresholds are for comparing simulated flights and cannot establish real-world rescue or passenger safety.

## Workspaces

| Workspace | What to try |
| --- | --- |
| Simulation | Change launch conditions, train controllers and review individual flights. |
| Navigation lab | Run a seeded traffic scenario and compare results after training. |
| Design studio | Rank vehicle designs and select **Test in simulation** to fly a concept. |
| Vehicle anatomy | Explore the 3D assembly, isolate subsystems or download the Blender and GLB files. |

## Development

Edit `index.html` and the JavaScript and CSS files it loads. To preview these sources, serve the repository root with a local static server. For example, with Python 3, run the following command and open [localhost on port 8000](http://127.0.0.1:8000/).

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Use Node.js 20 or later from the repository root. The build and core tests use only Node's built-in modules.

```sh
npm run build
npm test
```

The build generates `Skyfall.html` and `railstress.js`. Commit both alongside any source changes that affect them. If the flight model changes, run `node bench8.cjs` first to refresh `benchmark.js` and `V8-trials.csv`. This recalculates the benchmark using the saved policies.

For the browser tests, install Google Chrome and run the following after building. Playwright saves test captures under `output/playwright/`.

```sh
npm ci
npm run test:browser
```

## Experiments and data

- [Learning lab](Learning.md) covers local checkpoints, controller ancestry and blind trials.
- [V8 methods](V8-methods.md) explains the [paired flight trials](V8-trials.csv), model assumptions and reproduction steps.
- [Launch rail experiments](Rail-methods.md) describes the [rail trials](Rail-trials.csv) and [stress cases](Rail-stress.csv).
- [V7 methods](V7-methods.md) accompanies the archived `Skyfall-V7.html` simulator.

Training and evaluation scripts can overwrite saved policies and results. Use a separate working copy when reproducing historical runs.
