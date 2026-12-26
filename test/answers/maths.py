# python3 test/answers/maths.py <file.json> : solves the dumped puzzles again with separate code and compares (Engineering Mathematics)
import json, re, math, cmath, itertools, collections, sys
D=[x for x in json.load(open(sys.argv[1])) if x['room'].startswith('ma/') and 'k' in x]
bad=collections.Counter(); ok=collections.Counter(); shown=set()
# ---------- a small LaTeX calculator ----------
FN={'sin':cmath.sin,'cos':cmath.cos,'tan':cmath.tan,'log':cmath.log,'cot':lambda z:cmath.cos(z)/cmath.sin(z)}
INV={'sin':cmath.asin,'cos':cmath.acos,'tan':cmath.atan}
def toks(s):
    s=s.replace('\\left','').replace('\\right','').replace('\\,',' ').replace('\\;',' ').replace('\\ ',' ').replace('\\cdot','*').replace('−','-')
    return re.findall(r'\\[a-zA-Z]+|\d+\.\d+|\d+|[a-zA-Z]|[-+*/^(){}!,]',s)
class Pz:
    def __init__(s,t): s.t=t; s.i=0
    def pk(s): return s.t[s.i] if s.i<len(s.t) else None
    def nx(s): s.i+=1; return s.t[s.i-1]
    def expr(s):
        neg=False
        while s.pk() in('-','+'): neg^=(s.nx()=='-')
        a=s.term(); f=(lambda e,a=a:-a(e)) if neg else a
        while s.pk() in('-','+'):
            o=s.nx(); b=s.term(); f=(lambda e,f=f,b=b:f(e)+b(e)) if o=='+' else (lambda e,f=f,b=b:f(e)-b(e))
        return f
    def term(s):
        f=s.fac()
        while True:
            t=s.pk()
            if t in(None,')','}','+','-',','): return f
            if t=='*': s.nx(); b=s.fac(); f=(lambda e,f=f,b=b:f(e)*b(e)); continue
            if t=='/': s.nx(); b=s.fac(); f=(lambda e,f=f,b=b:f(e)/b(e)); continue
            b=s.fac(); f=(lambda e,f=f,b=b:f(e)*b(e))
    def grp(s):
        if s.pk()=='{': s.nx(); f=s.expr(); assert s.nx()=='}'; return f
        t=s.nx(); 
        if t=='-': g=s.grp(); return lambda e:-g(e)
        return s.atomt(t)
    def atomt(s,t):
        if re.match(r'\d',t): v=float(t); return lambda e:v
        if t=='\\pi': return lambda e:math.pi
        if t=='e' : return lambda e:e.get('e',math.e)
        if t=='i' : return lambda e:e.get('i',1j)
        n=t.strip('\\'); return lambda e:e[n]
    def fac(s):
        t=s.nx()
        if t=='-': f=s.fac(); return lambda e:-f(e)
        if t=='(' or t=='{': f=s.expr(); assert s.nx() in ')}'; base=f
        elif t=='\\frac': a=s.grp(); b=s.grp(); base=lambda e:a(e)/b(e)
        elif t=='\\sqrt': a=s.grp(); base=lambda e:cmath.sqrt(a(e))
        elif t[1:] in FN:
            n=t[1:]; p=None; f=FN[n]
            if s.pk()=='^': s.nx(); p=s.grp()
            # argument: bracket, frac, or a run of plain factors
            if s.pk() in('(','\\frac','\\sqrt'): a=s.fac0()
            else:
                a=s.fac()
                while s.pk() and re.match(r'^[a-z]$',s.pk()): b=s.fac(); a=(lambda e,a=a,b=b:a(e)*b(e))
            if p is not None and abs(p({})+1)<1e-9: g=INV[n]; return lambda e:g(a(e))
            if p is not None: return lambda e:f(a(e))**p(e)
            return lambda e:f(a(e))
        else: base=s.atomt(t)
        while s.pk() in('^','!'):
            if s.nx()=='!': b0=base; base=lambda e,b0=b0:math.gamma(b0(e).real+1); continue
            p=s.grp(); b0=base; base=lambda e,b0=b0,p=p:b0(e)**p(e)
        return base
    def fac0(s):
        t=s.nx()
        if t=='(': f=s.expr(); assert s.nx()==')'; return f
        s.i-=1; return s.fac()
def F(s): 
    p=Pz(toks(s)); f=p.expr(); assert p.pk() is None, ('left',s,p.t[p.i:]); return f
def val(s): return F(s.replace('$','').replace('%',''))({})
def V(s,**e): return F(s)(e)
def near(a,b,t=1e-6): return abs(a-b)<=t*max(1,abs(b))
def deriv(f,x0,n=1,r=0.4,N=64): # contour integral
    s=sum(f(x0+r*cmath.exp(2j*math.pi*k/N))*cmath.exp(-2j*math.pi*k*n/N) for k in range(N))/N
    return math.factorial(n)*s/r**n
def par(f,p,i,n=1): return deriv(lambda t:f([t if j==i else p[j] for j in range(len(p))]),p[i],n)
def mixed(f,p,i,j): return par(lambda q:par(f,q,j),p,i)
def poly3(s): g=F(s); return lambda p:g(dict(zip('xyz',p)))
# Gauss-Legendre
def gl(n):
    X=[]
    for i in range(1,n+1):
        x=math.cos(math.pi*(i-.25)/(n+.5))
        for _ in range(60):
            p0,p1=1,x
            for k in range(2,n+1): p0,p1=p1,((2*k-1)*x*p1-(k-1)*p0)/k
            dp=n*(x*p1-p0)/(x*x-1); x-=p1/dp
        X.append((x,2/((1-x*x)*dp*dp)))
    return X
