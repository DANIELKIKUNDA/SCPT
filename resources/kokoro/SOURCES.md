# Kokoro French preview (RC.5, personal validation)

- Kokoro-82M v1.0 / Apache-2.0: https://huggingface.co/hexgrad/Kokoro-82M
- Sherpa-ONNX packaging: https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-int8-multi-lang-v1_0.tar.bz2
- Archive SHA-256: 72c347230107ef8a31098ec4d468a605244beef5f1ed00db97efa13518800653
- French voice `ff_siwis`, speaker ID 30, eSpeak language `fr`. Existing SIWIS corpus attribution CC BY 4.0 is in resources/legal; the Sherpa model archive supplies LICENSE and README.
- Native runtime: https://registry.npmjs.org/sherpa-onnx-win-x64/-/sherpa-onnx-win-x64-1.13.8.tgz (Apache-2.0 metadata); SHA-256 fe522f02a5c113c2567a43982107ef41ae517f9a431931e90731e7e4d4341073.
- eSpeak NG is GPL-3.0 and ONNX Runtime has third-party notices; the exact corresponding native dependencies and redistribution conditions need a dedicated review. This candidate remains personal, with public redistribution BLOCKED.

The worker consumes UTF-8 JSON over stdin and emits local mono 24 kHz PCM; no remote service or credentials are required. The model is loaded only when selected.

V2 uses the same archive. Studio uses ff_siwis (30) at speed 0.99.
Michael uses am_michael (16), a US English voice tested with French phonemization.
The IDs come from the ONNX speaker_names metadata. Accent and pronunciation
require listening review. No additional model is downloaded.
