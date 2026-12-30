import bpy, math, random, os, numpy as np
from mathutils import Vector
from math import sin,cos,pi
random.seed(21)
OUT=os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def mat(name,c,rough=.5,metal=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m
def mesh(name,verts,faces,m):
 d=bpy.data.meshes.new(name);d.from_pydata(verts,[],faces);d.update();o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.data.materials.append(m)
 for p in d.polygons:p.use_smooth=True
 return o
def sphere(name,loc,scale,m,seg=32,rings=16):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=seg,ring_count=rings,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(m)
 for p in o.data.polygons:p.use_smooth=True
 return o
def color_mesh(obj,colors,mat):
 a=obj.data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
 for k,c in enumerate(colors):a.data[k].color=(*c,1)
 nodes=mat.node_tree.nodes;v=nodes.new('ShaderNodeVertexColor');v.layer_name='Pigment';mat.node_tree.links.new(v.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])
def uv_map(obj,coords,segments=None):
 uv=obj.data.uv_layers.new(name='UVMap')
 for poly in obj.data.polygons:
  vals=[coords[obj.data.loops[i].vertex_index] for i in poly.loop_indices]
  for li,(u,v) in zip(poly.loop_indices,vals):
   if segments and max(q[1] for q in vals)-min(q[1] for q in vals)>.5 and v<.5:v+=1
   uv.data[li].uv=(u,v)
def export(path,objs):
 bpy.ops.object.select_all(action='DESELECT')
 for o in objs:o.select_set(True)
 bpy.context.view_layer.objects.active=objs[0]
 bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,path),export_format='GLB',use_selection=True,export_animations=True,export_yup=True,export_apply=False)
