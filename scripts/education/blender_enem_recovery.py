import bpy, math, random, os, sys, gzip, shutil
from mathutils import Vector
from math import sin,cos,pi
OUT=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'public/lessons'
os.makedirs(OUT,exist_ok=True)
random.seed(12)

def clear():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    for m in list(bpy.data.materials):
        if m.users==0:bpy.data.materials.remove(m)

def mat(name, rgb, rough=.5, metal=0):
    m=bpy.data.materials.new(name); m.diffuse_color=(*rgb,1);m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal
    return m

def mesh(name,vs,fs,m):
    me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.update();o=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(o);o.data.materials.append(m);return o

def uv(name,loc,scale,m,rot=None,seg=16,rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings,location=loc);o=bpy.context.object;o.name=name;o.scale=scale
    if rot:o.rotation_euler=rot
    o.data.materials.append(m)
    for p in o.data.polygons:p.use_smooth=True
    return o

def rod(name,a,b,r,m,verts=12):
    a,b=Vector(a),Vector(b);d=b-a;bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=d.length,location=(a+b)/2);o=bpy.context.object;o.name=name;o.rotation_euler=d.to_track_quat('Z','Y').to_euler();o.data.materials.append(m)
    for p in o.data.polygons:p.use_smooth=True
    return o

def tube(name,pts,r,m):
    c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=8;c.bevel_depth=r;c.bevel_resolution=2;s=c.splines.new('POLY');s.points.add(len(pts)-1)
    for p,v in zip(s.points,pts):p.co=(*v,1)
    o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);o.data.materials.append(m);return o

def cube(name,loc,scale,m,bevel=.05):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
    if bevel:mod=o.modifiers.new('Rounded edges','BEVEL');mod.width=bevel;mod.segments=3;o.modifiers.new('Normals','WEIGHTED_NORMAL')
    return o

def export(name):
    # Apply curves and modifiers; join static objects of equal material to reduce draw calls.
    groups={}
    for o in list(bpy.context.scene.objects):
        if o.type not in {'CURVE','MESH'}:continue
        bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
        if o.type=='CURVE' or len(o.modifiers):bpy.ops.object.convert(target='MESH');o=bpy.context.object
        if o.name.startswith(('SEED_FOCUS','ALLELE_A','ALLELE_B','CHEM_FOCUS','CHEM_ATOM','CHEM_BOND')):continue
        if len(o.data.materials)==1:groups.setdefault(o.data.materials[0].name,[]).append(o)
    for n,objs in groups.items():
        if len(objs)<2:continue
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs:o.select_set(True)
        bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.join();bpy.context.object.name=n
    f=os.path.join(OUT,name+'.glb');bpy.ops.export_scene.gltf(filepath=f,export_format='GLB',export_animations=False,export_yup=True)
    with open(f,'rb') as x,gzip.GzipFile(f+'.gz','wb',mtime=0) as y:shutil.copyfileobj(x,y)
    print('ASSET',name,os.path.getsize(f+'.gz'),flush=True)

def leaf(base,tip,width,m,vein):
    b,t=Vector(base),Vector(tip);d=t-b;side=Vector((-d.y,d.x,.11)).normalized();vs=[]
    for i in range(11):
        f=i/10;center=b+d*f;w=width*(max(0,sin(pi*f))**.75)
        for j in [-1,0,1]:vs.append(center+side*w*j+Vector((0,0,.08*sin(pi*f)*(1-abs(j)))))
    fs=[]
    for i in range(10):
        for j in range(2):a=i*3+j;fs.append((a,a+1,a+4,a+3))
    o=mesh('Leaflet',vs,fs,m);o.modifiers.new('Leaf thickness','SOLIDIFY').thickness=.01
    tube('Midrib',[vs[i*3+1] for i in range(11)],.009,vein)
    for k in [3,5,7]:
        for j in [0,2]:tube('Side vein',[vs[k*3+1],vs[min(k+2,10)*3+j]],.004,vein)

