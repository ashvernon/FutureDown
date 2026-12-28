# Skyfall V7 • Simulation methods

Open Skyfall-V7.html directly in a desktop browser. This historical bundle contains the model, imagery, training code and test summary. It requires no service or camera access.

## Following one flight

1. Use **Flight & sensor settings** to choose lighting, partial obstruction, charge, motor failure, radar interference and the strength of urban airflow and wash. Disable a Random checkbox to set a release velocity or tumble rate. The tower sliders reach 1,000 m.
2. Select the car camera to inspect the RGB images and classifier votes. Cover lens replaces the frame before detection.
3. Open **3D replay**, select an agent and drag to rotate. The grid is horizontal at the indicated altitude above ground. A white dashed trace follows the same adult in the same wind without jet coupling. Select **Go to peak wash** to inspect the largest simulated jet velocity at the adult. Click the chart or scrub the timeline to inspect another instant.
4. The gold curve is simulated flow at the adult. The green curve is a forecast shifted forward 0.35 seconds to its target time. The pilot may change the maneuver in response to its forecast. A difference between the curves can therefore reflect avoidance as well as prediction error. The chart covers the free fall portion of each flight.
5. **Safety review** ranks potential harms qualitatively. It shows actual simulated loads for net captures. A hard collision terminates the attempt without estimating an impact pulse. No clinical injury rate is inferred.

## Model boundaries

The live population includes two previously trained policies. Each agent experiences a separate world with the same initial adult and ambient wind. The main view follows the leading policy’s adult. Adjacent paths show other vehicles from separate trials. Jet flow from one trial never enters another. Street users are moving obstacle volumes. Street art is a projection, so visual overlap alone does not establish contact.

The classifier uses 256 × 160 synthetic RGB frames, background subtraction and a nearest-neighbor vote on connected regions. The camera performs acquisition. A centroid match selects a simulated radar return for subsequent guidance. The controller receives delayed, imperfect sensor packets and calibrated vehicle constants. It does not receive the true adult trajectory, the benchmark results or the injury review. The short-range obstacle alert is a simulated proximity sensor with a simple extrapolation, not a second image classifier.

The pilot uses rules for forced aborts and evolves a public hazard threshold, net deployment time and steering gain for exhaust avoidance alongside the flight-control gains. This optimizes a specified score. It does not estimate how many people would be harmed. Scenarios that end in a strike, including after an abort order, remain failures.

Translation is integrated in three axes at 60 Hz. Vehicle rotation is limited to roll plus thrust vectoring. The adult has tumble and yaw. Wind uses a prescribed gust field and distance to walls. The two jets use an idealized induced flow estimate, radial decay and an assumed intake region. They act on the falling adult through relative airspeed. The model omits persistent wakes, jet temperature, resolved building vortices and ground recirculation. The peak shift is the largest simultaneous distance between the free and disturbed trajectories up to capture or the end of the vehicle trial.

At capture, eight mass fractions sum to the adult mass. Linear links transfer force between body regions. Distributed support, progressive cushioning and a delayed restraint interact with those masses at 240 Hz. Segment peaks are magnitudes of specific acceleration, not skeletal stresses. The model does not resolve joints, head impact, fracture, net tearing or passenger ejection. Body proportions, rotor assumptions and design thresholds are documented in **Model & sources**.

## Archived evaluation

The V7 policies are preserved in `v7-policies.json`. The current build and validation scripts run V8. See [V8 methods](V8-methods.md) to compare the archived policies with the newer controllers.

Validation trains two populations from different random seeds for 14 generations, using six training scenarios per population. The best training policies are saved in v7-policies.json. Each of eight scenario groups contains 256 held-out trials, split evenly between those two policies. Each row in V7-trials.csv records one trial. The seed and adult profile are separate from training. The benchmark uses a new band of seeds and adult IDs after the pilot forecast revision. No held-out scores enter selection.

The nominal group fixes the tower at 300 m. Other groups also vary height. Light, obstruction, crosswind, sensor outages and motor loss exercise different conditions. Comparing group pass rates cannot isolate one parameter causally. Each decoy-only trial checks for a launch without a person. Exclude those trials from the rescue denominator. A lock is an acquisition event. A pass also requires capture, the specified load limits, appropriate clearance and stable hover. The abort_order column includes unsuccessful commands. The Aborts column in the interface counts completed abort stops. Blank segment fields indicate missing capture data.

Verification covers synthetic pixel replay, masked images, body profiles, a constant-density fall reference, actuator and energy bounds, reproduction of motor outputs from recorded sensor packets, sensor loss, obstacles, paired jet coupling, an analytic oscillator response, load integration and tower heights. The build checks the source fingerprint against the held-out report. These are internal simulation tests. Independent laboratory, field and human-safety validation remain outstanding.