G=gl(24)
def quad(f,a,b): return sum(w*f((b-a)/2*x+(a+b)/2) for x,w in G)*(b-a)/2
def mat(s):
    m=re.search(r'\\begin\{bmatrix\}(.*?)\\end\{bmatrix\}',s); return [[c.strip() for c in r.split('&')] for r in m.group(1).split('\\\\')]
def cm(M): return [[complex(val(c)) for c in r] for r in M]
def det(M):
    M=[list(map(complex,r)) for r in M]; n=len(M); d=1
    for c in range(n):
        p=max(range(c,n),key=lambda r:abs(M[r][c]))
        if abs(M[p][c])<1e-12: return 0
        if p!=c: M[c],M[p]=M[p],M[c]; d=-d
        d*=M[c][c]
        for r in range(c+1,n):
            f=M[r][c]/M[c][c]; M[r]=[a-f*b for a,b in zip(M[r],M[c])]
    return d
def rank(M):
    best=0
    for k in range(1,min(len(M),len(M[0]))+1):
        if any(abs(det([[M[i][j] for j in c] for i in r]))>1e-7 for r in itertools.combinations(range(len(M)),k) for c in itertools.combinations(range(len(M[0])),k)): best=k
    return best
def mv(A,v): return [sum(a*b for a,b in zip(r,v)) for r in A]
def mm(A,B): return [[sum(A[i][k]*B[k][j] for k in range(len(B))) for j in range(len(B[0]))] for i in range(len(A))]
def vec(s): return [int(x) for x in re.search(r'\(([-\d, ]+)\)',s).group(1).split(',')]
def comps(s): # a i + b j + c k -> list of 3 functions
    s=s.replace('\\hat{i}','I').replace('\\hat{j}','J').replace('\\hat{k}','K').replace('\\hat i','I').replace('\\hat j','J').replace('\\hat k','K')
    g=F(s.replace('I','(I)').replace('J','(J)').replace('K','(K)')); 
    def comp(n): return lambda p,k=0: g({**dict(zip('xyz',p)),'k':k,'I':n==0,'J':n==1,'K':n==2})
    return [comp(0),comp(1),comp(2)]
def opt(x,f,want,t=1e-6): # exactly the right option gives the wanted value
    r=[f(x['a'])]+[f(o) for o in x['x']]
    return near(r[0],want,t) and not any(near(q,want,t) for q in r[1:])
def field(q): return comps(re.search(r'\\vec F = (.*?)\$',q).group(1))
C={}
def chk(*ids):
    def d(f):
        for i in ids: C[i]=f
        return f
    return d
@chk('rank')
def _(x):
    M=mat(x['q'])
    if x['v']<3: return rank(cm(M))==int(x['a'])
    g=lambda k:rank([[complex(k) if c=='k' else complex(val(c)) for c in r] for r in M]); return g(x['a'])==2 and all(g(k)==3 for k in range(-12,13) if k!=x['a'])
@chk('freedom')
def _(x):
    if x['v']==1: m,n,r=map(int,re.search(r'(\d) \\times (\d)\$ matrix of rank (\d)',x['q']).groups()); return int(x['a'])==n-r
    n,r=map(int,re.search(r'(\d) vectors.*rank is (\d)',x['q']).groups()); return x['a']==((r<n)==('dependent' in x['q'].replace('independent','')))
@chk('consist')
def _(x):
    q=x['q']
    if x['v']==1:
        n,a,b=map(int,re.search(r'(\d) unknowns.*?= (\d)\$.*?= (\d)\$',q).groups()); return x['a']==('No solution' if a!=b else 'Exactly one solution' if a==n else 'Infinitely many solutions')
    E=[e.replace('\\;','') for e in re.findall(r'\$([^$]*z = [^$]*)\$',q)][:3]; L=lambda s,l,m:[[V(e.split('=')[0],x=a,y=b,z=c,lambda_=0,**{'lambda':l,'mu':m}).real for a,b,c in((1,0,0),(0,1,0),(0,0,1))]+[V(e.split('=')[1],**{'lambda':l,'mu':m}).real] for e in s]
    if x['v']==2:
        l,m=map(int,re.search(r'lambda = (-?\d+)\$ and \$\\mu = (-?\d+)',q).groups()); M=L(E,l,m); a=rank([r[:3] for r in M]); b=rank(M); return x['a']==('No solution' if a!=b else 'Exactly one solution' if a==3 else 'Infinitely many solutions')
    f=lambda l:rank([r[:3] for r in L(E,l,0)]); return f(x['a'])<3 and f(x['a']+1)==3
@chk('inverse')
def _(x):
    M=cm(mat(x['q']))
    if x['v']==1: I=lambda s:sum(abs(c-(i==j)) for i,r in enumerate(mm(M,cm(mat(s)))) for j,c in enumerate(r)); return I(x['a'])<1e-9 and all(I(o)>1e-9 for o in x['x'])
    if x['v']==2: return near(det(M),x['a'])
    i,j=map(int,re.search(r'row (\d), column (\d)',x['q']).groups()); dd=int(re.search(r'is (-?\d+)\. Which',x['q']).group(1)); 
    mi=[[M[r][c] for c in range(3) if c!=i-1] for r in range(3) if r!=j-1]; return near(det(M),dd) and near((-1)**(i+j)*det(mi)/dd,x['a'])
