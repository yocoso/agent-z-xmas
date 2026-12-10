# Chapter 1–8 voices

Chapters 1–8 use bundled AAC narration. Fresh dialogue plays automatically when the browser allows it. The play button after each line can replay both the current line and lines in the review history. Player-facing text remains visible. Narration and puzzle sound effects share playback so they do not overlap.

| Speaker | macOS voice |
| --- | --- |
| HQ | Daniel |
| NOVA | Samantha |
| COMPASS | Reed (English (UK)) |
| RADIO | Karen |
| NAVIGATOR | Fred |
| Agent Z (`Z`) | Junior |

Run `node scripts/narration-chapter.mjs ch01` on macOS after editing dialogue. It reads the authored opening call, dialogue beats, next-step lines and hint text, then writes the clips to the selected chapter’s `src/assets/<chapter>/voice/` folder. Pass the corresponding ID, from `ch02` through `ch08`, for the other chapters. Chapters 3, 4 and 6 record variants for dynamic dialogue, including cabin lock feedback, signal times, memory block numbers, clue numbers, and note or log-page positions. Chapter 6 also bundles the six log-page readings. The spoken words match the displayed values offline. It uses installed system voices and needs no network. Each speaker can use a different installed voice. Use `say -v '?'` to list options, then pass the speaker’s choice, for example `node scripts/narration-chapter.mjs ch01 --NOVA 'Shelley (English (US))'`. Voice selection happens when building the recordings.

Build the app after regenerating. The service worker precaches the audio together with the artwork. Verify on iPhone Safari and the installed PWA with airplane mode on. If browser autoplay is blocked, use the play button to start the line.
