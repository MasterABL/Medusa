"""Rio de Janeiro, 1930 / 1942 / 1945. Original interpretive street reconstruction.
Run Blender with -b -t 12 -P this_file -- <1930|1942|1945> <output_directory> [still].
The camera axis is illustrative. Historical sources are in docs/MEDUSA_PADRAO_AULAS_3D.md.
"""
import bpy, math, os, random, sys
from mathutils import Vector, Matrix

args = sys.argv[sys.argv.index('--') + 1:]
era, out = int(args[0]), args[1]
still = len(args) > 2 and args[2] == 'still'
os.makedirs(out, exist_ok=True)
random.seed(era)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
scene = bpy.context.scene
assets = os.environ.get('MEDUSA_HUMANAS_ASSETS', os.path.join(os.environ.get('TEMP', ''), 'medusa-humanas-assets'))
pi = math.pi

def rgba(h):
    def lin(v):
        v /= 255
        return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(lin(int(h[i:i+2], 16)) for i in (0, 2, 4)) + (1,)

materials = {}
def material(name, dark, light, scale=2, rough=.75, metal=0, relief=.015):
    m = bpy.data.materials.new(name)
    m.diffuse_color = rgba(light)
    m.use_nodes = True
    n, links = m.node_tree.nodes, m.node_tree.links
    n.clear()
    outnode = n.new('ShaderNodeOutputMaterial')
    p = n.new('ShaderNodeBsdfPrincipled')
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    pos = n.new('ShaderNodeNewGeometry')
    noise = n.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 4
    links.new(pos.outputs['Position'], noise.inputs['Vector'])
    ramp = n.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = .2
    ramp.color_ramp.elements[0].color = rgba(dark)
    ramp.color_ramp.elements[1].position = .8
    ramp.color_ramp.elements[1].color = rgba(light)
    links.new(noise.outputs['Fac'], ramp.inputs[0])
    links.new(ramp.outputs['Color'], p.inputs['Base Color'])
    fine = n.new('ShaderNodeTexNoise')
    fine.inputs['Scale'].default_value = scale * 24
    links.new(pos.outputs['Position'], fine.inputs['Vector'])
    bump = n.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .35
    bump.inputs['Distance'].default_value = relief
    links.new(fine.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], p.inputs['Normal'])
    links.new(p.outputs['BSDF'], outnode.inputs['Surface'])
    materials[name] = m

for spec in [
    ('ivory','a08a69','e2cfaa'), ('ochre','956a3e','d4a361'),
    ('sage','62756a','a2b09a'), ('rose','9b6758','d1a38b'),
    ('white','a9a292','e1d8c3'), ('trim','a79b82','e6d5b3'),
    ('roof','713d2a','b8754b'), ('brick','684333','a76a4c'),
    ('wood','59422c','906442'), ('darkwood','302c24','594733'),
    ('iron','25302e','46544e',4,.48,.65), ('brass','87683c','c5a665',4,.35,.7),
    ('glass','263d42','667c79',1,.19,.45,.002),
    ('shutter','35594c','577669'), ('red','742b25','a84b36',4,.4,.25),
    ('cream','ad976d','e5d2a4',3,.5,.15), ('chrome','737b78','bfc5bb',4,.25,.8),
    ('rubber','171a19','303430'), ('road','403e39','777067',4,.92,0,.05),
    ('paving','817e71','c1b7a0',5,.9,0,.04), ('concrete','787a70','aaa899',3,.88),
    ('soil','695441','a18a69',4,.96), ('skin1','9b6448','c78a64',6,.7,0,.002),
    ('skin2','5e3c2a','946044',6,.7,0,.002), ('skin3','c18b69','e5b18a',6,.7,0,.002),
    ('hair','25221d','44372b'), ('linen','a79e82','d9cfac'),
    ('navy','283a46','465764'), ('brown','534334','79634c'),
    ('clothred','734a42','a16955'), ('blue','344956','4b6770'),
    ('leaf','354c2d','708049'), ('bark','56412b','80664a'),
]:
    material(*spec)

def scanned(key, file, tile):
    path = os.path.join(assets, file + '.jpg')
    if not os.path.exists(path): return
    m = materials[key]
    n, l = m.node_tree.nodes, m.node_tree.links
    p = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    pos = n.new('ShaderNodeNewGeometry')
    scale = n.new('ShaderNodeVectorMath'); scale.operation = 'SCALE'
    scale.inputs['Scale'].default_value = 1 / tile
    l.new(pos.outputs['Position'], scale.inputs[0])
    tex = n.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(path, check_existing=True)
    tex.projection = 'BOX'; tex.projection_blend = .12
    l.new(scale.outputs[0], tex.inputs['Vector'])
    l.new(tex.outputs['Color'], p.inputs['Base Color'])
    bw = n.new('ShaderNodeRGBToBW'); l.new(tex.outputs['Color'], bw.inputs[0])
    bump = n.new('ShaderNodeBump'); bump.inputs['Strength'].default_value = .35
    bump.inputs['Distance'].default_value = .035
    l.new(bw.outputs[0], bump.inputs['Height']); l.new(bump.outputs['Normal'], p.inputs['Normal'])
