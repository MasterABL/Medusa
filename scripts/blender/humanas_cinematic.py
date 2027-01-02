"""Original procedural cinematic teaching scenes. Blender 5.x.
Run: blender -b -t 12 -P scripts/blender/humanas_cinematic.py -- <scene> <output.mp4> [still]
"""
import bpy, math, random, sys, os
from mathutils import Vector, noise

args=sys.argv[sys.argv.index('--')+1:]
NAME, OUT=args[:2]
STILL=len(args)>2 and args[2]=='still'
ASSETS=os.environ.get('MEDUSA_HUMANAS_ASSETS',os.path.join(os.environ.get('TEMP',''),'medusa-humanas-assets'))
random.seed(317)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene

def srgb(c):
    v=c/255
    return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def color(h):
    return tuple(srgb(int(h[i:i+2],16)) for i in (0,2,4))+(1,)

def surface(name, dark, light, scale, rough=.75, bump=.06, metal=0):
    m=bpy.data.materials.new(name); m.diffuse_color=color(light); m.use_nodes=True
    n=m.node_tree.nodes; n.clear(); l=m.node_tree.links
    out=n.new('ShaderNodeOutputMaterial'); p=n.new('ShaderNodeBsdfPrincipled')
    p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    geo=n.new('ShaderNodeNewGeometry')
    tex=n.new('ShaderNodeTexNoise'); tex.inputs['Scale'].default_value=scale
    tex.inputs['Detail'].default_value=4; tex.inputs['Roughness'].default_value=.72
    l.new(geo.outputs['Position'],tex.inputs['Vector'])
    ramp=n.new('ShaderNodeValToRGB'); ramp.color_ramp.elements[0].position=.22
    ramp.color_ramp.elements[0].color=color(dark); ramp.color_ramp.elements[1].position=.78
    ramp.color_ramp.elements[1].color=color(light); l.new(tex.outputs['Fac'],ramp.inputs[0])
    l.new(ramp.outputs['Color'],p.inputs['Base Color'])
    fine=n.new('ShaderNodeTexNoise'); fine.inputs['Scale'].default_value=scale*12
    fine.inputs['Detail'].default_value=2; l.new(geo.outputs['Position'],fine.inputs['Vector'])
    b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.28; b.inputs['Distance'].default_value=bump
    l.new(fine.outputs['Fac'],b.inputs['Height']); l.new(b.outputs['Normal'],p.inputs['Normal'])
    l.new(p.outputs['BSDF'],out.inputs['Surface'])
    return m

M={
 'asphalt':surface('Asphalt aggregate','282d31','454b4e',3,.9,.025),
 'stone':surface('Weathered pavement','74716a','b6ac99',2,.88,.04),
 'soil':surface('Earth and grass','34472b','78834b',.8,.94,.09),
 'brick':surface('Fired brick','633529','a46146',3,.84,.035),
 'cream':surface('Limestone plaster','9d8b72','d9c7a6',2,.83,.028),
 'concrete':surface('Concrete','666c6d','a3a7a1',2.5,.88,.035),
 'roof':surface('Slate roofs','343e46','616e73',5,.72,.02),
 'glass':surface('Reflective windows','263f4b','688590',1,.22,.002,.45),
 'trim':surface('Window frames','55534b','a3977b',4,.6,.015,.15),
 'leaf':surface('Foliage','263c24','617b3b',2,.9,.06),
 'leaf2':surface('Sunlit foliage','354d27','82934e',3,.9,.06),
 'wood':surface('Bark','423024','70543b',5,.95,.05),
 'line':surface('Road paint','b09d6a','e0d5a3',7,.82,.008),
 'red':surface('Oxide paint','6c2820','b94f34',4,.45,.012,.2),
 'blue':surface('Vehicle enamel','234354','42758c',4,.4,.01,.3),
 'gold':surface('Ochre paint','886023','c99a41',4,.5,.012,.18),
 'rock':surface('Rock strata','524c43','91816b',1.7,.9,.09),
 'mantle':surface('Mantle cutaway','72351c','d77c34',2,.84,.08),
 'water':surface('Ocean surface','1d475c','49788b',1.4,.24,.05,.22),
}

