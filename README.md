# Robot Football Passing Lab

An interactive 2D robot football simulator. Compare a nearest-teammate pass against the passing lane with the largest estimated interception margin. Replay three example situations, compare two pressure levels, and export all candidate passes.

[Open the live simulator](https://ehsan-ch.github.io/robot-football-passing-lab/)

In 180 paired synthetic situations, nearest teammate completed **137 passes** under ordinary pressure and **126** under high pressure. The margin rule completed **164** and **154** respectively. Under high pressure the margin rule alone succeeded in 29 situations and nearest alone succeeded in one. The experiment illustrates these modeled conditions only.

## Run locally

From this folder run `python -m http.server 8802 --bind 127.0.0.1` and visit `http://127.0.0.1:8802/`. Run `node --test test-passing.mjs` with Node 22 or later. No package installation is required.

## Model

- A ground pass starts at 5.2 m/s and decelerates at 0.85 m/s². Targets are stationary and collect arrivals. Each segment is sampled every 3 cm or less.
- A defender initially covers its circular footprint. Outside that footprint, its time to a point is its reaction delay plus distance beyond the radius divided by speed. This is an earliest-arrival envelope. The replay animates only the first defender able to intercept on the sampled path. Opponents can cover different points in this calculation, since each is considered independently.
- Arrival margin is the minimum defender time minus ball time over all samples and defenders. At or below zero the lane is blocked. The nearest rule minimizes distance and the other rule maximizes nominal margin. Both break ties with receiver order and always attempt a pass.
- The paired benchmark uses 180 generated configurations. Both decisions see nominal defender models. Replays use a shared per-situation defender speed multiplier between 0.78 and 1.22 and a reaction offset between −0.09 and +0.09 seconds. The perturbation uses separate deterministic generator seeds. The visual presets use nominal values and are selected illustrations.
- This is a simplified sport simulation. It omits noisy localization, receiving dynamics, obstacle avoidance, robot acceleration and multistep team strategy.
