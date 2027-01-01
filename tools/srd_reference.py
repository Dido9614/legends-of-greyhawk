import re,sys
B='/home/claude/srd/s/'; OUT='/home/claude/legends-of-greyhawk/content/vault/'
rd=lambda p:open(B+p).read()
def secs(t):
    d={}
    ms=list(re.finditer(r'(?m)^(#+) (.+?)\s*$',t))
    for i,m in enumerate(ms):
        e=ms[i+1].start() if i+1<len(ms) else len(t)
        d.setdefault(m[2].strip(),t[m.end():e].strip())
    return d
P=secs(rd('01_Playing_The_Game/Playing_The_Game.md'));G=secs(rd('08_Rules_Glossary/Rules_Glossary_All+Header.md'));S=secs(rd('07_Spells/Spells_Header.md'));Q=secs(rd('06_Equipment/Equipment_All+Header.md'));X=secs(rd('09_Gameplay_Toolbox/Gameplay_Toolbox.md'));SP=secs(rd('07_Spells/Spells_All+Header.md'))
DASH=['called Attunement-with them|called Attunement – with them','Strike-a melee|Strike – a melee']
DASH+=['game table-player or DM-whose turn it is decides|game table – player or DM – whose turn it is decides','downtime-at least 8 hours-available|downtime – at least 8 hours – available','\nBenefits of the Rest. To|\n**Benefits of the Rest.** To']
DASH+=['an obstruction-such as a wall-is|an obstruction – such as a wall – is']
used=[]
def clean(t):
    t='\n'.join(l if re.match(r'^\|[\s:|-]+$',l) else re.sub(r' ?-- ?',' – ',l) for l in t.split('\n'))
    for x in DASH:
        a,b=x.split('|'); t=t.replace(a,b)
    t=re.sub(r'\s*See also [^\n]*',lambda m:'',t)
    t=re.sub(r' \((?:see|as explained in|explained in|each explained in) "[^)]*\)','',t)
    t=re.sub(r' \*([A-Z][^*\n]*)\* ([,.])',r' *\1*\2',t)
    t=t.replace('For ex- ample','For example'); t=re.sub(r'\bGM\b','DM',t)
    t=t.replace('** .','.**').replace('unless that modifier is negative\n','unless that modifier is negative.\n').replace(', each of which is defined in this glossary','').replace('One Grapple per Hand.','**One Grapple per Hand.**').replace("\nCan't Harm the Charmer.","\n**Can't Harm the Charmer.**").replace('\nTurned to Inanimate Substance.','\n**Turned to Inanimate Substance.**').replace('\nAbility Checks and Attacks Affected.','\n**Ability Checks and Attacks Affected.**').replace('if it has the\n\nBlinded','if it has the Blinded').replace('(see "Flying")','')
    t=re.sub(r'\| \*\*(.+?)\*\* ',r'| \1 ',t); t=re.sub(r'[ ]{2,}',' ',t)
    t=re.sub(r'(?m)^(- .*)\n\n(?=- )',r'\1\n',t)
    t=re.sub(r' See "Equipment" for weapons.*?spells. damage dice\.','',t); t=t.replace(', which is defined in "Rules Glossary."',' (see Areas of Effect below).').replace('below).. ','below). ').replace('below). The area','below). The area')
    out=[]
    for q in t.strip().split('\n\n'):
        if out and not re.search(r'[.!?:;|)*”"]\s*$',out[-1]) and not out[-1].startswith(('|','-','>')) and re.match(r'[a-z0-9(]',q) and not re.match(r'\d+\. ',q): out[-1]=out[-1].rstrip()+' '+q; JO.append(out[-1][-120:])
        else: out.append(q)
    return '\n\n'.join(out)
JO=[]
def box(title,body):
    body=clean(body); used.append((title,body))
    return f'> [!example]- {title}\n'+'\n'.join(('> '+l).rstrip() for l in body.split('\n'))+'\n'