def plantation():
    clear();soil=mat('Terra úmida',(.11,.055,.025),.94);edge=mat('Borda de solo',(.19,.095,.045),.86);leafs=[mat('Folha '+str(i),c,.47) for i,c in enumerate([(.12,.34,.065),(.19,.43,.10),(.09,.26,.05)])];vein=mat('Nervura',(.37,.57,.17),.65);stem=mat('Caule',(.22,.39,.075));pod=mat('Vagem',(.27,.56,.10),.38);wood=mat('Madeira',(.37,.24,.13),.9);flower=mat('Flor de ervilha',(.74,.60,.86),.6);petal=mat('Pétala clara',(.91,.81,.89));
    cube('Solo em corte',(0,0,-.17),(5.8,3.5,.34),soil,.12)
    for row in [-1,0,1]:
        uv('Camalhão',(0,row,0),(2.62,.39,.18),edge,seg=24,rings=10)
        for x in [-1.9,-.63,.63,1.9]:
            h=random.uniform(1.15,1.72);k=random.uniform(-.17,.17);tube('Caule',[(x,row,.12),(x+k,row+.05,h*.55),(x+k+.08,row,h)],.028,stem)
            for z in [.35,.57,.83,1.04]:
                z*=h/1.4
                for s in [-1,1]:
                    base=(x+k*.5,row,z);tip=(x+k*.5+s*random.uniform(.28,.44),row+random.uniform(-.16,.15),z+.15);leaf(base,tip,.12,random.choice(leafs),vein)
            for n in range(2):
                z=h*(.47+.20*n);o=uv('Vagem pendente',(x+.21*(-1)**n,row+.04,z),(.095,.075,.29),pod,rot=(0,(-1)**n*.55,0),seg=18,rings=12)
                tube('Nervura da vagem',[(x+.2,row+.11,z-.2),(x+.28,row+.11,z),(x+.34,row+.08,z+.2)],.008,vein)
            for a in range(5):
                th=2*pi*a/5;uv('Flor',(x+k+.08+.105*cos(th),row+.105*sin(th),h),(.12,.09,.052),flower if a%2 else petal,rot=(.3,0,th),seg=12,rings=8)
            tube('Gavinha',[(x+k+.1+.08*cos(i*.45),row+.08*sin(i*.45),h+i*.012) for i in range(23)],.012,stem)
    for x in [-2.68,2.68]:
        for y in [-1.35,1.35]:rod('Tutor',(x,y,0),(x,y,2.05),.04,wood)
    for y in [-1.35,1.35]:
        for z in [.65,1.3,1.95]:rod('Travessa',(-2.68,y,z),(2.68,y,z),.016,wood)
    for i in range(75):
        x=random.uniform(-2.7,2.7);y=random.uniform(-1.56,1.56);uv('Pedrisco',(x,y,.03),(random.uniform(.025,.065),.04,.025),edge,seg=8,rings=5)
    export('enem-genetics-field-rebuilt')

def pod_scene():
    clear();skin=mat('Casca da vagem',(.12,.39,.045),.41);inside=mat('Interior da vagem',(.40,.65,.19),.57);vein=mat('Sutura',(.66,.78,.35));seed=mat('Cotilédone',(.68,.56,.13),.4);focus=mat('Semente selecionada',(.62,.79,.22),.35);dark=mat('Fundo de bancada',(.11,.20,.15));
    # Two shell surfaces, one folded open. Taper geometry toward tips.
    for upper in [False,True]:
        vs=[];fs=[];nx=36;nt=16
        for i in range(nx+1):
            s=i/nx;x=-2.55+5.1*s;a=max(.035,sin(pi*s)**.58);z=.17*cos(2*pi*s)
            for j in range(nt+1):
                th=pi*j/nt;y=.54*a*cos(th);zz=z-.34*a*sin(th)
                if upper:y=-.48*a-.48*a*sin(th);zz=z+.42*a*sin(th)+.35*a
                vs.append((x,y,zz))
        for i in range(nx):
            for j in range(nt):k=i*(nt+1)+j;fs.append((k,k+1,k+nt+2,k+nt+1))
        o=mesh('Vagem aberta',vs,fs,inside if upper else skin);o.modifiers.new('Espessura','SOLIDIFY').thickness=.045
        for p in o.data.polygons:p.use_smooth=True
    for side in [-1,1]:tube('Sutura',[( -2.55+5.1*i/36,side*.54*sin(pi*i/36)**.58,.17*cos(2*pi*i/36)) for i in range(37)],.025,vein)
    for i in range(5):
        x=(i-2)*.78;z=.16+.12*cos(x);uv('SEED_FOCUS' if i==2 else 'Ervilha',(x,0,z),(.37,.36,.36),focus if i==2 else seed,seg=32,rings=20)
        uv('Hilo',(x,-.34,z+.02),(.11,.025,.035),inside,seg=12,rings=8)
    tube('Pedúnculo',[(-2.55,0,.17),(-2.75,.13,.21),(-2.92,.18,.39)],.065,skin)
    export('enem-genetics-pod-rebuilt')

