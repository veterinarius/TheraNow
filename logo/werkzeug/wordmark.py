import sys, json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
f=TTFont(sys.argv[1]); text=sys.argv[2]
cmap=f.getBestCmap(); gs=f.getGlyphSet(); hmtx=f['hmtx']
names=[cmap[ord(c)] for c in text]
# Paar-Unterschneidung aus GPOS lesen
def pairkern(a,b):
    val=0
    for lk in f['GPOS'].table.LookupList.Lookup:
        for st in lk.SubTable:
            if lk.LookupType==9: st=st.ExtSubTable
            if getattr(st,'LookupType',None)!=2: continue
            cov=st.Coverage.glyphs
            if a not in cov: continue
            if st.Format==1:
                ps=st.PairSet[cov.index(a)]
                for pv in ps.PairValueRecord:
                    if pv.SecondGlyph==b and pv.Value1 and getattr(pv.Value1,'XAdvance',0): return pv.Value1.XAdvance
            elif st.Format==2:
                c1=st.ClassDef1.classDefs.get(a,0); c2=st.ClassDef2.classDefs.get(b,0)
                v=st.Class1Record[c1].Class2Record[c2].Value1
                if v and getattr(v,'XAdvance',0): return v.XAdvance
    return val
upm=f['head'].unitsPerEm; asc=f['hhea'].ascent
x=0; parts=[]; kerns=[]
for i,n in enumerate(names):
    pen=SVGPathPen(gs)
    gs[n].draw(TransformPen(pen,(1,0,0,-1,x,0)))
    parts.append(pen.getCommands())
    x+=hmtx[n][0]
    if i+1<len(names):
        k=pairkern(n,names[i+1]); kerns.append(k); x+=k
capH=getattr(f['OS/2'],'sCapHeight',0)
print(json.dumps({'d':' '.join(parts),'advance':x,'upm':upm,'capHeight':capH,'kerns':kerns}))