def page(fn,intro,parts):
    o='---\ndg-publish: true\n---\n\n[[Правилата|← Правилата]]\n\n> [!summary] 📌 In short\n'+'\n'.join('> - '+x for x in intro)+'\n\n'
    for h,lead,items in parts:
        o+=f'## {h}\n\n'+(lead+'\n\n' if lead else '')+'\n'.join(box(a,b) for a,b in items)+'\n'
    o+='*This work includes material from the System Reference Document 5.2.1 (“SRD 5.2.1”) by Wizards of the Coast LLC, available at https://www.dndbeyond.com/srd. The SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License, available at https://creativecommons.org/licenses/by/4.0/legalcode. Some passages are shortened or rearranged.*\n'
    open(OUT+fn+'.md','w').write(o)
g=lambda k,t=None:(t or re.sub(r' \[.*','',k),G[k])
p=lambda k,t=None:(t or k,P[k]); s=lambda k,t=None:(t or k,S[k]); x=lambda k,t=None:(t or k,X[k])
HR='**House rules come first.** Where they differ from the text below, use [[Основна информация#House Rules|House Rules]].'
COND=['Blinded','Charmed','Deafened','Exhaustion','Frightened','Grappled','Incapacitated','Invisible','Paralyzed','Petrified','Poisoned','Prone','Restrained','Stunned','Unconscious']
page('Conditions',['All 15 conditions, in alphabetical order. Tap a name to open it.','A condition doesn’t stack with itself. **Exhaustion** is the only exception.','Advantage and Disadvantage are explained in [[Основна информация#D20 Tests|D20 Tests]].'],[('Conditions','',[g(f'{c} [Condition]') for c in COND])])
ACT=['Attack','Dash','Disengage','Dodge','Help','Hide','Influence','Magic','Ready','Search','Study','Utilize']
AB={k:G[k+' [Action]'] for k in ACT}
AB['Ready']='**The Ready action only exists in combat and requires an active turn in Initiative.**\n\n'+AB['Ready']
MAIN=OUT+'Основна информация.md'; _m=open(MAIN).read(); HRT=_m[_m.index('| За '):]; HRT=HRT[:HRT.index('\n\n')]; assert HRT.count('\n')==6,HRT.count('\n')
def main():
    page('Основна информация',['**House Rules** – our changes. They always come first.','By topic: [[Conditions]], [[Combat]] (with all actions), [[Exploration and Skills]], [[Spellcasting]], [[Hero Spells]], and [[Weapons and Armor]] (with Weapon Mastery).'],[
     ('House Rules',HRT,[]),
     ('D20 Tests','',[g('Advantage','Advantage')]+[g('Disadvantage')]+[g('Proficiency'),g('Expertise'),g('Heroic Inspiration'),g('Simultaneous Effects')]),
     ('Rest','',[g('Short Rest'),g('Long Rest')])])