# Batch static geometry by material to keep the render and source manageable.
class Batch:
    def __init__(self): self.v=[]; self.f=[]
    def add(self, verts, faces, pos=(0,0,0), scale=(1,1,1), angle=0):
        start=len(self.v); c=math.cos(angle); s=math.sin(angle)
        for x,y,z in verts:
            x*=scale[0]; y*=scale[1]; z*=scale[2]
            self.v.append((pos[0]+c*x-s*y,pos[1]+s*x+c*y,pos[2]+z))
        self.f.extend(tuple(start+i for i in face) for face in faces)
    def object(self,name,mat):
        if not self.v: return None
        mesh=bpy.data.meshes.new(name); mesh.from_pydata(self.v,[],self.f); mesh.update()
        uv=mesh.uv_layers.new(name='World UV')
        for face in mesh.polygons:
            axis=max(range(3),key=lambda a:abs(face.normal[a]))
            axes=[(1,2),(0,2),(0,1)][axis]
            for li in face.loop_indices:
                p=mesh.vertices[mesh.loops[li].vertex_index].co
                uv.data[li].uv=(p[axes[0]]/2,p[axes[1]]/2)
        obj=bpy.data.objects.new(name,mesh); bpy.context.collection.objects.link(obj); obj.data.materials.append(M[mat])
        return obj

CUBE=[(-.5,-.5,-.5),(.5,-.5,-.5),(.5,.5,-.5),(-.5,.5,-.5),(-.5,-.5,.5),(.5,-.5,.5),(.5,.5,.5),(-.5,.5,.5)]
FACES=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def cylinder(n=10):
    verts=[(math.cos(2*math.pi*i/n),math.sin(2*math.pi*i/n),z) for z in (-.5,.5) for i in range(n)]
    faces=[tuple(reversed(range(n))),tuple(range(n,2*n))]
    faces += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    return verts,faces
CY,CF=cylinder()
bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1)
ico=bpy.context.object
IV=[tuple(v.co) for v in ico.data.vertices]; IF=[tuple(p.vertices) for p in ico.data.polygons]
bpy.data.objects.remove(ico,do_unlink=True)
B={}
def batch(k): return B.setdefault(k,Batch())
def box(k,p,s,a=0): batch(k).add(CUBE,FACES,p,s,a)
def cyl(k,p,r,h): batch(k).add(CY,CF,p,(r,r,h))
def blob(k,p,s): batch(k).add(IV,IF,p,s,random.random()*6.28)
def flush():
    for k,b in B.items(): b.object(k,k)
    B.clear()

def scanned_surface(key, filename):
    mat=M[key]; n=mat.node_tree.nodes; l=mat.node_tree.links
    shader=next(x for x in n if x.type=='BSDF_PRINCIPLED')
    tex=n.new('ShaderNodeTexImage'); tex.image=bpy.data.images.load(os.path.join(ASSETS,filename+'.jpg'),check_existing=True)
    l.new(tex.outputs['Color'],shader.inputs['Base Color'])
    norm=n.new('ShaderNodeTexImage'); norm.image=bpy.data.images.load(os.path.join(ASSETS,filename+'-normal.exr'),check_existing=True)
    norm.image.colorspace_settings.name='Non-Color'
    convert=n.new('ShaderNodeNormalMap'); convert.inputs['Strength'].default_value=.55
    l.new(norm.outputs['Color'],convert.inputs['Color']); l.new(convert.outputs['Normal'],shader.inputs['Normal'])
for key,filename in [('asphalt','asphalt_03'),('brick','brick_wall_003'),('stone','concrete_pavement'),('soil','forest_floor')]:
    scanned_surface(key,filename)

COLLECTIONS={}
def imported_collection(name,kind):
    if name in COLLECTIONS: return COLLECTIONS[name]
    before=set(bpy.data.objects)
    if kind=='tree':
        with bpy.data.libraries.load(os.path.join(ASSETS,'tree_small_02.blend'),link=False) as (src,dst):
            dst.objects=['tree_small_02_LOD1']
        objects=[dst.objects[0]]
        for img in bpy.data.images:
            filename=img.filepath.replace('\\','/').split('/')[-1]
            candidate=os.path.join(ASSETS,'textures',filename)
            if os.path.isfile(candidate): img.filepath=candidate; img.reload()
    else:
        bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS,name+'.glb'))
        objects=list(set(bpy.data.objects)-before)
    bpy.context.view_layer.update()
    points=[o.matrix_world @ Vector(v) for o in objects if o.type=='MESH' for v in o.bound_box]
    low=Vector(tuple(min(p[i] for p in points) for i in range(3)))
    high=Vector(tuple(max(p[i] for p in points) for i in range(3)))
    col=bpy.data.collections.new(name+' instance source')
    for o in objects:
        for parent in list(o.users_collection): parent.objects.unlink(o)
        col.objects.link(o)
    col.instance_offset=((low.x+high.x)/2,(low.y+high.y)/2,low.z)
    COLLECTIONS[name]=(col,high-low)
    return COLLECTIONS[name]