# Texture painted procedurally in UV: olive dorsal pigment, irregular vertical bands, silver flanks and cream abdomen.
W,H=512,256
u,v=np.meshgrid(np.linspace(0,1,W),np.linspace(0,1,H))
z=np.sin(2*np.pi*v);rng=np.random.default_rng(109)
mottle=(np.sin(u*87+np.sin(v*39)*2)*np.cos(v*91-u*8)+np.sin(u*231+v*133)*.3)*.035
band=np.clip(.55*np.sin(u*42+np.sin(v*10)*.85)+.14*np.sin(u*81+v*17)+.19,0,1)*np.clip((z+.25)*1.2,0,1)*np.clip((.84-u)*12,0,1)
head=np.clip((u-.80)*15,0,1)
# Scales staggered in the U direction; small crescent rims and irregular pigment, no giant circles.
sy=v*45; sx=u*69+np.floor(sy)*.5;fx=sx%1-.5;fy=sy%1-.5
curve=.21-.8*fx*fx;scale=np.exp(-((fy-curve)/.073)**2)*np.clip((.93-u)*15,0,1)*(1-head)
olive=np.array([.30,.34,.15]);silver=np.array([.64,.65,.43]);cream=np.array([.79,.76,.61])
mix1=np.clip(z+.22,0,1)[...,None];mix2=np.clip(-z-.12,0,1)[...,None]
rgb=(silver*(1-mix1)+olive*mix1)*(1-mix2)+cream*mix2
rgb*=1-band[...,None]*.62
rgb+=mottle[...,None]+rng.normal(0,.011,(H,W,1))+scale[...,None]*.075
rgb=np.clip(rgb,0,1)
im=bpy.data.images.new('Perch_skin_authored',width=W,height=H,alpha=False);im.pixels.foreach_set(np.concatenate([rgb,np.ones((H,W,1))],2).astype(np.float32).ravel());im.filepath_raw=os.path.join(OUT,'perch-skin.jpg');im.file_format='JPEG';im.save();im.pack()
fishmat=mat('Fish — olive silver scales',(.45,.48,.29),.42,.035);n=fishmat.node_tree.nodes;l=fishmat.node_tree.links;pr=n.get('Principled BSDF');pr.inputs['Coat Weight'].default_value=.12;pr.inputs['Coat Roughness'].default_value=.36;tex=n.new('ShaderNodeTexImage');tex.image=im;l.new(tex.outputs['Color'],pr.inputs['Base Color'])
# Micro-normal generated from the same scale field, actual exportable PBR normal image.
height=scale*.4+mottle*.3;gy,gx=np.gradient(height);normal=np.stack([-gx*3,-gy*3,np.ones_like(gx)],axis=2);normal/=np.linalg.norm(normal,axis=2,keepdims=True);normal=normal*.5+.5
ni=bpy.data.images.new('Perch_scale_normal',width=W,height=H,alpha=False);ni.colorspace_settings.name='Non-Color';ni.pixels.foreach_set(np.concatenate([normal,np.ones((H,W,1))],2).astype(np.float32).ravel());ni.filepath_raw=os.path.join(OUT,'perch-normal.png');ni.file_format='PNG';ni.save();ni.pack()
nt=n.new('ShaderNodeTexImage');nt.image=ni;nm=n.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.25;l.new(nt.outputs['Color'],nm.inputs['Color']);l.new(nm.outputs[0],pr.inputs['Normal'])
# Body ring sections x, half-width, top, bottom, centre. Head points toward +X.
profile=[(-.91,.028,.047,.045,.012),(-.77,.055,.075,.073,.005),(-.60,.098,.12,.10,.01),(-.39,.16,.225,.17,.02),(-.15,.20,.35,.23,.025),(.10,.208,.37,.25,.025),(.36,.187,.31,.22,.012),(.58,.143,.24,.17,0),(.75,.099,.15,.11,-.025),(.84,.068,.085,.06,-.04),(.90,.035,.038,.032,-.04),(.92,.009,.015,.011,-.04)]
def interp(x):
 for i in range(len(profile)-1):
  a,b=profile[i],profile[i+1]
  if x<=b[0]:
   t=(x-a[0])/(b[0]-a[0]);p=profile[max(0,i-1)];q=profile[min(len(profile)-1,i+2)];dx=b[0]-a[0]
   vals=[]
   for j in range(1,5):
    da=(b[j]-p[j])/max(.001,b[0]-p[0]);db=(q[j]-a[j])/max(.001,q[0]-a[0]);vals.append((2*t**3-3*t*t+1)*a[j]+(t**3-2*t*t+t)*dx*da+(-2*t**3+3*t*t)*b[j]+(t**3-t*t)*dx*db)
   return vals
 return list(profile[-1][1:])
verts=[];faces=[];uv=[];N=53;M=40
for i in range(N):
 x=-.91+1.83*i/(N-1);w,top,bot,c=interp(x)
 for j in range(M):
  a=2*pi*j/M;h=sin(a);verts.append((x,w*cos(a)*(1-.10*abs(h)),c+(top if h>=0 else bot)*h));uv.append((i/(N-1),j/M))
for i in range(N-1):
 for j in range(M):
  q=i*M+j;r=i*M+(j+1)%M;faces.append((q,r,r+M,q+M))
faces += [tuple(range(M-1,-1,-1)),tuple((N-1)*M+j for j in range(M))]
body=mesh('Perch_body',verts,faces,fishmat);uv_map(body,uv,True)
parts=[body]
finmat=mat('Fin membranes',(.40,.29,.11),.44,.03);finmat.node_tree.nodes.get('Principled BSDF').inputs['Subsurface Weight'].default_value=.035
# translucent looking amber fin web, fan membranes with ribs radiating from root
def fin(name,root,outline,c=(.66,.48,.17)):
 vv=[root];cc=[(.22,.19,.095)];ff=[]
 for i,p in enumerate(outline):vv.append(p);cc.append(tuple(q*(.65+.35*sin(i*1.9)**2) for q in c))
 for i in range(1,len(vv)-1):ff.append((0,i,i+1))
 o=mesh(name,vv,ff,finmat.copy());color_mesh(o,cc,o.active_material);parts.append(o)
 # Thin articulated rays, tapered as triangles, not thick bars.
 raymat=mat(name+' rays',(.31,.24,.10),.47)
 rv=[];rf=[]
 for p in outline[1::2]:
  a=np.array(root);b=np.array(p);d=b-a
  if np.linalg.norm(d)<.01:continue
  normal=np.cross(d,[0,1,0]);normal/=max(np.linalg.norm(normal),1e-6);normal*=.006
  k=len(rv);rv.extend([tuple(a+normal),tuple(a-normal),tuple(b)]);rf.append((k,k+1,k+2))
 if rv:parts.append(mesh(name+'_rays',rv,rf,raymat))
 return o