scanned('road', 'cobblestone_floor_03', 3)
scanned('brick', 'brick_wall_003', 2)
scanned('paving', 'concrete_pavement', 3)
if era == 1945:
    scanned('road', 'asphalt_03', 3)
    # Fine aggregate remains visible when the large carriageway fills the frame.
    nodes, links = materials['road'].node_tree.nodes, materials['road'].node_tree.links
    shader = next(n for n in nodes if n.type == 'BSDF_PRINCIPLED')
    base = shader.inputs['Base Color'].links[0].from_socket
    position = nodes.new('ShaderNodeNewGeometry')
    grain = nodes.new('ShaderNodeTexNoise')
    grain.inputs['Scale'].default_value = 95
    grain.inputs['Detail'].default_value = 2
    links.new(position.outputs['Position'], grain.inputs['Vector'])
    mix = nodes.new('ShaderNodeMixRGB'); mix.blend_type = 'MULTIPLY'
    mix.inputs[0].default_value = .7
    links.new(base, mix.inputs[1]); links.new(grain.outputs['Fac'], mix.inputs[2])
    links.new(mix.outputs[0], shader.inputs['Base Color'])
    bump = nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .4; bump.inputs['Distance'].default_value = .012
    links.new(grain.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], shader.inputs['Normal'])

cube = [(-.5,-.5,-.5),(.5,-.5,-.5),(.5,.5,-.5),(-.5,.5,-.5),
        (-.5,-.5,.5),(.5,-.5,.5),(.5,.5,.5),(-.5,.5,.5)]
