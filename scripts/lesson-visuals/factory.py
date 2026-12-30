import bpy, math, os
from mathutils import Vector
from math import radians, pi
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
S=bpy.context.scene
S.render.engine='CYCLES'; S.cycles.samples=128; S.cycles.use_denoising=False
S.render.resolution_x=1400; S.render.resolution_y=680; S.render.resolution_percentage=100
S.render.fps=24; S.frame_start=1; S.frame_end=192
S.world.color=(0.24,0.24,0.24)
S.view_settings.view_transform='AgX'
def mat(name,c,metal=0,rough=.4,em=0):
 m=bpy.data.materials.new(name); m.diffuse_color=(*c,1); m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF'); p.inputs['Base Color'].default_value=(*c,1); p.inputs['Metallic'].default_value=metal; p.inputs['Roughness'].default_value=rough
 if em: p.inputs['Emission Color'].default_value=(*c,1); p.inputs['Emission Strength'].default_value=em
 return m
steel=mat('Powder-coated dark steel',(.055,.10,.13),.55,.32)
silver=mat('Brushed aluminum',(.58,.65,.67),.8,.27)
light=mat('Warm ivory enamel',(.78,.82,.77),.18,.35)
teal=mat('Petrol blue enamel',(.025,.26,.29),.35,.29)
orange=mat('Safety orange',(.92,.28,.055),.2,.35)
rubber=mat('Conveyor rubber',(.025,.035,.044),.05,.7)
floor=mat('Concrete',(.31,.36,.38),.04,.78)
base=mat('Dark foundation',(.055,.095,.12),.25,.42)
yellow=mat('Safety marking',(.94,.68,.09),.08,.5)
boxmat=mat('Kraft product',(.65,.40,.17),0,.72)
tape=mat('Packing tape',(.89,.76,.47),0,.45)
screen=mat('Display glass',(.015,.05,.065),.1,.2)
green=mat('Green status',(.08,.76,.32),0,.28,2)
red=mat('Amber status',(.95,.24,.024),0,.25,2)
white=mat('Text',(.89,.95,.95),0,.45,.15)
def addmat(o,m): o.data.materials.append(m); return o
def cube(name,loc,dim,m,bevel=.025):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc); o=bpy.context.object;o.name=name;o.dimensions=dim
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if bevel:
  b=o.modifiers.new('Machined edges','BEVEL');b.width=bevel;b.segments=3
  o.modifiers.new('Weighted normal','WEIGHTED_NORMAL')
 return addmat(o,m)
def cyl(name,loc,r,d,m,rot=(0,0,0),vertices=32):
 bpy.ops.mesh.primitive_cylinder_add(vertices=vertices,radius=r,depth=d,location=loc,rotation=rot);o=bpy.context.object;o.name=name
 for p in o.data.polygons:p.use_smooth=True
 b=o.modifiers.new('Edge radius','BEVEL');b.width=min(.015,r/5);b.segments=2;o.modifiers.new('Weighted normal','WEIGHTED_NORMAL')
 return addmat(o,m)
def label(name,body,loc,size,m=white,rot=(pi/2,0,0)):
 cu=bpy.data.curves.new(name,'FONT');cu.body=body;cu.size=size;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=.001
 o=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(o);o.location=loc;o.rotation_euler=rot;addmat(o,m);return o
def rod(name,a,b,r,m):
 a,b=Vector(a),Vector(b);v=b-a;o=cyl(name,(a+b)/2,r,v.length,m);o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return o
def plate(x,text1,text2):
 cube('Station sign',(x,-2.13,.46),(2.35,.11,.66),steel,.05)
 label('Station name',text1,(x,-2.19,.56),.18)
 label('Throughput',text2,(x,-2.19,.32),.135,white)