def cell():
    clear();wall=mat('Parede celular',(.32,.58,.17),.7);mem=mat('Membrana',(.61,.79,.32));cyto=mat('Citosol',(.29,.43,.20),.58);nuc=mat('Núcleo',(.45,.26,.52),.43);nucl=mat('Nucléolo',(.73,.40,.56));store=mat('Reserva de amido',(.76,.64,.35));mito=mat('Mitocôndria',(.66,.24,.16));crest=mat('Cristas',(.93,.54,.28));dna=mat('Cromatina',(.58,.72,.91));
    # Half ellipsoid cutaway, open front; outer and inner surfaces.
    def shell(name,scale,m,offset=(0,0,0)):
        vs=[];fs=[];n=44;k=18
        for i in range(k+1):
            t=pi/2*i/k
            for j in range(n+1):
                a=2*pi*j/n;vs.append((offset[0]+scale[0]*sin(t)*cos(a),offset[1]+scale[1]*sin(t)*sin(a),offset[2]-scale[2]*cos(t)))
        for i in range(k):
            for j in range(n):u=i*(n+1)+j;fs.append((u,u+1,u+n+2,u+n+1))
        o=mesh(name,vs,fs,m);o.modifiers.new('Lamela','SOLIDIFY').thickness=.045
        for p in o.data.polygons:p.use_smooth=True
    shell('Parede celular',(2.42,1.78,1.03),wall);shell('Membrana plasmática',(2.30,1.66,.91),mem);shell('Citosol',(2.19,1.54,.78),cyto)
    shell('Envelope nuclear',(.79,.66,.57),nuc,(.48,.22,.28));uv('Nucléolo',(.48,.22,.12),(.22,.20,.18),nucl,seg=24,rings=16)
    for i in range(3):
        x=.16+i*.29;tube('Cromatina',[(x+.16*cos(t*.57),.08+.18*sin(t*.63),.25+.03*t) for t in range(13)],.026,dna)
    for x,y in [(-1.3,.65),(-1.48,-.34),(-.78,-.93),(.48,-.97),(1.45,.62),(1.53,-.45)]:uv('Amiloplasto',(x,y,.04),(.32,.22,.16),store,rot=(0,0,random.uniform(-1,1)),seg=20,rings=12)
    for x,y in [(-.61,.86),(1.37,-.02)]:
        uv('Mitocôndria',(x,y,.12),(.35,.16,.12),mito,seg=24,rings=14)
        tube('Cristas',[(x-.26+i*.52/18,y+.08*sin(i*1.2),.22) for i in range(19)],.024,crest)
    export('enem-genetics-cell-rebuilt')

def alleles():
    clear();dna=mat('Fosfodiéster',(.43,.34,.72),.34);base=[mat('Base '+str(i),c,.45) for i,c in enumerate([(.18,.64,.60),(.72,.42,.18),(.30,.49,.76),(.66,.29,.49)])];a=mat('Alelo em destaque',(.87,.63,.19),.36);b=mat('Alelo em destaque B',(.34,.71,.25),.36);chrom=mat('Cromossomo homólogo',(.21,.37,.37));
    for side,x in enumerate([-1.06,1.06]):
        for strand in range(2):tube('Cadeia DNA',[(x+.35*cos(i*.18+strand*pi),0+.35*sin(i*.18+strand*pi),(i-43)*.045) for i in range(87)],.038,dna)
        for i in range(0,87,3):
            th=i*.18;z=(i-43)*.045;m=(a if side==0 else b) if 30<=i<=54 else base[i%4]
            o=rod(('ALLELE_A' if side==0 else 'ALLELE_B') if 30<=i<=54 else 'Pares de bases',(x+.33*cos(th),.33*sin(th),z),(x-.33*cos(th),-.33*sin(th),z),.032,m)
        # corresponding locus bracket behind DNA, not a chromosome shape implying whole DNA
        tube('Marcador de locus',[(x-.53,0,-.57),(x-.65,0,-.57),(x-.65,0,.57),(x-.53,0,.57)],.025,a if side==0 else b)
    export('enem-genetics-alleles-rebuilt')

CHEM_ONLY='--chem-only' in sys.argv
if not CHEM_ONLY:
    for f in [plantation,pod_scene,cell,alleles]:f()