def nums(s): return [complex(val(t)) for t in s.replace('$','').replace('\\ ','').split(',')]
@chk('eigen')
def _(x):
    M=x['v']!=2 and cm(mat(x['q'])); ch=lambda l,M=M:det([[c-(l if i==j else 0) for j,c in enumerate(r)] for i,r in enumerate(M)]) if M else 0
    if x['v']==1: S=lambda s:all(abs(ch(l))<1e-7 for l in nums(s)) and len(set(nums(s)))==len(nums(s)); return S(x['a']) and not any(S(o) for o in x['x'])
    if x['v']==2:
        e=nums(re.search(r'eigenvalues \$(.*?)\$',x['q']).group(1)); f=re.search(r'Which has \$(.*?)\$',x['q']).group(1)
        if f=='A^{-1}': w=[1/a for a in e]
        elif f=='A^T' or f=='A^{T}': w=e
        else: g=F(f) ; w=[g({'A':a,'I':1}) for a in e]
        S=lambda s:sorted(round(z.real,6) for z in nums(s)); w=sorted(round(complex(z).real,6) for z in w); return S(x['a'])==w and all(S(o)!=w for o in x['x'])
    return abs(ch(x['a']))<1e-7 and near(sum(M[i][i] for i in range(3)),x['a']+sum(complex(val(t)) for t in re.search(r'are \$(.*?)\$ and \$(.*?)\$',x['q']).groups()))
@chk('eigenvec')
def _(x):
    M=cm(mat(x['q'])); l=re.search(r'lambda = (-?\d+)',x['q']); 
    def good(s):
        v=[c[0] for c in cm(mat(s))]; w=mv(M,v); k=int(l.group(1)) if l else next((b/a for a,b in zip(v,w) if a),0); return any(v) and all(abs(b-k*a)<1e-9 for a,b in zip(v,w))
    return good(x['a']) and not any(good(o) for o in x['x'])
@chk('cayley')
def _(x):
    if x['v']==1:
        M=cm(mat(x['q'])); f=lambda s:sum(abs(c) for r in ev(s,M) for c in r)
        def ev(s,M):
            g=F(s.replace('$','').split('=')[0]); a=g({'A':0,'I':1}); b=(g({'A':1,'I':1})-g({'A':-1,'I':1}))/2; M2=mm(M,M); return [[M2[i][j]+b*M[i][j]+(a if i==j else 0) for j in range(2)] for i in range(2)]
        return f(x['a'])<1e-9 and all(f(o)>1e-9 for o in x['x'])
    e=re.search(r'satisfies \$(.*?) = 0\$',x['q']).group(1); g=F(e); c=g({'A':0,'I':1}); b=(g({'A':1,'I':1})-g({'A':-1,'I':1}))/2; r=(-b+cmath.sqrt(b*b-4*c))/2
    if x['v']==2: return opt(x,lambda s:F(s.replace('$',''))({'A':r,'I':1}),1/r)
    r2=(-b-cmath.sqrt(b*b-4*c))/2; p=(r**3-r2**3)/(r-r2) if abs(r-r2)>1e-9 else 3*r*r; return near(p,x['a'],1e-5)
@chk('herm')
def _(x):
    M=cm(mat(x['q'])); 
    if x['v']==3: return near(sum(sum(abs(c)**2 for c in r) for r in M),x['a']) and all(near(M[i][j],M[j][i].conjugate()) for i in(0,1) for j in(0,1))
    f=re.search(r'\\frac\{1\}\{(.*?)\}\\begin',x['q']) or re.search(r'^\$(\\frac.*?)\\begin',x['q']); k=1/val(f.group(1)) if f and '\\frac' not in f.group(1) else val(f.group(1)) if f else 1; M=[[c*k for c in r] for r in M]; n=len(M); H=[[M[j][i].conjugate() for j in range(n)] for i in range(n)]; e=lambda A,B:all(abs(a-b)<1e-9 for r,s in zip(A,B) for a,b in zip(r,s))
    T=set(); e(M,H) and T.add('Hermitian'); e(M,[[-c for c in r] for r in H]) and T.add('Skew-Hermitian'); e(mm(M,H),[[float(i==j) for j in range(n)] for i in range(n)]) and T.add('Unitary'); return T==({x['a']} if x['a']!='None of these' else set())
@chk('cipher')
def _(x):
    if x['v']==1: return None
    K=[[int(c) for c in r] for r in mat(x['q'])]; e=lambda w:''.join(chr(65+sum(a*(ord(c)-65) for a,c in zip(r,w))%26) for r in K)
    w=re.search(r'\*\*([A-Z]{2,3})\*\*',x['q']).group(1); return (e(w)==x['a'] and x['a'] not in x['x']) if x['v']==2 else (e(x['a'])==w and all(e(o)!=w for o in x['x']))
@chk('nth')
def _(x):
    q=x['q']; y=F(re.search(r'y = (.*?)\$',q).group(1))
    if x['v']==1:
        def f(s):
            g=F(s.replace('$','')); return [g({'x':0.3,'n':n}) for n in(2,3,4)]
        w=[deriv(lambda t:y({'x':t}),0.3,n,r=.2) for n in(2,3,4)]; m=lambda s:all(near(a,b,1e-5) for a,b in zip(f(s),w)); return m(x['a']) and not any(m(o) for o in x['x'])
    if x['v']==2: n=int(re.search(r'y_\{?(\d+)\}?\(0\)',q).group(1)); return near(deriv(lambda t:y({'x':t}),0,n,r=.1),x['a'],1e-4)
    a,b=re.search(r'e\^\{?(-?\d*)x\}? \\\w+ (\d*)x',q).groups(); a=int(a+'1') if a in('','-') else int(a); b=int(b or 1); n=int(re.search(r'y_\{?(\d+)',q).group(1)); return opt(x,val,(a*a+b*b)**(n/2))
@chk('leib')
def _(x):
    q=x['q']; y=F(re.search(r'y = (.*?)\$',q).group(1)); f=lambda t:y({'x':t})
    if x['v']==1: return int(x['a'])==int(re.search(r'x\^?\{?(\d)?\}?',q.split('=')[1]).group(1) or 1)+1
    n=int(re.search(r'y_\{?(\d+)',q).group(1)); 
    if x['v']==3: return near(deriv(f,0,n,r=1),x['a'],1e-5)
    k=int(re.search(r'e\^\{(\d*)x\}',q).group(1) or 1); g=lambda t:deriv(f,t,n,r=.5)/cmath.exp(k*t); w=re.search(r'What is \$([ABC])',q).group(1); c=g(0); a=(g(1)+g(-1))/2-c; b=(g(1)-g(-1))/2; return opt(x,val,{'A':a,'B':b,'C':c}[w],1e-4)