def machine(x,kind,color):
 # Base, four feet, gantry, housing with machined panels
 for dx in (-.83,.83):
  for y in (-.82,.82):
   cube('Floor anchor',(x+dx,y,.16),(.24,.24,.12),silver,.015)
   cube('Machine leg',(x+dx,y,.47),(.15,.15,.60),steel,.02)
 cube('Machine base',(x,0,.79),(2.02,1.86,.23),steel,.05)
 for dx in (-.84,.84):
  for y in (-.72,.72):cube('Upright',(x+dx,y,1.73),(.15,.17,1.7),color,.035)
 cube('Upper enclosure',(x,0,2.62),(2.03,1.88,.45),color,.08)
 cube('Upper inset',(x,-.96,2.60),(1.66,.05,.24),light,.025)
 label('Machine ID',kind,(x,-.99,2.60),.15,steel)
 cube('Back cabinet',(x,.76,1.7),(1.65,.30,1.32),light,.04)
 for k in range(6):cube('Vent',(x-.39+k*.155,.59,2.10),(.09,.024,.23),steel,.009)
 # Side console and buttons
 cube('Control console',(x+.81,-.93,1.67),(.48,.26,.67),steel,.055)
 cube('Console display',(x+.81,-1.07,1.82),(.35,.025,.22),screen,.012)
 for j in range(3): cube('Display bars',(x+.70+j*.10,-1.09,1.78+j*.035),(.058,.014,.058+j*.035),green,.002)
 for j,c in enumerate((green,red,yellow)):cyl('Control button',(x+.66+j*.15,-1.077,1.5),.045,.04,c,(pi/2,0,0))
 cyl('Status tower stem',(x+.72,.54,2.96),.045,.25,steel)
 cyl('Signal bottom',(x+.72,.54,3.12),.08,.13,green if kind!='PRENSA' else red)
 cyl('Signal cap',(x+.72,.54,3.21),.083,.045,steel)
 # rails at entrance
 for y in (-.57,.57):cube('Guide rail',(x,y,1.15),(2.05,.065,.09),silver,.012)
 if kind=='PRENSA':
  cyl('Hydraulic actuator',(x,0,2.15),.27,.6,silver)
  cyl('Piston',(x,0,1.75),.13,.46,steel)
  press=cube('Press head',(x,0,1.55),(.83,.85,.17),orange,.035)
  for f,z in [(1,1.62),(24,1.62),(36,1.34),(48,1.62),(72,1.62),(84,1.34),(96,1.62),(120,1.62),(132,1.34),(144,1.62),(168,1.62),(180,1.34),(192,1.62)]:
   press.location.z=z;press.keyframe_insert(data_path='location',frame=f)
 elif kind=='CORTE':
  cyl('Cutting head',(x,0,1.91),.20,.48,silver)
  cube('Cutting module',(x,0,1.64),(.54,.53,.25),orange,.025)
 else:
  for y in (-.32,.32):
   cyl('Finishing roller',(x,y,1.49),.16,.75,silver,(0,pi/2,0))
 # industrial safety stripes
 for i in range(8):
  ob=cube('Hazard stripe',(x-.72+i*.20,-.941,.80),(.10,.025,.13),yellow,.002); ob.rotation_euler.y=.35
def belt(a,b):
 x=(a+b)/2;length=b-a
 cube('Belt core',(x,0,.93),(length,1.08,.12),rubber,.06)
 for y in (-.59,.59):
  cube('Conveyor aluminum frame',(x,y,.88),(length,.12,.27),silver,.035)
  for i in range(int(length/.9)+1):
   xx=a+.12+i*.9
   if xx>b:continue
   cyl('Fastener',(xx,y*1.11,.89),.025,.035,steel,(pi/2,0,0),16)
 for i in range(int(length/.23)):
  xx=a+.14+i*.23
  cyl('Roller',(xx,0,1.0),.068,1.02,silver,(pi/2,0,0),16)
 for xx in [a+.24,b-.24]:
  for y in (-.48,.48):
   cube('Conveyor leg',(xx,y,.48),(.13,.13,.67),steel,.012)
   cube('Conveyor foot',(xx,y,.14),(.31,.28,.10),silver,.015)
  rod('Cross bracing',(xx,-.48,.35),(xx,.48,.35),.035,steel)
def parcel(name,x,y,z):
 o=cube(name,(x,y,z),(.45,.59,.35),boxmat,.025)
 t=cube('Tape on '+name,(x,y,z+.18),(.10,.60,.009),tape,.002)
 t.parent=o;t.matrix_parent_inverse=o.matrix_world.inverted()
 return o
