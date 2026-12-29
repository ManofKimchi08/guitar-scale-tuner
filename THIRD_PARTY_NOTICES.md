# Third-Party Notices & Anatomical / Biomechanical References

Guitar Scale Tuner is licensed under the **MIT License** (see [LICENSE](LICENSE)).

In designing the internal 21-joint hand skeleton, biomechanical inverse kinematics (IK), and fretboard-to-hand posture alignment, this project consulted open-source conventions and published academic principles strictly within permissive license terms:

1. **Google MediaPipe Hands (`Apache License 2.0`)**
   - Reference URL: https://github.com/google-ai-edge/mediapipe
   - Usage scope: Standard 21-landmark hand osteology hierarchy (`Wrist -> CMC/MCP -> PIP -> DIP -> Tip`) and relative phalanx length proportions (`L1 : L2 : L3 ≈ 0.48 : 0.31 : 0.21`). No MediaPipe binary weights or tracking SDK runtime code are redistributed.

2. **GuiFiR — Guitar Finger Reading & Published Hand Biomechanics Literature (`MIT` Code / Academic Concepts)**
   - Reference URL: https://github.com/kmu-ee-ailab/guifir_dataset
   - Usage scope: General fretboard-to-hand geometric posture alignment concepts and standard biomechanical finger tendon-coupling equations (*flexor digitorum profundus* DIP/PIP coupling `φ_dip ≈ 0.68 × θ_pip` and sympathetic interdigital enslaving).
   - **Strict exclusion**: No non-commercial dataset media/annotations (`DATASET_TERMS.md`), no MANO meshes/weights, and no WiLoR code or checkpoints are included or used in this repository.

3. **Spotify Pedalboard (`GNU General Public License v3.0`)**
   - Reference URL: https://github.com/spotify/pedalboard
   - Usage scope: Built-in VST3 audio plugin host (`vst_host.py` via `pedalboard.load_plugin`, `VST3Plugin.show_editor`, and real-time stereo audio block processing) for Guitar Rig 7 / AmpliTube 5 integration in desktop builds.
   - Note: `pedalboard` is distributed under the terms of the GPL-3.0 license.