@chk('zero')
def _(x):
    q=x['q']; y=F(re.search(r'y = (.*?)\$',q).group(1)); f=lambda t:y({'x':t,'m':.7,'a':.7}); n=int(re.findall(r'y_\{?(\d+)\}?\(0\)',q)[-1]); w=deriv(f,0,n,r=.5,N=256); w=0 if abs(w)<1e-6 else w
    if x['v']==1: r=float(re.search(r'\(0\) = (-?\d+)',q).group(1)); return x['a']==(near(w,r,1e-5))
    if x['v']==2:
        m=re.search(r'y_\{n\+2\}\(0\) = (.*?)y_\{?n\}?\(0\)',q).group(1).replace('\\,','').strip(); g=(lambda s:-1 if s=='-' else 1 if s=='' else F(s))(m)
        for k in range(1,5):
            c=g if isinstance(g,int) else g({'n':k}); 
            if not near(deriv(f,0,k+2,r=.5,N=256),c*deriv(f,0,k,r=.5,N=256),1e-4): return False
    return near(w,x['a'],1e-5)
@chk('curve')
def _(x):
    m=re.match(r'\$(.*?) = (.*?)\$',x['q']); l,r=F(m.group(1)),F(m.group(2)); f=lambda a,b:l({'x':a,'y':b,'a':1})-r({'x':a,'y':b,'a':1})
    if x['v']==1:
        P=[(.7,.4),(1.3,-.6),(-.5,.9),(1.1,1.7)]; s=lambda t:all(near(abs(f(*p)),abs(f(*t(*p))),1e-9) and (near(f(*p),f(*t(*p)),1e-9) or near(f(*p),-f(*t(*p)),1e-9)) for p in P)
        X,Y,O=s(lambda a,b:(a,-b)),s(lambda a,b:(-a,b)),s(lambda a,b:(-a,-b)); L=s(lambda a,b:(b,a)); w={(1,0,0):'The x-axis only',(0,1,0):'The y-axis only',(1,1,1):'Both axes',(0,0,1):'The origin only, not the axes',(0,0,0):'Neither axis nor origin'}[(X,Y,O)]; return x['a']==w or (x['a'],X,Y,O,L)
    if x['v']==2:
        if abs(f(0,0))>1e-12: return 'not pass' in x['a']
        # lowest-degree part: Q(m) = coefficient of t^2 in f(t, m t)
        q=lambda a,b:deriv(lambda t:f(a*t,b*t),0,2,r=.3)/2; A,B,CC=q(1,0),(q(1,1)-q(1,-1))/2,q(0,1); d=(B*B-4*A*CC).real; w='A cusp' if abs(d)<1e-6 else 'A node' if d>0 else 'An isolated'; return x['a'].startswith(w)
    k=float(re.search(r'x = (-?\d+)',x['a']).group(1)) if 'x' in x['a'] else None
    if k is None: return False
    c=lambda k:abs(deriv(lambda t:f(k,t),0,2,r=.5)); return c(k)<1e-6 and all(('x' not in o) or c(float(re.search(r'x = (-?\d+)',o).group(1)))>1e-6 for o in x['x'])
@chk('partial')
def _(x):
    q=x['q']; u=poly3(re.search(r'u = (.*?)\$',q).group(1)); pt=[.7123,-1.3371,0]
    if x['v']==1: i='xy'.index(re.search(r'partial u\}\{\\partial (\w)',q).group(1)); return opt(x,lambda s:poly3(s.replace('$',''))(pt),par(u,pt,i))
    if x['v']==2:
        d=re.search(r'partial\^2 u\}\{(.*?)\}\$',q).group(1); w=mixed(u,pt,0,1) if 'x' in d and 'y' in d else par(u,pt,'xy'.index(re.search(r'[xy]',d).group()),2); return opt(x,lambda s:poly3(s.replace('$',''))(pt),w)
    a=vec(q)+[0]; d=re.search(r'u_\{(\w+)\}',q).group(1); w=mixed(u,a,0,1) if set(d)=={'x','y'} else par(u,a,'xy'.index(d[0]),2); return near(w,x['a'])
@chk('euler','eulerd')
def _(x):
    q=x['q']; u=poly3(re.search(r'u = (.*?)\$',q).group(1)); p=next(p for p in([.41,.23,0],[.41,-.23,0],[.21,.13,0],[.31,-.2,0],[.51,.1,0]) if abs(u(p).imag)<1e-9); U=u(p)
    r=.03; P1=lambda i,p=p:deriv(lambda t:u([t if j==i else p[j] for j in range(3)]),p[i],1,r=r); P2=lambda i:deriv(lambda t:u([t if j==i else p[j] for j in range(3)]),p[i],2,r=r); M=deriv(lambda s:deriv(lambda t:u([s,t,0]),p[1],1,r=r),p[0],1,r=r)
    w=p[0]**2*P2(0)+2*p[0]*p[1]*M+p[1]**2*P2(1) if 'xx' in q else p[0]*P1(0)+p[1]*P1(1)
    if x['id']=='euler': return opt(x,val,w/U,1e-5)
    if x['v']<3: return opt(x,lambda s:F(s.replace('$',''))({'u':U}),w,1e-5)
    def f(s):
        m=re.match(r"\$(.*?)\$ with \$(\w) = (.*?)\$",s); g=lambda t:F(m.group(3))({'u':t}); G=g(U); d=deriv(g,U,1,r=.05); b=m.group(1).replace("g'",'H').replace('\\,',''); return F(b)({'g':G,'H':d,'u':U,m.group(2):G})
    return opt(x,f,w,1e-4)
