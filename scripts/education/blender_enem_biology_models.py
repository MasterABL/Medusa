import bpy, math, os
from mathutils import Vector
OUT=os.path.abspath('public/lessons')
os.makedirs(OUT,exist_ok=True)

def clear():
 bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
 for d in bpy.data.materials: bpy.data.materials.remove(d)

def mat(name,color,rough=.32,metal=0,trans=0,emission=0):
 m=bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*color,1); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
 if trans: p.inputs['Transmission Weight'].default_value=trans; p.inputs['IOR'].default_value=1.38
 if emission: p.inputs['Emission Color'].default_value=(*color,1); p.inputs['Emission Strength'].default_value=emission
 return m

def uv(name,loc,scale,material,segments=48,rings=32):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings, location=loc); o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(material);bpy.ops.object.shade_smooth();return o

def cutaway(o,threshold=.58):
 # Open a broad viewing window on the camera-facing side so the inner structures remain legible.
 mesh=o.data;remove=[p for p in mesh.polygons if p.center.y>threshold and abs(p.center.x)<o.scale.x*.9]
 for p in remove:p.select=True
 mesh.polygons.foreach_set('select',[p.select for p in mesh.polygons]);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.delete(type='ONLY_FACE');bpy.ops.object.mode_set(mode='OBJECT')

def cylinder(name,a,b,r,material,verts=24):
 d=Vector(b)-Vector(a);mid=(Vector(a)+Vector(b))/2
 bpy.ops.mesh.primitive_cylinder_add(vertices=verts,radius=r,depth=d.length,location=mid);o=bpy.context.object;o.name=name;o.rotation_mode='QUATERNION';o.rotation_quaternion=d.to_track_quat('Z','Y');o.data.materials.append(material);bpy.ops.object.shade_smooth();return o

def curve(name,pts,r,material):
 cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=3;cu.resolution_u=24
 sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
 for bp,p in zip(sp.bezier_points,pts):bp.co=p;bp.handle_left_type='AUTO';bp.handle_right_type='AUTO'
 ob=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(ob);ob.data.materials.append(material);return ob

def animate_move(o,start,end,f1=1,f2=120):
 o.location=start;o.keyframe_insert('location',frame=f1);o.location=end;o.keyframe_insert('location',frame=f2)
 for fc in o.animation_data.action.fcurves:
  for k in fc.keyframe_points:k.interpolation='BEZIER'

def common():
 bpy.ops.object.camera_add(location=(8,7,8));cam=bpy.context.object;cam.name='Camera';cam.rotation_euler=(Vector((0,0,0))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=48;bpy.context.scene.camera=cam
 for name,loc,power,color,size in [('Key', (4,5,8),1500,(.68,.86,1),7),('Fill',(-5,2,4),1050,(1,.40,.23),6),('Rim',(0,4,-6),1700,(.18,.68,1),5)]:
  bpy.ops.object.light_add(type='AREA',location=loc);l=bpy.context.object;l.name=name;l.data.energy=power;l.data.color=color;l.data.shape='DISK';l.data.size=size;l.rotation_euler=(Vector((0,0,0))-l.location).to_track_quat('-Z','Y').to_euler()
 s=bpy.context.scene;s.render.engine='BLENDER_EEVEE_NEXT';s.render.resolution_x=900;s.render.resolution_y=720;s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.film_transparent=True;s.render.resolution_percentage=100
 s.view_settings.view_transform='AgX';s.frame_start=1;s.frame_end=120;s.render.fps=30

def export(filename):
 bpy.context.scene.frame_set(1);bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,filename),export_format='GLB',use_selection=True,export_animations=True,export_apply=True,export_yup=True)

