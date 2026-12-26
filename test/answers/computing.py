# python3 test/answers/computing.py <file.json> : solves the dumped puzzles again with separate code and compares (DBMS, AI, DAA, Data Analytics)
import json,re,math,itertools,collections,sys,sqlite3
D=[x for x in json.load(open(sys.argv[1])) if not x['room'].startswith('ma/') and 'k' in x]
import html as _h
def tabs(x):
    if x.get('txt') and isinstance(x['txt'][0][0],list): return
    h=x.get('html') or ''
    T=re.findall(r'<table.*?</table>',h,re.S)
    if T: x['txt']=[[[_h.unescape(re.sub(r'<.*?>','',c)) for c in re.findall(r'<t[hd][^>]*>(.*?)</t[hd]>',row,re.S)] for row in re.findall(r'<tr>(.*?)</tr>',t,re.S)] for t in T]
for x in D: tabs(x)
C={}
def chk(*ids):
    def d(f):
        for i in ids: C[i]=f
        return f
    return d
N=lambda s:[float(t) for t in re.findall(r'(?<![\w.])-?\d+(?:\.\d+)?',s)]
bold=lambda q:re.findall(r'\*\*(.*?)\*\*',q)
near=lambda a,b,t=1e-3:abs(a-b)<=t*max(1,abs(b))
def fr(s):
    s=s.replace('$',''); m=re.match(r'^(-?)\\frac\{(\d+)\}\{(\d+)\}$',s); return (-1 if m.group(1) else 1)*int(m.group(2))/int(m.group(3)) if m else float(s)
def opt(x,want,f=fr,t=1e-9): return near(f(x['a']),want,t) and not any(near(f(o),want,t) for o in x['x'])
cap=lambda x,k,i=0:[c for c in x['cap'] if k in c][i][k]
capo=lambda x,k,i=0:[c for c in x['cap'] if k in c][i]
# ---------- DBMS ----------
def fds(q): return [(set(a),set(b)) for a,b in re.findall(r'`([A-G]+) → ([A-G]+)`',q)]
def clo(X,F):
    X=set(X)
    while True:
        n=len(X)
        for a,b in F:
            if a<=X: X|=b
        if len(X)==n: return X
subs=lambda R:[set(c) for k in range(1,len(R)+1) for c in itertools.combinations(sorted(R),k)]
def keys(R,F): K=[s for s in subs(R) if clo(s,F)>=R]; return [k for k in K if not any(j<k for j in K)]
@chk('closure')
def _(x): X=set(bold(x['q'])[0]); L=[n['t'] for n in cap(x,'nodes')]; return sorted(L[i] for i in x['a'])==sorted((clo(X,fds(x['q']))-X)&set(L)) and clo(X,fds(x['q']))<=set(L)
Rl=lambda q:set(re.search(r'R\(([A-G, ]+)\)',q).group(1).replace(', ',''))
@chk('ckey')
def _(x): K=keys(Rl(x['q']),fds(x['q'])); f=lambda s:set(s.strip('`')) in K; return f(x['a']) and not any(f(o) for o in x['x'])
@chk('nform')
def _(x):
    R=Rl(x['q']); F=fds(x['q']); K=keys(R,F); P=set().union(*K); nf='BCNF'
    for X in subs(R):
        for A in clo(X,F)-X:
            sup=clo(X,F)>=R
            if not sup: nf=min(nf,'3NF' if A in P else '2NF' if not any(X<k for k in K) else '1NF',key=['1NF','2NF','3NF','BCNF'].index)
    return x['a']==nf or (x['a'],nf)
@chk('extra')
def _(x): L=[x['a']]+x['x']; F=[fds(s)[0] for s in L]; red=lambda i:F[i][1]<=clo(F[i][0],F[:i]+F[i+1:]); return red(0) and not any(red(i) for i in range(1,4))
@chk('lossless')
def _(x): F=fds(x['q']); A,B=[set(b) for b in bold(x['q'])]; c=clo(A&B,F); return x['a']==(A<=c or B<=c)
@chk('preserve')
def _(x):
    F=fds(x['q']); parts=[set(b) for b in bold(x['q'])]
    def ok(X,Y):
        Z=set(X)
        while True:
            n=len(Z)
            for p in parts: Z|=clo(Z&p,F)&p
            if len(Z)==n: return Y<=Z
    return x['a']==all(ok(a,b) for a,b in F)
def sched(x): return [(j,c.split()[0],(c.split()+[''])[1]) for r in x['txt'][0][1:] for j,c in enumerate(r) if c]
@chk('csr')
def _(x):
    T=sched(x); n=len(x['txt'][0][0]); E={(a[0],b[0]) for i,a in enumerate(T) for b in T[i+1:] if a[0]!=b[0] and a[2]==b[2] and 'write' in(a[1],b[1])}
    O=[p for p in itertools.permutations(range(n)) if all(p.index(a)<p.index(b) for a,b in E)]
    def f(s): return len(O)==0 if s.startswith('Not') else len(O)==math.factorial(n) if 'oth' in s or 'ny' in s else (tuple(int(t[1])-1 for t in s.split(', ')) in O and len(O)<2 if n==2 else tuple(int(t[1])-1 for t in s.split(', ')) in O)
    return f(x['a']) and not any(f(o) for o in x['x'])
@chk('recov')
def _(x):
    T=sched(x); end={t:i for i,(t,o,v) in enumerate(T) if o=='commit'}; end=collections.defaultdict(lambda:99,end); rec=cas=stri=True
    for i,(t,o,v) in enumerate(T):
        if o not in('read','write'): continue
        w=[(j,u) for j,(u,p,z) in enumerate(T[:i]) if p=='write' and z==v]
        if not w: continue
        j,u=w[-1]
        if o=='read' and u!=t:
            if end[u]>i: cas=False
            if end[t]<end[u] : rec=False
        if any(u2!=t and end[u2]>i for _,u2 in w): stri=False
    w='Strict' if stri and cas else 'Cascadeless, but not strict' if cas and rec else 'Recoverable, but aborts can cascade' if rec else 'Unrecoverable'; return x['a']==w or (x['a'],w)
@chk('twopl')
def _(x):
    L=[l.strip('`') for l in x['l']]; un=next(i for i,l in enumerate(L) if l.startswith('unlock'))
    lk=[i for i,l in enumerate(L) if i>un and (l.startswith('lock') or l.startswith('upgrade'))]
    if x['v']<3: return lk==[x['b']]
    X=[re.search(r'\((.)\)',l).group(1) for l in L if l.startswith('lock-X') or l.startswith('upgrade')]; c=L.index('commit'); return not lk and [i for i,l in enumerate(L) if l.startswith('unlock') and i<c and l[7] in X]==[x['b']]
@chk('tstamp')
def _(x):
    q=x['q']; r,w=[int(b) for b in bold(q)[:2]]; t=int(re.search(r'timestamp (\d+)\)',q).group(1)); rd='**read**' in q; th='Thomas' in q
    a=('back' if t<w else 'ahead') if rd else 'back' if t<r else ('skipped' if th else 'back') if t<w else 'ahead'; return a in x['a'] and not any(a in o for o in x['x'])
@chk('modes')
def _(x):
    M={'IS':'IS IX S SIX','IX':'IS IX','S':'IS S','SIX':'IS','X':''}; a,b=bold(x['q']); return x['a']==(b in M[a].split())
@chk('grant')
def _(x): b=bold(x['q']); return x['a']==(b==['shared','shared'])
def cyc(E,n,skip=None):
    E=[e for e in E if skip not in e]; R={a:{b for u,b in E if u==a} for a in range(n)}
    for _ in range(n):
        for a in R: R[a]|=set().union(*[R[b] for b in R[a]]) if R[a] else set()
    return {a for a in R if a in R[a]}
@chk('waits')
def _(x):
    E=[(e['a'],e['b']) for e in cap(x,'edges')]; n=len(cap(x,'nodes'))
    if any(e['dir']!=1 for e in cap(x,'edges')): return 'dir'
    return sorted(x['a'])==(sorted(cyc(E,n)) if x['v']==1 else [i for i in range(n) if not cyc(E,n,i)])
@chk('crash')
def _(x):
    G=re.findall(r'<g [^>]*class="tap"[^>]*>(.*?)</g>',x['html']); out=[]
    for i,g in enumerate(G):
        a,w=map(float,re.search(r'class="n " x="([\d.]+)" y="[\d.]+" width="([\d.]+)"',g).groups()); c=re.search(r'<circle cx="([\d.]+)"',g)
        if c and not near(float(c.group(1)),a+w,.02): return 'dot'
        if not c and a+w<371: return 'open bar ends early'
        k='undo' if not c else 'redo' if a+w>200 else None
        if c and abs(a+w-200)<4: return 'too close'
        if k and f'**{k}**' in x['q']: out.append(i)
    return sorted(x['a'])==out