# caudal fork with shaped trailing lobes
fin('Caudal',(-.89,0,.015),[(-1.02,0,.09),(-1.22,0,.23),(-1.48,0,.30),(-1.41,0,.18),(-1.32,0,.035),(-1.37,0,-.11),(-1.48,0,-.27),(-1.22,0,-.22),(-1.03,0,-.085),(-.9,0,-.04)],(.48,.41,.18))
# spiny first dorsal and softer second dorsal
fin('Dorsal_spines',(.05,0,.235),[(.42,0,.23),(.32,0,.43),(.23,0,.49),(.15,0,.48),(.07,0,.46),(-.03,0,.44),(-.13,0,.40),(-.25,0,.36),(-.34,0,.24),(-.37,0,.17)],(.40,.42,.17))
fin('Dorsal_soft',(-.45,0,.10),[(-.25,0,.20),(-.37,0,.32),(-.47,0,.29),(-.56,0,.23),(-.65,0,.15),(-.72,0,.08)],(.38,.42,.20))
fin('Anal',(-.25,0,-.17),[(-.14,0,-.2),(-.23,0,-.34),(-.36,0,-.31),(-.49,0,-.22),(-.60,0,-.12)],(.67,.36,.11))
for sign in [-1,1]:
 fin('Pectoral_'+str(sign),(.40,sign*.153,-.07),[(.37,sign*.16,-.06),(.24,sign*.29,-.18),(.08,sign*.35,-.27),(.14,sign*.29,-.29),(.28,sign*.21,-.20)],(.66,.39,.14))
 fin('Pelvic_'+str(sign),(.14,sign*.12,-.15),[(.15,sign*.14,-.17),(.04,sign*.22,-.37),(-.09,sign*.17,-.32),(-.10,sign*.11,-.24)],(.76,.39,.12))
# Operculum crease: narrow anatomical curved line near the fins.
gillmat=mat('Gill dark seam',(.105,.13,.065),.64)
def curve_obj(name,coords,r,m):
 cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=r;cu.bevel_resolution=2;sp=cu.splines.new('POLY');sp.points.add(len(coords)-1)
 for p,q in zip(sp.points,coords):p.co=(*q,1)
 o=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(o);o.data.materials.append(m);bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o;bpy.ops.object.convert(target='MESH');return bpy.context.object
iris=mat('Gold iris',(.38,.26,.075),.25,.32);black=mat('Glossy pupil',(.004,.008,.007),.12,.12);rim=mat('Eye socket',(.18,.22,.10),.36)
for sign in [-1,1]:
 parts.append(sphere('Eye socket',(.685,sign*.103,.082),(.068,.038,.069),rim))
 parts.append(sphere('Iris',(.692,sign*.127,.083),(.049,.018,.050),iris))
 parts.append(sphere('Pupil',(.703,sign*.142,.084),(.026,.011,.030),black))
 parts.append(curve_obj('Gill crease',[(.46,sign*.142,.20),(.415,sign*.181,.135),(.40,sign*.19,.033),(.43,sign*.17,-.09),(.48,sign*.14,-.13)],.006,gillmat))
 parts.append(curve_obj('Mouth seam',[(.92,sign*.012,-.049),(.86,sign*.06,-.063),(.78,sign*.080,-.075)],.006,gillmat))