main()
ya=P['Your Turn'].replace('The main actions you can take are listed in "Actions" earlier in "Playing the Game." A character\'s features and a monster\'s stat block also provide action options. "Movement and Position" later in "Playing the Game" gives the rules for movement.','The main actions are listed below in Actions. Your character\'s features also provide action options.')
mk=re.search(r'(?s)1\. \*\*Choose a Target.*',P['Unseen Attackers And Targets'])[0]; un=P['Unseen Attackers And Targets'].replace(mk,'')
heal=P['Healing']+'\n\n'+P['Knocking Out A Creature'][P['Knocking Out A Creature'].index('When you receive healing'):]
ko=P['Knocking Out A Creature'][:P['Knocking Out A Creature'].index('When you receive healing')]
react=P['Reactions'].replace(', described later in "Playing the Game,"','')
dt=re.sub(r'(?s).*?(\|)',r'\1',G['Damage Types'],count=1)
res=P['Resistance and Vulnerability'].replace('If you have\n\nVulnerability','If you have Vulnerability')+'\n\n**No Stacking.** '+P['No Stacking']+'\n\n**Order of Application.** '+P['Order of Application']
_pt=rd('01_Playing_The_Game/Playing_The_Game.md'); THP2=secs(_pt[_pt.index('### Temporary Hit Points'):])["They Don't Stack"]; assert THP2.startswith('Temporary')
thp='**Lost First.** '+P['Lose Temporary Hit Points First']+'\n\n**Duration.** '+P['Duration']+"\n\n**They Don't Stack.** "+THP2+"\n\n**Not Healing.** "+P["They're Not Hit Points or Healing"]
two=Q['Light']
atk=mk.replace(' (see the next section)','').replace(', as detailed earlier in "Playing the Game."','.')
mount='\n\n'.join(f'**{k}.** '+P[k] for k in('Mounting and Dismounting','Controlling a Mount','Falling Off'))
under='**Impeded Weapons.** '+P['Impeded Weapons']+'\n\n**Fire Resistance.** '+P['Fire Resistance']
page('Combat',['A round is about 6 seconds. On your turn: **move** up to your Speed, take **one action**, and a **Bonus Action** if something gives you one.','You get **one Reaction** until the start of your next turn.',HR],[
 ('Your Turn','',[('Move, Act, Interact',ya),p('Bonus Actions'),('Reactions',react),p('Initiative','Initiative and Surprise'),p('Breaking Up Your Move'),p('Moving around Other Creatures'),p('Creature Size','Creature Size and Space')]),
 ('Actions','',[(k,AB[k]) for k in ACT]),
 ('Attacks','',[('Making an Attack',atk),('Unseen Attackers and Targets',un),('Ranged Attacks','**Range.** '+P['Range']+'\n\n**Close Combat.** '+P['Ranged Attacks in Close Combat']),p('Opportunity Attacks'),('Two-Weapon Fighting (Light weapons)',two),g('Unarmed Strike','Unarmed Strike, Grapple, and Shove'),g('Grappling'),g('Cover'),g('Improvised Weapons')]),
 ('Damage and Healing','',[p('Damage Rolls'),('Critical Hits',G['Critical Hit']+'\n\n'+P['Critical Hits'][P['Critical Hits'].index('For example'):]),p('Half Damage','Saving Throws and Half Damage'),('Resistance and Vulnerability',res),p('Immunity'),g('Damage Threshold'),('Damage Types',dt),('Healing',heal),g('Bloodied'),('Temporary Hit Points',thp)]),
 ('Dropping to 0 Hit Points','',[p('Instant Death'),p('Falling Unconscious'),p('Death Saving Throws'),p('Stabilizing a Character'),('Knocking Out a Creature',ko)]),
 ('Special Situations','',[('Mounted Combat',P['Mounted Combat'].replace(', using the following rules','')+'\n\n'+mount),('Underwater Combat',under)])])