def cell_overview():
 clear();mem=mat('Membrana fosfolipidica | bicamada',(.1,.71,.69),.22,0,.22);cyto=mat('Citoplasma translúcido',(.12,.35,.48),.4,0,.18);nuc=mat('Envelope nuclear',(.29,.46,.91),.22,0,.18);inside=mat('Cromatina',(.25,.1,.57));mit=mat('Cristas mitocondriais',(.95,.37,.12));mt=mat('Matriz mitocondrial',(.38,.08,.09));er=mat('Retículo endoplasmático',(.19,.66,.8));gol=mat('Complexo de Golgi',(.99,.61,.22));rib=mat('Ribossomo',(.89,.91,.76));ves=mat('Vesícula',(.8,.26,.64),.2,0,.2);floor=mat('Luz ciano',(.1,.7,.78),.2,0,0,.35)
 cell=uv('Citoplasma — célula eucariótica',(0,0,0),(3.4,2.3,2.55),cyto,80,56);shell=uv('Membrana plasmática — corte', (0,0,0),(3.48,2.37,2.62),mem,80,56);cutaway(cell);cutaway(shell);shell.modifiers.new('Espessura de bicamada','SOLIDIFY').thickness=.08
 # open viewing cut-away via hide upper/front quadrant (transparent overall, clear organelles)
 shell.data.materials[0].surface_render_method='DITHERED'
 n=uv('Núcleo',(-.55,.1,.15),(1.22,1.03,1.1),nuc,64,48);uv('Nucléolo',(-.3,.0,.28),(.38,.34,.36),inside);uv('Cromatina',(-.95,.38,.36),(.25,.18,.12),rib)
 for i in range(12):
  a=i*math.tau/12; uv('Poro nuclear',(-.55+1.2*math.cos(a),.1+1.01*math.sin(a),.15),(.07,.07,.08),floor,20,12)
 for j,(x,y,z) in enumerate([(1.5,.25,.2),(1.35,-.55,-.45),(-1.85,-.4,.45)]):
  m=uv(f'Mitocôndria {j+1}',(x,y,z),(.85,.4,.43),mt);m.rotation_euler[2]=j*.7
  for k in range(6):
   xx=x-.55+k*.2;curve('Crista mitocondrial',[(xx,y+.20,z+.12),(xx+.08,y+.32,z),(xx,y+.20,z-.13)],.035,mit)
 # ER sheets, with ribosomes
 for j in range(5):
  x=-.9+j*.25;curve('Retículo endoplasmático rugoso',[(x,-1.45,-.45),(x+.2,-1.57,.05),(x,-1.42,.55)],.075,er)
  for k in range(3):uv('Ribossomo', (x+(k-1)*.08,-1.53,-.32+k*.22),(.07,.07,.07),rib,16,12)
 for i in range(5):
  x=.35+i*.22;curve('Cisterna do Golgi',[(x,-.25,-1.55),(x+.12,.05,-1.66),(x,.32,-1.5)],.09,gol)
 # Small macromolecular crowding points provide scale and depth cues without obscuring the organelles.
 for i in range(64):
  a=i*2.399;rad=.45+(i%7)*.18;px=math.cos(a)*rad;py=-.35+(i%5)*.12;pz=math.sin(a)*rad
  uv('Citosol — macromolécula', (px,py,pz),(.025,.025,.025),rib,10,8)
 # animated vesicle moving from ER/Golgi to plasma membrane
 v=uv('Vesícula secretora em trânsito',(.55,-.3,-.85),(.17,.17,.17),ves,24,16);animate_move(v,(.55,-.3,-.85),(2.5,-.2,-.2))
 common();export('enem-cell-overview.glb')

