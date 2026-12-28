# Skyfall V8 • How to interpret the trial results

Open Skyfall.html and select **V8 results** for the frozen comparison. The live dashboard evolves a separate population. Copies of both frozen pilots start in that population alongside three preset controllers and eleven random candidates. Live rescues count individuals in one shared scenario, so a single generation is a poor estimate of general performance.

## What changed

The pilot receives the same synthetic camera and delayed radar pipeline as V7, plus a gimbal angle encoder quantized to 0.01 radians. It estimates drag from radar history, extrapolates delayed measurements, separates horizontal arrival and vertical capture timing, and estimates relative braking distance over the remaining fall. It reduces throttle during large gimbal movements. A short radar dropout permits prediction from the last valid sample. An extended dropout, inadequate braking margin or propulsion failure can end an intercept. Obstacle alerts and wash prediction remain active.

The upper bay is 80% of tower height instead of 61%, subject to a 10 m roof clearance. The horizontal distance is unchanged. The higher bay gives the car more room to build downward velocity and brake after capture. Toggle it under Conditions for a direct comparison.

The optional cross-drive adds 65 kg to the specified vehicle mass. Right motor failure still occurs. After 180 ms of isolation and a 200 ms clutch ramp, the surviving motor can drive both variable-pitch fans. The simulated power cap drops from 3.8 to 1.9 MW. The model applies 90% transmission efficiency and restricts total demanded thrust to 94% of the density- and charge-adjusted rating of one motor. These are hypothetical design assumptions. The model does not resolve shaft dynamics, clutch heating, structural failure, fan seizure or common-cause faults.

In a pre-capture motor fault the pilot abandons interception and balances drift arrest against loss of altitude. A completed V8 abort requires 60 consecutive steps above 5 m with speed below 0.35 m/s, roll below 0.05 rad and roll rate below 0.08 rad/s. V7 used its own original stop test. An abort leaves the person unrescued. A stopped car still requires a subsequent landing, which is outside this simulation. The benchmark tests faults at 2–5 s after release and does not establish performance after a passenger is secured.

## Training and evaluation

The final run used six independent seeds, 160 generations each, nine candidates per generation and six cases per candidate. Each population reused a pool of 70 worlds with varied adults, release conditions, winds, heights and faults. That gives 51,840 scored training flights, including repeats. Every tenth generation supplied a candidate for a separate 56-case selection set. The two highest-ranked population winners were frozen before testing. V8-training.json records each winner and the sampled history. Earlier development sweeps are excluded from these counts.

V8-trials.csv contains five rows for each of 2,048 new seeds. These share the release, adult, weather, decoys and fault schedule. Each configuration uses one of its two policies per trial. The first four configurations compare V7, the V8 pilot on the original layout, V8 with a higher bay, and that higher bay with cross-drive. The fifth configuration adds a street clearance supervisor. This is the live default. Differences between layouts include the effect of camera perspective. The rescue denominator is 1,792 per configuration, including missed detections, outages and engine failures. There are 256 additional decoy-only scenes per configuration.

The capture envelope, permitted speed, passenger force model, dose, stroke and hover criteria remain unchanged. A pass requires at least one second of stable hover below 0.25 m/s, no strike, peak capture load at most 4 g, peak subsequent load at most 3.35 g, squared load dose at most 9 g²·s and net stroke at most 0.52 m. These are simulation thresholds. The human model is simplified. Unrestrained impacts terminate without resolving an injury pulse. Review hard contacts, strikes and load excursions alongside the rescue rate. The results are internal simulations and cannot establish real-world human safety.

## Street clearance and validation

| Setup | Passes / 1,792 | Hard or side contacts | Load or travel failures | All strikes | Fault-group strikes | Pedestrian wash above 10 m/s |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| V7 at 61% | 189 | 557 | 63 | 260 | 226 | 16 |
| V8 at 61% | 0 | 1,194 | 0 | 254 | 253 | 1 |
| V8 at 80% | 900 | 203 | 10 | 275 | 253 | 68 |
| V8 at 80% with cross-drive | 863 | 219 | 16 | 122 | 83 | 71 |
| V8 at 80% with cross-drive and street reserve | 661 | 100 | 10 | 107 | 76 | 4 |

The final row is the default. It gives up 202 passes versus the same vehicle without the reserve. Road user strikes decreased from nine in V7 to zero in this sample. Non-fault strikes decreased from 34 to 31 overall, although the mixed group increased from 19 to 20. No policy completed a rescue in the motor-loss group. Fault-group stops include any completed abort in a trial with a scheduled failure, potentially including a decision made before failure. The 61% result illustrates the risk of applying a controller outside the launch geometry it trained on.