@chk('total')
def _(x):
    q=x['q']
    if x['v']==1:
        m=re.search(r'u = (.*?)\$ with \$x = (.*?)\$ and \$y = (.*?)\$',q); u,X,Y=map(F,m.groups()); g=lambda t:u({'x':X({'t':t}),'y':Y({'t':t})}); return opt(x,lambda s:F(s.replace('$',''))({'t':1.3}),deriv(g,1.3))
    if x['v']==2:
        u=poly3(re.search(r'u = (.*?)\$',q).group(1)); a,b,c,d=map(int,re.search(r'x = (-?\d+)\$, \$y = (-?\d+)\$, \$\\dot x = (-?\d+)\$ and \$\\dot y = (-?\d+)',q).groups()); return near(c*par(u,[a,b,0],0)+d*par(u,[a,b,0],1),x['a'])
    m=re.search(r'given by \$(.*?) = (-?\d+)\$',q); u=poly3(m.group(1)); p=vec(q[m.end():])+[0]; return near(u(p),int(m.group(2))) and near(-par(u,p,0)/par(u,p,1),x['a'])
@chk('taylor')
def _(x):
    q=x['q']
    if x['v']==2: f=F(re.search(r'Write \$(.*?)\$',q).group(1)); a,n=re.search(r'coefficient of \$\(x - (\d+)\)\^?\{?(\d)?',q).groups(); n=int(n or 1); return near(deriv(lambda t:f({'x':t}),int(a),n)/math.factorial(n),x['a'])
    n=int(re.search(r'x\^\{?(\d)',q).group(1)); f=F(re.search(r'(?:series of|in) \$([^$]*?)\$\?',q).group(1)); w=deriv(lambda t:f({'x':t}),0,n,r=.15)/math.factorial(n); return opt(x,val,w,1e-5) if x['v']==1 else near(w,x['a'],1e-5)
@chk('taylor2')
def _(x):
    m=re.search(r'Expand \$(.*?)\$ about \$(.*?)\$.*coefficient of \$(.*?)\$',x['q']); f=poly3(m.group(1)); p=vec(m.group(2))+[0]; t=m.group(3); a='x' in t; b='y' in t; sq='^' in t; w=mixed(f,p,0,1) if a and b else par(f,p,0 if a else 1,2 if sq else 1)/(2 if sq else 1); return near(w,x['a'])
def kind(r,s,t): d=r*t-s*s; return 'does not' if abs(d)<1e-7 else 'saddle' if d<0 else 'minimum' if r>0 else 'maximum'
@chk('extrema')
def _(x):
    q=x['q']
    if x['v']==1: r,s,t=map(int,re.findall(r'= (-?\d+)\$',q)); return kind(r,s,t) in x['a']
    f=poly3(re.search(r'f = (.*?)\$',q).group(1)); K=lambda p:kind(par(f,p,0,2).real,mixed(f,p,0,1).real,par(f,p,1,2).real)
    if x['v']==2: return K([0,0,0]) in x['a']
    P=[vec(t[2].replace('−','-')) for t in x['txt'] if t[2].startswith('(')]; w='maximum' if 'maximum' in q else 'minimum' if 'minimum' in q else 'saddle'
    if not all(abs(par(f,p+[0],0))<1e-6 and abs(par(f,p+[0],1))<1e-6 for p in P): return 'not stationary'
    return sorted(x['a'])==[i for i,p in enumerate(P) if K(p+[0])==w]
@chk('lagrange')
def _(x):
    q=x['q']
    if x['v']==1:
        s=int(re.search(r'x \+ y = (\d+)',q).group(1)); k=re.search(r'value of \$(.*?)\$',q).group(1); f=F(k); g=lambda t:f({'x':t,'y':s-t}).real; T=[s*i/2000 for i in range(2001)]; w=(max if 'largest' in q else min)(map(g,T)); return opt(x,val,w,1e-6)
    if x['v']==2:
        s=int(re.search(r'z = (\d+)',q).group(1)); e=[1,1,1]; m=re.search(r'positive\. \$(.*?)\$',q).group(1).replace('\\,',' ')
        for i,c in enumerate('xyz'):
            k=re.search(c+r'(?:\^\{?(\d))?',m); e[i]=int(k.group(1) or 1) if k else 0
        w=re.search(r'What is \$(\w)\$',q).group(1); return near(s*e['xyz'.index(w)]/sum(e),x['a'])
    m=re.search(r'plane \$(.*?) = (-?\d+)\$',q); f=poly3(m.group(1)); n=[f([1,0,0]),f([0,1,0]),f([0,0,1])]; return near(int(m.group(2))**2/sum(abs(c)**2 for c in n),x['a'])
def fj(t):
    k=re.match(r'(-?)\\frac\{(\d+)\}\{(\d+)\}',t); return (-1 if k.group(1) else 1)*int(k.group(2))/int(k.group(3)) if k else float(t)
@chk('jacob')
def _(x):
    q=x['q']
    if x['v']==3:
        m=re.findall(r'\\frac\{\\partial\((\w), (\w)\)\}\{\\partial\((\w), (\w)\)\}\$? = \$?(-?\d+|-?\\frac\{\d+\}\{\d+\})',q); m=[t[:4]+(fj(t[4]),) for t in m]
        if len(m)==1 and 'What is $\\frac{\\partial(x, y)}{\\partial(u, v)}' in q: return opt(x,val,1/m[0][4])
        if len(m)==2: return opt(x,val,m[0][4]*m[1][4])
        print('?',q); return None
    m=re.search(r'u = (.*?)\$(?:,| and) \$v = (.*?)\$',q); u,v=poly3(m.group(1)),poly3(m.group(2)); p=(vec(q.split('at $')[-1])+[0]) if x['v']==2 else [.3,.4,0]; w=par(u,p,0)*par(v,p,1)-par(u,p,1)*par(v,p,0); return opt(x,val,w) if x['v']==1 else near(w,x['a'])