def instance(name,kind,pos,size,angle=0):
    col,dim=imported_collection(name,kind)
    o=bpy.data.objects.new(name,None); bpy.context.collection.objects.link(o)
    o.instance_type='COLLECTION'; o.instance_collection=col
    o.location=pos; o.rotation_euler[2]=angle; o.scale=(size/max(dim),)*3
    return o

def tree(x,y,z=0,scale=1):
    instance('tree_small_02','tree',(x,y,z),4.5*scale,random.random()*6.28)

def building(x,y,w,d,h,wall,period=False):
    box(wall,(x,y,h/2+.18),(w,d,h))
    box('stone',(x,y,.18),(w+.35,d+.35,.28))
    box('trim',(x,y,h+.18),(w+.25,d+.25,.22))
    box('roof',(x,y,h+.34),(w+.08,d+.08,.18))
    box('roof',(x+w*.14,y,h+.55),(w*.27,d*.28,.4))
    # Shopfronts, entrances, awnings and rooftop service equipment.
    box('trim',(x,y-d/2-.10,.67),(.72,.12,1.02))
    box('glass',(x,y-d/2-.17,.68),(.55,.05,.88))
    box('gold',(x+.19,y-d/2-.21,.65),(.035,.04,.16))
    if w>3:
        for side in [-1,1]:
            xx=x+side*w*.32
            box('glass',(xx,y-d/2-.12,.67),(w*.23,.08,.68))
            box('red' if wall=='cream' else 'blue',(xx,y-d/2-.28,1.12),(w*.27,.60,.10))
    for dx in [-.25,.25]:
        box('concrete',(x+dx*w,y+d*.2,h+.55),(.45,.60,.34))
    levels=max(1,int(h/1.05))
    for level in range(levels):
        z=.68+level*1.02
        if z+.65>h+.18: continue
        if period: box('trim',(x,y,z+.76),(w+.12,d+.12,.08))
        for j in range(max(2,int(w/.85))):
            xx=x-w/2+(j+.5)*w/max(2,int(w/.85))
            box('trim',(xx,y-d/2-.035,z+.32),(.62,.09,.78))
            box('glass',(xx,y-d/2-.088,z+.34),(.48,.035,.60))
            box('stone',(xx,y-d/2-.12,z-.04),(.69,.23,.10))
        for j in range(max(2,int(d/.85))):
            yy=y-d/2+(j+.5)*d/max(2,int(d/.85))
            for side in [-1,1]:
                box('trim',(x+side*(w/2+.035),yy,z+.32),(.09,.62,.78))
                box('glass',(x+side*(w/2+.088),yy,z+.34),(.035,.48,.60))
        for j in range(max(2,int(w/.85))):
            xx=x-w/2+(j+.5)*w/max(2,int(w/.85))
            box('trim',(xx,y+d/2+.035,z+.32),(.62,.09,.78))
            box('glass',(xx,y+d/2+.088,z+.34),(.48,.035,.60))

def sign(text,x,y,z,size=.28):
    data=bpy.data.curves.new('Building sign','FONT'); data.body=text
    data.size=size; data.align_x='CENTER'; data.extrude=.005
    obj=bpy.data.objects.new(text,data); bpy.context.collection.objects.link(obj)
    obj.location=(x,y,z); obj.rotation_euler=(math.pi/2,0,0)
    obj.data.materials.append(M['gold'])

def ground():
    box('soil',(0,0,-.55),(100,100,1))
    box('stone',(0,0,-.02),(32,23,.27))
    box('asphalt',(0,0,.14),(31,3,.12))
    box('asphalt',(2,0,.15),(2.8,22,.12))
    for x in range(-15,16,2): box('line',(x,0,.215),(.85,.06,.015))
    for x in [-5.6,5.6]:
        for y in [i*.32-1.2 for i in range(8)]: box('line',(x,y,.23),(.7,.16,.018))
    for x in range(-13,15,4):
        for y in [-2.1,2.1]:
            cyl('roof',(x,y,1.55),.045,2.7)
            box('roof',(x,y,2.92),(.45,.16,.10))
    for y in range(-10,11,2): box('line',(2,y,.225),(.06,.85,.015))
    for x in [i*.7-14 for i in range(40)]:
        for y in (-1.8,1.8): box('stone',(x,y,.2),(.68,.5,.18))
    for x in range(-14,15,3):
        if abs(x-2)>2:
            for y in [-2.4,2.4]:
                cyl('stone',(x,y,.22),.42,.18)
                tree(x,y if y>0 else -3.65,.25,.42+random.random()*.10)

