# Copies cues.json into assets/ink.js, where the picture reads it: a page opened from a file can't fetch.
python3 -I - <<'P'
import json, re
c = json.dumps(json.load(open("cues.json")), separators=(",", ": ")); s = open("assets/ink.js").read()
open("assets/ink.js", "w").write(re.sub(r"  CUES: \{.*\},\n", lambda _: "  CUES: " + c + ",\n", s))
P