@chk('depend')
def _(x):
    q=x['q']
    J=lambda u,v,p:par(u,p,0)*par(v,p,1)-par(u,p,1)*par(v,p,0)
    if x['v']==1 or 'judge'==x['k']:
        m=re.search(r'u = (.*?)\$ and \$v = (.*?)\$',q); u,v=poly3(m.group(1)),poly3(m.group(2)); z=all(abs(J(u,v,p))<1e-6 for p in([.3,.4,0],[1.2,-.7,0],[-.6,.9,0])); return x['a']==(z==('**dependent**' in q))
    if x['v']==2:
        E=re.findall(r'\$([uvw]) = (.*?)\$',q); f={a:poly3(b) for a,b in E}; e=[{k:g(p) for k,g in f.items()} for p in([.3,.4,.8],[1.2,-.7,.5])]; t=lambda s:all(near(F(s.replace('$','').split('=')[0])(z),F(s.replace('$','').split('=')[1])(z),1e-9) for z in e); return t(x['a']) and not any(t(o) for o in x['x'])
    m=re.search(r'u = (.*?)\$ and \$v = (.*?)\$',q); u=poly3(m.group(1)); g=F(m.group(2)); v=lambda p:g({'x':p[0],'y':p[1],'k':x['a']}); return all(abs(J(u,v,p))<1e-6 for p in([.3,.4,0],[1.2,-.7,0]))
@chk('errors')
def _(x):
    q=x['q']
    if x['v']==3: m=re.search(r'\$(.*?) \\approx',q).group(1); return abs(val(m)-x['a'])<.004
    e={c:int(p) for p,c in re.findall(r'(\d+)% in \$(\w)\$',q)}; b=re.search(r'u = (.*?)\$',q).group(1); f=F(b); p={c:1.1 for c in e}; w=0
    for c in e: h=1e-6; w+=abs((cmath.log(f({**p,c:1.1*(1+h)}))-cmath.log(f({**p,c:1.1*(1-h)})))/(2*h)).real*e[c]
    return opt(x,val,round(w,4),1e-4)
def limits(q): return re.findall(r'\\int_\{?([^{}^ ]*(?:\^\d)?|[^{}]*)\}?\^(\{[^{}]*\}|\S) ?',q)
def iterated(q): # \int_a^b \int_c^d f dy dx
    s=re.sub(r'\s+',' ',q.replace('$','').replace('\\,',' ')); m=re.match(r'((?:\\int_(?:\{[^{}]*\}|\S)\^(?:\{[^{}]*\}|\\?\w+) ?)+)(.*?)((?: ?d[xyz])+) ?=',s)
    L=re.findall(r'\\int_(\{[^{}]*\}|\S)\^(\{[^{}]*\}|\\?\w+)',m.group(1)); vs=re.findall(r'd([xyz])',m.group(3))[::-1]; f=F(m.group(2)) if m.group(2).strip() else (lambda e:1); un=lambda t:F(t.strip('{}')); L=[(un(a),un(b)) for a,b in L]
    def go(i,e):
        if i==len(L): return f(e)
        return quad(lambda t:go(i+1,{**e,vs[i]:t}),L[i][0](e).real if isinstance(L[i][0](e),complex) else L[i][0](e),L[i][1](e).real if isinstance(L[i][1](e),complex) else L[i][1](e))
    return go(0,{})
G=gl(10)
@chk('double','triple')
def _(x):
    if x['id']=='triple' and x['v']==3: a=list(map(int,re.findall(r'\\frac\{[xyz]\}\{(\d+)\}',x['q']))); a+=[1]*(3-len(a)); return near(a[0]*a[1]*a[2]/6,x['a'])
    return near(iterated(x['q']),x['a'],1e-7)
@chk('order')
def _(x):
    f=lambda a,b:a*a+3*b+a*b*b+1
    def I(s):
        m=re.search(r'\\int_\{(.*?)\}\^\{((?:[^{}]|\{[^{}]*\})*)\} \\int_\{((?:[^{}]|\{[^{}]*\})*)\}\^\{((?:[^{}]|\{[^{}]*\})*)\} f\\, d(\w)\\, d(\w)',s); a,b,c,d=(F(t) for t in m.groups()[:4]); inn,out=m.group(5),m.group(6)
        try: A,B=a({}),b({})
        except KeyError: return 1e9
        R=lambda z:complex(z).real
        N=400; T=0; 
        for i in range(N):
            o=R(A)+(R(B)-R(A))*(i+.5)/N; lo,hi=R(c({out:o})),R(d({out:o})); T+=quad(lambda t:f(*((o,t) if out=='x' else (t,o))),lo,hi)
        return T*(R(B)-R(A))/N
    x={**x,**{k:x[k].replace('\\infty','3') for k in('q','a')},'x':[o.replace('\\infty','3') for o in x['x']]}; return opt(x,I,I(x['q']),2e-3)
@chk('polar')
def _(x):
    if x['v']==1: return None
    q=x['q']; R=math.sqrt(int(re.search(r'\\le (\d+)',q).group(1))); part={'whole':1,'quarter':.25,'half':.5}[re.search(r'whole|quarter|half',q).group()]; b=re.search(r'\\iint (.*?)\\,dx',q).group(1).strip(); f=F(b) if b else (lambda e:1); w=2*math.pi*part*quad(lambda r:f({'x':r,'y':0})*r,0,R); return opt(x,val,w)
@chk('gamma')
def _(x):
    q=x['q']; 
    if 'int' in q: m=re.search(r'\\int_0\^\\infty (.*?)\\, dx',q); f=F(m.group(1)); k=300; return near(sum(quad(lambda t:f({'x':t}),i*.5,i*.5+.5) for i in range(200)),x['a'],1e-6)
    a=re.search(r'Gamma\((.*?)\)\$',q).group(1); w=math.gamma(val(a).real if isinstance(val(a),complex) else val(a)); return opt(x,val,w) if x['k']=='pick' else near(w,x['a'])
