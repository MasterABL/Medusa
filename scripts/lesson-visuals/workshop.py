import bpy, math, os
from mathutils import Vector
from math import radians, pi
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
S=bpy.context.scene
S.render.engine='CYCLES'; S.cycles.samples=80; S.cycles.use_denoising=False
S.render.resolution_x=1400; S.render.resolution_y=820; S.render.resolution_percentage=100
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
wood=mat('Warm oak',(.48,.25,.10),0,.5)
endgrain=mat('Wood cut ends',(.67,.40,.19),0,.6)
wall=mat('Soft workshop plaster',(.48,.51,.48),0,.83)
leather=mat('Workshop apron leather',(.17,.08,.045),0,.65)
cream=mat('Canvas',(.83,.76,.61),0,.72)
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
# Workshop diorama: one craftsperson's workbench, one workpiece, no conveyor.
cube('Plinth',(0,0,-.20),(10.6,6.2,.45),base,.16)
cube('Workshop floor',(0,0,.065),(10.3,5.9,.15),floor,.10)
for i in range(19):
 y=-2.78+i*.31;cube('Timber floor board',(0,y,.15),(10.1,.298,.035),wood,.012)
 for x in [-3.4,-.1,3.2]:cube('Floor seam',(x+(i%2)*.7,y,.17),(.025,.28,.005),steel,.001)
# Workshop backdrop and window; walls low enough to keep scene readable
cube('Back wall',(0,2.77,1.6),(10.1,.18,2.9),wall,.055)
cube('Left wall',(-5.0,1.0,1.6),(.18,3.65,2.9),wall,.055)
cube('Wall trim',(0,2.62,.31),(10,.12,.24),wood,.02)
# window mounted on wall
cube('Window frame',(2.8,2.63,2.14),(2.8,.12,1.42),wood,.04)
cube('Window glass',(2.8,2.54,2.14),(2.54,.02,1.18),mat('Daylight window',(.61,.83,.86),0,.2,.65),.005)
for x in (1.55,2.8,4.05):cube('Window mullion',(x,2.49,2.14),(.07,.07,1.22),light,.01)
cube('Window crossbar',(2.8,2.49,2.14),(2.6,.07,.06),light,.01)
# Raw lumber rack, at left
for x in (-4.4,-2.7):
 for y in (1.5,2.3):cube('Lumber rack upright',(x,y,1.25),(.11,.12,2.12),steel,.014)
for z in (.42,1.09,1.78):
 cube('Lumber shelf',(-3.55,1.9,z),(1.95,.94,.10),wood,.02)
 for i in range(4):cube('Timber plank',(-3.55,1.58+i*.19,z+.11),(1.73,.16,.09),endgrain,.017)
# joiner's bench center
for x in (-1.35,1.35):
 for y in (-.47,.65):
  cube('Workbench leg',(x,y,.65),(.18,.18,1.03),wood,.035)
 cube('Workbench stretcher',(x,.09,.38),(.13,1.1,.13),wood,.022)
cube('Workbench lower shelf',(0,.09,.46),(2.75,1.0,.10),wood,.025)
cube('Workbench top',(0,.09,1.28),(3.25,1.45,.18),endgrain,.06)
for i in range(8):cube('Workbench plank seam',(-1.4+i*.4,.09,1.375),(.015,1.33,.008),wood,.002)
# vise and a wooden blank under work
cube('Vise body',(1.27,-.73,1.2),(.55,.43,.25),teal,.04)
for x in (1.02,1.53):cube('Vise jaw',(x,-.73,1.39),(.12,.48,.12),silver,.015)
rod('Vise handle',(1.26,-.98,1.10),(1.26,-1.34,1.10),.035,silver)
cube('Workpiece',(0.02,.02,1.48),(1.12,.48,.18),wood,.025)
# hand plane, hammer and saw at bench
cube('Hand plane sole',(-.75,.43,1.41),(.47,.22,.09),steel,.02)
cube('Hand plane body',(-.75,.43,1.50),(.33,.19,.13),teal,.025)
cyl('Plane knob',(-.86,.43,1.62),.07,.12,wood)
rod('Hammer handle',(.56,.48,1.48),(.86,.57,1.48),.04,wood)
cube('Hammer head',(.88,.57,1.50),(.12,.25,.11),steel,.02)
saw=cube('Saw blade',(-.28,-.35,1.42),(.70,.18,.025),silver,.005);saw.rotation_euler.z=-.2
cube('Saw handle',(-.68,-.28,1.45),(.20,.19,.07),wood,.035)
# Tool rack with individual tools
cube('Pegboard',(0,2.59,2.05),(3.22,.10,1.38),wood,.045)
for i in range(9):
 for j in range(4):cyl('Peg hole',(-1.4+i*.35,2.52,1.54+j*.30),.025,.015,steel,(pi/2,0,0),12)