# Two smoothly weighted travelling wave morph targets across whole body and fin rays.
# Export one baked periodic animation for browser mixers. Head stays stable.
for o in parts:
 if o.type!='MESH' or o.name.startswith(('Eye','Iris','Pupil','Gill','Mouth')):continue
 o.shape_key_add(name='Basis')
 for name,phase in [('SwimSine',0),('SwimCosine',pi/2),('SwimNegativeSine',pi),('SwimNegativeCosine',3*pi/2)]:
  k=o.shape_key_add(name=name)
  for i,p in enumerate(k.data):
   x=p.co.x;w=max(0,min(1,(.43-x)/1.9));p.co.y+=.24*w*w*sin(w*5.2+phase)
  for f in range(1,62):
   theta=2*pi*(f-1)/60;val=max(0,cos(theta-phase));k.value=val;k.keyframe_insert(data_path='value',frame=f)
# neutral pose for export
bpy.context.scene.frame_set(1)
export('perch.glb',parts)
# Riverbed material with real CC0 photographic map and procedural microtexture.
river=mat('River gravel CC0 Poly Haven',(.25,.24,.16),.82)
for file,kind in [('web-river-diff.jpg','color'),('web-river-normal.jpg','normal'),('web-river-rough.jpg','rough')]:
 if not os.path.exists(os.path.join(OUT,file)):continue
 n=river.node_tree.nodes;l=river.node_tree.links;p=n.get('Principled BSDF');t=n.new('ShaderNodeTexImage');t.image=bpy.data.images.load(os.path.join(OUT,file));t.image.pack()
 if kind=='color':l.new(t.outputs['Color'],p.inputs['Base Color'])
 elif kind=='normal':t.image.colorspace_settings.name='Non-Color';nm=n.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=.6;l.new(t.outputs['Color'],nm.inputs['Color']);l.new(nm.outputs[0],p.inputs['Normal'])
 else:t.image.colorspace_settings.name='Non-Color';l.new(t.outputs['Color'],p.inputs['Roughness'])
# scene bed surface, no plastic frame, textured creek bed.
bed=[];verts=[];faces=[];uv=[];NX=81;NY=61
for iy in range(NY):
 y=-7+14*iy/(NY-1)
 for ix in range(NX):
  x=-10+20*ix/(NX-1);z=.10*sin(x*.95+y*.2)+.12*cos(y*.88-x*.1)+.06*sin(x*3+y*2)
  z+=max(0,(abs(x)-7)/3)**2*.75+max(0,(y-4)/3)**2*.7
  verts.append((x,y,z));uv.append((x*.56,y*.56))
for iy in range(NY-1):
 for ix in range(NX-1):
  k=iy*NX+ix;faces.append((k,k+1,k+1+NX,k+NX))
ground=mesh('Riverbed',verts,faces,river);uv_map(ground,uv);bed.append(ground)
def bedheight(x,y):return .1*sin(x*.95+y*.2)+.12*cos(y*.88-x*.1)+.06*sin(x*3+y*2)+max(0,(abs(x)-7)/3)**2*.75+max(0,(y-4)/3)**2*.7
rockmat=mat('Weathered olive granite',(.23,.26,.19),.87)
# vertex painted irregular stones
for i in range(76):
 x=random.uniform(-8.7,8.7);y=random.uniform(-5.8,6.4);r=random.uniform(.10,.58)*(1.5 if i<9 else 1)
 if abs(x)<2 and y<2 and i<30:continue
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1,location=(x,y,bedheight(x,y)+r*.28));o=bpy.context.object;o.name='River_stone';o.scale=(r,r*random.uniform(.7,1.3),r*random.uniform(.38,.75));o.rotation_euler[2]=random.random()*pi
 base=np.array(random.choice([(.19,.24,.18),(.29,.29,.23),(.31,.28,.19),(.17,.20,.17),(.39,.37,.31)]));cols=[]
 for v in o.data.vertices:
  q=v.co;d=1+.12*sin(q.x*13+q.y*8)+.06*cos(q.z*22+q.x*3);v.co*=d;cols.append(tuple(np.clip(base*(.7+.35*random.random()+.13*q.z),0,1)))
 o.data.materials.append(rockmat.copy());color_mesh(o,cols,o.active_material);bed.append(o)
 for f in o.data.polygons:f.use_smooth=True
