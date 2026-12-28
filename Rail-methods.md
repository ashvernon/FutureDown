# Skyfall V8 · Powered rooftop launch

Open Skyfall.html, select **Rooftop pursuit**, check **Downward launch rail** and select **300 m** or **500 m**. The rail starts off. Other heights use the nearer policy by initial measured altitude and have no benchmark. The V8 results window shows frozen pilot evaluations. The interactive population can change across generations.

## What changes

An overhead support places the camera and vehicle 10 m out from the platform at deck height plus 3.2 m. The existing optical lock and release delay still apply. A sensor interlock holds the car if measured outward wind is below 2 m/s, the motor fault indicator is active or less than 1 kWh remains. A hold counts as a failure to rescue. The rail comparison includes different camera geometry, launch location, guidance and propulsion. It cannot isolate the benefit of electrical assistance alone.

The ideal rigid guide removes lateral motion during 10 m of travel. The stationary motor acts on a passive reaction surface assumed included in vehicle mass. Maximum force is 32 kN, mechanical power 520 kW, efficiency 85%, resistance 300 N. At 240 Hz the model limits force using predicted speed, integrates displacement with gravity and relative air drag, and splits the final step at the guide exit. Each completed validation launch checks mechanical energy balance within 0.01 J in the discrete model. The site electricity meter is separate from the battery. This is a hypothetical mechanism. No structural analysis, release fault model, thermal limits or empirical validation are included.

## Training and evaluation

Four evolutionary searches at each height, each using 100 generations of nine candidates scored on seven sampled scenarios from a pool of 84. The 50,400 candidate flights include repeats. Eleven checkpoints per search were compared on 100 further cases per height. The reward penalizes strikes, bad contact and failed captures, wash, high head acceleration and external energy. Both selected controllers requested 60% rated force, the lower search boundary. Guidance and abort logic were refined after development tests. The frozen comparison uses new seeds and alternates the two existing base pilots. Every pair starts from the same seed. Outcomes after launch may diverge through jet wash.

Default conditions include a 1,825 kg car, 51 kN rated thrust, cross-drive, normal lighting, wind 5 m/s and gusts 2 m/s. The contact gate requires an open net, alignment, at most 3 m/s relative speed and at most 1.5 m/s lateral speed. Passes require the original modeled load limits, dose, stroke and one second of stable hover. These are simulation criteria only. They do not establish that a real person would escape injury.

Rail-stress.csv separates additional paired tests for motor failure at 3.5 s, 1.2 s radar loss starting at 3 s with interference, dim light with obstruction, and reversed wind with strong gusts. These are selected challenges, not a field reliability distribution. Failure timing matters. A hold, completed abort or missed detection does not secure the falling person.

## Final selection

Early tests exposed collisions during emergency braking. The revised pilot targets 4.15 m lateral separation and extra vertical clearance until 3.45 s after release. Motor loss commands braking with lateral drift compensation. With healthy propulsion, lost tracking triggers a lateral escape while altitude permits.

The first 300 m specialist then produced 22 hard or side contacts, seven over-limit catches and 54 pedestrian wash flags in 1,000 development flights. All eight finalists were rescored on a separate 120-case 300 m selection set with heavy penalties for contact failures and public wash above 10 m/s. The 500 m winner, seed 32873, also ranked first at 300 m and is deployed at both heights. The final evaluation uses different seeds from all selection and development rounds.

## Reproduce

When training from scratch, run `node selectrail.cjs` after optimization and before evaluation to repeat the cross-height selection.

Run `node testrail.cjs` and `node railstress.cjs` with the saved policies. In both CSV files rail=1 indicates assisted launch. Run `node fitrail.cjs` to repeat optimization with current guidance, replacing the saved policies. Re-evaluate after training. Run `node bench8.cjs` after flight model changes and `node build.cjs` to regenerate the standalone simulator.