for x,length in [(-1.1,.69),(-.56,.42),(.05,.53),(.66,.42),(1.12,.63)]:
 rod('Hanging tool shaft',(x,2.41,1.65),(x,2.41,1.65+length),.028,silver)
 cyl('Tool wooden handle',(x,2.41,1.65),.055,.21,wood)
cube('Tool mallet head',(.66,2.41,2.1),(.24,.15,.15),wood,.035)
# Finished wooden chair (single unique workpiece)
cx=3.3;cy=-.45
for dx in (-.46,.46):
 for dy in (-.43,.43):
  cube('Chair leg',(cx+dx,cy+dy,.67),(.10,.10,1.00),wood,.025)
  if dy>0:cube('Chair back upright',(cx+dx,cy+dy,1.65),(.10,.1,.97),wood,.025)
for dx in (-.46,.46):
 cube('Chair side stretcher',(cx+dx,cy,.60),(.08,.86,.09),wood,.015)
for k in range(5):cube('Chair seat slat',(cx-.40+k*.20,cy,1.19),(.19,.94,.10),endgrain,.025)
for z in (1.55,1.82,2.08):cube('Chair back slat',(cx,cy+.43,z),(.93,.09,.14),endgrain,.02)
# Stool and offcuts by bench
for dx in (-.24,.24):
 for dy in (-.24,.24):cube('Stool leg',(-1.8+dx,-1.67+dy,.46),(.075,.075,.62),wood,.012)
cyl('Stool seat',(-1.8,-1.67,.82),.39,.10,endgrain)
for i in range(4):cube('Offcut',(-3.37+i*.18,-1.88,.22),(.15,.56,.13),endgrain,.013)
# Practical task light
rod('Lamp upright',(-1.34,.62,1.38),(-1.34,.62,2.14),.041,steel)
rod('Lamp swinging arm',(-1.34,.62,2.14),(-.70,.35,2.43),.041,steel)
cyl('Lamp shade',(-.70,.35,2.37),.23,.16,teal)
cyl('Lamp underside',(-.70,.35,2.27),.19,.03,cream)
# Workshop small information plate
cube('Workshop sign',(0,-2.64,.39),(4.0,.12,.47),steel,.05)
label('Workshop title','OFICINA ARTESANAL  /  UMA PEÇA POR VEZ',(0,-2.71,.39),.135)
# studio lights and camera
cube('Studio floor',(0,0,-.54),(200,200,.18),mat('Studio',(.105,.16,.19),0,.65),0)
def area(name,loc,power,colour,size,target=(0,0,0)):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.data.energy=power;o.data.color=colour;o.data.shape='DISK';o.data.size=size;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
area('Warm daylight',(-5,-8,11),2500,(1,.87,.70),8)
area('Cool daylight',(5,4,9),2500,(.72,.88,1),7)
area('Front fill',(5,-7,5),950,(.85,.91,1),6)
bpy.ops.object.camera_add(location=(4,-13,9));cam=bpy.context.object;cam.rotation_euler=(Vector((0,0,1.35))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';cam.data.ortho_scale=12.0;S.camera=cam
S.frame_set(1)
S.render.image_settings.file_format='PNG';S.render.filepath=os.path.join(OUT,'workshop.png')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'workshop.blend'))
bpy.ops.render.render(write_still=True)
bpy.ops.object.select_all(action='DESELECT')
for o in S.objects:
 if o.type=='MESH' and o.name!='Studio floor':o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'workshop.glb'),export_format='GLB',use_selection=True,export_animations=False,export_apply=True)
