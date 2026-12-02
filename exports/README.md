# Exports

Standalone packages of team agents for use outside this repository.

## victor-real-estate-advisor.zip

The real estate / site selection advisor (`site-selection-advisor`, Tomás in this repo), packaged as a Claude skill under the persona **Victor**.

The zip contains one folder, `victor-real-estate-advisor/`:

| Path | Contents |
|------|----------|
| `SKILL.md` | Name and description in the frontmatter, then Victor's persona, instructions and output format |
| `skills/` | His 8 skills: 3 core (research, research library, advisory memo) and 5 domain (Miami market, competitor benchmarking, site traffic analysis, lease negotiation, financial modeling) |
| `knowledge/` | His knowledge folder. Today it holds only the README, which describes what belongs there |
| `research/` | The Miami coffee shop research (files 01–09 and the index), dated December 2026 |

**Upload:** in claude.ai go to Customize > Skills, click **+**, then Upload a skill, and choose the zip. The description is 192 characters, under the claude.ai limit of 200.

**Rebuild** after changing the agent, its skills, its knowledge folder or `docs/`:

```bash
python3 exports/build_victor_skill.py
```

To ship Victor with your own documents, add them to `knowledge/site-selection-advisor/` and rebuild. Don't add anything
you wouldn't want stored in your Claude account.