def vehicle(x,y,k='gold',bus=False):
    name='city-transit-bus' if bus else random.choice(['realistic-modern-car','silver-sedan-car','blue-hatchback-car'])
    if NAME in ('era-vargas','industrializacao'): name='1930s-black-sedan'
    direction=1 if y<0 else -1
    obj=instance(name,'car',(x,y,.22),4.8 if bus else 2.8,math.pi/2 if direction==1 else -math.pi/2)
    for f,xx in [(1,x),(48,x+direction*6)]:
        obj.location=(xx,y,.22); obj.keyframe_insert(data_path='location',frame=f)
    if obj.animation_data and obj.animation_data.action:
        action=obj.animation_data.action
        for fc in action.fcurves if hasattr(action,'fcurves') else []:
            for kf in fc.keyframe_points: kf.interpolation='LINEAR'

def birds():
    # Articulated wings and independent, staggered flight paths.
    for i in range(5):
        root=bpy.data.objects.new('Bird flight',None); bpy.context.collection.objects.link(root)
        root.rotation_euler[2]=math.pi/2+i*.06
        root.scale=(.62,)*3
        body=Batch(); body.add(IV,IF,(0,0,0),(.095,.26,.09))
        body.add(IV,IF,(0,-.23,.035),(.085,.105,.08))
        body.add(CUBE,FACES,(0,.25,-.015),(.13,.22,.025))
        b=body.object('Bird body','roof'); b.parent=root
        for p in b.data.polygons: p.use_smooth=True
        for side in [-1,1]:
            verts=[(0,-.12,0),(side*.23,-.15,.045),(side*.49,-.06,.05),
                   (side*.76,.19,.015),(side*.52,.13,.025),(side*.31,.14,.015),(0,.10,0)]
            faces=[(0,1,5,6),(1,2,4,5),(2,3,4)]
            mesh=bpy.data.meshes.new('Wing'); mesh.from_pydata(verts,[],faces); mesh.update()
            wing=bpy.data.objects.new('Wing',mesh); bpy.context.collection.objects.link(wing)
            wing.data.materials.append(M['roof']); wing.parent=root
            feathers=Batch()
            for j in range(5):
                feathers.add(IV,IF,(side*(.35+j*.075),.12+j*.023,.02),
                             (.035,.14-j*.012,.018),side*-.45)
            feather=feathers.object('Primary feathers','roof'); feather.parent=wing
            for p in feather.data.polygons: p.use_smooth=True
            for f in range(1,49,3):
                wing.rotation_euler[1]=side*.55*math.sin(f*.42+i*.8)
                wing.keyframe_insert(data_path='rotation_euler',frame=f)
        for f,t in [(1,0),(12,.23),(24,.49),(36,.75),(48,1)]:
            root.location=(-3+15*t+i*.55,-.45+i*.22+math.sin(t*3+i*.2)*.3,3.35+i*.23+math.sin(t*5+i)*.14)
            root.keyframe_insert(data_path='location',frame=f)