faces = [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
def cylinder(n=12):
    v = [(math.cos(2*pi*i/n),math.sin(2*pi*i/n),z) for z in (-.5,.5) for i in range(n)]
    f = [tuple(reversed(range(n))), tuple(range(n,2*n))]
    f += [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
    return v, f
cv, cf = cylinder()
bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8)
ob = bpy.context.object
sv = [tuple(v.co) for v in ob.data.vertices]
sf = [tuple(p.vertices) for p in ob.data.polygons]
bpy.data.objects.remove(ob, do_unlink=True)
batches = {}
smooth_faces = {}
def shape(key, verts, polys, pos=(0,0,0), size=(1,1,1), rot=None):
    vs, fs = batches.setdefault(key, ([], []))
    start = len(vs)
    for v in verts:
        q = Vector((v[0]*size[0],v[1]*size[1],v[2]*size[2]))
        if rot is not None: q = rot @ q
        vs.append((q.x+pos[0],q.y+pos[1],q.z+pos[2]))
    if verts is sv:
        smooth_faces.setdefault(key, []).extend(range(len(fs), len(fs)+len(polys)))
    fs.extend(tuple(start+i for i in f) for f in polys)
def box(k,p,s): shape(k,cube,faces,p,s)
def ball(k,p,s): shape(k,sv,sf,p,s)
def rod(k,a,b,r):
    d = Vector(b)-Vector(a)
    if d.length < .00001: return
    shape(k,cv,cf,(Vector(a)+Vector(b))/2,(r,r,d.length),d.to_track_quat('Z','Y').to_matrix())
def flush():
    result = []
    for key,(vs,fs) in batches.items():
        mesh = bpy.data.meshes.new(key); mesh.from_pydata(vs, [], fs); mesh.update()
        for i in smooth_faces.get(key, []): mesh.polygons[i].use_smooth = True
        obj = bpy.data.objects.new(key,mesh); bpy.context.collection.objects.link(obj)
        obj.data.materials.append(materials[key])
        bevel = obj.modifiers.new('Arestas de construção', 'BEVEL')
        bevel.width = .018; bevel.segments = 2
        bevel.limit_method = 'ANGLE'
        result.append(obj)
    batches.clear()
    smooth_faces.clear()
    return result

def animate_group(objects, label, delta):
    root = bpy.data.objects.new(label, None)
    bpy.context.collection.objects.link(root)
    for obj in objects: obj.parent = root
    root.location = (0,0,0); root.keyframe_insert(data_path='location',frame=1)
    root.location = delta; root.keyframe_insert(data_path='location',frame=16)
    return root

def sedan(x, y, angle, travel):
    path = os.path.join(assets, '1930s-black-sedan.glb')
    if not os.path.exists(path):
        car(x,y,'navy')
        return
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    objects = list(set(bpy.data.objects)-before)
    bpy.context.view_layer.update()
    points = [obj.matrix_world @ Vector(v) for obj in objects if obj.type == 'MESH' for v in obj.bound_box]
    low = Vector(tuple(min(p[i] for p in points) for i in range(3)))
    high = Vector(tuple(max(p[i] for p in points) for i in range(3)))
    col = bpy.data.collections.new('Sedã histórico')
    for obj in objects:
        for parent in list(obj.users_collection): parent.objects.unlink(obj)
        col.objects.link(obj)
    col.instance_offset = ((low.x+high.x)/2,(low.y+high.y)/2,low.z)
    obj = bpy.data.objects.new('Sedã em circulação',None)
    bpy.context.collection.objects.link(obj)
    obj.instance_type = 'COLLECTION'; obj.instance_collection = col
    obj.rotation_euler.z = angle
    scale = 4.1 / max(high-low)
    obj.scale = (scale,)*3
    obj.location = (x,y,.075); obj.keyframe_insert(data_path='location',frame=1)
    obj.location = (x,y+travel,.075); obj.keyframe_insert(data_path='location',frame=16)

def text_front(label, x, y, z, side, size, key='cream'):
    curve = bpy.data.curves.new('Letreiro', 'FONT')
    curve.body = label; curve.align_x = 'CENTER'; curve.align_y = 'CENTER'
    curve.size = size; curve.extrude = .004
    obj = bpy.data.objects.new(label, curve); bpy.context.collection.objects.link(obj)
    # Local text X runs along the street, local Y points up, local Z faces it.
    right = Vector((0,-side,0)); up = Vector((0,0,1)); normal = right.cross(up)
    obj.rotation_euler = Matrix((right,up,normal)).transposed().to_euler()
    obj.location = (x,y,z); obj.data.materials.append(materials[key])

def facade(side, y, width, height, setback, wall, name, modern=False, exposed=False):
    # side is -1 for the west side, +1 for the east side.
    x = side * setback
    depth = 8
    box(wall,(x+side*depth/2,y,height/2),(depth,width-.06,height))
    front = x-side*.07
    def panel(k, u, z, w, h, d=.10, offset=0):
        box(k,(front-side*offset,y+u,z),(d,w,h))
    panel('trim',0,.34,width,.45,.22)
    panel('trim',0,height-.13,width+.18,.25,.38)
    if modern:
        for u in [(-width/2+.24)+i*(width-.48)/max(1,int(width/1.1)) for i in range(int(width/1.1)+1)]:
            panel('trim',u,height/2,.13,height-.5,.24,.05)
    else:
        panel('trim',0,height-.45,width+.1,.13,.26)
        panel(wall,0,height+.10,width+.05,.18,.35)
    floors = max(1, 1 + int((height-5.6)/3.12))
    for floor in range(floors):
        z = 4.6 + floor * 3.12
        panel('trim',0,z-.95,width,.13,.23)
        count = max(2,int(width/(1.45 if modern else 1.85)))
        for j in range(count):
            u = -width/2 + width*(j+.5)/count
            ww = .86 if modern else 1.02
            panel('trim',u,z,ww+.23,1.82,.14,.04)
            panel('glass',u,z,ww,1.6,.16,.12)
            panel('darkwood' if not modern else 'chrome',u,z,.035,1.6,.19,.18)
            panel('trim',u,z-.85,ww+.28,.12,.32,.10)
            if not modern:
                panel('trim',u,z+.22,ww,.045,.18,.19)
                panel('trim',u,z+.94,ww+.3,.13,.27,.07)
                if (j+floor)%3 == 0:
                    for du in (-1,1):
                        panel('shutter',u+du*(ww/2+.12),z,.19,1.55,.18,.13)
                if floor == 0 and j%2 == 0:
                    panel('iron',u,z-.73,ww+.34,.055,.44,.25)
                    for k in range(7):
                        panel('iron',u-ww/2+k*ww/6,z-.53,.024,.40,.05,.47)
                    panel('iron',u,z-.32,ww+.2,.045,.07,.47)
    count = max(2, int(width/1.8))
    for j in range(count):
        u = -width/2 + width*(j+.5)/count
        panel('trim',u,1.52,1.38,2.45,.19,.05)
        panel('darkwood',u,1.45,1.18,2.26,.20,.13)
        panel('glass',u,1.76,1.02,1.36,.21,.19)
        panel('wood',u,1.70,.045,1.44,.24,.20)
        panel('wood',u,.68,1.05,.35,.24,.20)
        if not modern and j%2 == 0:
            # Segmental masonry arches above shop entrances.
            for k in range(9):
                a = pi*k/8
                panel('trim',u+.68*math.cos(a),2.35+.35*math.sin(a),
                      .18,.16,.22,.19)
        if not modern and j%2 == 1:
            # Canvas awnings and their narrow alternating stripes.
            for k in range(7):
                yy = y+u-.66+(k+.5)*1.32/7
                box('linen' if k%2 else 'shutter',
                    (front-side*.42,yy,2.59),(.73,1.32/7,.075))
                box('linen' if k%2 else 'shutter',
                    (front-side*.76,yy,2.50),(.045,1.32/7,.20))
    if not modern:
        for u in (-width/2+.15,width/2-.15):
            panel('trim',u,height/2,.20,height-.55,.23,.06)
        for j in range(max(1,int(width/.48))):
            u = -width/2+.24+j*.48
            panel('trim',u,height-.39,.16,.19,.26,.08)
    if name:
        panel('darkwood',0,2.88,width-.3,.44,.24,.17)
        text_front(name, front-side*.32,y,2.88,side,min(.34,(width-.6)/max(1,len(name)) * 1.5))
    if not modern:
        # Pitched clay roof with ridge parallel to the street.
        xx = x+side*depth/2
        v = [(-depth/2-.22,-width/2,0),(depth/2+.22,-width/2,0),
             (0,-width/2,1.5),(-depth/2-.22,width/2,0),(depth/2+.22,width/2,0),(0,width/2,1.5)]
        shape('roof',v,[(0,1,2),(3,5,4),(0,2,5,3),(2,1,4,5)],(xx,y,height+.15))
        box('brick',(xx+side*1.3,y+width*.25,height+1.2),(.55,.65,1.35))
    if exposed:
        box('brick',(x+side*depth/2,y-width/2-.025,height/2),(depth,.11,height))
        for z in (3.2,6.4,9.6):
            if z < height:
                box('wood',(x+side*depth/2,y-width/2-.10,z),(depth,.18,.17))

box('soil',(0,8,-.35),(110,100,.5))
roadwidth = 4.8 if era == 1930 else (19 if era == 1942 else 34)
box('road',(0,8,-.04),(roadwidth,92,.14))
for side in (-1,1):
    edge = roadwidth/2
    box('paving',(side*(edge+1.25),8,.08),(2.5,92,.28))
    box('trim',(side*(edge+.06),8,.13),(.18,92,.26))
    # Dark stone mosaic bands along the sidewalks.
    for y in range(-35,53):
        box('iron',(side*(edge+1.8),y,.226),(.13,.48,.012))

if era == 1930:
    for side in (-1,1):
        y = -25
        for i in range(10):
            width = [5.4,6.8,5.1,7.2,6.1][(i+(side==1))%5]
            h = [6.7,9.7,6.5,6.9,8.9][(i+(side==1)*2)%5]
            facade(side,y+width/2,width,h,5.0,[ 'ivory','sage','ochre','rose','white'][i%5],
                   ['CASA BARBOSA','PHARMACIA','CAFÉ CENTRAL','TECIDOS','LIVRARIA'][i%5])
            y += width
elif era == 1942:
    for side in (-1,1):
        for i in range(7):
            y = -23+i*8
            if i in (1,2,3):
                # Demolition lots, standing party walls and timber scaffolding.
                box('soil',(side*13,y,.18),(5,7.7,.28))
                box('brick',(side*16,y,4),(1,7.6,8))
                for j in range(24):
                    ball(random.choice(['brick','concrete','soil']),
                         (side*random.uniform(10.4,15),y+random.uniform(-3.5,3.5),random.uniform(.2,.55)),
                         (random.uniform(.1,.45),random.uniform(.12,.4),random.uniform(.12,.35)))
                for u in (-3,-1,1,3):
                    rod('wood',(side*12,y+u,.3),(side*12,y+u,7.7),.10)
                for z in (2.5,5,7.5):
                    rod('wood',(side*12,y-3,z),(side*12,y+3,z),.09)
                    box('wood',(side*12.4,y,z),(1,6,.12))
                rod('wood',(side*12,y-3,1),(side*12,y+3,5),.07)
            else:
                facade(side,y,7.8,10+((i+1)%3)*2,12,['ivory','rose','sage'][i%3],
                       ['ARMAZÉM','CAFÉ','CASA LIMA'][i%3], exposed=True)
else:
    for side in (-1,1):
        blocks = [(-22,15.9,16,22,True),(-6,15.9,22,20,True),
                  (6,7.9,8,19,False),(18,15.9,18,22,True),(30,7.9,11,20,False)]
        for i,(y,width,height,setback,modern) in enumerate(blocks):
            box('paving',(side*(18.25+setback)/2,y,.08),(setback-18.25,width,.28))
            facade(side,y,width,height,setback,
                   ['ivory','white','ochre','rose'][i%4],
                   ['CAFÉ','CASA LIMA','PHARMACIA','LIVRARIA'][i%4], modern)
            if modern:
                # Stepped upper storeys and vertical fins distinguish Art Deco massing.
                xx = side*(setback+4.5)
                box('ivory',(xx,y,height+1.6),(5.5,width*.72,3.2))
                box('trim',(xx,y,height+3.25),(5.8,width*.72+.2,.24))
                for dy in [(-width*.30)+j*width*.60/8 for j in range(9)]:
                    box('glass',(side*(setback+1.72),y+dy,height+1.7),(.12,.62,2.1))
                    box('trim',(side*(setback+1.60),y+dy+.41,height+1.7),(.22,.14,3.1))
    box('paving',(0,8,.14),(1.3,90,.26))
    for y in range(-30,51,6):
        box('trim',(0,y,.28),(1.3,.16,.12))
    for side in (-1,1):
        for lane in (7.3,12.3):
            for y in range(-32,50,5):
                box('trim',(side*lane,y,.043),(.095,2,.014))
    for y in range(-22,45,14):
        rod('iron',(0,y,.3),(0,y,4.8),.075)
        box('iron',(0,y,.48),(.27,.27,.4))
        for side in (-1,1):
            rod('iron',(0,y,4.45),(side*.65,y,4.9),.045)
            ball('cream',(side*.65,y,4.88),(.16,.16,.22))

# A cross-street frontage frames the eastern end of the avenue.
for i in range(7):
    xx = -27 + i*9
    if abs(xx) < 14: continue
    hh = [12,17,14,19,13,16,12][i]
    box(['ivory','rose','white'][i%3],(xx,56,hh/2),(8.8,8,hh))
    box('trim',(xx,51.9,hh-.1),(9,.3,.3))
    for z in range(4, int(hh)-1, 3):
        for dx in (-3,-1,1,3):
            box('trim',(xx+dx,51.9,z),(1.25,.18,1.8))
            box('glass',(xx+dx,51.77,z),(1.03,.12,1.56))

# Candelária at the end of the vista, with its central dome and bell towers.
box('ivory',(0,57,5.4),(19,11,10.8))
box('trim',(0,51.4,.6),(20,1,1.2))
box('trim',(0,51.4,10.6),(20,1,.5))
box('darkwood',(0,51.3,3.3),(3.3,.3,5.8))
for xx in (-6.8,-4.6,4.6,6.8):
    rod('trim',(xx,51,1.1),(xx,51,9.9),.43)
    box('trim',(xx,51,9.8),(1.1,1.1,.5))
for xx in (-8,8):
    box('ivory',(xx,54,13),(3.8,5,5.5))
    box('glass',(xx,51.43,13.2),(1.7,.12,2.8))
    box('trim',(xx,54,15.7),(4.2,5.4,.4))
    ball('roof',(xx,54,16.2),(1.65,2,.9))
rod('ivory',(0,57,10.7),(0,57,15),3.8)
ball('shutter',(0,57,15),(3.9,3.9,4.8))
rod('trim',(0,57,18.5),(0,57,20),.8)
ball('roof',(0,57,20),(.95,.95,.7))

if era == 1942:
    # Timber barriers, stacked masonry and hand carts at the demolition sites.
    for side in (-1,1):
        for yy in (-15,-7,1):
            for offset in (-2,0,2):
                rod('wood',(side*10,yy+offset,.2),(side*10,yy+offset,1.4),.085)
            for z in (.65,1.18):
                box('wood',(side*10,yy,z),(.14,4.6,.20))
            for j in range(6):
                box('brick',(side*(11.3+(j%3)*.48),yy+.9,.35+(j//3)*.24),(.44,.65,.23))
            box('wood',(side*9,yy,.78),(.85,1.2,.22))
            rod('iron',(side*9-.48,yy-.35,.38),(side*9+.48,yy-.35,.38),.32)
            for dx in (-.32,.32):
                rod('wood',(side*9+dx,yy+.3,.75),(side*9+dx,yy+1.3,.95),.065)
    # Excavated carriageway and a timber lifting derrick in the foreground.
    box('soil',(-6,0,.09),(4.4,17,.18))
    box('darkwood',(-6,0,.19),(2.0,14,.08))
    for y in range(-7,8,2):
        box('wood',(-6,y,.29),(2.7,.16,.18))
        for x in (-7.8,-4.2):
            ball('soil',(x,y,.25),(.45,.85,.30))
    for y in (-4,-1,2):
        rod('wood',(-8,y,.2),(-6.8,0,6.6),.15)
    rod('wood',(-6.8,0,6.6),(-3.5,3,8.4),.16)
    rod('iron',(-3.5,3,8.4),(-3.5,3,2.1),.028)
    box('iron',(-3.5,3,1.8),(.6,.6,.6))

# Rails and overhead wiring. The rails follow the same axis in each period.
for x in (-.73,.73):
    box('iron',(x,8,.045),(.09,90,.045))
    box('chrome',(x,8,.07),(.036,90,.025))
for y in range(-32,52,10):
    x = -(roadwidth/2+.55)
    rod('iron',(x,y,.2),(x,y,6.3),.09)
    rod('iron',(x,y,6.2),(0,y,6.2),.035)
    rod('iron',(x,y,5.4),(x+1.3,y,6.2),.035)
    rod('iron',(-.1,y,6.2),(-.1,y+10,6.2),.018)
    rod('iron',(x,y,4.8),(x+.65,y,5.2),.06)
    ball('cream',(x+.65,y,5.12),(.18,.18,.28))
    box('iron',(x,y,.4),(.32,.32,.4))

def tram(cx,cy):
    box('iron',(cx,cy,.57),(1.75,5.9,.22))
    for yy in (-1.9,1.9):
        for xx in (-.77,.77):
            rod('iron',(cx+xx-.07,cy+yy,.38),(cx+xx+.07,cy+yy,.38),.34)
    box('red',(cx,cy,1.12),(1.9,6.1,.9))
    box('brass',(cx,cy,1.52),(1.96,6.15,.08))
    box('cream',(cx,cy,2.83),(1.95,6.2,.22))
    for side in (-1,1):
        for j in range(7):
            yy = cy-2.6+j*.86
            box('wood',(cx+side*.92,yy,2.18),(.12,.09,1.25))
            if j<6:
                box('glass',(cx+side*.90,yy+.43,2.18),(.045,.77,1.06))
    for yy in (-3.05,3.05):
        box('cream',(cx,cy+yy,2.16),(1.9,.12,1.3))
        box('glass',(cx,cy+yy*1.025,2.23),(1.38,.06,.93))
    box('darkwood',(cx,cy,3.01),(2.12,6.5,.19))
    box('wood',(cx,cy,3.16),(1.66,5.8,.15))
    rod('iron',(cx,cy+1,3.2),(cx,cy+2.5,6.15),.035)
    ball('brass',(cx,cy-3.18,1.32),(.18,.10,.18))
flush()
tram(0, 12 if era == 1930 else 19)
animate_group(flush(), 'Bonde em circulação', (0,-2,0))

def car(cx,cy, paint):
    # Rounded coachwork, separate wheel arches, running boards, radiator and lamps.
    box('iron',(cx,cy,.44),(1.58,3.7,.17))
    box(paint,(cx,cy+.38,.85),(1.53,2.24,.65))
    ball(paint,(cx,cy-.85,.92),(.72,1.04,.40))
    box(paint,(cx,cy-.95,.89),(1.22,1.5,.48))
    box('chrome',(cx,cy-1.78,.91),(.76,.12,.75))
    box('iron',(cx,cy-1.85,.91),(.62,.05,.62))
    for i in range(9):
        box('chrome',(cx-.28+i*.07,cy-1.89,.91),(.022,.04,.57))
    box(paint,(cx,cy+.4,1.35),(1.47,1.85,.56))
    ball(paint,(cx,cy+.43,1.60),(.76,1.02,.23))
    for side in (-1,1):
        box('glass',(cx+side*.748,cy+.43,1.47),(.04,1.63,.39))
        box(paint,(cx+side*.77,cy+.43,1.47),(.05,.075,.43))
        box('iron',(cx+side*.87,cy+.14,.49),(.29,2.48,.11))
        for yy in (-1.18,1.20):
            ball(paint,(cx+side*.75,cy+yy,.77),(.29,.57,.24))
            rod('rubber',(cx+side*.75,cy+yy,.40),(cx+side*1.0,cy+yy,.40),.38)
            rod('chrome',(cx+side*1.0,cy+yy,.40),(cx+side*1.02,cy+yy,.40),.19)
        ball('chrome',(cx+side*.54,cy-1.78,1.0),(.17,.13,.17))
        ball('cream',(cx+side*.54,cy-1.88,1.0),(.13,.06,.13))
    box('chrome',(cx,cy-1.99,.52),(1.85,.10,.11))
    box('glass',(cx,cy-.54,1.47),(1.22,.05,.37))
def period_car(cx, cy, late):
    # Original coachwork with separate early running boards or integrated late wings.
    paint = 'navy' if late else 'brown'
    box('iron',(cx,cy,.45),(1.55,3.8,.18))
    if late:
        # A rounded, sloping fastback shell, built from longitudinal sections.
        sections = [(-2.02,.56,.78,.23),(-1.75,.72,.91,.32),
                    (-.75,.77,1.00,.39),(-.35,.76,1.29,.62),
                    (.65,.75,1.30,.62),(1.33,.70,1.10,.44),(1.88,.55,.79,.23)]
        verts = []
        for yy,ww,zz,hh in sections:
            for j in range(20):
                a = 2*pi*j/20
                verts.append((cx+ww*math.cos(a),cy+yy,zz+hh*math.sin(a)))
        polys = [tuple(reversed(range(20))),tuple(range(120,140))]
        for k in range(6):
            for j in range(20):
                a=k*20+j; b=k*20+(j+1)%20
                polys.append((a,b,b+20,a+20))
        start = len(batches.setdefault(paint, ([],[]))[1])
        shape(paint,verts,polys)
        smooth_faces.setdefault(paint,[]).extend(range(start,start+len(polys)))
        for side in (-1,1):
            box('glass',(cx+side*.77,cy+.28,1.56),(.045,1.30,.43))
            box(paint,(cx+side*.735,cy+.31,1.57),(.06,.07,.49))
            rod('chrome',(cx+side*.73,cy-.37,1.34),(cx+side*.73,cy+.95,1.34),.028)
            ball('chrome',(cx+side*.73,cy+.51,1.23),(.045,.12,.045))
        shape('glass', [(-.60,0,0),(.60,0,0),(.53,.30,.48),(-.53,.30,.48)],
              [(0,1,2,3)],(cx,cy-.83,1.42))
        rod('chrome',(cx,cy-.83,1.42),(cx,cy-.53,1.90),.022)
        box('chrome',(cx,cy-2.02,.78),(1.08,.12,.37))
        for z in (.65,.73,.81,.89):
            box('iron',(cx,cy-2.09,z),(.94,.035,.035))
        rod('chrome',(cx,cy-1.98,1.01),(cx,cy-.87,1.37),.025)
        for side in (-1,1):
            ball(paint,(cx+side*.69,cy-1.62,.92),(.24,.39,.24))
            ball('chrome',(cx+side*.69,cy-1.91,.94),(.19,.10,.19))
            ball('cream',(cx+side*.69,cy-1.99,.94),(.145,.065,.145))
            rod('chrome',(cx+side*.78,cy-.48,1.24),(cx+side*.94,cy-.50,1.39),.025)
            ball('chrome',(cx+side*.95,cy-.50,1.4),(.07,.10,.075))
    else:
        box(paint,(cx,cy+.48,.89),(1.43,2.10,.70))
        box(paint,(cx,cy+.46,1.57),(1.37,1.87,1.03))
        box('darkwood',(cx,cy+.46,2.10),(1.50,2.04,.15))
        ball('darkwood',(cx,cy+.46,2.15),(.73,1.0,.13))
        box(paint,(cx,cy-1.17,.91),(.93,1.35,.65))
        box('iron',(cx,cy-1.87,.95),(.83,.10,.76))
        for j in range(11):
            box('brass',(cx-.36+j*.072,cy-1.94,.96),(.022,.045,.66))
        box('glass',(cx,cy-.49,1.71),(1.13,.06,.65))
        box('brass',(cx,cy-.54,1.71),(.035,.05,.67))
        for side in (-1,1):
            box('glass',(cx+side*.69,cy+.43,1.71),(.045,1.55,.65))
            for yy in (-.35,.45,1.19):
                box(paint,(cx+side*.72,cy+yy,1.70),(.07,.07,.75))
            box('iron',(cx+side*.86,cy+.03,.48),(.32,2.67,.11))
            ball('brass',(cx+side*.60,cy-1.77,1.04),(.17,.17,.17))
            ball('cream',(cx+side*.60,cy-1.89,1.04),(.12,.06,.12))
    for side in (-1,1):
        for yy in (-1.25,1.23):
            xx=cx+side*.84
            ball(paint,(xx,cy+yy,.78),(.26,.58,.22))
            rod('rubber',(xx-side*.11,cy+yy,.41),(xx+side*.14,cy+yy,.41),.39)
            rod('chrome',(xx+side*.14,cy+yy,.41),(xx+side*.16,cy+yy,.41),.23 if late else .11)
            if not late:
                for j in range(10):
                    a=2*pi*j/10
                    rod('trim',(xx+side*.165,cy+yy,.41),
                        (xx+side*.165,cy+yy+.29*math.cos(a),.41+.29*math.sin(a)),.018)
    box('chrome',(cx,cy-2.13,.46),(1.86,.12,.11))

if era in (1930,1945):
    flush()
    period_car(1.35 if era == 1930 else 3.1,-3,era == 1945)
    animate_group(flush(),'Automóvel de época',(0,-2.5,0))
else:
    sedan(3.1,-3,0,-2.5)
if era == 1945:
    sedan(-4.5,6,pi,2.8); sedan(6.3,12,0,-2.8)

def person(x,y,heading,variant):
    skin = random.choice(['skin1','skin2','skin3'])
    coat = random.choice(['navy','brown','linen','blue','clothred'])
    female = variant % 3 == 0
    worker = era == 1942 and variant % 2 == 0
    if worker: coat = 'linen'
    c,s = math.cos(heading),math.sin(heading)
    def P(a,b,z): return (x+c*a-s*b,y+s*a+c*b,z+.23)
    def B(k,a,b,z,sz):
        rot = Matrix.Rotation(heading,3,'Z')
        shape(k,sv,sf,P(a,b,z),sz,rot)
    B(coat,0,0,1.16,(.235,.145,.34))
    B(coat,0,0,1.38,(.23,.14,.15))
    B('linen',0,-.115,1.45,(.11,.045,.11))
    if not female:
        B('clothred',0,-.153,1.35,(.035,.025,.13))
    for z in (1.12,1.24,1.36):
        B('brass',0,-.15,z,(.018,.018,.018))
    B(skin,0,0,1.57,(.065,.065,.12))
    B(skin,0,-.012,1.72,(.128,.115,.165))
    B(skin,0,-.119,1.71,(.042,.05,.045))
    for side in (-1,1):
        B('hair',side*.049,-.108,1.75,(.018,.012,.012))
        B(skin,side*.12,0,1.71,(.032,.038,.052))
    B('hair',0,.02,1.81,(.132,.12,.09))
    if female and not worker:
        # Bell-shaped calf-length skirt.
        vv,ff = cylinder(16)
        vv = [(a*(1.35 if z<0 else .70),b*(1.35 if z<0 else .70),z) for a,b,z in vv]
        shape(coat,vv,ff,P(0,0,.83),(.25,.19,.48))
        B('hair',0,.11,1.72,(.095,.095,.09))
        if variant%2:
            B('cream',0,0,1.84,(.18,.17,.035))
    else:
        for side in (-1,1):
            off = side * (.10 if variant%2 else -.10)
            rod('brown',P(side*.10,0,.97),P(side*.10,off*.5,.55),.09)
            rod('brown',P(side*.10,off*.5,.55),P(side*.10,off,.13),.073)
        if not worker:
            B('brown',0,0,1.84,(.19,.17,.035))
            B('brown',0,0,1.89,(.12,.11,.08))
        else:
            B('linen',0,0,1.84,(.16,.15,.055))
    for side in (-1,1):
        rod(coat,P(side*.21,0,1.39),P(side*.26,side*.05,1.02),.071)
        rod(coat,P(side*.26,side*.05,1.02),P(side*.25,-.07,.88),.06)
        B(skin,side*.25,-.07,.85,(.06,.05,.075))
        B('darkwood',side*.10,-.055,.10,(.083,.16,.075))
        if female and not worker:
            box('darkwood',P(side*.28,-.06,.74),(.10,.15,.18))
for group in (-1,1):
    for i in range(17):
        side = -1 if i%2 else 1
        if side != group: continue
        x = side*(roadwidth/2+.65+random.random()*1.2)
        person(x,-18+i*3.5,random.choice([0,pi]),i)
    animate_group(flush(), 'Pedestres', (0,group*1.1,0))

flush()
world = bpy.data.worlds.new('Céu atlântico') if not bpy.data.worlds else bpy.data.worlds[0]
scene.world = world; world.use_nodes = True
world.node_tree.nodes.get('Background').inputs['Color'].default_value = rgba('b8d6e9')
world.node_tree.nodes.get('Background').inputs['Strength'].default_value = 1.05
bpy.ops.object.light_add(type='SUN', location=(0,0,25))
sun = bpy.context.object; sun.rotation_euler = (math.radians(32),math.radians(-28),math.radians(-35))
sun.data.energy = 3.2; sun.data.angle = math.radians(3)
sun.data.color = (1,.83,.64)
bpy.ops.object.camera_add()
camera = bpy.context.object; scene.camera = camera
camera.data.lens = 25; camera.data.sensor_width = 36
def aim(pos, target):
    camera.location = pos
    camera.rotation_euler = (Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
aim((0,-20,1.95),(0,10,3.3))
camera.keyframe_insert(data_path='location',frame=1)
camera.keyframe_insert(data_path='rotation_euler',frame=1)
aim((.18,-17.6,1.95),(0,10,3.3))
camera.keyframe_insert(data_path='location',frame=16)
camera.keyframe_insert(data_path='rotation_euler',frame=16)
scene.render.engine = 'CYCLES'
scene.cycles.samples = 12 if still else 6
scene.cycles.use_denoising = True
scene.render.resolution_x = 960; scene.render.resolution_y = 540
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'AgX'
scene.render.image_settings.file_format = 'PNG'
scene.render.fps = 2
if still:
    scene.frame_set(8)
    scene.render.filepath = os.path.join(out, str(era)+'.png')
    bpy.ops.render.render(write_still=True)
else:
    scene.frame_start = 1; scene.frame_end = 16
    scene.frame_step = 2
    scene.render.filepath = os.path.join(out, str(era)+'_')
    bpy.ops.render.render(animation=True)