The first evaluation showed that many successful captures exposed street users to additional exhaust. A separate supervisor uses radar speed changes to estimate drag, then estimates capture altitude and remaining stopping distance. While there is still lateral room to divert, the car may brake and move away in depth if the margin is below 39 m. This conservative design rule uses only available sensor packets. It can reject physically achievable interceptions.

The final comparison uses another set of 2,048 seeds and adult IDs, separate from that development evaluation. The V8 results panel shows the five configurations side by side. Wash counts the number of trials where peak simulated jet speed at a pedestrian exceeds 10 m/s. This comparison threshold is not a medical limit. The model measures a speed at a point and omits heat, debris, ground reflection and exposure duration. An abort cannot guarantee that the car avoids contact. The original 61% layout is a stress test for the high-bay policies. The higher bay and cross-drive are physical changes. The last two rows isolate the cost and benefit of the street reserve check.

## Rooftop pursuit

### Height-specific training update

The packaged simulator now selects a trained pursuit policy for 300 m or 500 m using the first onboard altitude reading and the calibrated rack height. Other rooftops use the prior controller. Use the height buttons in **Rooftop pursuit** to switch. Live evolution varies the underlying pilot. The two frozen pursuit parameter sets stay fixed.

Each height had four seeded populations. Each ran for 100 generations with nine candidates scored on seven releases per generation from a pool of 84, totaling 50,400 training flights including repeats. The search varied the launch pulse, lateral stand-off, overtake timing, velocity matching and braking. It penalized strikes, poor contacts, failed captures and wash. Eleven checkpoints per population, including the starting parameters, competed on a separate 100-release selection set. After an initial evaluation, a sensor check was added to reject implausible radar associations and approaches without enough room to turn away from the roof. Final comparison seeds were fresh.

Each row below covers 1,000 releases. Each pair uses the same seed, adult, detector, weather, vehicle and underlying V8 pilot. Tests used healthy motors, 1,825 kg total empty mass, 51 kN rated thrust, 5 m/s wind, 2 m/s gusts and normal light. These rates describe those conditions only.

| Height and pilot | Passes | Completed stops | Hard or side contacts | Roof strikes | Excess load | Unstable hover |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 300 m original | 0 | 998 | 0 | 2 | 0 | 0 |
| 300 m trained | 0 | 1,000 | 0 | 0 | 0 | 0 |
| 500 m original | 172 | 490 | 293 | 3 | 39 | 3 |
| 500 m trained | 582 | 392 | 10 | 0 | 10 | 6 |

In the 998 trained 300 m runs stopped by the braking reserve, the vehicle was still 11.0 to 46.5 m above the adult when it ordered the abort. The median separation was 27.4 m at a median vehicle altitude of 181.3 m and downward speed of 47.1 m/s. The other two stopped for unsafe approaches. This is an observed limitation of the tested pilots and setup, not proof of physical impossibility.

The paired records are in Short-roof-trials.csv. The trained column uses 0 for original and 1 for specialized guidance. Run node fitshort.cjs to retrain, node testshort.cjs for the comparison, node checkshort.cjs to replay the 300 m diagnoses, and node build.cjs to bundle. The earlier 100-flight results below describe the original controller.

### Original V8 trials

Select **Rooftop pursuit** and **Try 750 m**. The camera and car move to a raised rack on the fall tower. The simulated camera looks out from 3.5 m behind the edge, 3.2 m above the deck. It sees the adult before release. Three consecutive downward pixel movements with sufficient person votes trigger the launch sequence. The flight begins after the clamp delay. The controller clears the roof, dives with a lateral offset, overtakes and brakes to bring the net under the person. It uses a separate overtake controller with the trained pilots’ fault, load and braking logic. Its stopping reserve is specific to the dive. The upper-bay street supervisor is for the opposite building.

V8-roof.csv records 100 trials per height under default weather and light with healthy motors, changing adult and gust phase. At 300 m all 100 stopped without catching. At 500 m, 20 passed. At 750 m, 87 passed. At 1,000 m, 99 passed. These narrow tests are separate from the broad five-configuration benchmark. Their rates are not comparable to the weighted mix of failure and weather conditions there.

Use the wheel or zoom controls above the main view. Action limits magnification to keep both subjects visible. Lead car and Person let you zoom to 64× on one subject. Fit towers restores the full view. The 3D inspector has separate zoom and rotation controls.

## Reproduction

Use Node.js in the project folder. No packages are needed.

```sh
node train8.cjs
node validate.cjs
node roof-test.cjs
node verify.cjs
node build.cjs
```

The first command regenerates the frozen policies. Skip it to evaluate the supplied weights. The second runs the paired benchmark. Verification covers recorded sensor replay, load integration, synthetic detection, actuator power, jet coupling, outage recovery, engine faults and tower heights. The build checks the flight-model fingerprint before producing the standalone page. Skyfall-V7.html preserves the previous standalone version.
