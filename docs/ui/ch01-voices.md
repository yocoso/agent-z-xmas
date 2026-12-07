# Chapter 1 voices

Chapter 1 uses bundled AAC narration. Fresh dialogue plays automatically when the browser allows it. The play button after each line can replay both the current line and lines in the review history. Player-facing text remains visible. Narration and puzzle sound effects share playback so they do not overlap.

| Speaker | macOS voice |
| --- | --- |
| HQ | Daniel |
| NOVA | Samantha |
| COMPASS | Reed (English (UK)) |
| RADIO | Karen |

Run `node scripts/narration-ch01.mjs` on macOS after editing Chapter 1 dialogue. It reads the authored opening call, dialogue beats, next-step lines and hint text, then writes the clips to `src/assets/ch01/voice/`. It uses installed system voices and needs no network. Each speaker can use a different installed voice. Use `say -v '?'` to list options, then pass the speaker’s choice, for example `node scripts/narration-ch01.mjs --NOVA 'Shelley (English (US))'`. Voice selection happens when building the recordings.

Build the app after regenerating. The service worker precaches the audio together with the artwork. Verify on iPhone Safari and the installed PWA with airplane mode on. If browser autoplay is blocked, use the play button to start the line.