@chk('mvcc')
def _(x):
    q=x['q']
    if x['v']==1: t=int(re.search(r'T(\d+)',q).group(1)); V=list(map(int,cap(x,'strip'))); return x['a']==[max((v,i) for i,v in enumerate(V) if v<=t)[1]]
    V=list(map(int,re.search(r'A: ([\d, ]+)\.',q).group(1).split(','))); k,r,t=map(int,re.search(r'Version (\d+) was last read .*?\*\*(\d+)\*\*.*?T(\d+)',q).groups()); s=max(v for v in V if v<=t); a='back' if s==k and r>t else f'new version {t}' ; return (s==k) and a in x['a'] and not any(a in o for o in x['x'])
@chk('q-sql','q-joins','q-groupby','q-subquery','q-sets')
def _(x):
    c=sqlite3.connect(':memory:'); v=lambda s:None if s=='NULL' else int(s) if s.isdigit() else s
    for n,t in (('boats',['name','port','crew']),('trips',['boat','day'])):
        c.execute(f'create table {n}({",".join(t)})')
        for T in x['txt']:
            if T[0]==t: c.executemany(f'insert into {n} values({",".join("?"*len(t))})',[[v(z) for z in r] for r in T[1:]])
    s=x['code']; m=re.search(r'crew >(=?) (ALL|ANY) \(\s*SELECT crew FROM boats\s+WHERE (.*?)\)',s,re.S)
    if m: s=s[:m.start()]+(f"NOT EXISTS (SELECT 1 FROM boats g WHERE ({m.group(3).replace('port','g.port')}) AND NOT boats.crew >{m.group(1)} g.crew)" if m.group(2)=='ALL' else f"EXISTS (SELECT 1 FROM boats g WHERE ({m.group(3).replace('port','g.port')}) AND boats.crew >{m.group(1)} g.crew)")
    return opt(x,len(c.execute(s).fetchall()))
@chk('algebra')
def _(x):
    R,S=[[tuple(r) for r in t[1:]] for t in x['txt']]; e=re.search(r'has \$(.*?)\$',x['q']).group(1)
    J={(a,b,c) for a,b in R for b2,c in S if b==b2}; Rs,Ss=set(R),set(S); m=re.search(r'sigma_\{(\w) ([>=]) (\w)\}\(R\)',e); sg=set()
    if m: i='AB'.index(m.group(1)); sg={r for r in Rs if (int(r[i])>int(m.group(3)) if m.group(2)=='>' else r[i]==m.group(3))}
    p=lambda T,*i:{tuple(r[j] for j in i) for r in T}
    if e=='\\pi_B(R)': w=p(Rs,1)
    elif e=='R \\times S': return opt(x,len(Rs)*len(Ss))
    elif e.startswith('\\sigma'): w=sg
    elif e=='\\pi_B(R) - \\pi_B(S)': w=p(Rs,1)-p(Ss,0)
    elif e=='\\pi_A(R \\bowtie S)': w=p(J,0)
    elif e=='R \\bowtie S': w=J
    elif e=='\\pi_{A,C}(R \\bowtie S)': w=p(J,0,2)
    elif e.startswith('\\pi_A(R) - \\pi_A(\\sigma'): w=p(Rs,0)-p(sg,0)
    elif e.startswith('\\pi_C(\\sigma'): w={(c,) for a,b in sg for b2,c in Ss if b==b2}
    else: return e
    return opt(x,len(w))
@chk('divide')
def _(x): R,S=[[tuple(r) for r in t[1:]] for t in x['txt']]; L=cap(x,'chips'); return sorted(L[i] for i in x['a'])==sorted(a for a in {r[0] for r in R} if all((a,s[0]) in R for s in S)) and set(L)=={r[0] for r in R}
# ---------- AI ----------
def adj(x,w=False):
    A=collections.defaultdict(dict)
    for e in cap(x,'edges'): A[e['a']][e['b']]=e['w']; A[e['b']][e['a']]=e['w']
    return A
def names(x): L=[n['t'] for n in cap(x,'nodes')]; assert L==sorted(L); return L
@chk('bfs')
def _(x):
    A=adj(x); names(x); o=[0]; 
    for v in o: o+=[u for u in sorted(A[v]) if u not in o]
    return x['path']==o[1:]
@chk('dfs')
def _(x):
    A=adj(x); o=[]
    def go(v):
        o.append(v)
        for u in sorted(A[v]):
            if u not in o: go(u)
    go(0); return x['path']==o[1:]
@chk('astar')
def _(x):
    A=adj(x); L=names(x); goal=L.index(bold(x['q'])[1]); nd=cap(x,'nodes'); H=[]
    if x['v']==1:
        done=[i for i,n in enumerate(nd) if n['cls']=='dim']; f={}
        for i,n in enumerate(nd):
            m=re.match(r'(\d+) \+ (\d+)',str(n['sub'] or ''))
            if m: f[i]=int(m.group(1))+int(m.group(2))
        # g must be the best way through the closed vertices
        g={0:0}
        for _ in range(9):
            for v in done:
                if v in g:
                    for u,w in A[v].items(): g[u]=min(g.get(u,99),g[v]+w)
        for i in f:
            if g.get(i)!=int(str(nd[i]['sub']).split(' + ')[0]): return ('g',i,g,nd[i]['sub'])
        if set(g)-set(done)!=set(f): return ('open',g,f)
        b=min(f.values()); return [i for i in f if f[i]==b]==x['a']
    H=[int(str(n['sub']).split(' + ')[-1]) for n in nd]; g={0:0}; cl=[]; 
    while True:
        op={v:g[v]+H[v] for v in g if v not in cl}; b=min(op.values()); c=[v for v in op if op[v]==b]
        if len(c)>1: return 'tie'
        v=c[0]; cl.append(v)
        if v==goal: break
        for u,w in A[v].items():
            if g[v]+w<g.get(u,99):
                if u in cl: return 'reopen'
                g[u]=g[v]+w
    # is h admissible?
    d={goal:0}
    for _ in range(9):
        for v in list(d):
            for u,w in A[v].items(): d[u]=min(d.get(u,99),d[v]+w)
    if any(H[v]>d[v] for v in d): return 'not admissible'
    return x['path']==cl[1:]