sk=re.findall(r'^\| (\w[\w ]*?) +\| (\w+) +\| (.+?) *\|$',P['Skill Proficiencies'],re.M); assert len(sk)==18,len(sk)
skt='| Skill | Example Uses |\n| --- | --- |\n'+'\n'.join(f'| **{a}**<br>{b} | {c} |' for a,b,c in sk)
tp=P['Travel Pace']; tpt='| Pace | Minute | Hour | Day |\n| --- | --- | --- | --- |\n| Fast | 400 feet | 4 miles | 30 miles |\n| Normal | 300 feet | 3 miles | 24 miles |\n| Slow | 200 feet | 2 miles | 18 miles |'
for v in('400 feet | 4 miles | 30 miles','300 feet | 3 miles | 24 miles','200 feet | 2 miles | 18 miles'): assert v in re.sub(' +',' ',tp)
tp='A group can move at a Fast, Normal, or Slow pace. If riding horses or other mounts, the group can move twice the distance for 1 hour, after which the mounts need a Short or Long Rest before they can do it again.\n\n'+tpt+'\n\n'+tp[tp.index('***Fast.***'):]
page('Exploration and Skills',['Moving, seeing, hiding, traveling, and surviving.','To climb, swim, or crawl, each foot costs **1 extra foot** of movement.'],[
 ('Movement','',[g('Speed'),g('Climbing'),g('Swimming'),g('Crawling'),g('Flying'),('Jumping','**Long Jump.** '+G['Long Jump']+'\n\n**High Jump.** '+G['High Jump']),p('Dropping Prone'),g('Difficult Terrain'),g('Falling [Hazard]'),('Carrying Capacity',G['Carrying Capacity'].replace('**Drag/Lift/Push**','**Drag, Lift, Push**'))]),
 ('Light, Senses, and Hiding','',[('Bright Light, Dim Light, and Darkness',P['Light']),p('Obscured Areas'),g('Darkvision'),g('Blindsight'),g('Tremorsense'),g('Truesight'),('Hiding',P['Hiding']+' It is described in [[Combat#Actions|Actions]].'),g('Passive Perception')]),
 ('Skills','',[('All Skills and What They Do',skt)]),
 ('Travel','',[('Travel Pace',tp)]),
 ('Hazards','',[g(k) for k in('Burning [Hazard]','Suffocation [Hazard]','Dehydration [Hazard]','Malnutrition [Hazard]')]),
 ('Environment','',[x(k) for k in('Deep Water','Frigid Water','Extreme Cold','Extreme Heat','Heavy Precipitation','Strong Wind','High Altitude','Slippery Ice','Thin Ice')])])
mat=S['Material (M)']; i=mat.index("If a spell doesn't consume"); mat=mat[:i]+"If a spell doesn't consume its materials and doesn't specify a cost for them, a spellcaster can use a Component Pouch instead of providing the materials, or a Spellcasting Focus if one of the caster's features allows it."
lct=S['Longer Casting Times']
page('Spellcasting',['**Spell save DC** = 8 + spellcasting ability modifier + Proficiency Bonus.','**Spell attack** = spellcasting ability modifier + Proficiency Bonus.','You can expend only **one spell slot per turn** to cast a spell.','The spells of our heroes are in [[Hero Spells]].'],[
 ('Casting a Spell','',[s('One Spell with a Spell Slot per Turn'),s('Spell Slots'),s('Casting without Slots','Cantrips, Rituals, and Casting without Slots'),s('Using a Higher-Level Spell Slot'),s('Reaction and Bonus Action Triggers'),('Longer Casting Times',lct),s('Casting In Armor','Casting in Armor'),('Components',"If the spellcaster can't provide one or more of a spell's components, the spellcaster can't cast the spell.\n\n**Verbal (V).** "+S['Verbal (V)']+'\n\n**Somatic (S).** '+S['Somatic (S)']+'\n\n**Material (M).** '+mat)]),
 ('Targets and Effects','',[('Range',S['Range']),s('Targets'),('Duration',S['Duration']),g('Concentration'),s('Combining Spell Effects'),s('Identifying An Ongoing Spell','Identifying an Ongoing Spell'),g('Teleportation'),g('Telepathy')]),
 ('Areas of Effect','',[('Point of Origin',G['Area of Effect'][G['Area of Effect'].index('An area of effect has'):])]+[g(k+' [Area of Effect]') for k in('Cone','Cube','Cylinder','Emanation','Line','Sphere')]),
 ('Magic Items','',[g('Attunement')])])
def coin(c):
    c=c.strip().replace(',','')
    m=re.match(r'([\d.]+) (GP|SP|CP)',c); v=float(m[1])*{'GP':1,'SP':.1,'CP':.01}[m[2]]; return f'{v:g} GP'
wt=[[c.strip() for c in l.strip('|').split('|')] for l in rd('06_Equipment/Equipment_All+Header.md').split('\n') if l.startswith('|')]
W={};cur=None
for r in wt:
    if len(r)==6:
        m=re.match(r'\*(\w+ \w+ Weapons)\*',r[0])
        if m: cur=m[1];W[cur]=[];continue
        if cur and re.match(r'1|2d6',r[1]) and '+' not in r[1]: W[cur].append(r)
        elif 'Armor' in r[0]: cur=None