@chk('beta')
def _(x):
    q=x['q']
    if x['v']==1: a,b=map(int,re.search(r'B\((\d+), (\d+)\)',q).groups()); return near(math.gamma(a)*math.gamma(b)/math.gamma(a+b),x['a'])
    if x['v']==2: f=F(re.search(r'\\int_0\^1 (.*?)\\, dx',q).group(1)); return near(quad(lambda t:f({'x':t}),0,1),x['a'],1e-7)
    f=F(re.search(r'\\int_0\^\{\\pi/2\} (.*?)\\, dx',q).group(1).replace('\\,',' ')); return opt(x,val,quad(lambda t:f({'x':t}),0,math.pi/4)+quad(lambda t:f({'x':t}),math.pi/4,math.pi/2),1e-6)
@chk('dirich')
def _(x):
    q=x['q']; three='iiint' in q; f=F(re.search(r'\\i+nt (.*?)\\, ?dx',q).group(1).strip() or '1'); s=int(re.search(r'\\le (\d+)',q).group(1))
    w=quad(lambda a:quad(lambda b:quad(lambda c:f({'x':a,'y':b,'z':c}),0,s-a-b) if three else f({'x':a,'y':b}),0,s-a),0,s); return near(w,x['a'],1e-7)
@chk('areas')
def _(x):
    q=x['q']
    if x['v']==1:
        m=re.search(r'\$y = (.*?)\$ and \$y = (.*?)\$',q); f,g=F(m.group(1)),F(m.group(2)); h=lambda t:(g({'x':t})-f({'x':t})); b=next(k/2 for k in range(1,40) if abs(h(k/2))<1e-9); return near(abs(quad(h,0,b)),x['a'])
    if x['v']==2: a,b=map(int,re.search(r'y\^2 = (\d+)x\$ and \$x\^2 = (\d+)y',q).groups()); X=(a*b*b)**(1/3); return near(quad(lambda t:2*t*math.sqrt(a)*t,0,math.sqrt(X))-X**3/(3*b),x['a'],1e-6)
    if 'ellipse' in q: m=re.search(r'\{x\^2\}\{(.*?)a\^2\}.*\{y\^2\}\{(.*?)a\^2\}',q); w=math.pi*math.sqrt(int(m.group(1) or 1)*int(m.group(2) or 1)); return opt(x,lambda s:F(s.replace('$',''))({'a':1}),w)
    m=re.search(r'r = (.*?)\$|r\^2 = (.*?)\$',q); r=F((m.group(1) or m.group(2)).replace('\\theta',' t ')) ; sq=m.group(2) is not None; T=[]
    n=4000; w=0
    for i in range(n):
        t=2*math.pi*(i+.5)/n; v=r({'a':1,'t':t}).real; w+=(max(v,0) if sq else (v*v if v>0 else 0))/2*2*math.pi/n
    return opt(x,lambda s:F(s.replace('$',''))({'a':1}),w,1e-3)
def gradat(f,p): return [par(f,p,i) for i in range(3)]
@chk('gradient','along')
def _(x):
    q=x['q']; m=re.search(r'\\varphi = (.*?)\$',q).group(1)
    if x['id']=='along':
        u=[c([0,0,0]) for c in comps(re.search(r'along \$(.*?)\$',q).group(1))]; L=math.sqrt(sum(abs(c)**2 for c in u)); g=[c([0,0,0]) for c in comps(m)] if x['v']==1 else gradat(poly3(m),vec(q.split('at $')[1])); w=sum(a*b for a,b in zip(g,u))/L; return opt(x,val,w) if x['v']==1 else near(w,x['a'])
    g=gradat(poly3(m),vec(q.split('at $')[1]))
    if x['v']==3: return near(math.sqrt(sum(abs(c)**2 for c in g)),x['a'])
    f=lambda s:[c([0,0,0]) for c in comps(s.replace('$',''))]; e=lambda s:all(near(a,b) for a,b in zip(f(s),g)); return e(x['a']) and not any(e(o) for o in x['x'])
@chk('divg')
def _(x):
    q=x['q']
    if x['v']==3:
        n=int(re.search(r'r\^\{(-?\d+)\}',q).group(1)); p=[.6,.9,.5]; R=lambda p:cmath.sqrt(sum(c*c for c in p)); w=sum(deriv(lambda t,i=i:(lambda z:R(z)**n*z[i])([t if j==i else p[j] for j in range(3)]),p[i],1,r=.1) for i in range(3))/R(p)**n; return opt(x,val,w)
    f=field(q); 
    if x['v']==2: return abs(sum(par(lambda p,c=c:c(p,x['a']),[.3,.4,.5],i) for i,c in enumerate(f)))<1e-6
    p=vec(q.split('at $')[1]); return near(sum(par(c,p,i) for i,c in enumerate(f)),x['a'])
def curl(f,p,k=0): d=lambda a,i:par(lambda z:f[a](z,k),p,i); return [d(2,1)-d(1,2),d(0,2)-d(2,0),d(1,0)-d(0,1)]
@chk('curl')
def _(x):
    f=field(x['q'])
    if x['v']==3: return all(abs(c)<1e-6 for c in curl(f,[.3,.4,.5],x['a']))
    g=curl(f,vec(x['q'].split('at $')[1])); h=lambda s:[c([0,0,0]) for c in comps(s.replace('$',''))]; e=lambda s:all(near(a,b) for a,b in zip(h(s),g)); return e(x['a']) and not any(e(o) for o in x['x'])