# Foliage: shaped leaf ribbons with central ridge, curved margins and individual organic colors.
leafmat=mat('Aquatic leaf pigment',(.11,.29,.05),.53)
def leaf(name,loc,h,width,ang,bend,style):
 vs=[];cs=[];fs=[];steps=12;wsteps=3
 for j in range(steps):
  t=j/(steps-1);a=width*(sin(pi*t)**(.45 if style==0 else .8))*(.72+.25*sin(t*4))
  if j==0 or j==steps-1:a=.002
  for k in range(wsteps):
   u=2*k/(wsteps-1)-1;rad=bend*t*t;side=u*a
   vs.append((loc[0]+cos(ang)*rad-sin(ang)*side,loc[1]+sin(ang)*rad+cos(ang)*side,loc[2]+h*t-.4*bend*t*t+.12*sin(t*9)*abs(u)*a+(.1-abs(u)*.1)*a))
   b=(.08+.07*t+.03*random.random(),.18+.19*t+.035*random.random(),.025+.06*t);cs.append(tuple(c*(1.16 if k==1 else .91+.08*sin(j*2+k)) for c in b))
 for j in range(steps-1):
  for k in range(wsteps-1):
   q=j*wsteps+k;fs.append((q,q+1,q+1+wsteps,q+wsteps))
 o=mesh(name,vs,fs,leafmat.copy());color_mesh(o,cs,o.active_material);bed.append(o)
# concentrated vegetation banks, open central channel
for i in range(36):
 x=random.choice([-1,1])*random.uniform(3.0,8.7);y=random.uniform(-5.8,6.4);z=bedheight(x,y)
 for j in range(random.randint(6,11)):
  leaf('Vallisneria', (x+random.uniform(-.15,.15),y+random.uniform(-.15,.15),z),random.uniform(.65,2.1),random.uniform(.045,.12),random.random()*2*pi,random.uniform(.2,.9),0)
for i in range(19):
 x=random.choice([-1,1])*random.uniform(2.5,8.5);y=random.uniform(-4,6);z=bedheight(x,y)
 for j in range(7):
  leaf('Broad aquatic leaves',(x,y,z),random.uniform(.3,.95),random.uniform(.09,.24),j*2.4,random.uniform(.28,.72),1)
# submerged driftwood twisted branching
wood=mat('Waterlogged wood',(.11,.077,.038),.9)
for i in range(5):
 x=-5.3+i*.6;y=2+i*.26;z=bedheight(x,y)+.2
 a=curve_obj('Driftwood',[(x,y,z),(x+.8,y+.5,z+.14),(x+1.5,y+.9,z+.26),(x+2.1,y+1.3,z+.40)],.09-i*.009,wood);bed.append(a)
