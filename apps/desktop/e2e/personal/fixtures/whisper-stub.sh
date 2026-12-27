#!/bin/sh
# Stands in for whisper-cli: the recognizer's files are not part of the test.
# Writes one fixed Hebrew sentence in the output format asked for.
while [ $# -gt 0 ]; do
  case $1 in
    -of) out=$2; shift ;;
    -f) wav=$2; shift ;;
  esac
  shift
done
[ -n "$WHISPER_STUB_LOG" ] && wc -c < "$wav" >> "$WHISPER_STUB_LOG"
printf '1\n00:00:00,000 --> 00:00:02,000\nתוסיף כותרת בתחילת הסרטון\n\n' > "$out.srt"
printf '{"result":{"language":"he"},"transcription":[{"offsets":{"from":0,"to":2000},"text":" תוסיף כותרת בתחילת הסרטון","tokens":[]}]}' > "$out.json"