def cell_organelles():
 clear();blue=mat('Núcleo e cromatina',(.28,.32,.82));red=mat('Mitocôndria',(.72,.18,.13));gold=mat('Golgi',(.97,.55,.15));cyan=mat('Retículo',(.12,.57,.74));white=mat('Ribossomos',(.86,.9,.92));pink=mat('Vesículas',(.84,.23,.55),.2,0,.15);glow=mat('Fluxo de energia',(.96,.66,.13),.25,0,0,1.1)
 uv('Núcleo',(-1.9,.15,0),(.85,.85,.85),blue);uv('Nucléolo',(-2,.18,.18),(.23,.23,.23),gold)
 for k in range(3):
  m=uv('Mitocôndria com cristas',(-.25,.7-k*.7,0),(.62,.3,.34),red);m.rotation_euler[2]=k*.4
  for i in range(4):curve('Crista',[( -.68+i*.25,.7-k*.7+.12,.06),(-.55+i*.25,.7-k*.7+.22,0),(-.48+i*.25,.7-k*.7+.08,-.08)],.028,gold)
 for j in range(4):curve('Retículo endoplasmático',[(.7,-1+j*.34,-.4),(.95,-.75+j*.34,.1),(1.15,-.25+j*.34,-.25),(1.35,.25+j*.34,.3)],.065,cyan)
 for j in range(16):uv('Ribossomo',(.78+(j%4)*.15,-1+(j//4)*.22,-.37),(.045,.045,.045),white,12,8)
 for j in range(5):curve('Golgi — cisterna',[(2.15,-.65+j*.27,-.25),(2.5,-.55+j*.27,.0),(2.8,-.65+j*.27,.25)],.07,gold)
 for i in range(4):
  v=uv('Vesícula | fluxo ER → Golgi → membrana',(.9,-.7+i*.35,.1),(.13,.13,.13),pink,20,12);animate_move(v,(.9,-.7+i*.35,.1),(2.9,-.7+i*.35,.5),1,120)
 for i in range(3):
  o=uv('ATP / energia mitocondrial',(-.4,.8-i*.55,.4),(.09,.09,.09),glow,16,12);animate_move(o,(-.4,.8-i*.55,.4),(1.1,.6-i*.55,.35))
 common();export('enem-cell-organelles.glb')

def cell_membrane():
 clear();head=mat('Cabeças hidrofílicas',(.18,.78,.83),.2,0,.1);tail=mat('Caudas hidrofóbicas',(.88,.64,.22));prot=mat('Proteína integral',(.58,.34,.88),.24);ion=mat('Íon sódio',(.23,.7,1),.15,0,.0,1.2);atp=mat('ATP',(.97,.56,.13),.2,0,0,.8)
 # bilayer flat with arranged heads/tails
 for row,z in enumerate([-.45,.45]):
  for i in range(19):
   x=-3.3+i*.37
   uv('Cabeça polar — fosfolipídio',(x,0,z),(.12,.12,.12),head,16,12)
   inward=-1 if row==1 else 1
   for offset in [-.045,.045]:curve('Cauda apolar — cadeia lipídica',[(x+offset,0,z),(x+offset*1.2,0,z+inward*.20),(x+offset*.6,0,z+inward*.40)],.028,tail)
 channel=uv('Canal proteico',(-.9,0,0),(.3,.43,.9),prot);channel2=uv('Canal interior',(-.9,0,0),(.13,.25,.82),mat('Interior aquoso',(.1,.85,.92),.15,0,.12))
 pump=uv('Bomba de transporte ativo',(1.5,0,0),(.43,.43,.95),mat('Bomba ATPase',(.85,.3,.3),.2));
 for i in range(5):
  n=uv('Íon atravessando canal',(-1.6+i*.18,0,1.25),(.09,.09,.09),ion,16,12);animate_move(n,(-1.6+i*.18,0,1.25),(-.9+i*.12,0,-1.2),1,120)
 for i in range(3):
  n=uv('ATP usado pela bomba',(1.5+i*.16,0,-1.25),(.12,.12,.12),atp,16,12);animate_move(n,(1.5+i*.16,0,-1.25),(1.5+i*.16,0,1.25),1,120)
 common();export('enem-cell-membrane.glb')

def immunity_barrier():
 clear();tissue=mat('Epitélio — células de barreira',(.53,.36,.77),.25,0,.1);tight=mat('Junções celulares',(.96,.61,.78));path=mat('Patógeno envelopado',(.26,.68,.2),.24);spike=mat('Proteínas de superfície',(.97,.37,.18));phag=mat('Fagócito',(.23,.62,.78),.22,0,.12);pseud=mat('Pseudópodes',(.36,.77,.87),.2,0,.15);signal=mat('Sinal inflamatório',(.98,.57,.11),.1,0,0,1.1)
 # tissue barrier, leave narrow central junction, shown in 3D tissue slab
 for row in range(2):
  for i in range(6):
   x=(i-2.5)*.78
   if i==2: x-=.28
   uv('Célula epitelial — barreira',(x,0,-.2+row*.85),(.37,.24,.39),tissue)
 # visible junction line
 for z in [-.2,.65]:cylinder('Junção entre células',(-.18,-.24,z),(.18,-.24,z),.055,tight)
 virus=uv('Patógeno — aproximação e invasão',(-2.7,-.2,.2),(.34,.34,.34),path)
 for i in range(12):
  a=i*math.tau/12;end=( -.2+.40*math.cos(a),-.2+.40*math.sin(a),.2+.40*math.sin(a*2));cylinder('Espícula viral',(-2.7,-.2,.2),(-2.7+end[0]+.2,end[1],end[2]),.045,spike,12)
 animate_move(virus,(-2.7,-.2,.2),(.5,-.2,.2))
 # phagocyte arrives, wraps pathogen: independent arms animate outward around virus
 cell=uv('Macrófago — fagócito inato',(1.8,-.6,.1),(.68,.48,.6),phag)
 arms=[]
 for i in range(6):
  a=i*math.tau/6;st=(1.8+.45*math.cos(a),-.6, .1+.4*math.sin(a));en=(.45+.62*math.cos(a),-.6,.2+.62*math.sin(a));o=curve('Pseudópode de fagocitose',[st,((st[0]+en[0])/2,-.6,(st[2]+en[2])/2),en],.11,pseud);arms.append(o)
  o.scale=(.25,.25,.25);o.keyframe_insert('scale',frame=1);o.scale=(1,1,1);o.keyframe_insert('scale',frame=85)
 for i in range(5):
  s=uv('Citocina — sinal imune',(.6,-.4+i*.18,.9),(.07,.07,.07),signal,14,10);animate_move(s,(.6,-.4+i*.18,.9),(-.8,-.4+i*.18,1.5))
 common();export('enem-immunity-barrier.glb')

def y_antibody(parent,center,material,label):
 x,y,z=center
 cylinder(label+' haste',(x,y,z),(x,y+.72,z),.08,material)
 cylinder(label+' braço esquerdo',(x,y+.68,z),(x-.42,y+1.12,z),.08,material)
 cylinder(label+' braço direito',(x,y+.68,z),(x+.42,y+1.12,z),.08,material)
 for px in [x-.42,x+.42]:uv('Região variável — ligação ao antígeno',(px,y+1.12,z),(.13,.13,.13),material,20,12)

def immunity_bind():
 clear();virusmat=mat('Patógeno',(.29,.67,.2));sp=mat('Antígeno de superfície',(.98,.48,.18));ab=mat('Anticorpo específico',(.2,.71,.91));cell=mat('Célula apresentadora',(.63,.33,.76),.25,0,.12);glow=mat('Reconhecimento',(.95,.76,.18),.15,0,0,.7)
 v=uv('Patógeno com antígenos',(1.7,0,0),(.72,.72,.72),virusmat)
 for i in range(10):
  a=i*math.tau/10;pos=(1.7+.72*math.cos(a),.72*math.sin(a),.72*math.sin(a*2));uv('Antígeno viral',pos,(.13,.13,.13),sp,18,12)
 # antigen presenting dendritic cell and MHC presentation
 apc=uv('Célula apresentadora de antígeno',(0,-.1,-1.65),(1,.4,.55),cell)
 uv('Complexo MHC + peptídeo',(0,.3,-1.1),(.24,.14,.3),glow)
 for i in range(4):
  p=uv('Citocina de comunicação',(i*.13-.2,.5,-1.1),(.06,.06,.06),glow,12,8);animate_move(p,(i*.13-.2,.5,-1.1),(i*.3-.45,1.6,-.5))
 common();export('enem-immunity-antibody.glb')

def immunity_memory():
 clear();bmat=mat('Linfócito B de memória',(.24,.53,.91),.25,0,.1);plasma=mat('Plasmócito',(.58,.31,.83),.23,0,.1);ant=mat('Anticorpo secretado',(.2,.82,.87));antigen=mat('Antígeno vacinal',(.98,.58,.13));
 memory=uv('Linfócito B de memória',(-1.45,0,0),(.58,.58,.58),bmat)
 vaccine=uv('Antígeno apresentado pela vacina',(-2.75,.2,.3),(.18,.18,.18),antigen,20,14);animate_move(vaccine,(-2.75,.2,.3),(-1.95,.12,.2),1,42)
 plasmaCell=uv('Plasmócito produtor de anticorpos',(.65,0,0),(.72,.62,.65),plasma)
 # activation progression: plasma cell appears as memory cell activates
 plasmaCell.scale=(.05,.05,.05);plasmaCell.keyframe_insert('scale',frame=1);plasmaCell.scale=(.72,.62,.65);plasmaCell.keyframe_insert('scale',frame=55)
 for i in range(9):
  x=.65+(i%3)*.32;y=.05+(i//3)*.32;z=.75
  g=bpy.data.objects.new('Anticorpo Y — resposta secundária',None);bpy.context.collection.objects.link(g);g.location=(.65,.1,.1);g.empty_display_type='SPHERE';g.empty_display_size=.1
  y_antibody(None,(0,0,0),ant,'Anticorpo Y')
  # shift newly created antibody elements right/up and animate secretion
  new=[o for o in bpy.context.scene.objects if o.name.startswith('Anticorpo Y') or o.name.startswith('braço') or o.name.startswith('haste') or o.name.startswith('Região variável')]
  # simpler capture last 5 objects and move toward surrounding area
  for o in new[-5:]:
   o.location+=Vector((.65,.15,.65));animate_move(o,o.location.copy(),o.location+Vector((x-.65,y,z-.1)),55+i*3,120)
 common();export('enem-immunity-memory.glb')

for fn in [cell_overview,cell_organelles,cell_membrane,immunity_barrier,immunity_bind,immunity_memory]:fn()