def city(history=False):
    ground()
    if history:
        building(-10,5,5,4,3.8,'brick',True)
        sign('INDUSTRIA',-10,2.85,3.48)
        for x in [-11.5,-9]:
            cyl('brick',(x,5,5.4),.36,4.5)
        building(-4,5,4,4,4.8,'cream',True)
        sign('TRABALHO',-4,2.85,4.48)
        building(7,5,5,4,4.5,'cream',True)
        sign('REPUBLICA',7,2.85,4.18)
        for x in [-12,-8,-4,7,11]:
            building(x,-6,2.5,3,2.2+random.random(),'brick' if x<0 else 'cream',True)
    elif NAME=='socializacao' or NAME=='estratificacao' or NAME=='contratualismo':
        building(-10,5,5,4,3,'brick',True)
        building(-4,5,5,4,4.2,'cream',True)
        building(8,5,6,4,4.4,'concrete')
        for x in [-12,-8,-4,7,11]: building(x,-6,2.5,3,2.1+random.random(),'cream',True)
    else:
        for x in [-12,-7,-2,7,12]:
            building(x,5,3.6,4,2.5+random.random()*5.5,random.choice(['cream','concrete','brick']))
        for x in [-12,-7,-2,7,12]:
            building(x,-6,3.5,3.3,1.8+random.random()*3.5,random.choice(['cream','brick','concrete']))
    for x in [-15,15]:
        for y in range(-9,10,3): tree(x,y,.2,.7+random.random()*.3)
    for x in [19,24,29,35]:
        for y in [-9,-3,4,11]:
            building(x,y,3.8,4.2,3+random.random()*7,random.choice(['cream','concrete','brick']))
    if not history:
        for x in [-20,-25,-30]:
            for y in [-7,0,7,14]:
                building(x,y,4,4,3+random.random()*5,random.choice(['cream','concrete','brick']))
    if not history:
        vehicle(3,-.72,'gold',True)
        for x in [-12,-7,-2,9,14]: vehicle(x,-.72)
        for x in [-13,-8,-3,2,7,12]: vehicle(x,.72)
        for x in [-11,-6,-1,8,12]:
            box('wood',(x,-2.8,.52),(.85,.32,.10))
            for dx in [-.3,.3]: box('roof',(x+dx,-2.8,.35),(.08,.22,.34))
        for x in [-10,-5,7,12]:
            sign(['CAFÉ','LIVRARIA','MERCADO','ESTAÇÃO'][[-10,-5,7,12].index(x)],x,2.88,1.05,.22)
        for i in range(8):
            person(-12+i*3,2.55,0,['blue','red','gold','roof'][i%4],i)
    else:
        for x,y in [(-8,.72),(-2,-.72),(4,.72),(9,-.72),(-13,.72),(1,.72)]:
            vehicle(x,y)
    birds()
    flush()

def terrain():
    # Fractal relief with exposed geological layers for the geography cutaway.
    box('mantle',(0,0,-1.2),(28,18,2))
    box('rock',(0,0,-.05),(28,18,.35))
    box('water',(-7,0,.18),(14,18,.22))
    verts=[]; faces=[]; nx=90; ny=75
    for j in range(ny):
        for i in range(nx):
            x=-.2+i*14/nx; y=-9+j*18/ny
            ridge=math.exp(-((x-2.7)/2.7)**2)
            n=noise.fractal(Vector((x*.38,y*.38,2.1)),1.0,2.0,4)
            z=.25+ridge*(2.0+max(-.6,n)*1.3)+.20*noise.noise(Vector((x*.7,y*.7,1)))
            verts.append((x,y,z))
    for j in range(ny-1):
        for i in range(nx-1):
            a=j*nx+i; faces.append((a,a+1,a+1+nx,a+nx))
    b=Batch(); b.add(verts,faces); obj=b.object('Continental relief','soil')
    for p in obj.data.polygons: p.use_smooth=True
    # Expose the geological cross section on the front of the model.
    front=Batch()
    points=[(-13,.18),(-8,.18),(-4,.10),(-1,-.22),(2,-.82),(5,-1.58),(7,-1.95)]
    verts=[(x,-9.04,z+offset) for x,z in points for offset in (0,-.22)]
    faces=[(2*i,2*i+1,2*i+3,2*i+2) for i in range(len(points)-1)]
    front.add(verts,faces)
    edge=front.object('Exposed oceanic lithosphere','roof')
    for frame,dx in [(1,-1.0),(25,0),(48,1.0)]:
        edge.location.x=dx
        edge.keyframe_insert(data_path='location',frame=frame)
    # A thin crustal band above the continental mantle.
    box('cream',(8,-9.055,-.05),(11,.06,.24))
    box('rock',(8,-9.06,-.32),(11,.06,.22))
    # Moving oceanic plate dips under the continental edge.
    b=Batch(); b.add(CUBE,FACES,(0,0,0),(14,18,.42)); slab=b.object('Subducting plate','roof')
    for frame,x,z,tilt in [(1,-7,-.35,0),(25,-6,-.55,.06),(48,-5,-1.05,.16)]:
        slab.location=(x,0,z); slab.rotation_euler[1]=tilt
        slab.keyframe_insert(data_path='location',frame=frame); slab.keyframe_insert(data_path='rotation_euler',frame=frame)
    flush()