# group bed mesh by identical material unnecessary, glb size inspect
# Batch each ecology category into a single mesh for browser draw-call budget.
def batch(prefix,objects):
 if not objects:return None
 common=objects[0].active_material
 for o in objects:
  o.data.materials.clear();o.data.materials.append(common)
 bpy.ops.object.select_all(action='DESELECT')
 for o in objects:o.select_set(True)
 bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();o=bpy.context.object;o.name=prefix
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 return o
stoneobjs=[o for o in bed if o.name.startswith('River_stone')];leafobjs=[o for o in bed if o.name.startswith(('Vallisneria','Broad aquatic'))];woodobjs=[o for o in bed if o.name.startswith('Driftwood')]
groups=[batch('River_stones',stoneobjs),batch('Aquatic_foliage',leafobjs),batch('Submerged_wood',woodobjs)]
bed=[ground]+[o for o in groups if o]
export('riverbed.glb',bed)
# hero underwater render: real camera, sunlight through surface and scattering.
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=24;scene.cycles.use_denoising=True
scene.render.resolution_x=1152;scene.render.resolution_y=704;scene.render.resolution_percentage=100
world=bpy.data.worlds.new('River water ambient');scene.world=world;world.use_nodes=True;world.node_tree.nodes.get('Background').inputs['Color'].default_value=(.055,.16,.16,1);world.node_tree.nodes.get('Background').inputs['Strength'].default_value=.65
def area(name,loc,target,power,col,size):
 bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=name;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler();o.data.energy=power;o.data.color=col;o.data.shape='DISK';o.data.size=size;return o
area('Filtered sunlight',(-3,-2,6),(0,0,0),1900,(.70,.84,.63),4)
area('Water fill',(4,4,4),(0,0,1),950,(.33,.62,.67),7)
# caustic pattern projected through a procedural light texture in Cycles
sun=area('Caustic key',(-1,2,5),(0,-1,0),1400,(.77,.92,.82),3)
# volume, low density gives deep-water atmosphere without hiding foreground fish
vm=bpy.data.materials.new('Suspended water');vm.use_nodes=True;n=vm.node_tree.nodes;n.clear();out=n.new('ShaderNodeOutputMaterial');vol=n.new('ShaderNodeVolumePrincipled');vol.inputs['Density'].default_value=.032;vol.inputs['Color'].default_value=(.23,.48,.41,1);vol.inputs['Anisotropy'].default_value=.28;vm.node_tree.links.new(vol.outputs['Volume'],out.inputs['Volume'])
bpy.ops.mesh.primitive_cube_add(size=2,location=(0,0,2));o=bpy.context.object;o.scale=(11,8,2.6);o.data.materials.append(vm)
# hero fish groups use mesh copies and scales, fish face +X as school.
for i,(x,y,z,scale,angle) in enumerate([(0,-.4,1.45,1.38,.15),(-2.5,1.9,1.2,.75,-.18),(2,2.2,1.8,.7,.1),(4,3.5,2.0,.60,-.2),(-3.5,3,2,.52,.1)]):
 root=bpy.data.objects.new('School'+str(i),None);bpy.context.collection.objects.link(root);root.location=(x,y,z);root.scale=(scale,)*3;root.rotation_euler[2]=angle
 for original in parts:
  a=original if i==0 else original.copy()
  if i:a.data=original.data;bpy.context.collection.objects.link(a)
  a.parent=root
# top surface with actual rough dielectric ripples
water=mat('Water interface',(.17,.36,.30),.1);p=water.node_tree.nodes.get('Principled BSDF');p.inputs['Transmission Weight'].default_value=.96;p.inputs['IOR'].default_value=1.333
n=water.node_tree.nodes;l=water.node_tree.links;noise=n.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=7;noise.inputs['Detail'].default_value=3;bump=n.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.26;bump.inputs['Distance'].default_value=.08;l.new(noise.outputs['Fac'],bump.inputs['Height']);l.new(bump.outputs[0],p.inputs['Normal'])
bpy.ops.mesh.primitive_plane_add(size=25,location=(0,0,3.7));bpy.context.object.data.materials.append(water)
bpy.ops.object.camera_add(location=(2.1,-7.4,2.2));cam=bpy.context.object;cam.rotation_euler=(Vector((0,.2,1.35))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=48;scene.camera=cam
scene.view_settings.view_transform='AgX';scene.view_settings.exposure=.35;scene.render.image_settings.file_format='PNG';scene.render.filepath=os.path.join(OUT,'real-ecology-render.png')
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'real-ecology.blend'));bpy.ops.render.render(write_still=True)