def move(o,frames):
 for f,x in frames:o.location.x=x;o.keyframe_insert(data_path='location',frame=f)
 for fc in o.animation_data.action.fcurves:
  for k in fc.keyframe_points:k.interpolation='LINEAR'
# Factory floor
cube('Foundation',(0,0,-.20),(16.1,5.9,.45),base,.15)
cube('Factory slab',(0,0,.06),(15.86,5.65,.13),floor,.10)
for y in (-1.48,1.48):cube('Walkway line',(0,y,.135),(15.5,.055,.012),yellow,.003)
for x in [-7.4,-5.5,-2.5,1.5,5.5,7.4]:
 for y in (-1.8,1.8):cube('Floor dash',(x,y,.135),(.34,.07,.013),light,.002)
for a,b in [(-7.1,-4.9),(-3.1,-.95),(.95,3.12),(4.9,7.1)]:belt(a,b)
for x,kind,c in [(-4,'CORTE',teal),(0,'PRENSA',orange),(4,'ACABAMENTO',teal)]:machine(x,kind,c)
for x,n,rate in [(-4,'01   Preparação','6 peças/min'),(0,'02   Gargalo','3 peças/min'),(4,'03   Acabamento','6 peças/min')]:plate(x,n,rate)
# Infeed pallet and finished goods storage on back
for x in (-6.5,6.5):
 for dx in (-.38,0,.38):cube('Pallet runner',(x+dx,2.12,.20),(.13,.78,.12),boxmat,.015)
 for dy in (-.25,0,.25):cube('Pallet deck',(x,2.12+dy,.30),(.99,.15,.1),boxmat,.008)
 for j in range(2):
  for i in range(2):parcel('Pallet carton',x+(-.26+.52*i),2.12,.52+j*.36)
# Queue: clear buildup upstream of orange machine
for i,x in enumerate([-2.9,-2.35,-1.8,-1.25]):
 o=parcel('Queue piece %02d'%i,x,0,1.25)
 move(o,[(1,x-.14),(60,x),(192,x)])
for i,x in enumerate([-6.9,-5.95]):
 o=parcel('Incoming piece %02d'%i,x,0,1.25);move(o,[(1,x),(72,x+.70),(144,x+1.13),(192,x+1.2)])
for i,x in enumerate([1.25,5.1]):
 o=parcel('Finished piece %02d'%i,x,0,1.25);move(o,[(1,x),(40,x+.30),(96,x+.9),(192,min(x+1.7,6.8))])
# Small motor and pipes at rear (industrial silhouette)
for x in (-4,0,4):
 cyl('Motor',(x+1.0,.76,.82),.22,.40,steel,(0,pi/2,0))
 for i in range(5):cyl('Motor cooling fins',(x+.86+i*.06,.76,.82),.235,.024,silver,(0,pi/2,0))
 rod('Service conduit',(x,.91,1.0),(x,.91,2.4),.052,orange)
# Stage
cube('Studio floor',(0,0,-.54),(200,200,.18),mat('Studio',(.105,.16,.19),0,.65),0)
def area(name,loc,power,colour,size,target=(0,0,0)):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.color=colour;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Large softbox',(-5,-8,11),2700,(1,.90,.78),9)
area('Cool overhead',(4,5,9),3000,(.70,.89,1),7)
area('Front fill',(5,-7,6),1200,(.75,.90,1),7)
bpy.ops.object.camera_add(location=(3,-18,11));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,1.15))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=17.5;S.camera=cam
S.frame_set(95)
S.render.image_settings.file_format='PNG';S.render.filepath=os.path.join(OUT,'Medusa-fabrica-gargalo.png')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'Medusa-fabrica-gargalo.blend'))
bpy.ops.render.render(write_still=True)
# Export web-ready animated geometry, without studio floor/lights/camera or text (HTML labels are accessible).
bpy.ops.object.select_all(action='DESELECT')
for o in S.objects:
 if o.type=='MESH' and o.name!='Studio floor':o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'Medusa-fabrica-gargalo.glb'),export_format='GLB',use_selection=True,export_animations=True,export_apply=True)