# Small-molecule geometries are idealized VSEPR sketches, not calculated conformers.
# Each tuple: atom type, position; bonds use 1 or 2, aromatic ring alternating schematic double bonds.
C='C';O='O'
specs={
'ethanol': ([(C,(-1.15,0,0)),(C,(-.02,.43,0)),(O,(.99,-.26,0))],[(0,1,1),(1,2,1)],[2]),
'phenol': ([(C,(cos(i*pi/3),sin(i*pi/3),0)) for i in range(6)]+[(O,(1.92,0,0))],[(i,(i+1)%6,2 if i%2==0 else 1) for i in range(6)]+[(0,6,1)],[0,6]),
'propanal': ([(C,(-1.28,0,0)),(C,(-.15,.55,0)),(C,(.99,-.10,0)),(O,(1.02,-1.18,0))],[(0,1,1),(1,2,1),(2,3,2)],[2,3]),
'propanone': ([(C,(-1.18,-.58,0)),(C,(0,0,0)),(C,(1.18,-.58,0)),(O,(0,1.12,0))],[(0,1,1),(1,2,1),(1,3,2)],[1,3]),
'propanoic': ([(C,(-1.55,-.55,0)),(C,(-.45,.14,0)),(C,(.72,-.48,0)),(O,(.80,-1.48,0)),(O,(1.77,.12,0))],[(0,1,1),(1,2,1),(2,3,2),(2,4,1)],[2,3,4]),
'methylacetate': ([(C,(-1.65,-.47,0)),(C,(-.5,.12,0)),(O,(-.49,1.19,0)),(O,(.56,-.50,0)),(C,(1.65,.08,0))],[(0,1,1),(1,2,2),(1,3,1),(3,4,1)],[1,2,3])}

def molecule(key,side,materials):
    atoms,bonds,focus=specs[key];atoms=list(atoms);bonds=list(bonds)
    for i,(typ,xyz) in enumerate(list(atoms)):
        p=Vector(xyz);neighbors=[];val=0
        for a,b,n in bonds:
            if a==i or b==i:other=b if a==i else a;neighbors.append((Vector(atoms[other][1])-p).normalized());val+=n
        count=(4 if typ==C else 2)-val
        sp2=any(n==2 and i in (a,b) for a,b,n in bonds) or (key=='phenol' and i==6)
        target=-.5 if sp2 else -.333
        candidates=[Vector((cos(t*pi/90),sin(t*pi/90),0)) for t in range(180)] if sp2 else [Vector((sqrtz*cos(t*2.399963),sqrtz*sin(t*2.399963),z)) for t in range(220) for z in [1-2*(t+.5)/220] for sqrtz in [math.sqrt(1-z*z)]]
        for j in range(count):
            d=min(candidates,key=lambda v:sum((v.dot(n)-target)**2 for n in neighbors));neighbors.append(d);atoms.append(('H',tuple(p+d*(.77 if typ==C else .65))));bonds.append((i,len(atoms)-1,1))
    center=sum((Vector(p) for _,p in atoms),Vector())/len(atoms);shift=Vector((side*2.45,0,.03))
    coords=[(Vector(p)-center)*.83+shift for _,p in atoms]
    for i,((typ,_),p) in enumerate(zip(atoms,coords)):
        name='CHEM_ATOM_'+('L' if side<0 else 'R')+'_'+str(i)+'_'+typ+('_F' if i in focus else '_N')
        uv(name,p,([.235]*3 if typ==C else [.215]*3 if typ==O else [.13]*3),materials[typ],seg=24,rings=16)
    for a,b,n in bonds:
        d=coords[b]-coords[a];perp=Vector((-d.y,d.x,0));perp=perp.normalized() if perp.length>.01 else Vector((1,0,0))
        for k,offset in enumerate([0] if n==1 else [-.075,.075]):rod('CHEM_BOND_'+('L' if side<0 else 'R')+'_'+str(a)+'_'+str(b)+'_'+str(n)+'_'+str(k)+'_'+atoms[a][0]+'_'+atoms[b][0],coords[a]+perp*offset,coords[b]+perp*offset,.047 if n==1 else .035,materials['bond'],verts=12)
    # Explicit formula verified by reading graph, not labels.
    print('FORMULA',key,{t:sum(a[0]==t for a in atoms) for t in ['C','H','O']},flush=True)

for pair,keys in [('hydroxyl',('ethanol','phenol')),('carbonyl',('propanal','propanone')),('carboxyl',('propanoic','methylacetate'))]:
    clear();materials={'C':mat('Carbono',(.09,.13,.17),.37,.04),'O':mat('Oxigênio',(.72,.075,.055),.32),'H':mat('Hidrogênio',(.83,.86,.88),.4),'bond':mat('Ligação química',(.43,.51,.57),.39,.12)}
    for side,key in zip([-1,1],keys):molecule(key,side,materials)
    export('enem-organic-'+pair+'-interactive')

# The field is split to keep individual web/Git transfers small.
field=os.path.join(OUT,'enem-genetics-field-rebuilt.glb.gz')
if not CHEM_ONLY:
 with open(field,'rb') as f:
    for i in range(4):
        part=f.read(240000)
        if not part: raise RuntimeError('Unexpected field asset size')
        with open(field+'.'+str(i).zfill(2),'wb') as w: w.write(part)
    if f.read(1): raise RuntimeError('Field asset exceeds four parts')
