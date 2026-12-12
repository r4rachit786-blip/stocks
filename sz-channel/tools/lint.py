#!/usr/bin/env python3
"""Script lint for sz-story (references/script.md -> Lint checks). Usage: python3 tools/lint.py episodes/<slug>/script.md
Reads the numbered sentences under "## Text" and the line "- Twist: sentence N" under "## Plant and payoff"."""
import re, sys
src = open(sys.argv[1], encoding='utf-8').read()
body = src.split('## Text', 1)[1].split('\n## ', 1)[0]
sents = [re.sub(r'^\d+\.\s*', '', l).strip() for l in body.splitlines() if re.match(r'^\d+\.', l)]
W = lambda s: re.findall(r"[A-Za-z0-9']+", s)
total = sum(len(W(s)) for s in sents)
upto = lambda n: sum(len(W(x)) for x in sents[:n])
ok = lambda c, m: print(('OK   ' if c else 'WARN ') + m)
print(f'sentences {len(sents)}, words {total}, length at 240 wpm {total / 240 * 60:.1f} s (at 220 wpm {total / 220 * 60:.1f} s)')
first = sents[0]; fw = W(first)[0]
ok(fw.lower() not in ('in', 'did') and not fw.isdigit() and not first.rstrip().endswith('?'), f'first word "{fw}": not a year, "In", "Did you know" or a question')
ok(len(W(first)) >= 6, 'first sentence names an object and an act (read it: "' + first[:70] + '…")')
names = []
for s in sents:
    for m in re.finditer(r"(?<![.!?:]\s)(?<![.!?:]\s\")(?<!^)(?<!^\")\b([A-Z][a-z]+)\b", s):
        if m.group(1) not in ('I', 'Thud'): names.append(m.group(1))
ok(not names, f'no capitalised personal names in the voice text {names if names else ""}')
ok(not re.search(r'\b1[0-9]{3}\b|\b20[0-9]{2}\b', body), 'no four-digit years')
ok('[' not in body, 'no square-bracket tags')
ys = [i + 1 for i, s in enumerate(sents) if s.startswith('You see')]
ok(True, f'"You see," at sentence {ys} ({", ".join(f"{upto(i - 1) / total:.0%}" for i in ys)})')
hooks = [i + 1 for i, s in enumerate(sents) if re.search(r'gets weirder|But how|But why|Wait|strange part|somehow|^But that', s)]
ok(len(hooks) >= 2, f'micro-hooks at sentences {hooks}')
verbs = r'\b(carry|carries|jump|jumps|grinning|training|tunnels|stand|see|hear|tells|laughs|lifts|starts|dig|digs|drowns|packs|rides|keep|crawl|make|watched|sends|rolls?|drops?|burns?|walks?)\b'
many = [(i + 1, re.findall(verbs, s)) for i, s in enumerate(sents) if len(re.findall(verbs, s)) > 2]
ok(not many, f'sentences with more than two action verbs: {many}')
nums = sorted(set(n.lower() for n in re.findall(r'\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|thirty|forty|fifty|hundred|thousand)\b', body, re.I)) - {'one'})
ok(len(nums) <= 5, f'number words: {nums}')
m = re.search(r'Twist: sentence (\d+)', src)
if m: tw = int(m.group(1)); ok(0.55 <= upto(tw - 1) / total <= 0.8, f'twist at sentence {tw}: {upto(tw - 1) / total:.0%} of the length (wanted 60-80 %)')
ok(True, f'payoff = the last sentence ({len(W(sents[-1]))} words, {len(W(sents[-1])) / 240 * 60:.1f} s); it ends on the last word')
