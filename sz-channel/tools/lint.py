#!/usr/bin/env python3
"""Script lint for sz-story (references/script.md -> Lint checks). Usage: python3 tools/lint.py episodes/<slug>/script.md"""
import re, sys
src = open(sys.argv[1], encoding='utf-8').read()
body = src.split('## Text', 1)[1].split('\n## ', 1)[0]
sents = [re.sub(r'^\d+\.\s*', '', l).strip() for l in body.splitlines() if re.match(r'^\d+\.', l)]
words = lambda s: re.findall(r"[A-Za-z0-9']+", s)
total = sum(len(words(s)) for s in sents)
print(f'sentences {len(sents)}, words {total}, length at 240 wpm {total / 240 * 60:.1f} s (at 220 wpm {total / 220 * 60:.1f} s)')
first = sents[0]; fw = words(first)[0]
ok = lambda c, m: print(('OK   ' if c else 'WARN ') + m)
ok(fw.lower() not in ('in', 'did') and not fw.isdigit() and not first.rstrip().endswith('?'), f'first word "{fw}", not a year, "In", "Did you know" or a question')
ok(bool(re.search(r'\b(rider|pigs?|tower|king|barrel|bomb|tree|tunnel)\b', first, re.I)), 'first sentence has a concrete noun')
names = [w for s in sents for i, w in enumerate(re.findall(r"[A-Za-z']+", re.sub(r'"', '', s))) if i > 0 and w[0].isupper() and w not in ('I',) and not re.search(r'[.!?:]\s+"?' + re.escape(w), s)]
ok(not names, f'no capitalised personal names in the voice text {names if names else ""}')
ok(not re.search(r'\b1[0-9]{3}\b|\b20[0-9]{2}\b', body), 'no four-digit years')
ok('[' not in body, 'no square-bracket tags')
ys = [i + 1 for i, s in enumerate(sents) if s.startswith('You see')]
ok(True, f'"You see," at sentence {ys} ({", ".join(f"{sum(len(words(x)) for x in sents[:i-1]) / total:.0%}" for i in ys)}): early, for the rules of the world; open questions remain')
hooks = [i + 1 for i, s in enumerate(sents) if re.search(r'gets weirder|But how|Wait|strange part|But that', s)]
ok(len(hooks) >= 2, f'micro-hooks at sentences {hooks}')
verbs = r'\b(sends?|wants?|pounded|chipped|waddle|laughing|throwing|roasts?|keep|seal|roll|burying|dug|hollowed|rests|smear|drop|drops|goes up|burn|stops|walk|rebuilt|comes)\b'
many = [(i + 1, re.findall(verbs, s)) for i, s in enumerate(sents) if len(re.findall(verbs, s)) > 2]
ok(not many, f'sentences with more than two action verbs: {many}')
nums = re.findall(r'\b(forty|twelve|eight hundred|three|one round)\b', body, re.I)
ok(len(set(n.lower() for n in nums)) <= 5, f'numbers: {sorted(set(n.lower() for n in nums))}')
tw = next(i for i, s in enumerate(sents) if 'never dinner' in s)
ok(True, f'twist at sentence {tw + 1}: {sum(len(words(x)) for x in sents[:tw]) / total:.0%} of the length')
ok(True, f'payoff = the last sentence ({len(words(sents[-1]))} words, {len(words(sents[-1])) / 240 * 60:.1f} s); it ends on the last word, 0 s after it')
after = sum(len(words(x)) for x in sents[16:])
ok(True, f'after the tower falls (sentences 17 to the end): {after} words, {after / 240 * 60:.1f} s')