@chk('potent')
def _(x):
    q=x['q']
    if x['v']==2: f=poly3(re.search(r'varphi = (.*?)\$',q).group(1)); return near(f(vec(q.split('origin')[1])),x['a'])
    f=field(q); P=[.3,.7,-.4]
    if x['v']==1: e=lambda s:all(near(a,c(P)) for a,c in zip(gradat(poly3(s.replace('$','')),P),f)); return e(x['a']) and not any(e(o) for o in x['x'])
    m=re.search(r'from \$(.*?)\$ to \$(.*?)\$',q); A,B=vec(m.group(1)),vec(m.group(2)); L=lambda t:[a+(b-a)*t for a,b in zip(A,B)]; return all(abs(c)<1e-6 for c in curl(f,P)) and near(quad(lambda t:sum(c(L(t))*(b-a) for c,a,b in zip(f,A,B)),0,1),x['a'])
@chk('line')
def _(x):
    f=field(x['q']); n=x['v']; return near(quad(lambda t:sum(f[i]([t,t*t,t**3 if n==3 else 0])*(i+1)*t**i for i in range(n)),0,1),x['a'],1e-7)
def box(q): return [int(b) for b in re.findall(r'[xyz] \\le (\d)',q)]
@chk('flux')
def _(x):
    q=x['q']; b=box(q)
    if 'iiint' in q: f=F(re.search(r'\\iiint (.*?)\\,dV',q).group(1)); return near(quad(lambda a:quad(lambda c:quad(lambda d:f({'x':a,'y':c,'z':d}),0,b[2]),0,b[1]),0,b[0]),x['a'],1e-7)
    f=field(q); fs=[(a,int(v)) for a,v in re.findall(r'\$([xyz]) = (\d)\$',q)]; w=0
    for a,v in fs:
        i='xyz'.index(a); j,k=[t for t in range(3) if t!=i]
        def g(s,t): p=[0,0,0]; p[i]=v; p[j]=s; p[k]=t; return f[i](p)
        w+=(1 if v else -1)*quad(lambda s:quad(lambda t:g(s,t),0,b[k]),0,b[j])
    return near(w,x['a'],1e-7)
@chk('green')
def _(x):
    q=x['q']; m=re.search(r'\\oint (.*?)\\,dx \+ (.*?)\\,dy',q); M,N=F(m.group(1)),F(m.group(2)); f=lambda a,b:(M({'x':a,'y':b}),N({'x':a,'y':b}))
    if 'circle' in q: R=math.sqrt(int(re.search(r'y\^2 = (\d+)',q).group(1))); n=400; w=sum((lambda t:(lambda a,b:-a*R*math.sin(t)+b*R*math.cos(t))(*f(R*math.cos(t),R*math.sin(t))))(2*math.pi*i/n) for i in range(n))*2*math.pi/n; return opt(x,val,w,1e-6)
    P=[(0,0),(4,0),(0,3)] if 'triangle' in q else None
    if not P:
        if 'x, y \\le' in q: s=int(re.search(r'x, y \\le (\d)',q).group(1)); a=b=s
        else: a,b=box(q)
        P=[(0,0),(a,0),(a,b),(0,b)]
    w=0
    for (a,b),(c,d) in zip(P,P[1:]+P[:1]): w+=quad(lambda t:(lambda u,v:u*(c-a)+v*(d-b))(*f(a+(c-a)*t,b+(d-b)*t)),0,1)
    return near(w,x['a'],1e-7)
@chk('gauss')
def _(x):
    q=x['q']; f=field(q)
    if x['v']==3 or 'box' in q or 'cube' in q:
        b=[int(re.search(r'side (\d)',q).group(1))]*3 if 'cube' in q else box(q); w=0
        for i in range(3):
            j,k=[t for t in range(3) if t!=i]
            for v,s in((b[i],1),(0,-1)):
                def g(S,T): p=[0,0,0]; p[i]=v; p[j]=S; p[k]=T; return f[i](p)
                w+=s*quad(lambda S:quad(lambda T:g(S,T),0,b[k]),0,b[j])
        return near(w,x['a'],1e-7) if x['k']=='num' else opt(x,val,w)
    if 'cylinder' in q: return None
    R=math.sqrt(int(re.search(r'z\^2 = (\d+)',q).group(1))); w=0; n=60
    for i in range(n):
        t=2*math.pi*(i+.5)/n; w+=quad(lambda c:(lambda s:(lambda p:sum(f[k](p)*p[k] for k in range(3))/R)([R*s*math.cos(t),R*s*math.sin(t),R*c]))(math.sqrt(1-c*c)),-1,1)*R*R*2*math.pi/n
    return opt(x,val,w,1e-5)
@chk('stokes')
def _(x):
    q=x['q']; f=field(q)
    if 'x^2 + y^2' not in q: return None
    R=math.sqrt(int(re.search(r'\^2 = (\d+)',q).group(1))); z=re.search(r'z = (-?\d+)\$',q); z=int(z.group(1)) if z else 0; n=400
    w=sum((lambda t:(lambda p:-f[0](p)*R*math.sin(t)+f[1](p)*R*math.cos(t))([R*math.cos(t),R*math.sin(t),z]))(2*math.pi*i/n) for i in range(n))*2*math.pi/n; return opt(x,val,w,1e-6) if x['k']=='pick' else near(w,x['a'])
skip=collections.Counter()
for x in D:
    k=f"{x['id']} {x['v']}"; c=C.get(x['id'])
    if not c: skip[k]+=1; continue
    try: r=c(x)
    except Exception as e: r='ERR '+type(e).__name__+' '+str(e)[:120]
    if r is None: skip[k]+=1
    elif r is True: ok[k]+=1
    else:
        bad[k]+=1
        if bad[k]<=2: print('BAD',k,r,'|',x['q'][:260],'| A',x['a'],'| X',x.get('x'))
print({k:v for k,v in bad.items()}); print('checked',sum(ok.values()),'right,',sum(bad.values()),'wrong in',len(bad),'levels; not covered:',dict(skip))