def person(x,y,heading,coat,phase):
    root=bpy.data.objects.new('Pedestrian',None); bpy.context.collection.objects.link(root)
    root.rotation_euler[2]=heading+math.pi/2
    root.scale=(.58,)*3
    body=Batch()
    body.add(IV,IF,(0,0,1.48),(.15,.15,.19))
    head=body.object('Head','cream'); head.parent=root
    torso=Batch(); torso.add(IV,IF,(0,0,1.05),(.24,.15,.38))
    shirt=torso.object('Clothing',coat); shirt.parent=root
    for side in [-1,1]:
        joint=bpy.data.objects.new('Hip',None); bpy.context.collection.objects.link(joint)
        joint.parent=root; joint.location=(side*.11,0,.82)
        leg=Batch(); leg.add(CY,CF,(0,0,-.37),(.078,.078,.74))
        leg.add(CUBE,FACES,(0,-.07,-.75),(.15,.31,.12))
        limb=leg.object('Leg and shoe','roof'); limb.parent=joint
        arm=bpy.data.objects.new('Shoulder',None); bpy.context.collection.objects.link(arm)
        arm.parent=root; arm.location=(side*.22,0,1.28)
        sleeve=Batch(); sleeve.add(CY,CF,(0,0,-.25),(.07,.07,.5))
        ob=sleeve.object('Sleeve',coat); ob.parent=arm
        for f in range(1,49,3):
            swing=math.sin(f*.42+phase)*side*.36
            joint.rotation_euler[0]=swing; joint.keyframe_insert(data_path='rotation_euler',frame=f)
            arm.rotation_euler[0]=-swing; arm.keyframe_insert(data_path='rotation_euler',frame=f)
    for f,t in [(1,0),(48,1)]:
        root.location=(x+math.cos(heading)*t*3,y+math.sin(heading)*t*3,.25)
        root.keyframe_insert(data_path='location',frame=f)

def institution():
    box('soil',(0,0,-.4),(50,36,1))
    box('stone',(0,0,.12),(25,15,.2))
    building(-8,4,4,4,3,'brick',True)
    building(0,4,6,4,4.3,'cream',True)
    building(8,4,4,4,5,'concrete')
    for x in [-11,-5,5,11]:
        tree(x,-4,.22,.85)
    for i in range(9):
        person(-10+i*2,-2+(i%3)*.8,0,['blue','red','gold','roof'][i%4],i)
    flush()

def assembly():
    box('soil',(0,0,-.4),(45,32,1))
    box('stone',(0,0,.12),(22,15,.2))
    cyl('cream',(0,0,.26),4.2,.22)
    cyl('stone',(0,0,.40),2.8,.16)
    for i in range(12):
        a=2*math.pi*i/12
        x,y=3.5*math.cos(a),3.5*math.sin(a)
        box('wood',(x,y,.7),(.65,.65,.18),a)
    for i in range(8):
        a=2*math.pi*i/8
        person(5.5*math.cos(a),5.5*math.sin(a),a+math.pi,['blue','red','gold'][i%3],i)
    for x in [-9,9]: tree(x,4,.22,1.1)
    flush()

def access():
    ground()
    building(-10,5,5,4,3,'brick',True)
    building(-3,5,5,4,4,'cream',True)
    building(9,5,6,4,4.5,'concrete')
    sign('ESCOLA',9,2.85,4.15)
    for x in [-11,-7,7,11]: building(x,-6,2.5,3,2.5,'cream',True)
    vehicle(-11,-.72,'gold',True); vehicle(1,.72)
    for i in range(6): person(-10+i*3,-2.5,0,['blue','red'][i%2],i)
    flush()

def industry():
    ground()
    building(-10,5,5,4,3,'brick',True)
    building(-3,5,7,4,3.8,'brick',True)
    for x in [-5,-2]:
        cyl('brick',(x,5,5.7),.42,5)
        cyl('roof',(x,5,8.15),.5,.24)
        for j in range(4):
            b=Batch(); b.add(IV,IF,(0,0,0),(1,1,1))
            puff=b.object('Illustrative smoke','concrete')
            for frame in range(1,49,4):
                t=((frame/48+j/4)%1)
                puff.location=(x+2*t,5,8.35+2.5*t)
                puff.scale=(.10+.48*t,)*3
                puff.keyframe_insert(data_path='location',frame=frame)
                puff.keyframe_insert(data_path='scale',frame=frame)
    building(8,5,6,4,4.5,'cream',True)
    for i in range(7): person(-10+i*2,-2,0,['blue','red','roof'][i%3],i)
    vehicle(-9,-.72); vehicle(3,.72)
    flush()