assert sum(map(len,W.values()))==38,{k:len(v) for k,v in W.items()}
wtab=lambda k:'| Weapon | Damage and Properties |\n| --- | --- |\n'+'\n'.join(f"| **{r[0]}**<br>{coin(r[5])} | {r[1]}<br>{(r[2]+'<br>') if r[2]!='-' else ''}*{r[3]}* |" for r in W[k])
A={};cur=None
for r in wt:
    if len(r)==6:
        m=re.match(r'\*\*((?:Light|Medium|Heavy) Armor|Shield)( \(.*\))?\*\*',r[0])
        if m: cur=(m[1],(m[2] or '').strip());A[cur]=[];continue
        if cur and r[5].endswith('GP') and not r[1].startswith(('1d','2d')): A[cur].append(r)
assert [len(v) for v in A.values()]==[3,5,4,1],A
atab=lambda v:'| Armor | AC | Notes |\n| --- | --- | --- |\n'+'\n'.join(f"| **{r[0]}**<br>{coin(r[5])} · {r[4]} | {r[1]} | {', '.join(y for y in((r[2] if r[2]!='-' else ''),('Stealth: '+r[3] if r[3]!='-' else '')) if y) or '–'} |" for r in v)
page('Weapons and Armor',['Damage, properties, and prices. The word in *italics* is the weapon’s **Mastery**, explained below in Weapon Mastery.','Prices of magic items are in [[Цени на магически предмети]].'],[
 ('Weapons','',[(k,wtab(k)) for k in W]),
 ('Weapon Properties','',[(k,Q[k]) for k in('Ammunition','Finesse','Heavy','Light','Loading','Range','Reach','Thrown','Two-Handed','Versatile')]),
 ('Weapon Mastery','Each property works only if your character has a feature, such as Weapon Mastery, that lets you use it.',[(k,Q[k]+'\n\n**Weapons:** '+', '.join(w[0] for v in W.values() for w in v if w[3].strip()==k)) for k in('Cleave','Graze','Nick','Push','Sap','Slow','Topple','Vex')]),
 ('Armor','',[((k[0]+(' – '+k[1].strip('()') if k[1] else '')),atab(v)) for k,v in A.items()]),
 ('Wearing Armor','',[('Armor Training',Q['Light, Medium, or Heavy Armor']+'\n\n**Shield.** '+Q['Shield']),('Strength and Stealth','**Strength.** If a Strength score is listed, that armor reduces your Speed by 10 feet unless your Strength is equal to or higher than that score.\n\n**Stealth.** If Disadvantage is listed, you have Disadvantage on Dexterity (Stealth) checks.'),('One at a Time',Q['One at a Time'])])])