@chk('tiles')
def _(x):
    G=[c for r in cap(x,'grid') for c in r]; b=[(i,int(c)-1) for i,c in enumerate(G) if c]; return opt(x,sum(i!=j for i,j in b) if x['v']==1 else sum(abs(i//3-j//3)+abs(i%3-j%3) for i,j in b))
@chk('hill')
def _(x):
    P=[tuple(map(float,p)) for p in re.findall(r'[ML]([\d.]+) ([\d.]+)',re.search(r'<path d="(.*?)"',x['html']).group(1))]; r=float(re.search(r'<circle cx="([\d.]+)" cy="[\d.]+" r="9"',x['html']).group(1)); T=[t[0] for t in x['txt']]
    i=min(range(len(P)),key=lambda k:abs(P[k][0]-r))
    while True:
        n=min((k for k in(i-1,i,i+1) if 0<=k<len(P)),key=lambda k:P[k][1])
        if n==i: break
        i=n
    b=min(range(len(T)),key=lambda k:abs(T[k]-P[i][0])); return x['a']==[b] and abs(T[b]-P[i][0])<14
@chk('anneal')
def _(x): d,t=map(float,bold(x['q'])[1:2]*0 or re.findall(r'by ([\d.]+) at temperature \*\*(\d+)',x['q'])[0]); return opt(x,round(1 if 'better' in x['q'] else math.exp(-d/t),2),float,1e-9)
def mm(n): return n if not isinstance(n,dict) else (max if n['max'] else min)(map(mm,n['kids']))
@chk('minimax')
def _(x):
    t=cap(x,'tree')
    if x['v']==1: v=[mm(k) for k in t['kids']]; return x['a']==[i for i,c in enumerate(v) if c==max(v)] and t['max']
    return opt(x,mm(t))
@chk('prune')
def _(x):
    R=[]
    for strict in(0,1):
        seen=[]; k=[0]
        def num(n): 
            if not isinstance(n,dict): k[0]+=1; return (k[0]-1,n)
            return {'max':n['max'],'kids':[num(c) for c in n['kids']]}
        T=num(cap(x,'tree')); tot=k[0]
        def ab(n,a,b):
            if not isinstance(n,dict): seen.append(n[0]); return n[1]
            v=-1e9 if n['max'] else 1e9
            for c in n['kids']:
                r=ab(c,a,b)
                if n['max']: v=max(v,r); a=max(a,v)
                else: v=min(v,r); b=min(b,v)
                if a>b or (not strict and a==b): break
            return v
        ab(T,-1e9,1e9); R.append([i for i in range(tot) if i not in seen])
    return 'tie' if R[0]!=R[1] else sorted(x['a'])==R[0]
@chk('dice')
def _(x):
    if x['v']<3: 
        o=re.findall(r'<span>(-?\d+) with chance ([\d.]+), else (-?\d+)',x['html'].replace('−','-')); e=[int(a)*float(p)+int(b)*(1-float(p)) for a,p,b in o]; return len(o)==x['n'] and x['a']==[i for i,c in enumerate(e) if near(c,max(e),1e-9)]
    p=re.findall(r'([▽△]) over (-?\d+) and (-?\d+) with chance (\d\.\d+)',x['q']); return near(sum((min if s=='▽' else max)(int(a),int(b))*float(c) for s,a,b,c in p),x['a']) and near(sum(float(t[3]) for t in p),1)
def doms(x): 
    A=adj(x); f=[n['fill'] for n in cap(x,'nodes')]; return A,f,{v:{'#dc3f2f','#36a06b','#4b8fd8'}-{f[u] for u in A[v] if f[u]} for v in range(len(f)) if not f[v]}
@chk('mrv')
def _(x):
    A,f,D=doms(x); m=min(map(len,D.values())); c=[v for v in D if len(D[v])==m]
    if x['v']<3: return x['a']==c
    dg=lambda v:sum(1 for u in A[v] if not f[u]); b=max(map(dg,c)); c1=[v for v in c if dg(v)==b]; b2=max(len(A[v]) for v in c); c2=[v for v in c if len(A[v])==b2]; return x['a']==c1 and (c1==c2 or ('degree is ambiguous',c1,c2))
NM={'#dc3f2f':'red','#36a06b':'green','#4b8fd8':'blue'}
@chk('forwardc')
def _(x):
    A,f,D=doms(x); v=next(i for i,n in enumerate(cap(x,'nodes')) if n['cls']=='on'); D={k:set(s) for k,s in D.items()}
    if x['v']==2:
        ch=True
        while ch:
            ch=False
            for a in D:
                for b in A[a]:
                    if b in D:
                        k={c for c in D[a] if D[b]-{c}}
                        if k!=D[a]: D[a]=k; ch=True
    w={NM[c] for c in D[v]}; g=lambda s:set() if 'Nothing' in s else {'red','green','blue'} if 'All three' in s else set(re.findall('red|green|blue',s)); return g(x['a'])==w and all(g(o)!=w for o in x['x'])
def pyl(s):
    s=s.replace('¬',' not ').replace('∧',' and ').replace('∨',' or ')
    return s
def ev(s,e): # full parser: ↔ < → < ∨ < ∧ < ¬
    t=re.findall(r'[A-Z]|[¬∧∨→↔()]',s); i=[0]
    def pk(): return t[i[0]] if i[0]<len(t) else None
    def eat(): i[0]+=1; return t[i[0]-1]
    def iff():
        a=imp()
        while pk()=='↔': eat(); b=imp(); a=a==b
        return a
    def imp():
        a=orr()
        if pk()=='→': eat(); b=imp(); return (not a) or b
        return a
    def orr():
        a=an()
        while pk()=='∨': eat(); b=an(); a=a or b
        return a
    def an():
        a=no()
        while pk()=='∧': eat(); b=no(); a=a and b
        return a
    def no():
        c=eat()
        if c=='¬': return not no()
        if c=='(': r=iff(); assert eat()==')'; return r
        return e[c]
    r=iff(); assert pk() is None; return r
def tt(F,f): L=sorted({c for s in F for c in re.findall('[A-Z]',s)}); return [f(dict(zip(L,v))) for v in itertools.product((0,1),repeat=len(L))]
@chk('entail')
def _(x): F=re.findall(r'`(.*?)`',x['q']); return x['a']==all(tt(F,lambda e:(not all(ev(p,e) for p in F[:-1])) or ev(F[-1],e)))
def iscnf(s): return all('∧' not in c.strip('() ') and '→' not in c and '↔' not in c and '¬(' not in c for c in re.split(r' ∧ (?![^()]*\))',s))
@chk('cnf')
def _(x): q=re.search(r'`(.*?)`',x['q']).group(1); f=lambda s:all(tt([q,s.strip('`')],lambda e:bool(ev(q,e))==bool(ev(s.strip('`'),e)))) and iscnf(s.strip('`')); return f(x['a']) and not any(f(o) for o in x['x'])
@chk('resolve')
def _(x):
    A,B=[s.split(' ∨ ') for s in re.findall(r'`(.*?)`',x['q'])[:2]]; res=[]; sp=lambda l:(l.startswith('¬'),l.lstrip('¬'))
    for a in A:
        for b in B:
            (n,p),(m,q)=sp(a),sp(b)
            if n==m: continue
            P,Q=re.match(r'(\w+)(?:\((\w+)\))?',p).groups(),re.match(r'(\w+)(?:\((\w+)\))?',q).groups()
            if P[0]!=Q[0]: continue
            s={}
            if P[1]!=Q[1]:
                if P[1] and P[1][0].islower(): s={P[1]:Q[1]}
                elif Q[1] and Q[1][0].islower(): s={Q[1]:P[1]}
                else: continue
            sub=lambda l:re.sub(r'\((\w+)\)',lambda m:'('+s.get(m.group(1),m.group(1))+')',l); res.append({sub(l) for l in A if l!=a}|{sub(l) for l in B if l!=b})
    f=lambda o:set(o.strip('`').split(' ∨ ')) in res; return len(res)==1 and f(x['a']) and not any(f(o) for o in x['x'])
def term(s):
    s=s.replace(' ',''); 
    def p(i):
        j=i
        while j<len(s) and s[j].isalpha(): j+=1
        n=s[i:j]
        if j<len(s) and s[j]=='(':
            a=[]; j+=1
            while True:
                t,j=p(j); a.append(t)
                if s[j]==')': return (n,*a),j+1
                j+=1
        return n,j
    return p(0)[0]
isv=lambda t:isinstance(t,str) and t.islower()
def ap(t,s): return ap(s[t],s) if isv(t) and t in s else t if isinstance(t,str) else (t[0],*[ap(a,s) for a in t[1:]])
def occ(v,t): return v==t if isinstance(t,str) else any(occ(v,a) for a in t[1:])
def un(a,b,s):
    a,b=ap(a,s),ap(b,s)
    if a==b: return s
    if isv(a): return None if occ(a,b) else {**s,a:b}
    if isv(b): return un(b,a,s)
    if isinstance(a,str) or isinstance(b,str) or a[0]!=b[0] or len(a)!=len(b): return None
    for p,q in zip(a[1:],b[1:]):
        s=un(p,q,s)
        if s is None: return None
    return s
@chk('unify')
def _(x):
    a,b=[term(t) for t in re.findall(r'\$(.*?)\$',x['q'])]; s=un(a,b,{}); L=lambda t:{t} if isv(t) else set() if isinstance(t,str) else set().union(*map(L,t[1:])); V=L(a)|L(b)
    def f(o):
        if 'cannot' in o: return s is None
        if s is None: return False
        d={m[0]:term(m[1]) for m in (p.split('/') for p in re.split(r',\\ ',o.replace('$','').replace('\\{','').replace('\\}','')))}
        if ap(a,d)!=ap(b,d): return False
        # most general: the same shape as ours up to renaming
        u,v=ap(a,s),ap(a,d); r=un(v,u,{}); r2=un(u,v,{}); return r is not None and all(isv(k) for k in r.values()) and len({ap(k,d) if isv(ap(k,d)) else 1 for k in V if isv(ap(k,d))})==len({ap(k,s) for k in V if isv(ap(k,s))})
    return f(x['a']) and not any(f(o) for o in x['x'])
@chk('horn')
def _(x):
    K=set(bold(x['q'])[:2]); K0=set(K); R=[(set(a.split(' ∧ ')),b) for a,b in re.findall(r'`([A-Z ∧]+?) → (\w)`',x['q'])]
    for _ in range(9):
        for a,b in R:
            if a<=K: K.add(b)
    L=[n['t'] for n in cap(x,'nodes')]; return sorted(L[i] for i in x['a'])==sorted(K-K0) and {L[i] for i,n in enumerate(cap(x,'nodes')) if n['cls']=='on'}==K0
@chk('bigram')
def _(x):
    w=re.search(r'\\text\{(\w+)\} \\mid \\text\{(\w+)\}',x['q']).groups(); L=[l.split() for l in x['code'].split('\n')]; c=sum(l[i:i+2]==[w[1],w[0]] for l in L for i in range(len(l))); n=sum(l[:-1].count(w[1]) for l in L); V=len({t for l in L for t in l}); return opt(x,(c+1)/(n+V) if 'smoothing' in x['q'] else c/n)
@chk('preci')
def _(x): m,r,h=map(int,bold(x['q'])[:3]); w=2*h/(m+r) if 'F_1' in x['q'] else h/r if 'precision' in x['q'] else h/m; return near(w,x['a'],1e-3) if x['k']=='num' else opt(x,w)
# ---------- DAA ----------
def lg(s,n): # natural log of the size, n given as ln n
    s=s.replace('$',''); L=n; g={'\\log n':math.log(L),'\\log\\log n':math.log(math.log(L)),'n':L,'n\\log n':L+math.log(L),'n^2':2*L,'n^3':3*L,'2^n':math.exp(L)*math.log(2) if L<600 else 0,'n!':math.exp(L)*(L-1),'n^n':math.exp(L)*L,'n^2\\log n':2*L+math.log(L),'\\sqrt{n}':L/2,'n\\sqrt{n}':1.5*L,'3^n':math.exp(L)*math.log(3),'1':0,'(\\log n)^2':2*math.log(L),'\\log^2 n':2*math.log(L)}; return g[s]
@chk('grow')
def _(x): v=[lg(a,60) for a in x['a']]; return v==sorted(v) and len(set(v))==len(v)
@chk('master')
def _(x):
    a,b,f=re.search(r'= (\d*)T\(n/(\d+)\) \+ (.*?)\$',x['q']).groups(); a=int(a or 1); b=int(b)
    def ex(s,n):
        s=s.replace('\\Theta(','',1)[:-1] if s.startswith('\\Theta') else s; s=re.sub(r'\\log\^\{(\d)\} n',r'\\log n^{\1}',s); s=re.sub(r'\\log_\{?(\d+)\}? (\d+)',lambda m:str(math.log(int(m.group(2)),int(m.group(1)))),s); v=0.0
        L=math.log(n) if not isinstance(n,tuple) else n[0]
        for p,k in re.findall(r'(\\sqrt\{n\}|\\log n|n|1)(?:\^\{([\d.]+)\}|\^(\d))?',s) and [(m.group(1),float(m.group(2) or m.group(3) or 1)) for m in re.finditer(r'(\\sqrt\{n\}|\\log n|n|1)(?:\^\{([\d.]+)\}|\^(\d))?',s)]: v+=k*{'n':L,'\\log n':math.log(L),'\\sqrt{n}':L/2,'1':0}[p]
        return v
    def T(m): # ln T(b^m)
        t=0.0
        for i in range(1,m+1): u=math.log(a)+t; w=ex(f,(i*math.log(b),)); hi=max(u,w); t=hi+math.log(math.exp(u-hi)+math.exp(w-hi))
        return t
    A,B=T(300),T(3000); g=lambda o:abs((A-ex(o.replace('$',''),(300*math.log(b),)))-(B-ex(o.replace('$',''),(3000*math.log(b),))))<.05; return g(x['a']) and not any(g(o) for o in x['x'])
ls=lambda s:[int(t) for t in s.strip('[]').split(', ')]
@chk('part')
def _(x):
    A=list(map(int,cap(x,'strip'))); p=A[-1]; i=0
    for j in range(len(A)-1):
        if A[j]<=p: A[i],A[j]=A[j],A[i]; i+=1
    A[i],A[-1]=A[-1],A[i]; return x['a']==[i] if x['v']==1 else (ls(x['a'])==A and all(ls(o)!=A for o in x['x']))
def sift(A,i,n):
    P=[]
    while True:
        c=[k for k in(2*i+1,2*i+2) if k<n]; m=max([i]+c,key=lambda k:A[k])
        if m==i: return P
        A[i],A[m]=A[m],A[i]; i=m; P.append(m)
@chk('heap')
def _(x):
    if x['v']==3:
        A=list(map(int,cap(x,'strip')))
        for i in range(len(A)//2-1,-1,-1): sift(A,i,len(A))
        return ls(x['a'])==A and all(ls(o)!=A for o in x['x'])
    A=[int(n['t']) for n in cap(x,'nodes')]; assert all(A[i]<=A[(i-1)//2] for i in range(3,len(A))); E={(e['a'],e['b']) for e in cap(x,'edges')}; assert E=={((i-1)//2,i) for i in range(1,len(A))}; return x['path']==sift(A,0,len(A))
@chk('merge')
def _(x):
    a,b=[ls('['+t+']') for t in re.findall(r'\[(.*?)\]',x['q'])]; c=0
    while a and b: c+=1; (a if a[0]<=b[0] else b).pop(0)
    return opt(x,c)
@chk('count')
def _(x):
    A=list(map(int,cap(x,'strip')))
    if 'What is $C' in x['q']: k=int(re.search(r'C\[(\d)\]',x['q']).group(1)); return opt(x,sum(a<=k for a in A))
    if 'Radix' in x['q']: B=sorted(A,key=lambda a:a%10); return ls(x['a'])==B and all(ls(o)!=B for o in x['x'])
    k=int(re.search(r'last (\d)',x['q']).group(1)); hot=[i for i,h in enumerate(capo(x,'strip')['hot']) if h]; return x['a']==[sum(a<=k for a in A)-1] and hot==[max(i for i,a in enumerate(A) if a==k)]
@chk('shell')
def _(x):
    A=list(map(int,cap(x,'strip'))); g=int(bold(x['q'])[0])
    for s in range(g): A[s::g]=sorted(A[s::g])
    return ls(x['a'])==A and all(ls(o)!=A for o in x['x'])
@chk('rbcase')
def _(x):
    n={v['t']:v for v in cap(x,'nodes')}; red=lambda k:n[k]['fill']=='#c93a29'; U=[v for v in cap(x,'nodes') if v['t'] in('U','nil')]; P,G,Z=n['P'],n['G'],n['new']; u=U[0] if U else None; ured=u and u['fill']=='#c93a29'
    a='Nothing' if not red('P') else 'Recolour' if ured else 'One rotation' if (Z['x']<P['x'])==(P['x']<G['x']) else 'Two rotations'; return x['a'].startswith(a) and not any(o.startswith(a) for o in x['x'])
@chk('btree')
def _(x):
    if x['v']==3: t,h=map(int,re.search(r't = (\d+)\$ and height \$(\d+)',x['q']).groups()); return x['a']==((2*t)**(h+1)-1 if 'At most' in x['q'] else 2*t**h-1)
    A=list(map(int,cap(x,'strip'))); return A==sorted(A) and x['a']==[len(A)//2] and (x['v']==2 or sorted(ls('['+re.search(r'\[(.*?)\]',x['q']).group(1)+']')+[int(bold(x['q'])[0])])==A)
@chk('binom')
def _(x): n=sum(int(b) for b in bold(x['q'])); w=[i for i in range(9) if n>>i&1]; f=lambda o:list(map(int,re.findall(r'B_\{?(\d)',o))); return f(x['a'])==w and all(f(o)!=w for o in x['x'])
@chk('trie')
def _(x): W=cap(x,'strip'); return x['a']==1+len({w[:i] for w in W for i in range(1,len(w)+1)}) and len(set(W))==len(W)
def dij(A,s=0):
    d={s:0}; o=[]
    while len(o)<len(d):
        r=sorted((d[v],v) for v in d if v not in o)
        if len(r)>1 and r[0][0]==r[1][0]: return 'tie'
        v=r[0][1]; o.append(v)
        for u,w in A[v].items():
            if u not in o: d[u]=min(d.get(u,1e9),d[v]+w)
    return o
@chk('dijkstra')
def _(x): o=dij(adj(x)); return o if o=='tie' else x['path']==o[1:] and len(o)==len(cap(x,'nodes'))
@chk('kruskal')
def _(x):
    E=cap(x,'edges'); p=list(range(20)); f=lambda v:v if p[v]==v else f(p[v]); o=[]
    for i in sorted(range(len(E)),key=lambda i:E[i]['w']):
        a,b=f(E[i]['a']),f(E[i]['b'])
        if a!=b: p[a]=b; o.append(i)
    return x['path']==o and len({e['w'] for e in E})==len(E)
@chk('prim')
def _(x):
    E=cap(x,'edges'); T={0}; o=[]
    while len(T)<len(cap(x,'nodes')): i=min((i for i,e in enumerate(E) if (e['a'] in T)!=(e['b'] in T)),key=lambda i:E[i]['w']); o.append(i); T|={E[i]['a'],E[i]['b']}
    return x['path']==o and len({e['w'] for e in E})==len(E)
@chk('bellman')
def _(x):
    q=x['q']
    if x['v']==1: u,v,w=map(int,re.search(r'd\[u\] = (-?\d+)\$, \$d\[v\] = (-?\d+)\$.*weighs \$(-?\d+)',q).groups()); return opt(x,min(v,u+w))
    if x['v']==2:
        d=collections.defaultdict(lambda:math.inf,{'A':0}); t=re.search(r'd\[(\w)\]',q).group(1)
        for e in cap(x,'strip'): a,b,w=re.match(r'(\w)→(\w) (-?\d+)',e).groups(); d[b]=min(d[b],d[a]+int(w))
        f=lambda s:math.inf if '∞' in s or 'infty' in s else float(s); return f(x['a'])==d[t] and all(f(o)!=d[t] for o in x['x'])
    return x['a']==(sum(int(t) for t in re.findall(r'\((-?\d+)\)',q))<0)
inf=lambda s:math.inf if s=='∞' or 'infty' in s else float(s)
@chk('floyd')
def _(x):
    c=capo(x,'grid'); M=c['grid']; k=int(bold(x['q'])[0])-1; ok=all((i==k or j==k)==c['hot'][i][j] for i in range(4) for j in range(4))
    if x['v']==3: return ok and sorted(x['a'])==[i*4+j for i in range(4) for j in range(4) if inf(M[i][k])+inf(M[k][j])<inf(M[i][j])]
    i,j=next((i,j) for i in range(4) for j in range(4) if M[i][j]=='?'); old=re.search(r'distance is \$?(.*?)\$?\. What',x['q']).group(1); w=min(inf(old),inf(M[i][k])+inf(M[k][j])); f=lambda s:inf(s.replace('$','')); return ok and f(x['a'])==w and all(f(o)!=w for o in x['x'])
@chk('hamilton')
def _(x):
    A=adj(x); n=len(cap(x,'nodes')); W=[list(p) for p in itertools.permutations(range(1,n)) if p[0] in A[0] and 0 in A[p[-1]] and all(b in A[a] for a,b in zip(p,p[1:]))]; s=x['seqs'] if x['seqs'] is not None else [x['path']]; return sorted(s)==sorted(W) and len(W)>0 or ('accepted',len(s),'of',len(W))
@chk('hull')
def _(x):
    P=[(n['x'],n['y']) for n in cap(x,'nodes')]; cr=lambda o,a,b:(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]); H=set()
    for i,j in itertools.permutations(range(len(P)),2):
        if all(cr(P[i],P[j],P[k])>=0 for k in range(len(P)) if k not in(i,j)): H|={i,j}
    return sorted(x['a'])==sorted(H)
@chk('chain')
def _(x):
    d=[tuple(map(int,t)) for t in re.findall(r'(\d+) \\times (\d+)',x['q'])]; assert all(a[1]==b[0] for a,b in zip(d,d[1:]))
    if x['v']==1: 
        a,b,c=d; l='(AB)C' in x['q']; return opt(x,a[0]*a[1]*b[1]+a[0]*b[1]*c[1] if l else b[0]*b[1]*c[1]+a[0]*a[1]*c[1])
    def m(i,j): return 0 if i==j else min(m(i,k)+m(k+1,j)+d[i][0]*d[k][1]*d[j][1] for k in range(i,j))
    return x['a']==m(0,len(d)-1)
@chk('knap')
def _(x):
    if x['v']==1:
        c=capo(x,'grid'); M=c['grid']; w,v=map(int,bold(x['q'])); j=M[1].index('?'); a=int(M[0][j]); b=int(M[0][j-w])+v if j>=w else -1; hot=[k for k,h in enumerate(c['hot'][0]) if h]; return opt(x,max(a,b)) and set(hot)=={j}|({j-w} if j>=w else set()) and all(int(M[1][t])==max(int(M[0][t]),int(M[0][t-w])+v if t>=w else -1) for t in range(j))
    I=[tuple(map(int,re.match(r'(\d+) kg, ₹(\d+)',c).groups())) for c in cap(x,'chips')]; W=int(re.search(r'(\d+) kg',x['q']).group(1)); S=[s for k in range(len(I)+1) for s in itertools.combinations(range(len(I)),k) if sum(I[i][0] for i in s)<=W]; b=max(sum(I[i][1] for i in s) for s in S); w=[list(s) for s in S if sum(I[i][1] for i in s)==b]; return sorted(x['okset'] or [sorted(x['a'])])==sorted(w)
@chk('frac')
def _(x):
    I=[tuple(map(int,re.match(r'(\d+) kg ₹(\d+)',c).groups())) for c in cap(x,'strip')]; W=int(re.search(r'(\d+) kg',x['q']).group(1)); v=0
    for w,p in sorted(I,key=lambda t:-t[1]/t[0]): k=min(w,W); v+=p*k/w; W-=k
    return near(v,x['a'],1e-9)
def lcs(a,b):
    T=[[0]*(len(b)+1) for _ in range(len(a)+1)]
    for i in range(len(a)):
        for j in range(len(b)): T[i+1][j+1]=T[i][j]+1 if a[i]==b[j] else max(T[i][j+1],T[i+1][j])
    return T[-1][-1]
@chk('lcs')
def _(x):
    if x['v']==1: M=cap(x,'grid'); a,b=bold(x['q']); d,u,l=int(M[0][0]),int(M[0][1]),int(M[1][0]); c=capo(x,'grid'); return opt(x,d+1 if a==b else max(u,l)) and {a,b}=={c['rows'][1],c['cols'][1]} and d<=min(u,l) and max(u,l)<=d+1
    return x['a']==lcs(cap(x,'strip'),cap(x,'strip',1))
@chk('relia')
def _(x):
    if x['v']==1: p,n=float(re.search(r'chance ([\d.]+?)\. ',x['q']).group(1)),int(bold(x['q'])[0]); return opt(x,round(1-(1-p)**n,6),float,1e-6)
    w=1
    for n,p in re.findall(r'has (\d) copies of (?:a device|one)(?: that works)? with chance ([\d.]+?)\.(?: |$)',x['q']): w*=1-(1-float(p))**int(n)
    return near(w,x['a'],1e-3) and len(re.findall('Stage',x['q']))>=2
@chk('talks')
def _(x):
    B=[tuple(map(float,b)) for b in re.findall(r'class="n " x="([\d.]+)" y="[\d.]+" width="([\d.]+)"',x['html'])]; B=[(a,a+w) for a,w in B]; ok=lambda s:all(a[1]<=b[0]+1e-6 or b[1]<=a[0]+1e-6 for a,b in itertools.combinations([B[i] for i in s],2)); S=[s for k in range(len(B)+1) for s in itertools.combinations(range(len(B)),k) if ok(s)]; m=max(map(len,S)); return sorted(x['okset'] or [sorted(x['a'])])==sorted(list(s) for s in S if len(s)==m)
@chk('subset')
def _(x): A=list(map(int,cap(x,'strip'))); t=int(bold(x['q'])[0]); return sorted(x['okset'] or [sorted(x['a'])])==sorted(list(s) for k in range(1,len(A)+1) for s in itertools.combinations(range(len(A)),k) if sum(A[i] for i in s)==t)
@chk('queens')
def _(x):
    n=int(re.search(r'repeat\((\d)',x['html']).group(1)); cells=re.findall(r'<(div|button) class="(cell[^"]*)" aria-label="row (\d), column (\d)">(.?)',x['html']); Q=[(int(r)-1,int(c)-1) for t,k,r,c,q in cells if q=='♛']; safe=lambda Q,r,c:all(c!=b and abs(r-a)!=abs(c-b) for a,b in Q)
    if x['v']<3: r=next(int(r)-1 for t,k,r,c,q in cells if 'lit' in k); s=[r*n+c for c in range(n) if safe(Q,r,c)]; return sorted(x['a'])==s and all(safe(Q[:i],*Q[i]) for i in range(len(Q)))
    W=[]
    def go(Q,p):
        if len(Q)==n: W.append(p); return
        r=len(Q)
        for c in range(n):
            if safe(Q,r,c): go(Q+[(r,c)],p+[r*n+c])
    go(Q,[]); s=x['seqs'] if x['seqs'] is not None else [x['path']]; return sorted(s)==sorted(W) or ('accepted',len(s),'of',len(W),W[:3],x['path'])
@chk('reduce')
def _(x):
    M=[[inf(c) for c in r] for r in cap(x,'grid')]; s=0
    for i in range(len(M)): m=min(M[i]); s+=m; M[i]=[c-m for c in M[i]]
    for j in range(len(M)): s+=min(r[j] for r in M)
    return x['a']==s
pi=lambda s:max(k for k in range(len(s)) if s[:k]==s[len(s)-k:])
@chk('kmp')
def _(x):
    c=capo(x,'strip'); s=''.join(c['strip'])
    if x['v']<3: i=c['hot'].index(True); return opt(x,pi(s[:i+1]))
    k=int(bold(x['q'])[0]); return opt(x,pi(s[:k])) and c['dim'].index(True)==k
@chk('delta')
def _(x): p,c=re.findall(r'`(\w+)`',x['q']); q=int(bold(x['q'])[0]); t=p[:q]+c; return opt(x,max(k for k in range(len(p)+1) if t.endswith(p[:k])))
@chk('rabin')
def _(x):
    q=x['q']
    if x['v']==1: a,m=map(int,re.search(r'pattern is (\d+) and \$q = (\d+)',q).groups()); return opt(x,a%m)
    if x['v']==2: a,m=map(int,re.search(r'pattern is \*\*(\d+)\*\* and \$q = (\d+)',q).groups()); T=''.join(cap(x,'strip')); n=len(str(a)); W=[int(T[i:i+n]) for i in range(len(T)-n+1)]; return x['a']==sum(w%m==a%m and w!=a for w in W)
    m,w,h,o,n=map(int,re.search(r'q = (\d+)\$\. The window (\d+) has hash (\d+)\. The digit (\d) leaves on the left and (\d) enters',q).groups()); return w%m==h and str(w)[0]==str(o) and x['a']==int(str(w)[1:]+str(n))%m
@chk('strassen')
def _(x):
    m=re.search(r'two \$(\d+) ',x['q']); 
    if m: return opt(x,7**round(math.log2(int(m.group(1)))))
    k=round(math.log(int(bold(x['q'])[0]),7)); f=lambda s:int(re.search(r'(\d+) \\times',s).group(1)); return f(x['a'])==2**k and all(f(o)!=2**k for o in x['x'])
@chk('walk')
def _(x):
    A=adj(x); o=[]
    def go(v):
        o.append(v)
        for u in sorted(A[v]):
            if u not in o: go(u)
    go(0); return x['path']==o[1:] and len(cap(x,'edges'))==len(o)-1
# ---------- Data Analytics and Cloud ----------
@chk('bayes')
def _(x):
    q=x['q']
    if x['v']==1: n,i,a,b=map(float,re.search(r'Of (\d+) people (\d+) are ill\. The test finds (\d+)% of the ill, and also rings for (\d+)%',q).groups()); p,a,b=i/n,a/100,b/100
    else: p,a,b=map(float,re.findall(r'\)? = ([\d.]+)\$',q)[:3])
    w=p*a/(p*a+(1-p)*b); return near(w,x['a'],1e-3) if x['k']=='num' else (lambda f:f(x['a'])==round(100*w) and all(f(o)!=round(100*w) for o in x['x']))(lambda s:int(re.search(r'(\d+)%',s).group(1)))
@chk('bnet')
def _(x): p,a,b=map(float,re.findall(r' = ([\d.]+)\$',x['q'])[:3]); w=p*a+(1-p)*b; return near(p*a/w if x['v']==3 else w,x['a'],1e-3)
@chk('fit')
def _(x):
    if x['v']==1:
        L=[tuple(map(float,m)) for m in re.findall(r'<path d="M([\d.]+) ([\d.-]+)L([\d.]+) ([\d.-]+)" style="fill:none;stroke:transparent',x['html'])]; P=[tuple(map(float,m)) for m in re.findall(r'<circle cx="([\d.]+)" cy="([\d.]+)" r="7"',x['html'])]; e=[sum((b+(d-b)*(px-a)/(c-a)-py)**2 for px,py in P) for a,b,c,d in L]; m=min(e); return x['a']==[e.index(m)] and sorted(e)[1]>1.15*m
    X,Y=[[float(c) for c in r] for r in cap(x,'grid')]; n=len(X); mx,my=sum(X)/n,sum(Y)/n; b=sum((p-mx)*(q-my) for p,q in zip(X,Y))/sum((p-mx)**2 for p in X); return near(b if x['v']==2 else my+b*(float(re.search(r'x = (\d+)',x['q']).group(1))-mx),x['a'],1e-6)
@chk('odds')
def _(x):
    if 'z =' in x['q']: z=float(re.search(r'z = (-?[\d.]+)',x['q']).group(1)); return opt(x,round(1/(1+math.exp(-z)),2),float)
    if 'probability' in x['q'] and 'odds' in x['q'] and 'has probability' in x['q']: p=float(re.search(r'probability ([\d.]+\d)',x['q']).group(1)); return opt(x,round(p/(1-p),2),float,1e-6)
    return x['q']
@chk('neuron')
def _(x):
    q=x['q']; (a,b),(c,d)=[tuple(map(float,t)) for t in re.findall(r'\((-?[\d.]+), (-?[\d.]+)\)',q)[:2]]; e=float(re.search(r'bias \$(-?[\d.]+)',q).group(1)); s=a*c+b*d+e
    if x['v']==1: return x['a']==(s>=0)
    if x['v']==2: return opt(x,max(0,s),float)
    o,t,r=re.search(r'output is (\d), but it should be \*\*(\d)\*\*\. With learning rate (\d(?:\.\d+)?)',q).groups(); 
    if int(o)!=(s>=0): return 'output'
    k=float(r)*(int(t)-int(o)); w=(c+k*a,d+k*b); f=lambda s:tuple(float(u) for u in re.findall(r'-?[\d.]+',s)); g=lambda s:all(near(p,q,1e-9) for p,q in zip(f(s),w)); return g(x['a']) and not any(g(o) for o in x['x'])
@chk('fuzzy')
def _(x):
    q=x['q']
    if x['v']==1:
        a,b=map(float,re.findall(r'degree ([\d.]+\d)',q)); t=bold(q)[0]; f=lambda s,v:1-v if 'NOT' in s else v; op=' AND ' if ' AND ' in t else ' OR '; 
        if t.startswith('NOT'): return opt(x,round(1-(a if 'hot' in t else b),4),float)
        if op not in t: return t
        l,r=t.split(op); return opt(x,round((min if 'AND' in op else max)(f(l,a),f(r,b)),4),float)
    a,b,c=map(float,re.search(r'0 at (\d+)°, 1 at (\d+)°, 0 again at (\d+)',q).groups()); t=float(re.search(r'\*\*(\d+)°',q).group(1)); return opt(x,round(max(0,min((t-a)/(b-a),(c-t)/(c-b))),4),float,1e-6)
@chk('axis')
def _(x):
    if x['v']==2: e=N(re.search(r'eigenvalues ([\d, ]+)\.',x['q']).group(1).replace(',',' ')); k={'one':1,'two':2}[bold(x['q'])[0]]; w=100*sum(sorted(e)[::-1][:k])/sum(e); return opt(x,round(w,1),lambda s:float(s.strip('%')),1e-6)
    P=[tuple(map(float,m)) for m in re.findall(r'<circle cx="([\d.]+)" cy="([\d.]+)" r="4.5"',x['html'])]; n=len(P); mx=sum(p[0] for p in P)/n; my=sum(p[1] for p in P)/n; a=sum((p[0]-mx)**2 for p in P); c=sum((p[1]-my)**2 for p in P); b=sum((p[0]-mx)*(p[1]-my) for p in P); t=.5*math.atan2(2*b,a-c); L=[(q[0]-215,q[1]-118) for q in x['txt']]; an=[abs(math.sin(math.atan2(v,u)-t)) for u,v in L]; return x['a']==[an.index(min(an))] and min(an)<.2 and sorted(an)[1]>2*min(an) or ('angles',[round(math.degrees(math.asin(z)),1) for z in an])
@chk('margin')
def _(x):
    if x['v']==3: a,b=map(float,re.search(r'\((\d+), (\d+)\)',x['q']).groups()); return near(2/math.hypot(a,b),x['a'],2e-3)
    a,b,c,d=map(float,re.search(r'<path d="M([\d.-]+) ([\d.-]+)L([\d.-]+) ([\d.-]+)"',x['html']).groups()); P=[(float(u),float(v),k) for u,v,k in re.findall(r'<circle cx="([\d.]+)" cy="([\d.]+)" r="10" fill="(#\w+)"',x['html'])]; L=math.hypot(c-a,d-b); s=[((u-a)*(d-b)-(v-b)*(c-a))/L for u,v,k in P]
    pos={P[i][2] for i in range(len(P)) if s[i]>0}; neg={P[i][2] for i in range(len(P)) if s[i]<0}
    if len(pos)!=1 or len(neg)!=1 or pos==neg: return 'not separated'
    m=min(map(abs,s)); near_=[i for i in range(len(P)) if abs(s[i])<m+3]; rest=min(abs(s[i]) for i in range(len(P)) if i not in near_); return sorted(x['a'])==near_ and rest>m+8 and {s[i]>0 for i in near_}=={True,False}
@chk('smooth')
def _(x):
    if x['v']==1: c=capo(x,'strip'); i=c['hot'].index(True); return opt(x,round(sum(map(float,c['strip'][i-2:i+1]))/3,1),float,1e-6)
    a,s=re.search(r'alpha = ([\d.]+)\$\. The smoothed value is ([\d.]+),',x['q']).groups(); a,s=float(a),float(s)
    for b in bold(x['q']): s=a*float(b)+(1-a)*s
    return near(s,x['a'],1e-6)
@chk('bloom')
def _(x):
    q=x['q']
    if x['v']==3: n,m,k=map(float,re.search(r'(\d+) million keys, (\d+) million bits, (\d+) hash',q).groups()); return near((1-math.exp(-k*n/m))**k,x['a'],3e-3)
    a,b=map(int,re.search(r'\((\d+)x \+ (\d+)\) \\bmod 11',q).groups()); k=int(bold(q)[0]); h={k%11,(a*k+b)%11}
    return set(x['a'])==h if x['v']==1 else x['a']==all(cap(x,'strip')[i]=='1' for i in h)
tz=lambda n:(n&-n).bit_length()-1
@chk('fmartin')
def _(x):
    if x['v']==1: return opt(x,2**max(tz(int(s,2)) for s in cap(x,'strip') if int(s,2)))
    if x['v']==2: a,b,m=map(int,re.search(r'\((\d+)x \+ (\d+)\) \\bmod (\d+)',x['q']).groups()); H=[(a*int(s)+b)%m for s in cap(x,'strip')]; return 'zero hash' if 0 in H else opt(x,2**max(map(tz,H)))
    E=N(re.search(r'estimate ([\d, ]+)\.',x['q']).group(1).replace(',',' ')); return opt(x,round(sorted((E[i]+E[i+1])/2 for i in(0,2,4))[1],1),float,1e-6)
@chk('moment')
def _(x): S=cap(x,'strip'); c=capo(x,'strip'); return opt(x,sum(v*v for v in collections.Counter(S).values())) if x['v']<3 else x['a']==len(S)*(2*S[c['hot'].index(True):].count(S[c['hot'].index(True)])-1)
@chk('bucket')
def _(x):
    c=capo(x,'strip'); B=list(map(int,c['strip']))
    legal=lambda B:all(b&(b-1)==0 for b in B) and B==sorted(B)[::-1] and all(B.count(2**k) in(1,2) for k in range(round(math.log2(max(B)))+1))
    if x['v']==1: return x['a']==legal(B)
    if not legal(B): return 'not legal'
    L=[b for b,d in zip(B,c['dim']) if not d]; return opt(x,sum(L[1:])+L[0]//2 if L[0]>1 else sum(L)) or ('dgim',B,c['dim'],sum(L[1:])+L[0]/2)
@chk('decay')
def _(x):
    c,s=map(float,re.search(r'c = ([\d.]+)\$ holds the sum \*\*(\d+)',x['q']).groups())
    for b in bold(x['q'])[1:]: s=s*(1-c)+float(b)
    return near(s,x['a'],1e-3)
@chk('reserv')
def _(x): return opt(x,(lambda k,n:k/n)(*map(int,re.search(r'holds (\d+) elements, and (\d+)',x['q']).groups()))) if x['v']==1 else opt(x,1/int(re.search(r'number \*\*(\d+)',x['q']).group(1))) if 'particular' in x['q'] else opt(x,int(re.search(r'reservoir of (\d+)',x['q']).group(1))/int(re.search(r'number \*\*(\d+)',x['q']).group(1)))
bask=lambda x:[set(r[1].split()) for r in x['txt'][0][1:]]
@chk('apriori')
def _(x):
    L=cap(x,'chips')
    if x['v']==3: P=[set(b) for b in bold(x['q'])]; w=[i for i,c in enumerate(L) if all(set(p) in P for p in itertools.combinations(c,2))]; return sorted(x['a'])==w
    s=int(bold(x['q'])[0]); return sorted(x['a'])==[i for i,c in enumerate(L) if sum(set(c)<=b for b in bask(x))>=s]
@chk('rule')
def _(x):
    B=bask(x); a,b=re.search(r'\$(\w) \\to (\w)\$',x['q']).groups(); n=len(B); A=sum(a in t for t in B); Bb=sum(b in t for t in B); AB=sum({a,b}<=t for t in B); w={'support':AB/n,'confidence':AB/A,'lift':AB*n/(A*Bb)}[bold(x['q'])[0]]; return opt(x,w) if x['k']=='pick' else near(w,x['a'],1e-3)
@chk('pcy')
def _(x): s,a,b,h=map(int,re.search(r'threshold \*\*(\d+)\*\*\. Item \d+ was seen (\d+) times, item \d+ was seen (\d+) times, and their hash bucket holds (\d+)',x['q']).groups()); return x['a']==(a>=s and b>=s and h>=s)
@chk('centroid')
def _(x):
    A=list(map(float,cap(x,'strip'))); m=[float(b) for b in bold(x['q'])[:2]]; k=2 if x['v']==3 else 1
    for _ in range(k):
        g=[[],[]]
        for a in A:
            d=[abs(a-c) for c in m]
            if near(d[0],d[1],1e-9): return 'tie'
            g[d[1]<d[0]].append(a)
        m=[sum(q)/len(q) for q in g]
    return near(m['second' in x['q']],x['a'],1e-6)
@chk('linkage')
def _(x):
    M=[[float(c) for c in r] for r in cap(x,'grid')]; n=len(M); s=min(M[i][j] for i in range(n) for j in range(n) if i!=j); P=[(i,j) for i in range(n) for j in range(n) if i!=j and M[i][j]==s]
    if len(P)!=2 or any(M[i][j]!=M[j][i] for i in range(n) for j in range(n)): return 'pairs'
    if x['v']==1: return sorted(x['a'])==sorted(i*n+j for i,j in P)
    i,j=P[0]; k='ABCD'.index(bold(x['q'])[1]); return opt(x,(M[k][i]+M[k][j])/2 if 'average' in x['q'] else (min if 'single' in x['q'] else max)(M[k][i],M[k][j]))
@chk('dense')
def _(x):
    R=[tuple(map(float,r)) for r in re.findall(r'<rect class="n " x="([\d.]+)" y="([\d.]+)" width="([\d.]+)"',x['html'])]; P=[tuple(map(float,p)) for p in re.findall(r'<circle cx="([\d.]+)" cy="([\d.]+)"',x['html'])]; s=int(bold(x['q'])[0]); c=[sum(a<=u<a+w and b<=v<b+w for u,v in P) for a,b,w in R]; return sorted(x['a'])==[i for i,n in enumerate(c) if n>=s] and sum(c)==len(P)
@chk('apart')
def _(x):
    if x['v']==1: return opt(x,sum(a!=b for a,b in zip(cap(x,'strip'),cap(x,'strip',1))))
    if x['v']==2: a,b=[set(s.split(', ')) for s in re.findall(r'\{(.*?)\}',x['q'])]; return opt(x,1-len(a&b)/len(a|b))
    a,b=re.findall(r'`(\w+)`',x['q']); return x['a']==len(a)+len(b)-2*lcs(a,b)
@chk('shuffle')
def _(x):
    M=[l.split(': ')[1].split() for l in x['code'].split('\n')]
    if x['v']==1: return opt(x,sum(map(len,M)))
    if x['v']==2: return opt(x,sum(len(set(m)) for m in M))
    k=bold(x['q'])[1]; w=[m.count(k) for m in M if k in m]; f=lambda s:sorted(ls(s)); return f(x['a'])==sorted(w) and all(f(o)!=sorted(w) for o in x['x'])
@chk('blocks')
def _(x):
    q=x['q']
    if x['v']==3: b,n=int(bold(q)[0]),int(re.search(r'(\d+) other nodes',q).group(1)); return near(b*128/n,x['a'],1e-6)
    b=math.ceil(int(re.search(r'\*\*(\d+) MB',q).group(1))/128); return opt(x,b*(int(re.search(r'replication (\d)',q).group(1)) if x['v']==2 else 1))
@chk('ring')
def _(x):
    an=lambda a,b:math.atan2(b-118,a-128)%(2*math.pi); r=an(*map(float,re.search(r'<circle cx="([\d.]+)" cy="([\d.]+)" r="9"',x['html']).groups())); d=re.search(r'Node \*\*(\w)\*\* has died',x['q']); L=[(((an(t[0],t[1])-r)%(2*math.pi)),i) for i,t in enumerate(x['txt']) if not(d and t[2]==d.group(1))]; return x['a']==[min(L)[1]] and min(L)[0]>.1
@chk('quorum')
def _(x): n=int(x['q'].split()[0]); w,r=map(int,bold(x['q'])); return x['a']==(w+r>n)
@chk('rvec')
def _(x):
    l=x['code'].split('\n'); X=[int(t) for t in re.search(r'c\((.*?)\)',l[0]).group(1).split(',')] if 'c(' in l[0] else []; e=l[-1]; fm=lambda v:' '.join(('%g'%t) for t in v); m=lambda p:re.fullmatch(p,e)
    if m(r'x\[(\d+)\]'): r=[X[int(m(r'x\[(\d+)\]').group(1))-1]]
    elif m(r'x\[-(\d)\]'): k=int(m(r'x\[-(\d)\]').group(1)); r=X[:k-1]+X[k:]
    elif e=='rev(x)': r=X[::-1]
    elif e=='length(x)': r=[len(X)]
    elif m(r'sum\(x > (\d+)\)'): r=[sum(t>int(m(r'sum\(x > (\d+)\)').group(1)) for t in X)]
    elif m(r'order\(x\)\[(\d)\]'): r=[sorted(range(len(X)),key=lambda i:X[i])[int(m(r'order\(x\)\[(\d)\]').group(1))-1]+1]
    elif m(r'x\[c\((\d), (\d)\)\]'): r=[X[int(k)-1] for k in m(r'x\[c\((\d), (\d)\)\]').groups()]
    elif e=='which.max(x)': r=[X.index(max(X))+1]
    elif m(r'x\[x > (\d+)\]'): r=[t for t in X if t>int(m(r'x\[x > (\d+)\]').group(1))]
    elif m(r'x \+ c\((\d+), (\d+)\)'): k=list(map(int,m(r'x \+ c\((\d+), (\d+)\)').groups())); r=[t+k[i%2] for i,t in enumerate(X)]
    elif m(r'matrix\(x, nrow = (\d)\)\[(\d), (\d)\]'): n,i,j=map(int,m(r'matrix\(x, nrow = (\d)\)\[(\d), (\d)\]').groups()); r=[X[(j-1)*n+i-1]]
    elif m(r'(\d):(\d) \* (\d)'): a,b,k=map(int,m(r'(\d):(\d) \* (\d)').groups()); r=[t*k for t in range(a,b+1)]
    elif e=='mean(c(x, NA))': return x['a'].strip('`')=='NA' and not any(o.strip('`')=='NA' for o in x['x'])
    elif m(r'cumsum\(x\)\[(\d)\]'): r=[sum(X[:int(m(r'cumsum\(x\)\[(\d)\]').group(1))])]
    elif m(r'rep\((\d):(\d), each = (\d)\)'): a,b,k=map(int,m(r'rep\((\d):(\d), each = (\d)\)').groups()); r=[t for t in range(a,b+1) for _ in range(k)]
    else: return e
    if not r: return x['a'].strip('`')=='numeric(0)' and not any(o.strip('`')=='numeric(0)' for o in x['x'])
    return x['a'].strip('`')==fm(r) and not any(o.strip('`')==fm(r) for o in x['x'])
@chk('spread')
def _(x):
    A=sorted(map(float,cap(x,'strip'))); n=len(A); m=sum(A)/n; v=sum((a-m)**2 for a in A)/(n-1); return opt(x,(A[(n-1)//2]+A[n//2])/2,float) if 'median' in x['q'] else near(v if 'var' in x['q'] else math.sqrt(v),x['a'],1e-6)
@chk('tfidf')
def _(x):
    if x['v']==2: t,l,d,n=map(int,re.search(r'occurs (\d+) times in a document of (\d+) words, and in (\d+) of (\d+)',x['q']).groups()); return near(t/l*math.log10(n/d),x['a'],1e-4)
    s={r[0]:int(r[1])*math.log10(10000/int(r[2])) for r in x['txt'][0][1:]}; return x['a']==max(s,key=s.get)
@chk('amdahl')
def _(x):
    q=x['q']
    if x['v']==1: return opt(x,100/int(re.search(r'(\d+)%',q).group(1)),lambda s:float(s.split()[0]) if s[0].isdigit() else 1e9)
    if x['v']==2: f,p=map(int,re.search(r'(\d+)%.*?\*\*(\d+)\*\* proc',q).groups()); return near(1/(f/100+(1-f/100)/p),x['a'],1e-3)
    s,p=re.search(r'share ([\d.]+) and \*\*(\d+)',q).groups(); s,p=float(s),int(p); return near(p-s*(p-1),x['a'],1e-6)
@chk('uptime')
def _(x):
    q=x['q']
    if x['v']==3:
        d=(1-float(re.search(r'([\d.]+)%',q).group(1))/100)*365*24*60; f=lambda s:float(s.split()[0])*{'minutes':1,'hours':60,'days':1440,'day':1440}[s.split()[1]]; return near(f(x['a']),d,.02) and not any(near(f(o),d,.02) for o in x['x'])
    n,p=re.search(r'\*\*(\d)\*\*.*?each up ([\d.]+)%',q).groups(); p=float(p)/100; w=100*(p**int(n) if 'in a row' in q else 1-(1-p)**int(n)); return opt(x,round(w,6),lambda s:float(s.strip('%')),1e-7)
@chk('place')
def _(x):
    q=x['q']; H=[(int(re.search(r'(\d+) (?:free|cores)',c).group(1)),int((re.search(r'(\d+) GB',c) or [0,99])[1])) for c in (cap(x,'chips') if x['v']==3 else cap(x,'strip'))]; c=int(re.search(r'\*\*(\d+) cores',q).group(1)); g=int((re.search(r'(\d+) GB',q) or [0,0])[1]); F=[i for i,h in enumerate(H) if h[0]>=c and h[1]>=g]
    if 'first fit' in q: w=[F[0]]
    else: b=(min if 'best' in q else max)(H[i][0] for i in F); w=[i for i in F if H[i][0]==b]
    return x['a']==w and len(w)==1
@chk('scale')
def _(x): d,c=map(int,re.search(r'Demand is \*\*(\d+)\*\*.*?serves (\d+)',x['q']).groups()); t=int((re.search(r'(\d+)%',x['q']) or [0,100])[1])/100; w=math.ceil(d/(c*t)-1e-9); return opt(x,w) if x['k']=='pick' else x['a']==w
@chk('even')
def _(x): a,b=map(int,re.findall(r'₹(\d+)',x['q'])); return near(x['a'],b/a,1e-9) if x['v']==2 else x['a']==(int(bold(x['q'])[0])*a<b)
@chk('stack')
def _(x): s,w=bold(x['q']); k={'IaaS':5,'PaaS':2,'SaaS':0}[s]; return sorted(x['a'])==(list(range(k)) if w=='you' else list(range(k,9)))
@chk('pages')
def _(x):
    P=[tuple(map(float,p)) for p in re.findall(r'<path d="M(\d+) (\d+)L(\d+) (\d+)"',x['html'])]; A={round((b-46)/44):round((d-46)/44) for a,b,c,d in P if a==88}; B={round((b-46)/44):round((d-46)/44) for a,b,c,d in P if a==247}; k=int(bold(x['q'])[0])-1; return x['a']==[B[A[k]]] and sorted(A.values())==sorted(A) and sorted(B.values())==sorted(B)
@chk('topics')
def _(x):
    b=bold(x['q']); L=[c.split(': ')[1] for c in cap(x,'chips')]
    if x['v']<3: return sorted(x['a'])==[i for i,c in enumerate(L) if b[0] in c.split(', ')]
    t,d=re.match(r'(\w+), delay (\d+)',b[1]).groups(); f=lambda c:(lambda m:m.group(1)==t and (int(d)>int(m.group(3)) if m.group(2)=='>' else int(d)<int(m.group(3))))(re.match(r'(\w+), delay ([<>]) (\d+)',c)); return sorted(x['a'])==[i for i,c in enumerate(L) if f(c)]
@chk('policy')
def _(x):
    a,r=bold(x['q']); m=[e for e,p,q in x['txt'][0][1:] if p in(a,'*') and q in(r,'*')]; return x['a']==('Allow' in m and 'Deny' not in m)
@chk('live')
def _(x): m,l,d=map(float,re.search(r'\*\*(\d+) GB\*\* of memory, a link of ([\d.]+) GB/s, and the guest dirties ([\d.]+) GB',x['q']).groups()); return near(m*(d/l)**int(bold(x['q'])[1]),x['a'],1e-6)
@chk('lamport')
def _(x):
    h=x['html']; E=sorted((float(a),float(b),r=='11') for a,b,r in re.findall(r'<circle cx="([\d.]+)" cy="([\d.]+)" r="(\d+)"',h)); M=[tuple(map(float,m)) for m in re.findall(r'<path d="M([\d.]+) ([\d.]+)L([\d.]+) ([\d.]+)" class="e"',h)]; T={}; last={}
    for a,b,r in E:
        t=last.get(b,0)
        for u,v,c,d in M:
            # the arrow stops short of its target
            L=math.hypot(c-u,d-v); far=min((e for e in E if abs((e[0]-u)*(d-v)-(e[1]-v)*(c-u))/L<1.5 and (e[0]-u)*(c-u)>0 and math.hypot(e[0]-u,e[1]-v)>=L-1),key=lambda e:math.hypot(e[0]-c,e[1]-d))
            if (far[0],far[1])==(a,b): t=max(t,T[(u,v)])
        T[(a,b)]=last[b]=t+1
        if r: w=t+1
    return opt(x,w)
@chk('rest')
def _(x): return {'Remove one photo.':'DELETE','Change only the phone number of a profile.':'PATCH','Fetch a page without changing anything.':'GET','Replace a profile at a known address.':'PUT','Create an order; the server picks its address.':'POST','The caller is not logged in.':'401','A new resource was created.':'201','The request itself is malformed.':'400','The server broke.':'500','The resource does not exist.':'404','The caller is logged in but may not do this.':'403','Nothing changed since your cached copy.':'304'}[bold(x['q'])[0]]==x['a']
ok=collections.Counter(); bad=collections.Counter(); skip=collections.Counter()
for x in D:
    k=f"{x['id']} {x['v']}"; c=C.get(x['id'])
    if not c: skip[k]+=1; continue
    try: r=c(x)
    except Exception as e: r='ERR '+type(e).__name__+' '+str(e)[:140]+' @'+str(e.__traceback__.tb_next.tb_lineno if e.__traceback__.tb_next else 0)
    if r is True: ok[k]+=1
    else:
        bad[k]+=1
        if bad[k]<=2: print('BAD',k,r,'|',x['q'][:230],'|',(x.get('code') or '')[:80],'| A',x['a'],x.get('path'),'| X',x.get('x'),'|',json.dumps(x['cap'])[:260] if x['cap'] else json.dumps(x['txt'])[:200])
print(dict(bad)); print('checked',sum(ok.values()),'right,',sum(bad.values()),'to look at in',len(bad),'levels; not covered:',dict(skip))