if NAME=='tectonica': terrain()
elif NAME=='socializacao': institution()
elif NAME=='contratualismo': assembly()
elif NAME=='estratificacao': access()
elif NAME=='industrializacao': industry()
else: city(NAME=='era-vargas')

world=bpy.data.worlds.new('Daylight'); scene.world=world; world.use_nodes=True
wn=world.node_tree.nodes; wn.clear()
bg=wn.new('ShaderNodeBackground'); wo=wn.new('ShaderNodeOutputWorld')
world.node_tree.links.new(bg.outputs[0],wo.inputs['Surface'])
sky=wn.new('ShaderNodeTexSky'); sky.sky_type='MULTIPLE_SCATTERING'; sky.sun_disc=False
sky.sun_elevation=math.radians(32); sky.sun_rotation=math.radians(120)
if NAME=='urbanizacao': sky.sun_elevation=math.radians(23)
world.node_tree.links.new(sky.outputs['Color'],bg.inputs['Color'])
bg.inputs['Strength'].default_value=.18
bpy.ops.object.light_add(type='SUN',location=(-10,-8,18))
sun=bpy.context.object; sun.data.energy=3.1; sun.data.angle=math.radians(9)
sun.data.color=(1,.88,.72); sun.rotation_euler=(math.radians(27),math.radians(-24),math.radians(-28))
if NAME=='urbanizacao': sun.data.color=(1,.79,.59)
bpy.ops.object.camera_add()
camera=bpy.context.object; scene.camera=camera; camera.data.lens=43
def aim(p): return (Vector(p)-camera.location).to_track_quat('-Z','Y').to_euler()
camera_path = [(1,(-11,-4.1,5.5),(1,0,2.0)),(24,(-8,-4.2,5.2),(4,0,2.0)),(48,(-4,-4.1,4.8),(7,0,2.0))] if NAME=='urbanizacao' else [(1,(13,-18,11),(0,0,1.8)),(24,(9,-17,9),(0,0,1.8)),(48,(4,-15,8),(1,0,1.8))]
if NAME=='urbanizacao': camera.data.lens=28
if NAME=='tectonica':
    camera.data.lens=32
    camera_path=[(1,(11,-28,12),(0,0,.2)),(24,(8,-27,10),(0,0,.2)),(48,(5,-26,9),(0,0,.2))]
for frame,pos,target in camera_path:
    camera.location=pos; camera.rotation_euler=aim(target)
    camera.keyframe_insert(data_path='location',frame=frame); camera.keyframe_insert(data_path='rotation_euler',frame=frame)
scene.render.engine='CYCLES'; scene.cycles.samples=8; scene.cycles.use_denoising=True
scene.cycles.use_adaptive_sampling=True; scene.cycles.adaptive_threshold=.08
scene.render.use_persistent_data=True
scene.render.resolution_x=720; scene.render.resolution_y=406; scene.render.resolution_percentage=100
scene.render.fps=12; scene.frame_start=1; scene.frame_end=48
if os.environ.get('MEDUSA_RENDER_COMPACT')=='1':
    if NAME=='urbanizacao':
        scene.frame_step=3; scene.render.fps=4
    else:
        scene.render.resolution_x=576; scene.render.resolution_y=324
        scene.frame_step=3; scene.render.fps=4
    scene.cycles.samples=4
scene.view_settings.view_transform='AgX'
if NAME=='urbanizacao':
    try: scene.view_settings.look='AgX - Medium High Contrast'
    except TypeError: pass
scene.render.image_settings.media_type='IMAGE' if STILL else 'VIDEO'
scene.render.image_settings.file_format='PNG' if STILL else 'FFMPEG'
if not STILL:
    scene.render.ffmpeg.format='MPEG4'; scene.render.ffmpeg.codec='H264'
    scene.render.ffmpeg.constant_rate_factor='MEDIUM'; scene.render.ffmpeg.ffmpeg_preset='GOOD'
scene.render.filepath=os.path.abspath(OUT)
if STILL:
    scene.frame_set(36); bpy.ops.render.render(write_still=True)
else: bpy.ops.render.render(animation=True)