OWN={'Thunderclap':('Cantrip','Evocation','Action','Self','S','Instantaneous','A burst of thunder rolls out from you and can be heard 100 feet away. Every creature in a 5-foot Emanation around you makes a Constitution saving throw or takes 1d6 Thunder damage.\n\n**Scaling.** 2d6 at level 5, 3d6 at level 11, 4d6 at level 17.'),
'Hunger of Hadar':('Level 3','Conjuration','Action','150 feet','V, S, M (a pickled tentacle)','Concentration, up to 1 minute','You fill a 20-foot-radius Sphere with magical blackness and eerie whispers. No light works inside, the area is Difficult Terrain, and anyone fully within it is Blinded.\n\n- **Starting a turn inside:** 2d6 Cold damage.\n- **Ending a turn inside:** Dexterity saving throw or 2d6 Acid damage.\n\n**Higher slot.** Add 1d6 to the Cold or the Acid damage for each slot level above 3.'),
'Summon Undead':('Level 3','Necromancy','Action','90 feet','V, S, M (a gilded skull worth 300+ GP)','Concentration, up to 1 hour','You call an Undead spirit to a free space you can see. Choose its form when you cast the spell: Ghostly, Putrid, or Skeletal. It fights for you, acts right after your turn on your Initiative, and follows your spoken commands without using your action. Without orders it only Dodges and keeps out of danger. It vanishes at 0 Hit Points or when the spell ends.\n\nIts stat block depends on the slot level you use. Ask the DM for it.')}
def spell(n):
    if n in OWN:
        l,sc,ct,r,c,d,b=OWN[n]; return n+f' – {l}', f'*{l} {sc}*\n\n**Casting Time:** {ct}<br>**Range:** {r}<br>**Components:** {c}<br>**Duration:** {d}\n\n{b}\n\n*Not part of the SRD. This is a short summary; the full text is in the Player’s Handbook.*'
    b=SP[n].replace('**Range:** Touch **Component:** V, S','**Range:** Touch\n\n**Components:** V, S'); m=re.match(r'\*(.+?)\*',b); lv=m[1]; l='Cantrip' if 'Cantrip' in lv else re.match(r'Level \d',lv)[0]
    for k in('Casting Time','Range','Components','Duration'):
        if not re.search(r'\*\*'+k+r':',b): print('ЛИПСВА',n,k,repr(b[:400]))
    f={k:(re.search(r'\*\*'+k+r':\*\*\s*(.+)',b) or [0,'?'])[1].strip() for k in('Casting Time','Range','Components','Duration')}
    b=re.split(r'\n> # ',b)[0]; rest=b[re.search(r'\*\*Duration:\*\*.*',b).end():].strip()
    return n+f' – {l}', f'*{lv}*\n\n'+'<br>'.join(f'**{k}:** {v}' for k,v in f.items())+'\n\n'+rest
H=[('Сър Цър Пър','Bard',['Guidance','Starry Wisp','Thunderclap','Vicious Mockery','Bless','Charm Person','Command','Dissonant Whispers','Healing Word','Hideous Laughter','Invisibility','Knock','Mirror Image','Misty Step','Shatter','Silence','Dispel Magic','Glyph of Warding','Slow']),
('Зариел','Warlock',['Chill Touch','Eldritch Blast','Fire Bolt','Prestidigitation','Thaumaturgy','Burning Hands','Command','Find Familiar','Hellish Rebuke','Hex','Unseen Servant','Darkness','Hold Person','Misty Step','Scorching Ray','Suggestion','Counterspell','Fireball','Hunger of Hadar','Stinking Cloud','Summon Undead']),
('Чочо','Fighter',['Druidcraft','Longstrider','Pass without Trace'])]
page('Hero Spells',['The full text of the spells our heroes know, by hero and by level.','How casting works: [[Spellcasting]].','Tell the DM when your list changes.'],[(f'{a} – {c}','',[spell(n) for n in l]) for a,c,l in H])
if __name__=='__main__':
    for nm,f in(('P','01_Playing_The_Game/Playing_The_Game.md'),('S','07_Spells/Spells_Header.md'),('G','08_Rules_Glossary/Rules_Glossary_All+Header.md'),('X','09_Gameplay_Toolbox/Gameplay_Toolbox.md')):
        h=re.findall(r'(?m)^#+ (.+?)\s*$',rd(f)); print(nm,{a for a in h if h.count(a)>1})
    for j in JO: print('JOIN',j)
    for t,b in used:
        if re.search(r'(?m)^> |^#',b): print('QUOTE',t)
        for m in re.findall(r'[^.\n]*(?:later in|earlier in|chapter \d|appendix|"Rules Glossary|"Playing|"Equipment"|described later)[^.\n]*',b): print('REF',t,'|',m.strip()[:160])
        for m in set(re.findall(r'\b[a-z]{3,}-(?:a|an|the|with|such|or|and|as|even|in|it)\b[^.]{0,30}',b)): print('DASH',t,'|',m)
    print({k:round(len(v)/1000) for k,v in {f:open(OUT+f+'.md').read() for f in('Conditions','Combat','Exploration and Skills','Spellcasting','Weapons and Armor','Hero Spells')}.items()})
